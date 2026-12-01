// Budgets (Phase 2): one monthly limit per category, compared with that month's spending
import { Router } from "express";
import db from "../db.js";
import { ID_RULE, MONTH_RULE, currentMonth, monthRange, parseMoney, round2 } from "../utils.js";
import { visibleCategory } from "./categories.js";

const router = Router();

export const WARNING_AT = 80; // percent of a budget that triggers the "slow down" warning

// "ok", "warning" (80% or more) or "over" (more than the limit); null when there's no budget
function budgetStatus(spent, limit) {
  if (!limit) return { percent: null, status: null, remaining: null };
  const percent = Math.round((spent / limit) * 100);
  const status = spent > limit ? "over" : percent >= WARNING_AT ? "warning" : "ok";
  return { percent, status, remaining: round2(limit - spent) };
}

// GET /budgets?month=2026-11: every category the user can see, its monthly limit (or null),
// and how much was spent in it that month. Budgeted categories come first.
router.get("/", async (req, res) => {
  const month = req.query.month || currentMonth();
  if (!MONTH_RULE.test(month)) return res.status(400).json({ error: "Month must look like YYYY-MM." });
  const [start, end] = monthRange(month);
  const userId = req.session.user.user_id;

  const { rows } = await db.query(
    `SELECT c.category_id, c.name AS category, c.color, (c.user_id IS NOT NULL) AS is_custom,
            b.monthly_limit,
            COALESCE(SUM(e.amount), 0)::numeric(12,2) AS spent
     FROM categories c
     LEFT JOIN budgets b ON b.category_id = c.category_id AND b.user_id = $1
     LEFT JOIN expenses e ON e.category_id = c.category_id AND e.user_id = $1
                         AND e.expense_date BETWEEN $2 AND $3
     WHERE c.user_id IS NULL OR c.user_id = $1
     GROUP BY c.category_id, b.monthly_limit
     ORDER BY (b.monthly_limit IS NULL), c.name`,
    [userId, start, end]
  );

  const budgets = rows.map((r) => ({ ...r, ...budgetStatus(r.spent, r.monthly_limit) }));
  const budgeted = budgets.filter((b) => b.monthly_limit);
  res.json({
    month,
    warningAt: WARNING_AT,
    budgets,
    totals: {
      limit: round2(budgeted.reduce((s, b) => s + b.monthly_limit, 0)),
      spent: round2(budgeted.reduce((s, b) => s + b.spent, 0)),
      over: budgeted.filter((b) => b.status === "over").length,
      warning: budgeted.filter((b) => b.status === "warning").length,
    },
  });
});

// PUT /budgets/3 { monthly_limit: "120.00" } creates or updates the budget for category 3
router.put("/:categoryId", async (req, res) => {
  const userId = req.session.user.user_id;
  const category = await visibleCategory(userId, req.params.categoryId);
  if (!category) return res.status(404).json({ error: "Category not found." });
  const limit = parseMoney(req.body.monthly_limit, "Budget");
  if (limit.error) return res.status(400).json({ error: limit.error });

  // Upsert: the UNIQUE (user_id, category_id) constraint turns a second save into an update
  const { rows } = await db.query(
    `INSERT INTO budgets (user_id, category_id, monthly_limit) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, category_id)
     DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit, updated_at = NOW()
     RETURNING budget_id, category_id, monthly_limit`,
    [userId, category.category_id, limit.value]
  );
  res.json({ budget: rows[0] });
});

router.delete("/:categoryId", async (req, res) => {
  if (!ID_RULE.test(req.params.categoryId)) return res.status(404).json({ error: "Budget not found." });
  const result = await db.query("DELETE FROM budgets WHERE user_id = $1 AND category_id = $2", [
    req.session.user.user_id,
    req.params.categoryId,
  ]);
  if (result.rowCount === 0) return res.status(404).json({ error: "Budget not found." });
  res.json({ deleted: Number(req.params.categoryId) });
});

export default router;
