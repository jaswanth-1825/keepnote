const router = require("express").Router();
const supabase = require("../supabase");
const requireAuth = require("../middleware/auth");

router.use(requireAuth);

const EDITABLE = ["title", "content", "type", "items", "color", "pinned", "archived", "trashed", "labels", "reminder_at"];
const pick = (body) => Object.fromEntries(EDITABLE.filter((k) => k in body).map((k) => [k, body[k]]));
const fail = (res, error, code = 500) => res.status(code).json({ message: error.message });

// GET /api/notes?view=notes|archive|trash&q=text&label=work
router.get("/", async (req, res) => {
  const { view = "notes", q, label } = req.query;
  let query = supabase.from("notes").select("*").eq("user_id", req.user.id);

  if (view === "trash") query = query.eq("trashed", true);
  else if (view === "reminders") query = query.eq("trashed", false).not("reminder_at", "is", null);
  else if (view === "archive") query = query.eq("trashed", false).eq("archived", true);
  else query = query.eq("trashed", false).eq("archived", false);

  if (label) query = query.contains("labels", [label]);
  if (q) query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%`);

  query = view === "reminders"
    ? query.order("reminder_at", { ascending: true })
    : query.order("pinned", { ascending: false }).order("updated_at", { ascending: false });
  const { data, error } = await query;
  if (error) return fail(res, error);
  res.json(data);
});

router.post("/", async (req, res) => {
  const { data, error } = await supabase
    .from("notes")
    .insert({ ...pick(req.body), user_id: req.user.id })
    .select()
    .single();
  if (error) return fail(res, error, 400);
  res.status(201).json(data);
});

router.patch("/:id", async (req, res) => {
  const { data, error } = await supabase
    .from("notes")
    .update(pick(req.body))
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .select()
    .single();
  if (error) return fail(res, error, 400);
  res.json(data);
});

router.delete("/:id", async (req, res) => {
  const { error } = await supabase.from("notes").delete().eq("id", req.params.id).eq("user_id", req.user.id);
  if (error) return fail(res, error, 400);
  res.status(204).end();
});

// DELETE /api/notes  -> empty trash
router.delete("/", async (req, res) => {
  const { error } = await supabase.from("notes").delete().eq("user_id", req.user.id).eq("trashed", true);
  if (error) return fail(res, error, 400);
  res.status(204).end();
});

module.exports = router;
