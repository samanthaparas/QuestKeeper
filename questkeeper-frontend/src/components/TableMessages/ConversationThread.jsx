import { useCallback, useEffect, useRef, useState } from "react";
import {
  addMessageReaction,
  getMessageImageUrl,
  listMessageReactions,
  listMessages,
  markConversationRead,
  removeMessageReaction,
  sendMessage,
  subscribeToMessageReactions,
  uploadMessageImage,
  validateAttachment,
} from "../../utils/messageStore";
import { ATTACHMENT_ACCEPT, isPdfPath, pdfName } from "../../utils/attachments";
import JournalReactions from "../TableJournal/JournalReactions";
import { summarizeReactions, toggleReaction } from "../../utils/journalReactions";
import { messageTime, personName, readReceipt, whoCanSee } from "./messageLabels";
import ImageLightbox from "../ImageLightbox/ImageLightbox";
import StatusNote from "../StatusNote/StatusNote";
import { shrinkImage } from "../../utils/portraits";

// How often to look again while your latest message hasn't been seen by
// everyone yet, so "Seen by" catches up soon after they open it.
const RECEIPT_CHECK_MS = 10000;

// One conversation: its messages (yours on the right), who can see it, and
// a box to write in, with an optional picture or PDF (a map, a handout).
// Other people's messages can be reacted to, like journal notes.
//
// version: goes up when any new message arrives at the table, so this
// fetches again. onRead: called after marking it read (to clear the badge).
function ConversationThread({ conversationId, conversation, people, myId, version, onRead }) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  // The conversation itself couldn't load (shown in the message list, with a retry).
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [isSending, setIsSending] = useState(false);
  // A picture being dragged over the box (it lights up to say "drop here").
  const [isDragging, setIsDragging] = useState(false);
  // A preview of the attached picture, shown before sending.
  const [preview, setPreview] = useState(null);
  // Messages that were unread when it opened get a small "unsealing" flourish.
  const [unreadWhenOpened] = useState(() => conversation?.unread ?? 0);
  const listRef = useRef(null);
  const fileRef = useRef(null);
  // Which messages were here when it opened, so ones that arrive while it's
  // open (from someone else) can be marked "New".
  const knownIds = useRef(null);
  const [arrivedIds, setArrivedIds] = useState(() => new Set());
  // Where the messages that were unread when it opened start (fixed at the first load).
  const [firstNew, setFirstNew] = useState(Infinity);

  useEffect(() => {
    let ignore = false;
    listMessages(conversationId)
      .then((found) => {
        if (ignore) return;
        setMessages(found);
        setLoadError(false);
        setIsLoading(false);
        if (!knownIds.current) setFirstNew(found.length - unreadWhenOpened);
        if (knownIds.current) {
          const fresh = found.filter((message) => !knownIds.current.has(message.id) && message.sender_id !== myId);
          if (fresh.length > 0) setArrivedIds((previous) => new Set([...previous, ...fresh.map((message) => message.id)]));
        }
        knownIds.current = new Set(found.map((message) => message.id));
        markConversationRead(conversationId).then(onRead).catch(() => {});
      })
      .catch(() => {
        if (ignore) return;
        setLoadError(true);
        setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
    // onRead only refreshes the list; a new one shouldn't refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, version, attempt]);

  // Open on the newest message, and keep it in view. Pictures finish loading
  // after the first jump and push everything down, so until the reader
  // scrolls up to look at older ones, any growth pins the list to the bottom
  // again.
  const threadRef = useRef(null);
  const atBottom = useRef(true);
  const lastTop = useRef(0);
  function scrollToEnd() {
    const thread = threadRef.current;
    if (!thread) return;
    thread.scrollTop = thread.scrollHeight;
    lastTop.current = thread.scrollTop;
  }
  function stayAtEnd() {
    if (atBottom.current) scrollToEnd();
  }
  useEffect(() => {
    atBottom.current = true;
    scrollToEnd();
  }, [messages.length]);
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => {
      if (atBottom.current) scrollToEnd();
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);
  // Only moving up counts as leaving the bottom. A scroll notice can arrive
  // after a picture has already made the list taller, which leaves it far
  // from the bottom without anyone having scrolled.
  function noteScroll() {
    const thread = threadRef.current;
    if (!thread) return;
    if (thread.scrollHeight - thread.scrollTop - thread.clientHeight < 40) atBottom.current = true;
    else if (thread.scrollTop < lastTop.current) atBottom.current = false;
    lastTop.current = thread.scrollTop;
  }

  // Reactions on these messages; null until loaded, or if the reactions
  // migration hasn't been run yet (then reactions simply don't show). They're
  // kept with the message's id as entry_id, the shape journal reactions use.
  const [reactions, setReactions] = useState(null);
  const loadReactions = useCallback(() => {
    return Promise.resolve()
      .then(() => listMessageReactions(conversationId))
      .then((found) =>
        setReactions(Array.isArray(found) ? found.map((item) => ({ ...item, entry_id: item.message_id })) : null),
      )
      .catch(() => setReactions(null));
  }, [conversationId]);
  useEffect(() => {
    loadReactions();
  }, [loadReactions, version]);
  useEffect(() => {
    // If live updates can't start, a new message still refreshes them.
    try {
      return subscribeToMessageReactions(conversationId, loadReactions);
    } catch {
      return undefined;
    }
  }, [conversationId, loadReactions]);

  // Add or take back one of your reactions: shown at once, then saved.
  async function toggleMyReaction(message, emoji) {
    const had = (reactions ?? []).some(
      (item) => item.entry_id === message.id && item.emoji === emoji && item.user_id === myId,
    );
    setReactions((current) => toggleReaction(current, { entryId: message.id, emoji, userId: myId }));
    try {
      if (had) await removeMessageReaction(message.id, emoji, myId);
      else await addMessageReaction(message, emoji, conversation?.tableId);
    } catch {
      setError("Couldn't save that reaction. Try again in a moment.");
      loadReactions();
    }
  }
  const namedReactions = (reactions ?? []).map((item) => ({
    ...item,
    reactor_name: personName(people, item.user_id, myId),
  }));

  // The attached picture's preview link is let go when it's replaced.
  useEffect(() => {
    if (!preview) return undefined;
    return () => URL.revokeObjectURL?.(preview);
  }, [preview]);

  // Attaches a picture or PDF (or clears it); a picture gets a preview.
  function setAttached(next) {
    setFile(next);
    setPreview(
      next?.type?.startsWith("image/") && typeof URL.createObjectURL === "function" ? URL.createObjectURL(next) : null,
    );
  }

  // Your newest message and who has seen it. While someone hasn't, check
  // again every few seconds (the list refreshes on its own every 30).
  const myLatest = [...messages].reverse().find((message) => message.sender_id === myId) ?? null;
  const receipt = myLatest ? readReceipt(conversation, myLatest, people, myId) : null;
  const waitingToBeSeen = Boolean(receipt && !receipt.seenAll);
  useEffect(() => {
    if (!waitingToBeSeen || typeof onRead !== "function") return undefined;
    const timer = setInterval(onRead, RECEIPT_CHECK_MS);
    return () => clearInterval(timer);
  }, [waitingToBeSeen, onRead]);

  // Attaches a file from the picker, a paste or a drop: big pictures are
  // shrunk first, then checked.
  async function attachFile(chosen) {
    if (!chosen) return;
    setError("");
    const ready = await shrinkImage(chosen);
    const problem = validateAttachment(ready);
    setError(problem ?? "");
    setAttached(problem ? null : ready);
  }

  function chooseFile(event) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    attachFile(chosen);
  }

  // Cmd/Ctrl+V of a screenshot attaches it. Text pastes as usual.
  function handlePaste(event) {
    const item = [...(event.clipboardData?.items ?? [])].find(
      (entry) => entry.kind === "file" && entry.type.startsWith("image/"),
    );
    if (!item) return;
    if (!event.clipboardData.getData("text")) event.preventDefault();
    attachFile(item.getAsFile());
  }

  function handleDragOver(event) {
    if (![...(event.dataTransfer?.types ?? [])].includes("Files")) return;
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDrop(event) {
    const dropped = [...(event.dataTransfer?.files ?? [])].find(
      (entry) => entry.type.startsWith("image/") || entry.type === "application/pdf",
    );
    setIsDragging(false);
    if (!dropped) return;
    event.preventDefault();
    attachFile(dropped);
  }

  async function handleSend(event) {
    event?.preventDefault();
    if (!text.trim() && !file) return;
    setIsSending(true);
    setError("");
    try {
      const imagePath = file ? await uploadMessageImage(conversationId, file) : null;
      await sendMessage(conversationId, { body: text, imagePath });
      setText("");
      setAttached(null);
      setMessages(await listMessages(conversationId));
    } catch (sendError) {
      setError(sendError.message ?? "Couldn't send that. Try again.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="table-messages__thread" ref={threadRef} onScroll={noteScroll} onLoadCapture={stayAtEnd}>
      {conversation && <p className="table-messages__privacy">{whoCanSee(conversation, people, myId)}</p>}

      <ol className="table-messages__messages" aria-label="Messages" ref={listRef} tabIndex={-1}>
        {isLoading && (
          <StatusNote as="li" variant="loading">
            Loading...
          </StatusNote>
        )}
        {loadError && (
          <StatusNote
            as="li"
            variant="error"
            onRetry={() => {
              setLoadError(false);
              setIsLoading(true);
              setAttempt((count) => count + 1);
              // The button goes away while it tries again; keep focus on the list.
              listRef.current?.focus();
            }}
          >
            Couldn't load this conversation.
          </StatusNote>
        )}
        {!isLoading && !loadError && messages.length === 0 && (
          <StatusNote as="li">Nothing here yet. Say hello, or share a map.</StatusNote>
        )}
        {messages.map((message, index) => {
          const mine = message.sender_id === myId;
          const isNew = !mine && (index >= firstNew || arrivedIds.has(message.id));
          return (
            <li
              key={message.id}
              className={`table-messages__message${mine ? " table-messages__message--mine" : ""}${
                isNew ? " table-messages__message--new" : ""
              }`}
            >
              <span className="table-messages__meta">
                {personName(people, message.sender_id, myId)} · {messageTime(message.created_at)}
                {isNew && <span className="table-messages__new-chip"> · New</span>}
              </span>
              {message.image_path &&
                (isPdfPath(message.image_path) ? (
                  <MessagePdf path={message.image_path} />
                ) : (
                  <MessageImage path={message.image_path} />
                ))}
              {message.body && <p className="table-messages__text">{message.body}</p>}
              {reactions && (
                <JournalReactions
                  summary={summarizeReactions(namedReactions, message.id, myId)}
                  canReact={!mine}
                  onToggle={(emoji) => toggleMyReaction(message, emoji)}
                />
              )}
              {/* Under your newest message: who has seen it. */}
              {mine && message.id === myLatest?.id && receipt && (
                <span className="table-messages__receipt">{receipt.text}</span>
              )}
            </li>
          );
        })}
      </ol>

      <form
        className={`table-messages__composer${isDragging ? " table-messages__composer--dragging" : ""}`}
        onSubmit={handleSend}
        // On a short window (zoomed in) the browser only reveals the typing cursor, leaving
        // the rest of the box or its buttons cut off: bring whatever gets focus fully into view.
        onFocus={(event) => event.target.scrollIntoView?.({ block: "nearest" })}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {error && (
          <p className="table-messages__error" role="alert">
            {error}
          </p>
        )}
        {file && (
          <p className="table-messages__attached">
            {preview && <img className="table-messages__attached-preview" src={preview} alt="" />}
            {file.type === "application/pdf" ? "PDF" : "Picture"}: {file.name} (
            {(file.size / (1024 * 1024)).toFixed(1)} MB){" "}
            <button type="button" className="table-messages__link" onClick={() => setAttached(null)}>
              Remove
            </button>
          </p>
        )}
        <textarea
          className="table-messages__input"
          aria-label="Your message"
          placeholder="Write a secret message... (paste or drop a screenshot to add it)"
          rows={2}
          maxLength={2000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onPaste={handlePaste}
          // Enter sends; Shift+Enter starts a new line.
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) handleSend(event);
          }}
        />
        <div className="table-messages__actions">
          <input
            ref={fileRef}
            type="file"
            accept={ATTACHMENT_ACCEPT}
            className="table-messages__file"
            aria-label="Add a picture or PDF"
            onChange={chooseFile}
          />
          <button type="button" className="table-messages__secondary" onClick={() => fileRef.current?.click()}>
            Add a picture or PDF
          </button>
          <button
            type="submit"
            className="table-messages__primary"
            disabled={isSending || (!text.trim() && !file)}
          >
            {isSending ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}

// A PDF from a message: its name, opening in a new tab through a private,
// short-lived link.
function MessagePdf({ path }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let ignore = false;
    getMessageImageUrl(path)
      .then((found) => !ignore && setUrl(found))
      .catch(() => !ignore && setFailed(true));
    return () => {
      ignore = true;
    };
  }, [path]);

  if (failed) return <p className="table-messages__empty">Couldn't load this PDF.</p>;
  if (!url) return <p className="table-messages__empty">Loading PDF...</p>;
  return (
    <a className="table-messages__pdf" href={url} target="_blank" rel="noreferrer">
      📄 {pdfName(path)}
    </a>
  );
}

// A picture from a message, fetched through a private, short-lived link.
// Tapping it opens the full size in a new tab.
function MessageImage({ path }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let ignore = false;
    getMessageImageUrl(path)
      .then((found) => !ignore && setUrl(found))
      .catch(() => !ignore && setFailed(true));
    return () => {
      ignore = true;
    };
  }, [path]);

  if (failed) return <p className="table-messages__empty">Couldn't load this picture.</p>;
  if (!url) return <p className="table-messages__empty">Loading picture...</p>;
  return (
    <ImageLightbox className="table-messages__image" src={url} alt="Shared picture" />
  );
}

export default ConversationThread;
