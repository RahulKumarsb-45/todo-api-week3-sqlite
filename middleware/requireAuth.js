const supabase = require("../supabaseClient");

// Reusable guard for any protected route.
// - Extracts the bearer token from the Authorization header
// - Verifies it with Supabase (a real network call, so it's trustworthy)
// - Attaches the verified user to req.user and calls next()
// - Rejects with 401 at every failure point
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access token required" });
  }

  const token = authHeader.slice("Bearer ".length).trim();

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  req.user = data.user;
  // Keep the raw token around too — logout needs to hand it back to Supabase.
  req.token = token;
  next();
}

module.exports = requireAuth;