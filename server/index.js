// Pocket Ledger - Express JSON API (CS 312 Group Project)
// Phase 1: accounts, expense CRUD, built-in categories, filtering.
// Phase 2: monthly summary, budgets, custom categories, keyword search.

import express from "express";
import session from "express-session";
import cors from "cors";
import "dotenv/config";
import { requireLogin } from "./middleware.js";
import authRoutes from "./routes/auth.js";
import categoryRoutes from "./routes/categories.js";
import expenseRoutes from "./routes/expenses.js";
import budgetRoutes from "./routes/budgets.js";
import summaryRoutes from "./routes/summary.js";

const app = express();
const PORT = process.env.PORT || 8000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

// React runs on port 5173 and this API on 8000, so CORS must allow that origin and its cookies
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "expense-tracker-dev-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 8 },
  })
);

// Express 5 passes errors from async route handlers to the error handler below automatically
app.use("/auth", authRoutes);
app.use("/categories", requireLogin, categoryRoutes);
app.use("/expenses", requireLogin, expenseRoutes);
app.use("/budgets", requireLogin, budgetRoutes);
app.use("/summary", requireLogin, summaryRoutes);

// ---------- Errors ----------
app.use((req, res) => res.status(404).json({ error: "Route not found." }));
app.use((err, req, res, next) => {
  if (err.code === "23505") return res.status(409).json({ error: "That name is already in use." }); // unique violation
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "The request body isn't valid JSON." });
  console.error(err);
  const dbDown = err.code === "ECONNREFUSED" || err.code === "3D000";
  res.status(500).json({ error: dbDown ? "Can't connect to the database. Is PostgreSQL running?" : "Server error. Please try again." });
});

app.listen(PORT, () => console.log(`Pocket Ledger API running at http://localhost:${PORT}`));
