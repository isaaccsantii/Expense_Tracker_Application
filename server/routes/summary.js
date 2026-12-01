// Monthly summary (Phase 2): everything the Summary page needs in one request
import { Router } from "express";
import db from "../db.js";
import { MONTH_RULE, currentMonth, daysInMonth, monthRange, round2, shiftMonth, todayISO } from "../utils.js";

const router = Router();

const share = (part, whole) => (whole ? round2((part / whole) * 100) : 0);

// Change from `before` to `after`; percent is null when there's nothing to compare with
const change = (after, before) => ({
  amount: round2(after - before),
  percent: before > 0 ? round2(((after - before) / before) * 100) : null,
});

// GET /summary?month=2026-11
router.get("/", async (req, res) => {
  const month = req.query.month || currentMonth();
  if (!MONTH_RULE.test(month)) return res.status(400).json({ error: "Month must look like YYYY-MM." });
  if (month > currentMonth()) return res.status(400).json({ error: "That month hasn't happened yet." });

  const userId = req.session.user.user_id;
  const [start, end] = monthRange(month);
  const days = daysInMonth(month);
  const isCurrentMonth = month === currentMonth();

  // For the month in progress, the average uses the days so far, and the comparison uses the same
  // days of last month (e.g. Dec 1–5 vs Nov 1–5), so a half-finished month isn't compared with a full one.
  const daysCounted = isCurrentMonth ? Number(todayISO().slice(8, 10)) : days;
  const prevMonth = shiftMonth(month, -1);
  const [prevStart, prevMonthEnd] = monthRange(prevMonth);
  const prevEnd = isCurrentMonth
    ? `${prevMonth}-${String(Math.min(daysCounted, daysInMonth(prevMonth))).padStart(2, "0")}`
    : prevMonthEnd;

  const [categories, daily, biggest] = await Promise.all([
    // Per category: this month's total and count, plus the previous period's total, in one pass.
    // FILTER picks which rows each SUM/COUNT uses.
    db.query(
      `SELECT c.category_id, c.name AS category, c.color,
              COALESCE(SUM(e.amount) FILTER (WHERE e.expense_date BETWEEN $2 AND $3), 0)::numeric(12,2) AS total,
              COUNT(*) FILTER (WHERE e.expense_date BETWEEN $2 AND $3)::int AS count,
              COALESCE(SUM(e.amount) FILTER (WHERE e.expense_date BETWEEN $4 AND $5), 0)::numeric(12,2) AS previous_total
       FROM expenses e JOIN categories c ON c.category_id = e.category_id
       WHERE e.user_id = $1 AND e.expense_date BETWEEN $4 AND $3
       GROUP BY c.category_id
       ORDER BY total DESC, previous_total DESC`,
      [userId, start, end, prevStart, prevEnd]
    ),
    // One row for every day of the month, including days with no spending (generate_series + LEFT JOIN)
    db.query(
      `SELECT d::date AS date, COALESCE(SUM(e.amount), 0)::numeric(12,2) AS total, COUNT(e.expense_id)::int AS count
       FROM generate_series($2::timestamp, $3::timestamp, interval '1 day') AS d
       LEFT JOIN expenses e ON e.user_id = $1 AND e.expense_date = d::date
       GROUP BY d
       ORDER BY d`,
      [userId, start, end]
    ),
    db.query(
      `SELECT e.expense_id, e.amount, e.expense_date, e.description, c.name AS category, c.color
       FROM expenses e JOIN categories c ON c.category_id = e.category_id
       WHERE e.user_id = $1 AND e.expense_date BETWEEN $2 AND $3
       ORDER BY e.amount DESC, e.expense_date
       LIMIT 1`,
      [userId, start, end]
    ),
  ]);

  const rows = categories.rows;
  const total = round2(rows.reduce((s, r) => s + r.total, 0));
  const count = rows.reduce((s, r) => s + r.count, 0);
  const previousTotal = round2(rows.reduce((s, r) => s + r.previous_total, 0));
  const byCategory = rows.map((r) => ({
    ...r,
    percent: share(r.total, total),
    change: change(r.total, r.previous_total),
  }));

  res.json({
    month,
    isCurrentMonth,
    daysInMonth: days,
    daysCounted,
    total,
    count,
    averagePerDay: round2(total / daysCounted),
    previous: { month: prevMonth, start: prevStart, end: prevEnd, samePeriod: isCurrentMonth, total: previousTotal },
    change: change(total, previousTotal),
    topCategory: byCategory.find((c) => c.total > 0) || null,
    biggestExpense: biggest.rows[0] || null,
    byCategory,
    daily: daily.rows,
  });
});

export default router;
