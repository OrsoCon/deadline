import React, { useMemo, useRef, useState } from "react";

const TASK_LINE = /^\s*-\s+\S.*$/;

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export default function NotesPane({ notesText, onChange, taskLineInfo }) {
  const textareaRef = useRef(null);
  const backdropRef = useRef(null);
  const [status, setStatus] = useState("");

  const highlightedHtml = useMemo(() => {
    const lines = notesText.split("\n");
    return (
      lines
        .map((line, index) => {
          const escaped = escapeHtml(line) || " ";
          const info = taskLineInfo.get(index);
          if (info) {
            return `<mark class="${info.completed ? "task-done" : "task-hit"}">${escaped}</mark>`;
          }
          if (TASK_LINE.test(line)) {
            return `<mark class="task-pending">${escaped}</mark>`;
          }
          return escaped;
        })
        .join("\n") + "\n"
    );
  }, [notesText, taskLineInfo]);

  const syncScroll = () => {
    if (!textareaRef.current || !backdropRef.current) return;
    backdropRef.current.scrollTop = textareaRef.current.scrollTop;
    backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
  };

  const flashStatus = (message) => {
    setStatus(message);
    setTimeout(() => setStatus(""), 4000);
  };

  const handleBackup = async () => {
    if (!window.deadline) return;
    const result = await window.deadline.saveBackup(notesText);
    if (result.ok) flashStatus(`Saved to ${result.path}`);
  };

  const handleRestore = async () => {
    if (!window.deadline) return;
    const result = await window.deadline.loadBackup();
    if (!result.ok) return;
    if (!window.confirm("Replace your current notes with this backup? This can't be undone.")) return;
    onChange(result.content);
    flashStatus("Notes restored from backup");
  };

  return (
    <div className="notes-pane">
      <div className="pane-header notes-header">
        <div className="notes-title">
          <h2>Notes</h2>
          <p className="hint">
            Write a line like <code>- Finish essay July 15</code> to add it to the calendar. Check it
            off with <code>- [x]</code>, or tag it with <code>- [CS101] ...</code>.
          </p>
        </div>
        <div className="notes-actions">
          <button onClick={handleBackup}>Backup…</button>
          <button onClick={handleRestore}>Restore…</button>
        </div>
      </div>
      {status && <div className="notes-status">{status}</div>}
      <div className="notes-editor">
        <div
          ref={backdropRef}
          className="notes-backdrop"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
        <textarea
          ref={textareaRef}
          className="notes-textarea"
          value={notesText}
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          spellCheck={false}
          placeholder={
            "Start typing your notes...\n\n- Finish essay July 15\n- Lab report due next Friday\n- [ ] [CS101] Read the assigned chapter July 8"
          }
        />
      </div>
    </div>
  );
}
