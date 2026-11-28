const supabase = require("../supabase");

// Verifies the Supabase access token sent by the frontend and sets req.user
module.exports = async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in first" });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ message: "Session expired. Please log in again" });

  req.user = data.user;
  next();
};
