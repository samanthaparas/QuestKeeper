import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TableJournal from "./TableJournal";
import { installFakeStorage } from "../../test/fakeStorage";
import {
  addJournalEntry,
  deleteJournalEntry,
  listJournal,
  startNextSession,
  updateJournalEntry,
  setSessionNumber,
  moveJournalEntries,
  listReactions,
  addReaction,
  removeReaction,
} from "../../utils/journalStore";

vi.mock("../../utils/supabaseClient", () => ({ supabase: {} }));
vi.mock("../../utils/journalStore", () => ({
  listJournal: vi.fn(),
  addJournalEntry: vi.fn().mockResolvedValue({}),
  updateJournalEntry: vi.fn().mockResolvedValue(undefined),
  deleteJournalEntry: vi.fn().mockResolvedValue(undefined),
  startNextSession: vi.fn().mockResolvedValue(undefined),
  setSessionNumber: vi.fn().mockResolvedValue(undefined),
  moveJournalEntries: vi.fn().mockResolvedValue(1),
  splitCampaign: vi.fn(),
  startCampaign: vi.fn(),
  nameCampaign: vi.fn(),
  getTablePortraits: vi.fn().mockResolvedValue(new Map([["dm", "https://example.com/dm.png"]])),
  subscribeToJournal: vi.fn(() => () => {}),
  // Before the reactions migration is run, this fails and reactions hide.
  listReactions: vi.fn().mockRejectedValue(new Error("no reactions table yet")),
  addReaction: vi.fn().mockResolvedValue(undefined),
  removeReaction: vi.fn().mockResolvedValue(undefined),
}));

// The recap card at the top has its own tests; here it just stays quiet.
vi.mock("../../utils/recapStore", () => ({
  listRecaps: vi.fn().mockResolvedValue([]),
  saveRecap: vi.fn(),
  subscribeToRecaps: vi.fn(() => () => {}),
}));
vi.mock("../../utils/api", () => ({ writeRecapFromNotes: vi.fn() }));

const NOTES = [
  {
    id: "n1",
    table_id: "t1",
    author_id: "dm",
    author_name: "DM",
    session_number: 1,
    body: "Recap: you reached Phandalin.",
    visibility: "table",
    created_at: "2026-10-13T01:00:00Z",
    updated_at: "2026-10-13T01:00:00Z",
  },
  {
    id: "n2",
    table_id: "t1",
    author_id: "me",
    author_name: "Billie",
    session_number: 1,
    body: "The innkeeper is hiding something.",
    visibility: "private",
    created_at: "2026-10-13T01:30:00Z",
    updated_at: "2026-10-13T01:30:00Z",
  },
];

function renderJournal(props = {}) {
  return render(<TableJournal tableId="t1" userId="me" isDm={false} sessionNumber={2} {...props} />);
}

describe("TableJournal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installFakeStorage();
    listJournal.mockResolvedValue(NOTES);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("signs each note and marks private ones", async () => {
    renderJournal();

    const dmNote = (await screen.findByText("Recap: you reached Phandalin.")).closest("li");
    expect(within(dmNote).getByText("DM")).toBeInTheDocument();
    const myNote = screen.getByText("The innkeeper is hiding something.").closest("li");
    expect(within(myNote).getByText("Billie")).toBeInTheDocument();
    expect(within(myNote).getByText("🔒 Just me")).toBeInTheDocument();
  });

  it("shows the current session even before anyone writes in it", async () => {
    renderJournal();

    expect(await screen.findByRole("heading", { name: /^Session 2/ })).toBeInTheDocument();
    expect(screen.getByText("No notes yet this session.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^Session 1/ })).toBeInTheDocument();
  });

  it("adds a note for the whole table, or just me", async () => {
    renderJournal();

    await userEvent.type(await screen.findByLabelText("New note"), "We owe Sildar a favour");
    await userEvent.click(screen.getByLabelText("🔒 Just me"));
    // The button says plainly that this one is private.
    await userEvent.click(screen.getByRole("button", { name: "Save private note" }));

    expect(addJournalEntry).toHaveBeenCalledWith("t1", {
      body: "We owe Sildar a favour",
      visibility: "private",
      sessionNumber: null,
    });
    expect(screen.getByLabelText("New note")).toHaveValue("");
  });

  it("lets you edit and delete only your own notes", async () => {
    renderJournal();

    const dmNote = (await screen.findByText("Recap: you reached Phandalin.")).closest("li");
    expect(within(dmNote).queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();

    const myNote = screen.getByText("The innkeeper is hiding something.").closest("li");
    await userEvent.click(within(myNote).getByRole("button", { name: "Edit" }));
    const box = within(myNote).getByLabelText("Edit note");
    await userEvent.clear(box);
    await userEvent.type(box, "Toblen is hiding something.");
    await userEvent.click(within(myNote).getByLabelText("Whole table"));
    await userEvent.click(within(myNote).getByRole("button", { name: "Save" }));
    expect(updateJournalEntry).toHaveBeenCalledWith("n2", {
      id: "n2",
      body: "Toblen is hiding something.",
      visibility: "table",
      session: "1",
      sessionNumber: 1,
    });

    await userEvent.click(within(myNote).getByRole("button", { name: "Delete" }));
    expect(deleteJournalEntry).toHaveBeenCalledWith("n2");
  });

  it("lets the DM start the next session", async () => {
    renderJournal({ isDm: true, userId: "dm" });

    await userEvent.click(await screen.findByRole("button", { name: "Start session 3" }));
    expect(startNextSession).toHaveBeenCalledWith("t1", 2);
  });

  it("filters to just my private notes, or just the table's", async () => {
    renderJournal();
    await screen.findByText("The innkeeper is hiding something.");

    await userEvent.selectOptions(screen.getByLabelText("Show"), "private");
    expect(screen.getByText("The innkeeper is hiding something.")).toBeInTheDocument();
    expect(screen.queryByText("Recap: you reached Phandalin.")).not.toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Show"), "table");
    expect(screen.getByText("Recap: you reached Phandalin.")).toBeInTheDocument();
    expect(screen.queryByText("The innkeeper is hiding something.")).not.toBeInTheDocument();
  });

  it("lets a player start the next session if the DM forgets", async () => {
    startNextSession.mockResolvedValueOnce(true);
    renderJournal();

    await userEvent.click(await screen.findByRole("button", { name: "Start session 3" }));
    expect(startNextSession).toHaveBeenCalledWith("t1", 2);
    expect(await screen.findByText("Session 3 has started.")).toBeInTheDocument();
  });

  it("tells a player when someone else already started it", async () => {
    startNextSession.mockResolvedValueOnce(false);
    renderJournal();

    await userEvent.click(await screen.findByRole("button", { name: "Start session 3" }));
    expect(await screen.findByText(/Someone already started the next session/)).toBeInTheDocument();
  });

  it("keeps the note and explains when saving fails", async () => {
    addJournalEntry.mockRejectedValueOnce(new Error("Couldn't reach the server"));
    renderJournal();

    await userEvent.type(await screen.findByLabelText("New note"), "Important clue");
    await userEvent.click(screen.getByRole("button", { name: "Add to session 2" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't reach the server");
    expect(screen.getByLabelText("New note")).toHaveValue("Important clue");
  });

  it("keeps an unsent note when the journal is closed and opened again", async () => {
    const { unmount } = renderJournal();
    await userEvent.type(await screen.findByLabelText("New note"), "Half a thought");
    unmount();

    renderJournal();
    expect(await screen.findByLabelText("New note")).toHaveValue("Half a thought");
  });

  it("shows the 5 newest notes, with a button for the rest", async () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      ...NOTES[0],
      id: `m${i}`,
      body: `Note ${i + 1}`,
      created_at: `2026-10-13T0${i}:00:00Z`,
      updated_at: `2026-10-13T0${i}:00:00Z`,
    }));
    listJournal.mockResolvedValue(many);
    renderJournal();

    expect(await screen.findByText("Note 8")).toBeInTheDocument();
    expect(screen.getByText("Note 4")).toBeInTheDocument();
    expect(screen.queryByText("Note 3")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show all 8 notes" }));
    expect(screen.getByText("Note 1")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show only the newest notes" }));
    expect(screen.queryByText("Note 1")).not.toBeInTheDocument();
  });

  it("files a note under a session number the writer picks", async () => {
    renderJournal();

    await userEvent.type(await screen.findByLabelText("New note"), "Catching up on session 41");
    await userEvent.type(screen.getByLabelText("Session"), "41");
    await userEvent.click(screen.getByRole("button", { name: "Add to session 41" }));

    expect(addJournalEntry).toHaveBeenCalledWith("t1", {
      body: "Catching up on session 41",
      visibility: "table",
      sessionNumber: 41,
    });
  });

  it("explains a session number that isn't a whole number from 1 up", async () => {
    renderJournal();

    await userEvent.type(await screen.findByLabelText("New note"), "Hello");
    await userEvent.type(screen.getByLabelText("Session"), "0");
    await userEvent.click(screen.getByRole("button", { name: "Add to session 0" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("whole number from 1 to 9999");
    expect(addJournalEntry).not.toHaveBeenCalled();
  });

  it("looks back at one earlier session in full, from the Look back at list", async () => {
    const older = Array.from({ length: 7 }, (_, i) => ({
      ...NOTES[0],
      id: `o${i}`,
      session_number: 1,
      body: `Old note ${i + 1}`,
      created_at: `2026-10-01T0${i}:00:00Z`,
      updated_at: `2026-10-01T0${i}:00:00Z`,
    }));
    listJournal.mockResolvedValue([
      ...older,
      { ...NOTES[0], id: "s3", session_number: 3, body: "A session 3 recap", created_at: "2026-10-12T01:00:00Z", updated_at: "2026-10-12T01:00:00Z" },
    ]);
    renderJournal({ sessionNumber: 4 });
    await screen.findByText("A session 3 recap");

    const list = screen.getByLabelText("Look back at");
    expect(within(list).getByRole("option", { name: "Session 4 (0 notes), current" })).toBeInTheDocument();
    expect(within(list).getByRole("option", { name: "Session 1 (7 notes)" })).toBeInTheDocument();

    await userEvent.selectOptions(list, "Session 1 (7 notes)");

    // All seven show (the "newest notes" view would have cut them off).
    expect(screen.getAllByText(/^Old note/)).toHaveLength(7);
    expect(screen.queryByText("A session 3 recap")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Show all/ })).not.toBeInTheDocument();
  });

  it("can show every session at once", async () => {
    renderJournal();
    await screen.findByText("Recap: you reached Phandalin.");

    await userEvent.selectOptions(screen.getByLabelText("Look back at"), "Every session");
    expect(screen.getByRole("heading", { name: /^Session 1/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^Session 2/ })).toBeInTheDocument();
  });

  it("lets a writer move their own note to another session", async () => {
    renderJournal();

    const myNote = (await screen.findByText("The innkeeper is hiding something.")).closest("li");
    await userEvent.click(within(myNote).getByRole("button", { name: "Edit" }));
    const session = within(myNote).getByLabelText("Session number for this note");
    expect(session).toHaveValue(1);
    await userEvent.clear(session);
    await userEvent.type(session, "12");
    await userEvent.click(within(myNote).getByRole("button", { name: "Save" }));

    expect(updateJournalEntry).toHaveBeenCalledWith(
      "n2",
      expect.objectContaining({ session: "12", sessionNumber: 12 }),
    );
  });

  it("lets the DM set the current session to any number, after asking", async () => {
    renderJournal({ isDm: true, userId: "dm" });

    await userEvent.type(await screen.findByLabelText(/Current session is 2/), "41");
    await userEvent.click(screen.getByRole("button", { name: "Set" }));

    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("session 41"));
    expect(setSessionNumber).toHaveBeenCalledWith("t1", 41);
  });

  it("doesn't offer the current-session box to players", async () => {
    renderJournal();
    await screen.findByLabelText("New note");
    expect(screen.queryByLabelText(/Current session is/)).not.toBeInTheDocument();
  });

  it("shows each writer's portrait beside their note, and initials when there isn't one", async () => {
    renderJournal();

    const dmNote = (await screen.findByText("Recap: you reached Phandalin.")).closest("li");
    await waitFor(() =>
      expect(dmNote.querySelector(".table-journal__avatar img")).toHaveAttribute("src", "https://example.com/dm.png"),
    );
    // Billie has no portrait here, so her note shows her initials.
    const myNote = screen.getByText("The innkeeper is hiding something.").closest("li");
    expect(myNote.querySelector(".table-journal__avatar img")).toBeNull();
    expect(within(myNote).getByText("B")).toBeInTheDocument();
  });

  describe("campaigns", () => {
    const TWO_CAMPAIGNS = [
      { ...NOTES[0], id: "old1", campaign_number: 1, session_number: 17, body: "Old campaign: the dragon fell." },
      { ...NOTES[0], id: "new1", campaign_number: 2, session_number: 1, body: "Season two: two years later." },
    ];
    const NAMES = { 1: "The first campaign", 2: "Two Years Later" };

    function renderCampaigns(props = {}) {
      listJournal.mockResolvedValue(TWO_CAMPAIGNS);
      return renderJournal({ sessionNumber: 1, campaignNumber: 2, campaignNames: NAMES, ...props });
    }

    it("looks exactly as before when a table has only one campaign", async () => {
      renderJournal();
      await screen.findByText("Recap: you reached Phandalin.");
      expect(screen.queryByLabelText("Campaign")).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: /^Session 1/ })).toBeInTheDocument();
    });

    it("opens on the current campaign, labels sessions by their own number, and keeps the old notes out of view", async () => {
      renderCampaigns();
      expect(await screen.findByText("Season two: two years later.")).toBeInTheDocument();
      expect(screen.queryByText("Old campaign: the dragon fell.")).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: /^Session 1\b/ })).toBeInTheDocument();
      expect(screen.getByLabelText("Campaign")).toHaveValue("2");
    });

    it("lets everyone read the older campaign, and says new notes go into the current one", async () => {
      renderCampaigns();
      await screen.findByText("Season two: two years later.");

      await userEvent.selectOptions(screen.getByLabelText("Campaign"), "1");
      expect(await screen.findByText("Old campaign: the dragon fell.")).toBeInTheDocument();
      expect(screen.queryByText("Season two: two years later.")).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: /^Session 17\b/ })).toBeInTheDocument();
      expect(screen.getByText(/You're reading Campaign 1: The first campaign/)).toBeInTheDocument();
      // No composer while reading the old one.
      expect(screen.queryByLabelText("New note")).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Back to the current campaign" }));
      expect(await screen.findByLabelText("New note")).toBeInTheDocument();
    });

    it("keeps the rows tidy: no Move list on every note, just a quiet Move link on other people's notes", async () => {
      renderCampaigns({ isDm: false });
      const note = (await screen.findByText("Season two: two years later.")).closest("li");
      expect(within(note).queryByLabelText("Move this note to another campaign")).not.toBeInTheDocument();
      // The DM wrote this one, not "me": a Move link, no Edit.
      expect(within(note).queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();

      await userEvent.click(within(note).getByRole("button", { name: "Move" }));
      await userEvent.selectOptions(within(note).getByLabelText(/Move to/), "1");
      expect(moveJournalEntries).toHaveBeenCalledWith("t1", ["new1"], 1);
      expect(screen.getByText(/^Campaigns/)).toBeInTheDocument();
    });

    it("puts Move inside Edit for your own notes, and only moves when the campaign was changed", async () => {
      listJournal.mockResolvedValue([
        TWO_CAMPAIGNS[0],
        { ...TWO_CAMPAIGNS[1], id: "mine", author_id: "me", author_name: "Billie", body: "My own note." },
      ]);
      renderJournal({ sessionNumber: 1, campaignNumber: 2, campaignNames: NAMES });
      const note = (await screen.findByText("My own note.")).closest("li");
      expect(within(note).queryByRole("button", { name: "Move" })).not.toBeInTheDocument();

      // Edit and save without touching the campaign: nothing is moved.
      await userEvent.click(within(note).getByRole("button", { name: "Edit" }));
      await userEvent.click(within(note).getByRole("button", { name: "Save" }));
      expect(updateJournalEntry).toHaveBeenCalled();
      expect(moveJournalEntries).not.toHaveBeenCalled();

      // Edit again, pick the other campaign, and save.
      await userEvent.click(within(note).getByRole("button", { name: "Edit" }));
      await userEvent.selectOptions(within(note).getByLabelText("Campaign"), "1");
      await userEvent.click(within(note).getByRole("button", { name: "Save" }));
      expect(moveJournalEntries).toHaveBeenCalledWith("t1", ["mine"], 1);
    });
  });
});

describe("TableJournal as the DM's Story feed", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installFakeStorage();
    listJournal.mockResolvedValue(NOTES);
  });

  const renderFeed = () =>
    render(<TableJournal tableId="t1" userId="dm" isDm sessionNumber={1} campaignNumber={1} composerLast />);

  it("keeps Start session in the header and the note box after the notes", async () => {
    renderFeed();
    await screen.findByText("Recap: you reached Phandalin.");
    const section = document.querySelector(".table-journal--feed");
    expect(within(section.querySelector(".table-journal__head")).getByRole("button", { name: /Start session/ })).toBeInTheDocument();
    const notes = section.querySelector(".table-journal__scroll");
    const composer = section.querySelector(".table-journal__composer");
    expect(notes.compareDocumentPosition(composer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("hides the current-session box and campaign tools in Session options until opened, and the help in its own toggle", async () => {
    renderFeed();
    await screen.findByText("Recap: you reached Phandalin.");
    const options = screen.getByRole("button", { name: "Session options" });
    expect(options).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(options.getAttribute("aria-controls"))).toHaveAttribute("hidden");

    await userEvent.click(options);
    expect(options).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(options.getAttribute("aria-controls"));
    expect(panel).not.toHaveAttribute("hidden");
    expect(within(panel).getByText(/Current session is/)).toBeInTheDocument();

    const help = screen.getByRole("button", { name: "How notes work" });
    expect(help).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(help);
    expect(help).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(help.getAttribute("aria-controls"))).toHaveTextContent("Just me");
  });

  it("still filters by session and keeps Whole table and Just me explicit", async () => {
    renderFeed();
    await screen.findByText("Recap: you reached Phandalin.");
    expect(screen.getByLabelText("Look back at")).toBeInTheDocument();
    expect(screen.getByText(/Whole table/)).toBeInTheDocument();
    expect(screen.getAllByText(/Just me/).length).toBeGreaterThan(0);
  });

  it("leaves the player's journal layout alone (no feed, note box on top)", async () => {
    render(<TableJournal tableId="t1" userId="me" isDm={false} sessionNumber={1} campaignNumber={1} />);
    await screen.findByText("Recap: you reached Phandalin.");
    expect(document.querySelector(".table-journal--feed")).toBeNull();
    expect(screen.queryByRole("button", { name: "Session options" })).not.toBeInTheDocument();
  });
});

describe("TableJournal reactions", () => {
  const SHARED = [
    { ...NOTES[0] },
    {
      id: "n3",
      table_id: "t1",
      author_id: "me",
      author_name: "Billie",
      session_number: 1,
      body: "I got a snake sword!",
      visibility: "table",
      created_at: "2026-10-13T02:00:00Z",
      updated_at: "2026-10-13T02:00:00Z",
    },
    NOTES[1],
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    installFakeStorage();
    listJournal.mockResolvedValue(SHARED);
    listReactions.mockResolvedValue([
      { entry_id: "n1", user_id: "ash", reactor_name: "Ash", emoji: "❤️", created_at: "2026-10-13T03:00:00Z" },
      { entry_id: "n3", user_id: "dm", reactor_name: "DM", emoji: "😂", created_at: "2026-10-13T03:00:00Z" },
    ]);
  });

  it("shows who reacted, and lets you react to someone else's note", async () => {
    renderJournal();
    const dmNote = (await screen.findByText("Recap: you reached Phandalin.")).closest("li");

    expect(await within(dmNote).findByRole("button", { name: /Love: 1, from Ash/ })).toBeInTheDocument();
    await userEvent.click(within(dmNote).getByRole("button", { name: "React" }));
    await userEvent.click(within(dmNote).getByRole("button", { name: "Like" }));

    expect(addReaction).toHaveBeenCalledWith("t1", "n1", "👍");
    expect(within(dmNote).getByRole("button", { name: /Like: 1, from You/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("lists the session's most-loved notes (two or more reactions) to jump back to", async () => {
    listReactions.mockResolvedValue([
      { entry_id: "n3", user_id: "dm", reactor_name: "DM", emoji: "😂", created_at: "2026-10-13T03:00:00Z" },
      { entry_id: "n3", user_id: "ash", reactor_name: "Ash", emoji: "😂", created_at: "2026-10-13T03:01:00Z" },
      { entry_id: "n1", user_id: "ash", reactor_name: "Ash", emoji: "❤️", created_at: "2026-10-13T03:00:00Z" },
    ]);
    renderJournal();
    const loved = await screen.findByText("♥ Most-loved this session");
    await userEvent.click(loved);
    const list = loved.closest("details");
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(within(list).getByRole("listitem")).toHaveTextContent("Billie: I got a snake sword! 😂2");
  });

  it("taps your own reaction again to take it back", async () => {
    listReactions.mockResolvedValue([
      { entry_id: "n1", user_id: "me", reactor_name: "Billie", emoji: "🎲", created_at: "2026-10-13T03:00:00Z" },
    ]);
    renderJournal();
    const dmNote = (await screen.findByText("Recap: you reached Phandalin.")).closest("li");

    await userEvent.click(await within(dmNote).findByRole("button", { name: /Great roll: 1, from You/ }));

    expect(removeReaction).toHaveBeenCalledWith("n1", "🎲", "me");
    expect(within(dmNote).queryByRole("button", { name: /Great roll/ })).not.toBeInTheDocument();
  });

  it("shows reactions on your own note, but you can't react to it", async () => {
    renderJournal();
    const myNote = (await screen.findByText("I got a snake sword!")).closest("li");

    expect(await within(myNote).findByLabelText(/Funny: 1, from DM/)).toBeInTheDocument();
    expect(within(myNote).queryByRole("button", { name: "React" })).not.toBeInTheDocument();
  });

  it("never offers reactions on a private note", async () => {
    renderJournal();
    const privateNote = (await screen.findByText("The innkeeper is hiding something.")).closest("li");
    await within(screen.getByText("Recap: you reached Phandalin.").closest("li")).findByRole("button", { name: "React" });
    expect(within(privateNote).queryByRole("button", { name: "React" })).not.toBeInTheDocument();
  });

  it("hides reactions if they can't load yet (before the database update)", async () => {
    listReactions.mockRejectedValue(new Error("no reactions table yet"));
    renderJournal();
    const dmNote = (await screen.findByText("Recap: you reached Phandalin.")).closest("li");
    await waitFor(() => expect(listReactions).toHaveBeenCalled());
    expect(within(dmNote).queryByRole("button", { name: "React" })).not.toBeInTheDocument();
  });

  it("puts a reaction back the way it was if saving fails", async () => {
    addReaction.mockRejectedValueOnce(new Error("offline"));
    renderJournal();
    const dmNote = (await screen.findByText("Recap: you reached Phandalin.")).closest("li");

    await userEvent.click(await within(dmNote).findByRole("button", { name: "React" }));
    await userEvent.click(within(dmNote).getByRole("button", { name: "Wow" }));

    expect(await screen.findByText(/Couldn't save that reaction/)).toBeInTheDocument();
    await waitFor(() => expect(within(dmNote).queryByRole("button", { name: /Wow: 1/ })).not.toBeInTheDocument());
  });
});

describe("TableJournal session box", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installFakeStorage();
    listJournal.mockResolvedValue(NOTES);
  });

  it("remembers the session you typed after a reload, until the DM starts a new one", async () => {
    const first = renderJournal({ sessionNumber: 1 });
    const box = await screen.findByLabelText("Session");
    await userEvent.type(box, "2");
    first.unmount();

    // Same table session: the 2 is still there (switching tabs, a reload).
    const second = renderJournal({ sessionNumber: 1 });
    expect(await screen.findByLabelText("Session")).toHaveValue(2);
    second.unmount();

    // The DM started session 2: the box is empty again.
    renderJournal({ sessionNumber: 2 });
    expect(await screen.findByLabelText("Session")).toHaveValue(null);
  });
});

