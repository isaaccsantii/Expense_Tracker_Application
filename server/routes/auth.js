// Accounts and sessions: sign up, sign in, sign out, and "who am I?"
import { Router } from "express";
import bcrypt from "bcryptjs";
import db from "../db.js";
import { USERNAME_RULE } from "../utils.js";

const router = Router();

router.post("/signup", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const fullName = String(req.body.full_name || "").trim();
  const password = String(req.body.password || "");

  if (!username || !fullName || !password) return res.status(400).json({ error: "All fields are required." });
  if (!USERNAME_RULE.test(username)) return res.status(400).json({ error: "Username must be 3–30 characters: letters, numbers, _ . or -" });
  if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });

  const taken = await db.query("SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)", [username]);
  if (taken.rowCount > 0) return res.status(409).json({ error: "That username is taken. Please choose another." });

  const hash = await bcrypt.hash(password, 10);
  await db.query("INSERT INTO users (username, password, full_name) VALUES ($1, $2, $3)", [username, hash, fullName]);
  res.status(201).json({ message: "Account created." });
});

router.post("/signin", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");
  const { rows } = await db.query(
    "SELECT user_id, username, password, full_name FROM users WHERE LOWER(username) = LOWER($1)",
    [username]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Incorrect username or password." });
  }
  // A fresh session id on sign-in prevents session fixation
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: "Could not start a session." });
    req.session.user = { user_id: user.user_id, username: user.username, full_name: user.full_name };
    res.json({ user: req.session.user });
  });
});

router.post("/signout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ message: "Signed out." });
  });
});

router.get("/me", (req, res) => res.json({ user: req.session.user || null }));

export default router;
