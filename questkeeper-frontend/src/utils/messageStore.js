import { supabase } from "./supabaseClient";
import { IMAGE_TYPES } from "./attachments";

// Secret messages at a table. Supabase's row-level security decides who can
// read what (see supabase/migrations/20261012_table_messages.sql): only the
// people in a conversation ever receive its messages or pictures.

const BUCKET = "table-message-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// PDFs can be bigger than pictures (see 20261207_message_reactions_and_pdfs.sql).
export const MAX_PDF_BYTES = 20 * 1024 * 1024;
// How long a picture's private link works before it's fetched again.
const SIGNED_URL_SECONDS = 60 * 60;

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

// Everyone who can be messaged at a table: the DM, and each seated player
// by their character's name. [{ userId, name, isDm }]
export async function listTablePeople(tableId) {
  const [table, players] = await Promise.all([
    supabase.from("game_tables").select("dm_id").eq("id", tableId).single().then(unwrap),
    supabase
      .from("combatants")
      .select("user_id, name")
      .eq("table_id", tableId)
      .eq("kind", "player")
      .then(unwrap),
  ]);
  return [
    { userId: table.dm_id, name: "DM", isDm: true },
    ...players.map((player) => ({ userId: player.user_id, name: player.name, isDm: false })),
  ];
}

// Every table I run or sit at: [{ id, name }], newest first.
export async function listMyTables() {
  return unwrap(
    await supabase.from("game_tables").select("id, name").order("created_at", { ascending: false }),
  );
}

// The conversations I can read (at one table, or at all of them), newest
// first, with their table, who's in each, the latest message, and how many I
// haven't read.
export async function listConversations(tableId, myId) {
  let conversationQuery = supabase
    .from("table_conversations")
    .select("id, table_id, everyone, created_by, last_message_at, table_conversation_members(user_id, last_read_at)")
    .order("last_message_at", { ascending: false });
  if (tableId) conversationQuery = conversationQuery.eq("table_id", tableId);
  const conversations = unwrap(await conversationQuery);
  if (conversations.length === 0) return [];

  let messageQuery = supabase
    .from("table_messages")
    .select("id, conversation_id, sender_id, body, image_path, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (tableId) messageQuery = messageQuery.eq("table_id", tableId);
  const messages = unwrap(await messageQuery);

  return conversations.map((conversation) => {
    const members = conversation.table_conversation_members ?? [];
    const lastRead = members.find((member) => member.user_id === myId)?.last_read_at ?? "1970-01-01";
    const own = messages.filter((message) => message.conversation_id === conversation.id);
    return {
      id: conversation.id,
      tableId: conversation.table_id,
      everyone: conversation.everyone,
      memberIds: members.map((member) => member.user_id),
      // When each member last read it, for "Seen by" under your messages.
      members: members.map((member) => ({ userId: member.user_id, lastReadAt: member.last_read_at })),
      lastMessage: own[0] ?? null,
      unread: own.filter((message) => message.sender_id !== myId && message.created_at > lastRead).length,
    };
  });
}

// The latest 300, oldest first for reading top to bottom. (Asked for newest
// first, so a very long conversation loses its oldest messages, not its newest.)
export async function listMessages(conversationId) {
  const newestFirst = unwrap(
    await supabase
      .from("table_messages")
      .select("id, conversation_id, sender_id, body, image_path, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(300),
  );
  return newestFirst.reverse();
}

// The conversation with the whole table, or with exactly these people (I'm
// always in it). Returns its id; the same group always gets the same one.
export async function startConversation(tableId, { everyone = false, userIds = [] }) {
  return unwrap(
    await supabase.rpc("start_conversation", {
      p_table_id: tableId,
      p_user_ids: everyone ? null : userIds,
      p_everyone: everyone,
    }),
  );
}

export async function sendMessage(conversationId, { body = "", imagePath = null }) {
  return unwrap(
    await supabase.rpc("send_table_message", {
      p_conversation_id: conversationId,
      p_body: body,
      p_image_path: imagePath,
    }),
  );
}

export async function markConversationRead(conversationId) {
  unwrap(await supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId }));
}

// A picture or a PDF, within its size limit; returns what's wrong, or null.
export function validateAttachment(file) {
  if (file.type === "application/pdf") {
    return file.size > MAX_PDF_BYTES ? "That PDF is over 20 MB. Try a smaller one." : null;
  }
  if (!IMAGE_TYPES.includes(file.type)) return "Files can be PNG, JPG, WebP, GIF or PDF.";
  if (file.size > MAX_IMAGE_BYTES) return "That picture is still over 5 MB after shrinking it. Try a smaller one.";
  return null;
}

// Stores a picture or PDF privately for one conversation; returns its path.
// A PDF keeps a tidied version of its name, so people know what they're opening.
export async function uploadMessageImage(conversationId, file) {
  const extension = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  let name = "";
  if (file.type === "application/pdf") {
    const tidy = file.name.replace(/\.pdf$/i, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
    if (tidy) name = `-${tidy}`;
  }
  const path = `${conversationId}/${crypto.randomUUID()}${name}.${extension}`;
  unwrap(await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type }));
  return path;
}

// A short-lived private link to a picture (only conversation members get one).
export async function getMessageImageUrl(path) {
  const data = unwrap(await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS));
  return data.signedUrl;
}

// --- Reactions (see 20261207_message_reactions_and_pdfs.sql) ----------------

// Every reaction in one conversation. Throws if the migration hasn't been run
// yet, so the thread can simply leave reactions out.
export async function listMessageReactions(conversationId) {
  return unwrap(await supabase.from("message_reactions").select("*").eq("conversation_id", conversationId));
}

// The database fills in who reacted and checks they're in the conversation.
export async function addMessageReaction(message, emoji, tableId) {
  unwrap(
    await supabase
      .from("message_reactions")
      .insert({ message_id: message.id, conversation_id: message.conversation_id, table_id: tableId, emoji }),
  );
}

export async function removeMessageReaction(messageId, emoji, userId) {
  unwrap(
    await supabase
      .from("message_reactions")
      .delete()
      .eq("message_id", messageId)
      .eq("emoji", emoji)
      .eq("user_id", userId),
  );
}

export function subscribeToMessageReactions(conversationId, onChange) {
  const channel = supabase
    .channel(`message-reactions-${conversationId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "message_reactions", filter: `conversation_id=eq.${conversationId}` },
      onChange,
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// Calls onMessage for each new message I'm allowed to read (row-level
// security decides which ones reach me), at every table I'm at.
// Returns a function that stops listening.
export function subscribeToMessages(onMessage) {
  const channel = supabase
    .channel("my-messages")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "table_messages" },
      (payload) => onMessage(payload.new),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
