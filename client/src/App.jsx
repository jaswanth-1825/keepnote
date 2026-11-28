import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";
import { notesApi } from "./api";
import Auth from "./components/Auth";
import NoteEditor from "./components/NoteEditor";
import NoteCard from "./components/NoteCard";

const EMPTY = {
  notes: ["💡", "Notes you add appear here"],
  reminders: ["🔔", "Notes with upcoming reminders appear here"],
  archive: ["🗄️", "Your archived notes appear here"],
  trash: ["🗑️", "No notes in Bin"],
};

export default function App() {
  const [session, setSession] = useState(undefined);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="center muted">Loading...</p>;
  if (!session) return <Auth />;
  return <Notes session={session} theme={theme} setTheme={setTheme} />;
}

function LabelRow({ name, onRename, onDelete }) {
  const [value, setValue] = useState(name);
  return (
    <div className="label-row">
      <span>🏷️</span>
      <input value={value} onChange={(e) => setValue(e.target.value)} onBlur={() => value.trim() && value !== name && onRename(name, value.trim().toLowerCase())} />
      <button className="icon" title="Delete label" onClick={() => confirm(`Delete label "${name}"? Notes are kept.`) && onDelete(name)}>🗑️</button>
    </div>
  );
}

function Notes({ session, theme, setTheme }) {
  const [notes, setNotes] = useState([]);
  const [all, setAll] = useState([]);
  const [view, setView] = useState("notes");
  const [label, setLabel] = useState("");
  const [q, setQ] = useState("");
  const [composing, setComposing] = useState(null); // null | "text" | "list"
  const [editing, setEditing] = useState(null);
  const [showLabels, setShowLabels] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setError("");
      setNotes(await notesApi.list({ view, q, label }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [view, q, label]);

  const loadAll = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([notesApi.list({ view: "notes" }), notesApi.list({ view: "archive" })]);
      setAll([...a, ...b]);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);
  useEffect(() => { loadAll(); }, [loadAll]);

  const run = async (fn) => {
    try { await fn(); await Promise.all([load(), loadAll()]); } catch (e) { setError(e.message); }
  };

  const create = (data) => run(() => notesApi.create(data));
  const update = (id, changes) => run(() => notesApi.update(id, changes));
  const remove = (id) => confirm("Delete this note forever?") && run(() => notesApi.remove(id));

  const allLabels = useMemo(() => [...new Set(all.flatMap((n) => n.labels))].sort(), [all]);
  const renameLabel = (from, to) =>
    run(() => Promise.all(all.filter((n) => n.labels.includes(from)).map((n) => notesApi.update(n.id, { labels: [...new Set(n.labels.map((l) => (l === from ? to : l)))] }))));
  const deleteLabel = (name) =>
    run(() => Promise.all(all.filter((n) => n.labels.includes(name)).map((n) => notesApi.update(n.id, { labels: n.labels.filter((l) => l !== name) }))));

  const go = (v, l = "") => { setView(v); setLabel(l); setLoading(true); };
  const pinned = useMemo(() => (view === "notes" ? notes.filter((n) => n.pinned) : []), [notes, view]);
  const others = useMemo(() => (view === "notes" ? notes.filter((n) => !n.pinned) : notes), [notes, view]);
  const grid = (list) => (
    <div className="grid">
      {list.map((n) => <NoteCard key={n.id} note={n} view={view} onOpen={setEditing} onUpdate={update} onDelete={remove} />)}
    </div>
  );

  const Nav = ({ icon, text, active, onClick }) => (
    <button className={`nav-item ${active ? "active" : ""}`} onClick={onClick} title={text}>
      <span className="nav-icon">{icon}</span>
      {!collapsed && <span>{text}</span>}
    </button>
  );

  return (
    <div className={`layout ${collapsed ? "collapsed" : ""}`}>
      <header className="topbar">
        <button className="icon big" title="Main menu" onClick={() => setCollapsed(!collapsed)}>☰</button>
        <span className="brand"><span className="logo">💡</span> KeepNote</span>
        <div className="search-box">
          <span>🔍</span>
          <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button className="icon small" onClick={() => setQ("")}>✕</button>}
        </div>
        <button className="icon big" title="Toggle dark mode" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "🌙" : "☀️"}</button>
        <div className="account">
          <span className="avatar" title={session.user.email}>{session.user.email[0].toUpperCase()}</span>
          <button className="link" onClick={() => supabase.auth.signOut()}>Log out</button>
        </div>
      </header>

      <aside className="sidebar">
        <Nav icon="💡" text="Notes" active={view === "notes" && !label} onClick={() => go("notes")} />
        <Nav icon="🔔" text="Reminders" active={view === "reminders"} onClick={() => go("reminders")} />
        {allLabels.map((l) => (
          <Nav key={l} icon="🏷️" text={l} active={label === l} onClick={() => go("notes", l)} />
        ))}
        <Nav icon="✏️" text="Edit labels" onClick={() => setShowLabels(true)} />
        <Nav icon="🗄️" text="Archive" active={view === "archive"} onClick={() => go("archive")} />
        <Nav icon="🗑️" text="Bin" active={view === "trash"} onClick={() => go("trash")} />
      </aside>

      <main className="content">
        {error && <p className="error">{error}</p>}

        {view === "notes" && !label && (
          composing ? (
            <div className="composer">
              <NoteEditor autoFocus startAsList={composing === "list"} onClose={() => setComposing(null)} onSave={(d) => { setComposing(null); create(d); }} />
            </div>
          ) : (
            <div className="composer-closed" onClick={() => setComposing("text")}>
              <span>Take a note...</span>
              <button className="icon" title="New list" onClick={(e) => { e.stopPropagation(); setComposing("list"); }}>☑️</button>
            </div>
          )
        )}

        {view === "trash" && notes.length > 0 && (
          <p className="bin-note">Notes in the Bin can be restored or deleted forever. <button className="link" onClick={() => confirm("Empty the Bin?") && run(notesApi.emptyTrash)}>Empty Bin</button></p>
        )}

        {loading ? <p className="muted center-text">Loading notes...</p> : notes.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">{q ? "🔍" : EMPTY[view][0]}</div>
            <p>{q ? "No matching notes found" : label ? "No notes with this label yet" : EMPTY[view][1]}</p>
          </div>
        ) : (
          <>
            {pinned.length > 0 && <><p className="section-title">PINNED</p>{grid(pinned)}</>}
            {others.length > 0 && <>{pinned.length > 0 && <p className="section-title">OTHERS</p>}{grid(others)}</>}
          </>
        )}
      </main>

      {editing && (
        <div className="modal" onClick={() => setEditing(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <NoteEditor inModal note={editing} onClose={() => setEditing(null)} onSave={(d) => { update(editing.id, d); setEditing(null); }} />
          </div>
        </div>
      )}

      {showLabels && (
        <div className="modal" onClick={() => setShowLabels(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Edit labels</h3>
            {allLabels.length === 0 && <p className="muted">No labels yet. Add one from a note using the 🏷️ button.</p>}
            {allLabels.map((l) => <LabelRow key={l} name={l} onRename={renameLabel} onDelete={deleteLabel} />)}
            <div className="dialog-foot"><button className="link" onClick={() => setShowLabels(false)}>Done</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
