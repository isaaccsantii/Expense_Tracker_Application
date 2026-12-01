import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../api/client.js";
import BudgetBar from "../components/BudgetBar.jsx";
import MonthNav from "../components/MonthNav.jsx";
import CategoryDonut from "../components/charts/CategoryDonut.jsx";
import DailyBars from "../components/charts/DailyBars.jsx";
import useMonthParam from "../hooks/useMonthParam.js";
import { money, monthName, shortDate } from "../utils.js";

// "+$12.40" / "-$3.10" for the change column
const signedMoney = (n) => `${n > 0 ? "+" : n < 0 ? "-" : ""}${money(Math.abs(n))}`;
const changeClass = (n) => (n > 0 ? "text-over" : n < 0 ? "text-ok" : "text-muted");

// Arrow and color for a change in spending: more spending is red, less is green
function Change({ percent }) {
  if (percent === null) return <span className="text-muted">—</span>;
  if (Math.abs(percent) < 0.05) return <span>No change</span>;
  const up = percent > 0;
  return (
    <span className={up ? "text-over" : "text-ok"}>
      <span aria-hidden="true">{up ? "↑" : "↓"} </span>
      <span className="visually-hidden">{up ? "Up" : "Down"} </span>
      {Math.abs(Math.round(percent * 10) / 10)}%
    </span>
  );
}

export default function Summary() {
  const [month, setMonth] = useMonthParam();
  const [summary, setSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    // If the month changes before these requests finish, abort them, so a slow response
    // for the old month can't overwrite the new one
    const controller = new AbortController();
    const options = { params: { month }, signal: controller.signal };
    setLoading(true);
    Promise.all([api.get("/summary", options), api.get("/budgets", options)])
      .then(([s, b]) => {
        setSummary(s.data);
        // Most urgent first: over budget, then closest to the limit
        setBudgets(b.data.budgets.filter((x) => x.monthly_limit).sort((x, y) => y.percent - x.percent));
        setError("");
      })
      .catch((err) => !controller.signal.aborted && setError(errorMessage(err)))
      .finally(() => !controller.signal.aborted && setLoading(false));
    return () => controller.abort();
  }, [month]);

  // Drill-down: open the dashboard's expense list filtered to the clicked category or day
  const showCategory = (c) => navigate(`/?month=${month}&category=${c.category_id}`);
  const showDay = (d) => navigate(`/?month=${month}&day=${d.date}`);

  const header = (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <MonthNav month={month} onChange={setMonth} title="Monthly summary" />
      <span className="text-muted small">Monthly summary</span>
    </div>
  );

  if (!summary) {
    return (
      <>
        {header}
        {error ? <div className="alert alert-danger py-2">{error}</div> : <p className="text-muted">Loading…</p>}
      </>
    );
  }

  const { previous } = summary;
  const prevName = monthName(previous.month);
  const compareLabel = previous.samePeriod ? `${shortDate(previous.start)}–${shortDate(previous.end).split(" ")[1]}` : prevName;
  const spent = summary.byCategory.filter((c) => c.total > 0);

  return (
    <div className={loading ? "is-loading" : ""}>
      {header}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="stat-card p-3 h-100">
            <div className="stat-label">Spent in {monthName(month)}</div>
            <div className="stat-value">{money(summary.total)}</div>
            <div className="small text-muted">{summary.count} {summary.count === 1 ? "expense" : "expenses"}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="stat-card p-3 h-100">
            <div className="stat-label">Average per day</div>
            <div className="stat-value">{money(summary.averagePerDay)}</div>
            <div className="small text-muted">
              over {summary.daysCounted} {summary.daysCounted === 1 ? "day" : "days"}{summary.isCurrentMonth && summary.daysCounted < summary.daysInMonth ? " so far" : ""}
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="stat-card p-3 h-100">
            <div className="stat-label">vs {compareLabel}</div>
            <div className="stat-value"><Change percent={summary.change.percent} /></div>
            <div className="small text-muted">
              {money(previous.total)} {previous.samePeriod ? `by ${shortDate(previous.end)}` : `in ${prevName}`}
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="stat-card p-3 h-100">
            <div className="stat-label">Largest expense</div>
            {summary.biggestExpense ? (
              <>
                <div className="stat-value">{money(summary.biggestExpense.amount)}</div>
                <div className="small text-muted text-truncate">
                  {summary.biggestExpense.description || summary.biggestExpense.category} · {shortDate(summary.biggestExpense.expense_date)}
                </div>
              </>
            ) : (
              <div className="stat-value">—</div>
            )}
          </div>
        </div>
      </div>

      {summary.count === 0 ? (
        <div className="empty-state text-center p-5 rounded mx-0">
          No expenses in {monthName(month)} yet. <Link to={`/?month=${month}`}>Add one on the dashboard</Link>.
        </div>
      ) : (
        <>
          <div className="row g-4 mb-2">
            <div className="col-md-5">
              <section className="card shadow-sm border-0 h-100" aria-labelledby="donut-title">
                <div className="card-body">
                  <h2 id="donut-title" className="h6 mb-2">Spending by category</h2>
                  <CategoryDonut categories={summary.byCategory} total={summary.total} onSelect={showCategory} />
                </div>
              </section>
            </div>
            <div className="col-md-7">
              <section className="card shadow-sm border-0 h-100" aria-labelledby="bars-title">
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-2">
                    <h2 id="bars-title" className="h6 mb-0">Daily totals</h2>
                    <span className="small text-muted"><span className="avg-key" aria-hidden="true" /> average {money(summary.averagePerDay)} a day</span>
                  </div>
                  <DailyBars days={summary.daily} average={summary.averagePerDay} onSelect={showDay} />
                </div>
              </section>
            </div>
          </div>
          <p className="small text-muted mb-4">Click a slice, a bar or a category name to see those expenses.</p>

          <div className="row g-4">
            <div className="col-lg-7">
              <section className="card shadow-sm border-0" aria-labelledby="table-title">
                <div className="card-body pb-2">
                  <h2 id="table-title" className="h6 mb-3">By category</h2>
                  <div className="table-responsive">
                    <table className="table table-sm align-middle summary-table mb-0">
                      <thead>
                        <tr>
                          <th scope="col">Category</th>
                          <th scope="col" className="text-end">Spent</th>
                          <th scope="col" className="text-end">Share</th>
                          <th scope="col" className="text-end">vs {compareLabel}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {spent.map((c) => (
                          <tr key={c.category_id}>
                            <td>
                              <span className="cat-dot me-2" style={{ background: c.color }} aria-hidden="true" />
                              <Link to={`/?month=${month}&category=${c.category_id}`} className="category-link">{c.category}</Link>
                              <span className="text-muted small"> · {c.count}</span>
                            </td>
                            <td className="text-end fw-semibold">{money(c.total)}</td>
                            <td className="text-end">{Math.round(c.percent) < 1 ? "<1" : Math.round(c.percent)}%</td>
                            <td className={`text-end small ${changeClass(c.change.amount)}`}>
                              {c.previous_total === 0 ? "new" : signedMoney(c.change.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <th scope="row">Total</th>
                          <td className="text-end fw-bold">{money(summary.total)}</td>
                          <td className="text-end">100%</td>
                          <td className={`text-end small fw-semibold ${changeClass(summary.change.amount)}`}>{signedMoney(summary.change.amount)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </section>
            </div>
            <div className="col-lg-5">
              <section className="card shadow-sm border-0" aria-labelledby="budget-title">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-baseline mb-3">
                    <h2 id="budget-title" className="h6 mb-0">Budgets this month</h2>
                    <Link to={`/budgets?month=${month}`} className="small">Manage</Link>
                  </div>
                  {budgets.length === 0 ? (
                    <p className="small text-muted mb-0">No budgets yet. <Link to="/budgets">Set a monthly limit</Link> for any category.</p>
                  ) : (
                    budgets.map((b) => <BudgetBar key={b.category_id} budget={b} compact />)
                  )}
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
