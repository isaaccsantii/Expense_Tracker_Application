import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { money } from "../../utils.js";

// Donut chart of the month's spending by category (Recharts). Clicking a slice calls onSelect(category).
// Each slice's color comes from its category's `fill`, set from the color stored in the database.
export default function CategoryDonut({ categories, total, onSelect }) {
  const slices = categories
    .filter((c) => c.total > 0)
    .map((c) => ({ ...c, fill: c.color }));

  if (slices.length === 0) return <p className="text-muted small mb-0 py-5 text-center">No spending this month.</p>;

  return (
    <figure className="donut-wrap mb-0">
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={slices}
            dataKey="total"
            nameKey="category"
            innerRadius="60%"
            outerRadius="92%"
            paddingAngle={1}
            stroke="#fff"
            strokeWidth={2}
            isAnimationActive={false}
            className="clickable"
            onClick={(slice) => onSelect(slice.payload ?? slice)}
          />
          <Tooltip formatter={(value, name, item) => [`${money(value)} (${item.payload.percent}%)`, name]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center" aria-hidden="true">
        <div className="small text-muted">Total</div>
        <div className="fw-bold">{money(total)}</div>
      </div>
      <figcaption className="visually-hidden">
        Spending by category: {slices.map((s) => `${s.category} ${money(s.total)}`).join(", ")}.
      </figcaption>
    </figure>
  );
}
