// The DM's Notes tab. "My notebook" holds titled notes filed by category, with
// pinning for the ones needed mid-game. "Everything I've written" gathers the
// DM's journal notes, recaps, handouts and messages from this table so an old
// detail can be looked up. Players never see this tab or its notes.
import { useCallback, useEffect, useId, useState } from "react";
import Button from "../Button/Button";
import InlineLoading from "../StatusNote/InlineLoading";
import {
  NOTE_BODY_MAX,
  NOTE_CATEGORIES,
  NOTE_TITLE_MAX,
  deleteDmNote,
  listDmNotes,
  listMyWriting,
  saveDmNote,
  setDmNotePinned,
} from "../../utils/dmNotesStore";
import { campaignOf } from "../../utils/campaigns";
import { formatStamp } from "../../utils/journal";
import { matchesFind } from "../../utils/findContext";
import "./DmNotes.css";

// How many old writings are drawn at a time.
const SHOWN = 50;

const KINDS = [
  { key: "note", label: "Notebook" },
  { key: "journal", label: "Journal" },
  { key: "recap", label: "Recap" },
  { key: "handout", label: "Handout" },
  { key: "message", label: "Message" },
];

const categoryLabel = (key) => NOTE_CATEGORIES.find((category) => category.key === key)?.label ?? "Other";

// A half-written note is kept on this device, so switching to the fight and
// back doesn't lose it.
const draftKey = (tableId) => `qk-dm-note-draft-${tableId}`;

function readDraft(tableId) {
  try {
    return JSON.parse(window.localStorage.getItem(draftKey(tableId)) ?? "null");
  } catch {
    return null;
  }
}

function writeDraft(tableId, draft) {
  try {
    if (draft) window.localStorage.setItem(draftKey(tableId), JSON.stringify(draft));
    else window.localStorage.removeItem(draftKey(tableId));
  } catch {
    // The draft is a safety net; saving still works without it.
  }
}

// Notebook notes and old writing in one shape, newest first.
function toTimeline(notes, writing) {
  const severalCampaigns = new Set(writing.journal.map(campaignOf)).size > 1;
  const items = [
    ...notes.map((note) => ({
      id: `note-${note.id}`,
      kind: "note",
      heading: `${note.title} · ${categoryLabel(note.category)}`,
      text: note.body,
      at: note.updated_at,
    })),
    ...writing.journal.map((entry) => ({
      id: `journal-${entry.id}`,
      kind: "journal",
      heading: `${severalCampaigns ? `Campaign ${campaignOf(entry)}, session` : "Session"} ${entry.session_number ?? 1}${
        entry.visibility === "private" ? " · just me" : ""
      }`,
      text: entry.body,
      at: entry.created_at,
    })),
    ...writing.recaps.map((recap) => ({
      id: `recap-${recap.session_number}`,
      kind: "recap",
      heading: `Session ${recap.session_number}`,
      text: recap.body,
      at: recap.updated_at,
    })),
    ...writing.handouts.map((handout) => ({
      id: `handout-${handout.id}`,
      kind: "handout",
      heading: handout.title,
      text: handout.body,
      at: handout.created_at,
    })),
    // A picture sent without words has nothing to read back.
    ...writing.messages
      .filter((message) => message.body)
      .map((message) => ({
        id: `message-${message.id}`,
        kind: "message",
        heading: "",
        text: message.body,
        at: message.created_at,
      })),
  ];
  return items.sort((a, b) => new Date(b.at) - new Date(a.at));
}

function DmNotes({ tableId, userId }) {
  const formId = useId();
  const [view, setView] = useState("notebook");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [kind, setKind] = useState("");
  const [limit, setLimit] = useState(SHOWN);
  const [notes, setNotes] = useState(null);
  const [notesError, setNotesError] = useState("");
  const [writing, setWriting] = useState(null);
  const [draft, setDraftState] = useState(() => readDraft(tableId));
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const query = search.trim();

  function setDraft(next) {
    setDraftState(next);
    writeDraft(tableId, next);
  }

  const loadNotes = useCallback(
    () =>
      listDmNotes(tableId)
        .then((loaded) => {
          setNotes(loaded);
          setNotesError("");
        })
        .catch(() => {
          setNotes([]);
          setNotesError("Couldn't load your notebook. Check Settings → Database check, then try again.");
        }),
    [tableId],
  );

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  // Old writing is only fetched when it's asked for, and again each visit.
  useEffect(() => {
    if (view !== "everything") return undefined;
    let current = true;
    listMyWriting(tableId, userId).then((loaded) => {
      if (current) setWriting(loaded);
    });
    return () => {
      current = false;
    };
  }, [view, tableId, userId]);

  async function run(action, problem) {
    setError("");
    try {
      await action();
      await loadNotes();
      return true;
    } catch {
      setError(problem);
      return false;
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!draft.title.trim()) {
      setError("Give the note a title first.");
      return;
    }
    setIsSaving(true);
    const saved = await run(() => saveDmNote(tableId, draft), "Couldn't save the note. Your words are still here.");
    setIsSaving(false);
    if (saved) setDraft(null);
  }

  function startNote(note) {
    const changed = draft && (draft.title.trim() || draft.body.trim());
    if (changed && !window.confirm("Throw away the note you're writing?")) return;
    setError("");
    setDraft(
      note
        ? { id: note.id, category: note.category, title: note.title, body: note.body }
        : { id: null, category: category || "other", title: "", body: "" },
    );
  }

  function remove(note) {
    if (!window.confirm(`Delete "${note.title}"? This can't be undone.`)) return;
    run(async () => {
      await deleteDmNote(note.id);
      if (draft?.id === note.id) setDraft(null);
    }, "Couldn't delete the note.");
  }

  const found = (notes ?? []).filter(
    (note) => (!category || note.category === category) && matchesFind(query, note.title, note.body),
  );
  const groups = [
    { key: "pinned", label: "📌 Pinned", notes: found.filter((note) => note.pinned) },
    ...NOTE_CATEGORIES.map(({ key, label }) => ({
      key,
      label,
      notes: found.filter((note) => !note.pinned && note.category === key),
    })),
  ].filter((group) => group.notes.length > 0);

  const timeline = writing
    ? toTimeline(notes ?? [], writing).filter(
        (item) => (!kind || item.kind === kind) && matchesFind(query, item.heading, item.text),
      )
    : [];

  const form = draft && (
    <form className="dm-notes__form" onSubmit={submit} noValidate aria-label={draft.id ? "Edit note" : "New note"}>
      <div className="dm-notes__form-row">
        <label className="dm-notes__field dm-notes__field--grow" htmlFor={`${formId}-title`}>
          Title
          <input
            id={`${formId}-title`}
            type="text"
            maxLength={NOTE_TITLE_MAX}
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            autoFocus
          />
        </label>
        <label className="dm-notes__field" htmlFor={`${formId}-category`}>
          Category
          <select
            id={`${formId}-category`}
            value={draft.category}
            onChange={(event) => setDraft({ ...draft, category: event.target.value })}
          >
            {NOTE_CATEGORIES.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="dm-notes__field" htmlFor={`${formId}-body`}>
        Note
        <textarea
          id={`${formId}-body`}
          rows={8}
          maxLength={NOTE_BODY_MAX}
          value={draft.body}
          onChange={(event) => setDraft({ ...draft, body: event.target.value })}
        />
      </label>
      <div className="dm-notes__actions">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : "Save note"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setDraft(null)}>
          Cancel
        </Button>
      </div>
    </form>
  );

  return (
    <section className="dm-notes" aria-labelledby={`${formId}-heading`}>
      <header className="dm-notes__head">
        <h2 id={`${formId}-heading`} className="dm-notes__title">
          Your notes
        </h2>
        {view === "notebook" && (
          <Button type="button" onClick={() => startNote(null)}>
            + New note
          </Button>
        )}
      </header>
      <p className="dm-notes__hint">Only you can see this tab. Players never receive your notes.</p>

      <div className="dm-notes__views" role="group" aria-label="What to look through">
        <button type="button" aria-pressed={view === "notebook"} onClick={() => setView("notebook")}>
          My notebook
        </button>
        <button type="button" aria-pressed={view === "everything"} onClick={() => setView("everything")}>
          Everything I&apos;ve written
        </button>
      </div>

      <div className="dm-notes__controls">
        <input
          type="search"
          className="dm-notes__search"
          aria-label="Search your notes"
          placeholder={view === "notebook" ? "Search your notebook" : "Search everything you've written"}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setLimit(SHOWN);
          }}
        />
        {view === "notebook" ? (
          <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {NOTE_CATEGORIES.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          <select
            aria-label="Kind of writing"
            value={kind}
            onChange={(event) => {
              setKind(event.target.value);
              setLimit(SHOWN);
            }}
          >
            <option value="">Everything</option>
            {KINDS.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        )}
      </div>

      {(error || notesError) && (
        <p className="dm-notes__error" role="alert">
          {error || notesError}
        </p>
      )}

      {view === "notebook" ? (
        <>
          {draft && !draft.id && form}
          {notes === null ? (
            <InlineLoading className="dm-notes__empty">Loading your notes...</InlineLoading>
          ) : groups.length === 0 ? (
            !notesError && (
              <p className="dm-notes__empty">
                {query || category
                  ? "No notes match."
                  : "No notes yet. Start one for a person, a place or next session's plan."}
              </p>
            )
          ) : (
            groups.map((group) => (
              <section key={group.key} className="dm-notes__group" aria-label={group.label}>
                <h3 className="dm-notes__group-title">{group.label}</h3>
                <ul className="dm-notes__list">
                  {group.notes.map((note) =>
                    draft?.id === note.id ? (
                      <li key={note.id}>{form}</li>
                    ) : (
                      <li key={note.id} className="dm-notes__note">
                        {/* A search opens the matches, so the words are in view. */}
                        <details key={query ? "searching" : "browsing"} open={Boolean(query) || undefined}>
                          <summary>{note.title}</summary>
                          {note.body && <p className="dm-notes__body">{note.body}</p>}
                          <p className="dm-notes__meta">
                            {group.key === "pinned" ? `${categoryLabel(note.category)} · ` : ""}
                            {formatStamp(note.updated_at)}
                          </p>
                          <div className="dm-notes__actions">
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() =>
                                run(() => setDmNotePinned(note.id, !note.pinned), "Couldn't change the pin.")
                              }
                            >
                              {note.pinned ? "Unpin" : "Pin"}
                            </Button>
                            <Button type="button" variant="secondary" onClick={() => startNote(note)}>
                              Edit
                            </Button>
                            <Button type="button" variant="secondary" onClick={() => remove(note)}>
                              Delete
                            </Button>
                          </div>
                        </details>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            ))
          )}
        </>
      ) : writing === null || notes === null ? (
        <InlineLoading className="dm-notes__empty">Gathering what you&apos;ve written...</InlineLoading>
      ) : (
        <>
          {writing.failed.length > 0 && (
            <p className="dm-notes__error" role="alert">
              Couldn&apos;t read your {writing.failed.join(" and ")} just now.
            </p>
          )}
          {timeline.length === 0 ? (
            <p className="dm-notes__empty">{query || kind ? "Nothing matches." : "Nothing written yet."}</p>
          ) : (
            <>
              <p className="dm-notes__meta">
                {timeline.length} {timeline.length === 1 ? "thing" : "things"}, newest first
              </p>
              <ul className="dm-notes__list">
                {timeline.slice(0, limit).map((item) => (
                  <li key={item.id} className="dm-notes__note">
                    <p className="dm-notes__meta">
                      <span className="dm-notes__kind">{KINDS.find((entry) => entry.key === item.kind).label}</span>{" "}
                      {formatStamp(item.at)}
                    </p>
                    {item.heading && <p className="dm-notes__heading">{item.heading}</p>}
                    {item.text && <p className="dm-notes__body">{item.text}</p>}
                  </li>
                ))}
              </ul>
              {timeline.length > limit && (
                <Button type="button" variant="secondary" onClick={() => setLimit(limit + SHOWN)}>
                  Show more
                </Button>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

export default DmNotes;
