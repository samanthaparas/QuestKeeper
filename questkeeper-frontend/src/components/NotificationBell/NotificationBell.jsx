import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { listReactionNotices, subscribeToReactions } from "../../utils/notificationStore";
import "./NotificationBell.css";

// A backup check in case live updates drop (a phone waking from sleep).
const POLL_MS = 60000;

// When this person last opened the bell, on this device, so only newer
// reactions count as new.
const seenKey = (userId) => `qk-notices-seen-${userId}`;

function readSeen(userId) {
  try {
    return window.localStorage.getItem(seenKey(userId)) ?? "";
  } catch {
    return "";
  }
}

function writeSeen(userId, value) {
  try {
    window.localStorage.setItem(seenKey(userId), value);
  } catch {
    // Not remembered; the count just comes back next visit.
  }
}

// "We found the map under the..." so you know which one was liked.
function snippet(text) {
  const line = String(text ?? "").replace(/\s+/g, " ").trim();
  return line.length > 60 ? `${line.slice(0, 57)}…` : line;
}

// The bell in the header: who reacted to your journal notes and messages.
// It only appears once there's something to show.
function NotificationBell({ userId }) {
  const [notices, setNotices] = useState([]);
  const [seen, setSeen] = useState(() => readSeen(userId));
  // What was new when the list was opened stays marked while it's open.
  const [openedAt, setOpenedAt] = useState(null);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const isOpen = openedAt !== null;

  const reload = useCallback(() => {
    return Promise.resolve()
      .then(() => listReactionNotices(userId))
      .then((found) => setNotices(Array.isArray(found) ? found : []))
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    reload();
    const timer = setInterval(reload, POLL_MS);
    let stopListening = () => {};
    try {
      stopListening = subscribeToReactions(userId, reload);
    } catch {
      // Polling only.
    }
    return () => {
      clearInterval(timer);
      stopListening();
    };
  }, [userId, reload]);

  // Escape or a tap outside closes the list.
  useEffect(() => {
    if (!isOpen) return undefined;
    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      setOpenedAt(null);
      buttonRef.current?.focus();
    }
    function onPointerDown(event) {
      if (!wrapRef.current?.contains(event.target)) setOpenedAt(null);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  if (notices.length === 0) return null;

  const newest = notices[0].createdAt;
  const unread = notices.filter((notice) => notice.createdAt > seen).length;

  function toggle() {
    if (isOpen) {
      setOpenedAt(null);
      return;
    }
    setOpenedAt(seen);
    setSeen(newest);
    writeSeen(userId, newest);
  }

  return (
    <div className="notice-bell" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`notice-bell__button${!isOpen && unread > 0 ? " notice-bell__button--new" : ""}`}
        aria-expanded={isOpen}
        aria-label={!isOpen && unread > 0 ? `Reactions, ${unread} new` : "Reactions"}
        title="Reactions to your notes and messages"
        onClick={toggle}
      >
        <span aria-hidden="true">🔔</span>
        {!isOpen && unread > 0 && (
          <span className="notice-bell__badge" aria-hidden="true">
            {unread}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notice-bell__panel" role="region" aria-label="Reactions to you">
          <ul className="notice-bell__list">
            {notices.map((notice) => {
              const isNew = notice.createdAt > openedAt;
              const what = notice.kind === "note" ? "your note" : "your message";
              const words = (
                <>
                  <strong>{notice.who}</strong> reacted {notice.emoji} to {what}
                  {notice.text && <span className="notice-bell__snippet">“{snippet(notice.text)}”</span>}
                  {isNew && <span className="notice-bell__new">New</span>}
                </>
              );
              return (
                <li key={notice.key} className="notice-bell__item">
                  {notice.kind === "note" ? (
                    <Link to={`/games/${notice.tableId}`} onClick={() => setOpenedAt(null)}>
                      {words}
                    </Link>
                  ) : (
                    <span>{words}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
