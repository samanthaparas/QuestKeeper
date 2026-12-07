import { supabase } from "./supabaseClient";
import { listTablePeople } from "./messageStore";

// Reactions other people gave to things you wrote: your shared journal notes
// and your messages. Row-level security already limits what comes back to
// tables and conversations you're in.

const LIMIT = 30;

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

async function journalNotices(userId) {
  const rows = unwrap(
    await supabase
      .from("journal_reactions")
      .select("entry_id, table_id, user_id, reactor_name, emoji, created_at, table_journal_entries!inner(author_id, body)")
      .eq("table_journal_entries.author_id", userId)
      .neq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
  );
  return rows.map((row) => ({
    key: `note:${row.entry_id}:${row.user_id}:${row.emoji}`,
    kind: "note",
    who: row.reactor_name || "Someone",
    emoji: row.emoji,
    text: row.table_journal_entries?.body ?? "",
    tableId: row.table_id,
    createdAt: row.created_at,
  }));
}

async function messageNotices(userId) {
  const rows = unwrap(
    await supabase
      .from("message_reactions")
      .select("message_id, table_id, user_id, emoji, created_at, table_messages!inner(sender_id, body)")
      .eq("table_messages.sender_id", userId)
      .neq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
  );
  // Message reactions don't carry a name, so look up who's at each table.
  const tableIds = [...new Set(rows.map((row) => row.table_id))];
  const people = await Promise.all(tableIds.map((id) => listTablePeople(id).catch(() => [])));
  const nameOf = (tableId, id) =>
    people[tableIds.indexOf(tableId)]?.find((person) => person.userId === id)?.name ?? "Someone";
  return rows.map((row) => ({
    key: `message:${row.message_id}:${row.user_id}:${row.emoji}`,
    kind: "message",
    who: nameOf(row.table_id, row.user_id),
    emoji: row.emoji,
    text: row.table_messages?.body ?? "",
    tableId: row.table_id,
    createdAt: row.created_at,
  }));
}

// Newest first. One half failing (a migration not run yet) still shows the other.
export async function listReactionNotices(userId) {
  const halves = await Promise.all([
    journalNotices(userId).catch(() => []),
    messageNotices(userId).catch(() => []),
  ]);
  return halves
    .flat()
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, LIMIT);
}

// Calls onChange when a reaction is added or taken back anywhere I can see.
export function subscribeToReactions(userId, onChange) {
  const channels = ["journal_reactions", "message_reactions"].map((table) =>
    supabase
      .channel(`my-notices-${table}-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, onChange)
      .subscribe(),
  );
  return () => channels.forEach((channel) => supabase.removeChannel(channel));
}
