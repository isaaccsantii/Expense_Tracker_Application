import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../api/client.js";
import ExpenseForm from "../components/ExpenseForm.jsx";
import ExpenseList from "../components/ExpenseList.jsx";
import MonthNav from "../components/MonthNav.jsx";
import SummaryCards from "../components/SummaryCards.jsx";
import CategoryOptions from "../components/CategoryOptions.jsx";
import { downloadCSV, expensesToCSV } from "../csv.js";
import { currentMonth, money, prettyDate, validMonth } from "../utils.js";

const DEFAULTS = { category: "all", sort: "date_desc" };

export default function Dashboard() {
  // Filters live in the URL (?month=2026-10&category=3&day=2026-10-16&q=pizza&sort=amount_desc),
  // so the Summary page's charts can link straight to a filtered list (drill-down)
  const [params, setParams] = useSearchParams();
  const month = validMonth(params.get("month"));
  const categoryFilter = params.get("category") || DEFAULTS.category;
  const day = params.get("day") || "";
  const sort = params.get("sort") || DEFAULTS.sort;
  const q = params.get("q") || "";

  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [listTotal, setListTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState(q);
  const pushedQ = useRef(q);
  const request = useRef(null);

  // Changes some filters and keeps the others. Default values are dropped so URLs stay short.
  const updateFilters = useCallback(
    (changes, options) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(changes)) {
          if (!value || value === DEFAULTS[key] || (key === "month" && value === currentMonth())) next.delete(key);
          else next.set(key, value);
        }
        return next;
      }, options);
    },
    [setParams]
  );

  useEffect(() => {
    api.get("/categories").then((res) => setCategories(res.data.categories)).catch((err) => setError(errorMessage(err)));
  }, []);

  // Loads the list, the month summary and the budget warnings together. A new load aborts the
  // previous one, so fast typing or clicking can't let an old response overwrite a newer one.
  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      // A search looks through every month; otherwise the list shows the selected month (or one day of it)
      const listParams = q ? { q, category_id: categoryFilter, sort } : { month, day, category_id: categoryFilter, sort };
      const [list, sum, budgets] = await Promise.all([
        api.get("/expenses", { params: listParams, signal: controller.signal }),
        api.get("/summary", { params: { month }, signal: controller.signal }),
        api.get("/budgets", { params: { month }, signal: controller.signal }),
      ]);
      setExpenses(list.data.expenses);
      setListTotal(list.data.total);
      setSummary(sum.data);
      setAlerts(budgets.data.budgets.filter((b) => b.status === "warning" || b.status === "over"));
      setError("");
    } catch (err) {
      if (!controller.signal.aborted) setError(errorMessage(err));
    } finally {
      if (request.current === controller) setLoading(false);
    }
  }, [month, day, categoryFilter, sort, q]);

  useEffect(() => {
    load();
    return () => request.current?.abort();
  }, [load]);

  // Search box: wait until typing pauses for 300 ms, then put the text in the URL (one request, not one per key)
  useEffect(() => {
    const text = searchText.trim();
    if (text === pushedQ.current) return;
    const timer = setTimeout(() => {
      pushedQ.current = text;
      updateFilters({ q: text, day: "" }, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText, updateFilters]);

  // If the URL's search changes some other way (Back button, Clear), show it in the box
  useEffect(() => {
    if (q !== pushedQ.current) {
      pushedQ.current = q;
      setSearchText(q);
    }
  }, [q]);

  // After any change, reload so the list, totals, breakdown and budget warnings stay in sync
  async function addExpense(values) {
    try {
      const res = await api.post("/expenses", values);
      const addedMonth = res.data.expense.expense_date.slice(0, 7);
      if (!q && addedMonth !== month) updateFilters({ month: addedMonth, day: "" }); // jump to that month
      else await load();
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }

  async function updateExpense(id, values) {
    try {
      await api.put(`/expenses/${id}`, values);
      await load();
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }

  async function deleteExpense(id) {
    try {
      await api.delete(`/expenses/${id}`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function exportCSV() {
    const name = q ? "search" : day || month;
    downloadCSV(`pocket-ledger-${name}.csv`, expensesToCSV(expenses));
  }

  const clearSearch = () => {
    setSearchText("");
    pushedQ.current = "";
    updateFilters({ q: "" });
  };
  const categoryName = categories.find((c) => String(c.category_id) === categoryFilter)?.name;
  const monthQuery = month === currentMonth() ? "" : `?month=${month}`;

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <MonthNav month={month} onChange={(m) => updateFilters({ month: m, day: "" })} title="Dashboard" />
        <form className="search-box" role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="search" className="visually-hidden">Search descriptions in all months</label>
          <input id="search" type="search" className="form-control form-control-sm" placeholder="Search all months…"
                 value={searchText} onChange={(e) => setSearchText(e.target.value)} maxLength={100} />
        </form>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-4">
        <div className="col-lg-8 order-2 order-lg-1">
          {!q && alerts.length > 0 && (
            <div className="alert budget-alert py-2 px-3" role="status">
              <div className="d-flex justify-content-between gap-2">
                <strong className="small">Budget check</strong>
                <Link to={`/budgets${monthQuery}`} className="small">See budgets</Link>
              </div>
              <ul className="list-unstyled small mb-0 mt-1">
                {alerts.map((b) => (
                  <li key={b.category_id} className={`status-${b.status}`}>
                    <span aria-hidden="true">! </span>
                    <strong>{b.category}</strong>{" "}
                    {b.status === "over"
                      ? `is ${money(-b.remaining)} over its ${money(b.monthly_limit)} budget`
                      : `has used ${b.percent}% of its ${money(b.monthly_limit)} budget`}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!q && <SummaryCards summary={summary} month={month} />}

          <div className="card shadow-sm border-0">
            <div className="card-header bg-white d-flex flex-wrap gap-2 align-items-center justify-content-between">
              <h2 className="h6 mb-0">
                {q ? <>Results for “{q}” <span className="text-muted fw-normal">in all months</span></> : "Expenses"}{" "}
                <span className="text-muted fw-normal">({expenses.length} · {money(listTotal)})</span>
              </h2>
              <div className="d-flex flex-wrap gap-2">
                <select className="form-select form-select-sm w-auto" aria-label="Filter by category" value={categoryFilter}
                        onChange={(e) => updateFilters({ category: e.target.value })}>
                  <option value="all">All categories</option>
                  <CategoryOptions categories={categories} />
                </select>
                <select className="form-select form-select-sm w-auto" aria-label="Sort expenses" value={sort}
                        onChange={(e) => updateFilters({ sort: e.target.value })}>
                  <option value="date_desc">Newest first</option>
                  <option value="date_asc">Oldest first</option>
                  <option value="amount_desc">Highest amount</option>
                  <option value="amount_asc">Lowest amount</option>
                </select>
                <button className="btn btn-sm btn-outline-brand" onClick={exportCSV} disabled={expenses.length === 0}
                        title="Download the expenses in this list as a CSV file">Export CSV</button>
              </div>
            </div>

            {(q || day || categoryFilter !== "all") && (
              <div className="filter-bar px-3 py-2 d-flex flex-wrap align-items-center gap-2 small">
                <span className="text-muted">Showing:</span>
                {q && (
                  <button className="chip" onClick={clearSearch} aria-label={`Clear search for ${q}`}>
                    Search “{q}” <span aria-hidden="true">×</span>
                  </button>
                )}
                {categoryFilter !== "all" && (
                  <button className="chip" onClick={() => updateFilters({ category: "all" })} aria-label="Clear category filter">
                    {categoryName || "Category"} <span aria-hidden="true">×</span>
                  </button>
                )}
                {day && (
                  <button className="chip" onClick={() => updateFilters({ day: "" })} aria-label="Clear day filter">
                    {prettyDate(day)} <span aria-hidden="true">×</span>
                  </button>
                )}
                {!q && <Link to={`/summary${monthQuery}`} className="ms-auto">Back to summary</Link>}
              </div>
            )}

            {loading && expenses.length === 0 ? (
              <p className="text-muted p-3 mb-0">Loading…</p>
            ) : (
              <div className={loading ? "is-loading" : ""}>
                <ExpenseList expenses={expenses} categories={categories} onUpdate={updateExpense} onDelete={deleteExpense} />
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-4 order-1 order-lg-2">
          <div className="card shadow-sm border-0 sticky-lg-top" style={{ top: "1rem" }}>
            <div className="card-body">
              <h2 className="h5 mb-3">Add an expense</h2>
              <ExpenseForm categories={categories} onSubmit={addExpense} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
