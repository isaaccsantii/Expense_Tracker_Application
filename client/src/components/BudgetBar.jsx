import { money } from "../utils.js";

const STATUS = {
  ok: { bar: "var(--ok)", text: (b) => `${money(b.remaining)} left` },
  warning: { bar: "var(--warn)", text: (b) => `${b.percent}% used: slow down` },
  over: { bar: "var(--over)", text: (b) => `Over by ${money(-b.remaining)}` },
};

// Spending against one category's monthly budget: green under 80%, amber from 80%, red when over
export default function BudgetBar({ budget, compact = false, actions = null }) {
  const style = STATUS[budget.status];
  const width = Math.min(budget.percent, 100);
  return (
    <div className={compact ? "mb-3" : ""}>
      <div className="d-flex justify-content-between align-items-baseline gap-2 small">
        <span className="text-truncate">
          <span className="cat-dot me-2" style={{ background: budget.color }} aria-hidden="true" />
          <strong className="fw-semibold">{budget.category}</strong>
        </span>
        <span className="text-nowrap">
          {money(budget.spent)} <span className="text-muted">of {money(budget.monthly_limit)}</span>
        </span>
      </div>
      <div className="progress budget-progress my-1" role="progressbar" aria-label={`${budget.category} budget used`}
           aria-valuenow={budget.percent} aria-valuemin="0" aria-valuemax="100">
        <div className="progress-bar" style={{ width: `${width}%`, background: style.bar }} />
      </div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className={`small budget-status status-${budget.status}`}>
          {budget.status !== "ok" && <span aria-hidden="true">! </span>}
          {style.text(budget)}
          {budget.status === "ok" && <span className="text-muted"> · {budget.percent}% used</span>}
        </div>
        {actions}
      </div>
    </div>
  );
}
