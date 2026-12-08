// The DM's notebook (see 20261208_dm_notes_and_item_gifts.sql) and "everything I've written"
// at a table. The database only lets a table's DM touch its notes.
import { supabase } from "./supabaseClient";

export const NOTE_TITLE_MAX = 120;
export const NOTE_BODY_MAX = 20000;

// How a DM files a note. The keys match the check in the database.
export const NOTE_CATEGORIES = [
  { key: "npcs", label: "NPCs" },
  { key: "places", label: "Places" },
  { key: "plot", label: "Plot threads" },
  { key: "prep", label: "Session prep" },
  { key: "loot", label: "Loot" },
  { key: "other", label: "Other" },
];

// Supabase hands back at most this many rows at a time.
const PAGE = 1000;

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

// Every row of a query, page by page, so a long campaign isn't cut short.
// build() makes a fresh query each time.
async function everyRow(build) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const page = unwrap(await build().range(from, from + PAGE - 1)) ?? [];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

export function listDmNotes(tableId) {
  return everyRow(() =>
    supabase.from("dm_notes").select("*").eq("table_id", tableId).order("updated_at", { ascending: false }).order("id"),
  );
}

// Adds a note, or saves over the one with this id.
export async function saveDmNote(tableId, { id = null, category, title, body }) {
  const values = { category, title: title.trim(), body: body.trim() };
  if (id) {
    unwrap(await supabase.from("dm_notes").update({ ...values, updated_at: new Date().toISOString() }).eq("id", id));
  } else {
    unwrap(await supabase.from("dm_notes").insert({ ...values, table_id: tableId }));
  }
}

// Pinning doesn't count as editing, so the note keeps its date.
export async function setDmNotePinned(id, pinned) {
  unwrap(await supabase.from("dm_notes").update({ pinned }).eq("id", id));
}

export async function deleteDmNote(id) {
  unwrap(await supabase.from("dm_notes").delete().eq("id", id));
}

// What this person has written at this table outside the notebook: journal
// notes (every campaign, shared and private), recaps they saved last, handouts
// and the messages they sent. Each source is read on its own, so one that
// fails is reported by name and the rest still show.
export async function listMyWriting(tableId, userId) {
  const rows = (table, who) => () => {
    let query = supabase.from(table).select("*").eq("table_id", tableId);
    if (who) query = query.eq(who, userId);
    // A steady order, so paging never skips or repeats a row.
    return query.order(table === "table_recaps" ? "session_number" : "id");
  };
  const sources = [
    ["journal", "journal notes", rows("table_journal_entries", "author_id")],
    ["recaps", "recaps", rows("table_recaps", "updated_by")],
    ["handouts", "handouts", rows("table_handouts", null)],
    ["messages", "messages", rows("table_messages", "sender_id")],
  ];

  const writing = { failed: [] };
  await Promise.all(
    sources.map(async ([key, name, build]) => {
      try {
        writing[key] = await everyRow(build);
      } catch {
        writing[key] = [];
        writing.failed.push(name);
      }
    }),
  );
  return writing;
}
