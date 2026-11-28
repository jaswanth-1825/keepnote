import { useState } from "react";

export const COLORS = ["default", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"];

const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const editedText = (iso) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? `Edited at ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}`
    : `Edited ${d.toLocaleDateString([], { month: "short", day: "numeric" })}`;
};

// One editor for both "create" (composer) and "edit" (modal).
export default function NoteEditor({ note, startAsList, onSave, onClose, autoFocus, inModal }) {
  const [n, setN] = useState({
    title: note?.title || "",
    content: note?.content || "",
    type: note?.type || (startAsList ? "checklist" : "text"),
    items: note?.items || [],
    color: note?.color || "default",
    pinned: note?.pinned || false,
    archived: note?.archived || false,
    labels: note?.labels || [],
    reminder: toLocalInput(note?.reminder_at),
  });
  const [newItem, setNewItem] = useState("");
  const [labelText, setLabelText] = useState("");
  const [pop, setPop] = useState(null); // "color" | "reminder" | "label" | null
  const set = (k, v) => setN((p) => ({ ...p, [k]: v }));
  const togglePop = (name) => setPop(pop === name ? null : name);

  const finish = (override = {}) => {
    const items = newItem.trim() ? [...n.items, { text: newItem.trim(), done: false }] : n.items;
    const data = { ...n, ...override };
    const empty = !data.title.trim() && !data.content.trim() && items.length === 0;
    if (empty && !note) return onClose();
    onSave({
      title: data.title.trim(),
      content: data.type === "text" ? data.content : "",
      type: data.type,
      items: data.type === "checklist" ? items : [],
      color: data.color,
      pinned: data.pinned,
      archived: data.archived,
      labels: data.labels,
      reminder_at: data.reminder ? new Date(data.reminder).toISOString() : null,
    });
  };

  const addLabels = () => {
    const add = labelText.split(",").map((l) => l.trim().toLowerCase()).filter(Boolean);
    if (add.length) set("labels", [...new Set([...n.labels, ...add])]);
    setLabelText("");
  };

  const setItem = (i, patch) => set("items", n.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const lines = n.content.split("\n").length;

  return (
    <div className={`editor c-${n.color} ${inModal ? "in-modal" : ""}`}>
      <div className="editor-top">
        <input className="title-input" placeholder="Title" value={n.title} onChange={(e) => set("title", e.target.value)} autoFocus={autoFocus} />
        <button type="button" className={`icon ${n.pinned ? "on" : ""}`} title={n.pinned ? "Unpin note" : "Pin note"} onClick={() => set("pinned", !n.pinned)}>📌</button>
      </div>

      {n.type === "text" ? (
        <textarea className="body-input" placeholder="Take a note..." rows={Math.max(inModal ? 8 : 3, lines + 1)} value={n.content} onChange={(e) => set("content", e.target.value)} />
      ) : (
        <div className="checklist">
          {n.items.map((it, i) => (
            <div className="check-row" key={i}>
              <input type="checkbox" checked={it.done} onChange={(e) => setItem(i, { done: e.target.checked })} />
              <input className={it.done ? "done" : ""} value={it.text} onChange={(e) => setItem(i, { text: e.target.value })} />
              <button type="button" className="icon small" title="Delete item" onClick={() => set("items", n.items.filter((_, x) => x !== i))}>✕</button>
            </div>
          ))}
          <div className="check-row">
            <span className="plus">＋</span>
            <input
              placeholder="List item"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && newItem.trim()) {
                  e.preventDefault();
                  set("items", [...n.items, { text: newItem.trim(), done: false }]);
                  setNewItem("");
                }
              }}
            />
          </div>
        </div>
      )}

      {(n.labels.length > 0 || n.reminder) && (
        <div className="chips">
          {n.reminder && (
            <span className="chip">⏰ {new Date(n.reminder).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}<button type="button" onClick={() => set("reminder", "")}>✕</button></span>
          )}
          {n.labels.map((l) => (
            <span key={l} className="chip">{l}<button type="button" onClick={() => set("labels", n.labels.filter((x) => x !== l))}>✕</button></span>
          ))}
        </div>
      )}

      {note && <p className="edited">{editedText(note.updated_at)}</p>}

      {pop && (
        <div className="popover">
          {pop === "color" && (
            <div className="swatches">
              {COLORS.map((c) => (
                <button type="button" key={c} title={c} className={`swatch c-${c} ${n.color === c ? "sel" : ""}`} onClick={() => { set("color", c); setPop(null); }} />
              ))}
            </div>
          )}
          {pop === "reminder" && (
            <div className="pop-row">
              <input type="datetime-local" value={n.reminder} onChange={(e) => set("reminder", e.target.value)} />
              <button type="button" className="link" onClick={() => { set("reminder", ""); setPop(null); }}>Clear</button>
              <button type="button" className="link" onClick={() => setPop(null)}>Done</button>
            </div>
          )}
          {pop === "label" && (
            <div className="pop-row">
              <input autoFocus placeholder="Enter label name" value={labelText} onChange={(e) => setLabelText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLabels(); } }} />
              <button type="button" className="link" onClick={addLabels}>Add</button>
            </div>
          )}
        </div>
      )}

      <div className="toolbar">
        <button type="button" className="icon" title="Background options" onClick={() => togglePop("color")}>🎨</button>
        <button type="button" className="icon" title="Remind me" onClick={() => togglePop("reminder")}>🔔</button>
        <button type="button" className="icon" title="Add label" onClick={() => togglePop("label")}>🏷️</button>
        <button type="button" className="icon" title={n.archived ? "Unarchive" : "Archive"} onClick={() => finish({ archived: !n.archived })}>🗄️</button>
        <button type="button" className="icon" title={n.type === "text" ? "Show checkboxes" : "Hide checkboxes"} onClick={() => set("type", n.type === "text" ? "checklist" : "text")}>☑️</button>
        <button type="button" className="close-btn" onClick={() => finish()}>Close</button>
      </div>
    </div>
  );
}
