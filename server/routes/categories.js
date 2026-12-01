// Categories: the 9 built-in ones plus each user's own custom categories (Phase 2)
import { Router } from "express";
import db from "../db.js";
import { COLOR_RULE, ID_RULE } from "../utils.js";

const router = Router();

// A category this user is allowed to use: a built-in one (user_id IS NULL) or one of their own.
// Returns the row, or null. Expenses and budgets call this before saving a category_id.
export async function visibleCategory(userId, categoryId) {
  if (!ID_RULE.test(String(categoryId ?? ""))) return null;
  const { rows } = await db.query(
    "SELECT category_id, user_id, name, color FROM categories WHERE category_id = $1 AND (user_id IS NULL OR user_id = $2)",
    [categoryId, userId]
  );
  return rows[0] || null;
}

function validateCategory(body = {}) {
  const name = String(body.name || "").trim().replace(/\s+/g, " ");
  const color = String(body.color || "").trim();
  if (!name) return { error: "Give the category a name." };
  if (name.length > 30) return { error: "Category names can be at most 30 characters." };
  if (!COLOR_RULE.test(color)) return { error: "Pick a color." };
  return { data: { name, color: color.toLowerCase() } };
}

// Another category with this name (any case) among the built-ins or the user's own, other than `exceptId`
async function nameTaken(userId, name, exceptId = 0) {
  const { rowCount } = await db.query(
    `SELECT 1 FROM categories
     WHERE (user_id IS NULL OR user_id = $1) AND LOWER(name) = LOWER($2) AND category_id <> $3`,
    [userId, name, exceptId]
  );
  return rowCount > 0;
}

// GET /categories: built-ins first ("Other" last), then the user's own, each with how many of
// this user's expenses use it
router.get("/", async (req, res) => {
  const { rows } = await db.query(
    `SELECT c.category_id, c.name, c.color, (c.user_id IS NOT NULL) AS is_custom,
            COUNT(e.expense_id)::int AS expense_count
     FROM categories c
     LEFT JOIN expenses e ON e.category_id = c.category_id AND e.user_id = $1
     WHERE c.user_id IS NULL OR c.user_id = $1
     GROUP BY c.category_id
     ORDER BY CASE WHEN c.user_id IS NULL AND c.name = 'Other' THEN 2 WHEN c.user_id IS NULL THEN 0 ELSE 1 END,
              c.category_id`,
    [req.session.user.user_id]
  );
  res.json({ categories: rows });
});

router.post("/", async (req, res) => {
  const userId = req.session.user.user_id;
  const { error, data } = validateCategory(req.body);
  if (error) return res.status(400).json({ error });
  if (await nameTaken(userId, data.name)) {
    return res.status(409).json({ error: `There's already a category called "${data.name}".` });
  }
  const { rows } = await db.query(
    `INSERT INTO categories (user_id, name, color) VALUES ($1, $2, $3)
     RETURNING category_id, name, color, TRUE AS is_custom, 0 AS expense_count`,
    [userId, data.name, data.color]
  );
  res.status(201).json({ category: rows[0] });
});

// Rename or recolor one of your own categories. Built-in categories can't be changed.
router.put("/:id", async (req, res) => {
  const userId = req.session.user.user_id;
  const category = await visibleCategory(userId, req.params.id);
  if (!category) return res.status(404).json({ error: "Category not found." });
  if (category.user_id === null) return res.status(403).json({ error: "Built-in categories can't be changed." });

  const { error, data } = validateCategory(req.body);
  if (error) return res.status(400).json({ error });
  if (await nameTaken(userId, data.name, category.category_id)) {
    return res.status(409).json({ error: `There's already a category called "${data.name}".` });
  }
  const { rows } = await db.query(
    "UPDATE categories SET name = $1, color = $2 WHERE category_id = $3 AND user_id = $4 RETURNING category_id, name, color",
    [data.name, data.color, category.category_id, userId]
  );
  res.json({ category: rows[0] });
});

// Deleting a custom category moves its expenses to "Other" first (expenses need a category),
// then deletes it; its budget goes with it (ON DELETE CASCADE). One transaction, so it's all or nothing.
router.delete("/:id", async (req, res) => {
  const userId = req.session.user.user_id;
  const category = await visibleCategory(userId, req.params.id);
  if (!category) return res.status(404).json({ error: "Category not found." });
  if (category.user_id === null) return res.status(403).json({ error: "Built-in categories can't be deleted." });

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const other = await client.query("SELECT category_id FROM categories WHERE user_id IS NULL AND name = 'Other'");
    const moved = await client.query(
      "UPDATE expenses SET category_id = $1, updated_at = NOW() WHERE category_id = $2 AND user_id = $3",
      [other.rows[0].category_id, category.category_id, userId]
    );
    await client.query("DELETE FROM categories WHERE category_id = $1 AND user_id = $2", [category.category_id, userId]);
    await client.query("COMMIT");
    res.json({ deleted: category.category_id, movedExpenses: moved.rowCount });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
});

export default router;
