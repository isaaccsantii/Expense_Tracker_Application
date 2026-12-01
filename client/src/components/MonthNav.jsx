import { currentMonth, monthLabel, shiftMonth } from "../utils.js";

// ‹ November 2026 › with a shortcut back to the current month. Future months are disabled.
export default function MonthNav({ month, onChange, title }) {
  const isCurrent = month === currentMonth();
  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      <button className="btn btn-outline-secondary btn-sm" onClick={() => onChange(shiftMonth(month, -1))}
              aria-label="Previous month">‹</button>
      <h1 className="h4 mb-0 month-title">
        {title && <span className="visually-hidden">{title}: </span>}
        {monthLabel(month)}
      </h1>
      <button className="btn btn-outline-secondary btn-sm" onClick={() => onChange(shiftMonth(month, 1))}
              disabled={isCurrent} aria-label="Next month">›</button>
      {!isCurrent && (
        <button className="btn btn-link btn-sm" onClick={() => onChange(currentMonth())}>Back to this month</button>
      )}
    </div>
  );
}
