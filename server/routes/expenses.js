// Expenses: list (with filters and keyword search), create, update, delete.
// Every query filters by the signed-in user's id, so users only ever see or change their own data.
import { Router } from "express";
import db from "../db.js";
import { ID_RULE, MONTH_RULE, isRealDate, monthRange, parseMoney, round2, todayISO } from "../utils.js";
import { visibleCategory } from "./categories.js";

const router = Router();

// Each expense with its category name and color
const EXPENSE_SELECT = `
  SELECT e.expense_id, e.amount, e.expense_date, e.description, e.created_at, e.updated_at,
         c.category_id, c.name AS category, c.color
  FROM expenses e JOIN categories c ON c.category_id = e.category_id`;

// Sort options come from this fixed list, so nothing the user sends is pasted into the SQL text
const ORDER = {
  date_desc: "e.expense_date DESC, e.expense_id DESC",
  date_asc: "e.expense_date ASC, e.expense_id ASC",
  amount_desc: "e.amount DESC, e.expense_date DESC",
  amount_asc: "e.amount ASC, e.expense_date DESC",
};

// In LIKE, % and _ are wildcards. Escaping them means a search for "50%" finds the text "50%".
const likePattern = (text) => `%${text.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;

// Validates an expense body. Returns { error } or { data }.
async function validateExpense(userId, body = {}) {
  const amount = parseMoney(body.amount);
  if (amount.error) return { error: amount.error };
  const date = String(body.expense_date || "");
  if (!isRealDate(date)) return { error: "Please choose a valid date." };
  if (date > todayISO()) return { error: "The date can't be in the future." };
  const category = await visibleCategory(userId, body.category_id);
  if (!category) return { error: "Please choose a category." };
  const description = String(body.description || "").trim().slice(0, 255) || null;
  return { data: { amount: amount.value, categoryId: category.category_id, date, description } };
}

// GET /expenses?month=2026-11&category_id=3&day=2026-11-14&q=pizza&sort=amount_desc
// Every filter is optional. Leaving out month (as the search box does) searches all months.
router.get("/", async (req, res) => {
  const { month, category_id, day, sort } = req.query;
  const q = String(req.query.q || "").trim();
  const params = [req.session.user.user_id];
  const where = ["e.user_id = $1"];
  // Adds a value to the parameter list and returns its placeholder ($2, $3, ...)
  const param = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  if (month) {
    if (!MONTH_RULE.test(month)) return res.status(400).json({ error: "Month must look like YYYY-MM." });
    const [start, end] = monthRange(month);
    where.push(`e.expense_date BETWEEN ${param(start)} AND ${param(end)}`);
  }
  if (day) {
    if (!isRealDate(day)) return res.status(400).json({ error: "Day must look like YYYY-MM-DD." });
    where.push(`e.expense_date = ${param(day)}`);
  }
  if (category_id && category_id !== "all") {
    if (!ID_RULE.test(category_id)) return res.status(400).json({ error: "Unknown category." });
    where.push(`e.category_id = ${param(Number(category_id))}`);
  }
  if (q) {
    if (q.length > 100) return res.status(400).json({ error: "Search text is too long." });
    where.push(`e.description ILIKE ${param(likePattern(q))} ESCAPE '\\'`);
  }

  const orderBy = ORDER[sort] || ORDER.date_desc;
  const { rows } = await db.query(`${EXPENSE_SELECT} WHERE ${where.join(" AND ")} ORDER BY ${orderBy}`, params);
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  res.json({ expenses: rows, total: round2(total), count: rows.length });
});

router.post("/", async (req, res) => {
  const userId = req.session.user.user_id;
  const { error, data } = await validateExpense(userId, req.body);
  if (error) return res.status(400).json({ error });
  const { rows } = await db.query(
    `INSERT INTO expenses (user_id, category_id, amount, expense_date, description)
     VALUES ($1, $2, $3, $4, $5) RETURNING expense_id`,
    [userId, data.categoryId, data.amount, data.date, data.description]
  );
  const created = await db.query(`${EXPENSE_SELECT} WHERE e.expense_id = $1`, [rows[0].expense_id]);
  res.status(201).json({ expense: created.rows[0] });
});

router.put("/:id", async (req, res) => {
  const userId = req.session.user.user_id;
  if (!ID_RULE.test(req.params.id)) return res.status(404).json({ error: "Expense not found." });
  const { error, data } = await validateExpense(userId, req.body);
  if (error) return res.status(400).json({ error });

  // The user_id condition means you can only update your own expenses
  const result = await db.query(
    `UPDATE expenses SET category_id = $1, amount = $2, expense_date = $3, description = $4, updated_at = NOW()
     WHERE expense_id = $5 AND user_id = $6 RETURNING expense_id`,
    [data.categoryId, data.amount, data.date, data.description, req.params.id, userId]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: "Expense not found." });
  const updated = await db.query(`${EXPENSE_SELECT} WHERE e.expense_id = $1`, [req.params.id]);
  res.json({ expense: updated.rows[0] });
});

router.delete("/:id", async (req, res) => {
  if (!ID_RULE.test(req.params.id)) return res.status(404).json({ error: "Expense not found." });
  const result = await db.query("DELETE FROM expenses WHERE expense_id = $1 AND user_id = $2", [
    req.params.id,
    req.session.user.user_id,
  ]);
  if (result.rowCount === 0) return res.status(404).json({ error: "Expense not found." });
  res.json({ deleted: Number(req.params.id) });
});

export default router;
