// Blocks every protected route until the user has signed in.
// The session cookie is set by /auth/signin; express-session loads req.session from it.
export function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Please sign in first." });
  next();
}
