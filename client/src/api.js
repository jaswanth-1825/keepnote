import { supabase } from "./supabaseClient";

const BASE = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/notes`;

async function request(path = "", options = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch(BASE + path, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  if (res.status === 204) return null;
  const body = await res.json();
  if (!res.ok) throw new Error(body.message || "Request failed");
  return body;
}

export const notesApi = {
  list: ({ view, q, label }) => {
    const p = new URLSearchParams({ view });
    if (q) p.set("q", q);
    if (label) p.set("label", label);
    return request(`?${p}`);
  },
  create: (note) => request("", { method: "POST", body: JSON.stringify(note) }),
  update: (id, changes) => request(`/${id}`, { method: "PATCH", body: JSON.stringify(changes) }),
  remove: (id) => request(`/${id}`, { method: "DELETE" }),
  emptyTrash: () => request("", { method: "DELETE" }),
};
