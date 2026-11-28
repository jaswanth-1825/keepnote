export default function NoteCard({ note, view, onOpen, onUpdate, onDelete }) {
  const overdue = note.reminder_at && new Date(note.reminder_at) < new Date();
  const toggleItem = (i) =>
    onUpdate(note.id, { items: note.items.map((it, idx) => (idx === i ? { ...it, done: !it.done } : it)) });
  const inBin = view === "trash";

  return (
    <article className={`card c-${note.color}`}>
      {!inBin && (
        <button className={`icon pin-btn ${note.pinned ? "on" : ""}`} title={note.pinned ? "Unpin note" : "Pin note"} onClick={() => onUpdate(note.id, { pinned: !note.pinned })}>📌</button>
      )}
      <div className="card-body" onClick={() => !inBin && onOpen(note)}>
        {note.title && <h3>{note.title}</h3>}
        {note.type === "text" ? (
          note.content && <p>{note.content}</p>
        ) : (
          <ul className="items" onClick={(e) => e.stopPropagation()}>
            {note.items.map((it, i) => (
              <li key={i} className={it.done ? "done" : ""}>
                <input type="checkbox" checked={it.done} onChange={() => toggleItem(i)} disabled={inBin} />
                <span>{it.text}</span>
              </li>
            ))}
          </ul>
        )}
        {(note.labels.length > 0 || note.reminder_at) && (
          <div className="chips">
            {note.reminder_at && (
              <span className={`chip ${overdue ? "overdue" : ""}`}>⏰ {new Date(note.reminder_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span>
            )}
            {note.labels.map((l) => <span key={l} className="chip">{l}</span>)}
          </div>
        )}
      </div>

      <div className="card-actions">
        {inBin ? (
          <>
            <button className="link" onClick={() => onUpdate(note.id, { trashed: false })}>Restore</button>
            <button className="link danger" onClick={() => onDelete(note.id)}>Delete forever</button>
          </>
        ) : (
          <>
            <button className="icon" title={note.archived ? "Unarchive" : "Archive"} onClick={() => onUpdate(note.id, { archived: !note.archived })}>🗄️</button>
            <button className="icon" title="Delete" onClick={() => onUpdate(note.id, { trashed: true, pinned: false })}>🗑️</button>
          </>
        )}
      </div>
    </article>
  );
}
