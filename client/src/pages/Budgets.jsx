import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client.js";
import BudgetBar from "../components/BudgetBar.jsx";
import MonthNav from "../components/MonthNav.jsx";
import useMonthParam from "../hooks/useMonthParam.js";
import { money, monthName } from "../utils.js";

const MONEY = /^\d+(\.\d{1,2})?$/;

// Inline form for a budget amount, used by "Set a budget" and by Edit
function LimitForm({ initial = "", categories, onSave, onCancel, submitLabel }) {
  const [categoryId, setCategoryId] = useState(categories ? "" : null);
  const [amount, setAmount] = useState(initial === "" ? "" : String(initial));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (categories && !categoryId) return setError("Pick a category.");
    if (!MONEY.test(amount.trim()) || Number(amount) <= 0) return setError("Enter a monthly limit greater than 0, like 150.");
    setSaving(true);
    setError("");
    try {
      await onSave(categoryId, amount.trim());
      if (categories) {
        setCategoryId("");
        setAmount("");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="limit-form">
      {error && <div className="alert alert-danger py-1 px-2 small mb-2">{error}</div>}
      <div className="d-flex flex-wrap gap-2 align-items-end">
        {categories && (
          <div className="flex-grow-1">
            <label htmlFor="budget-category" className="form-label small mb-1">Category</label>
            <select id="budget-category" className="form-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Choose…</option>
              {categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.category}</option>)}
            </select>
          </div>
        )}
        <div style={{ maxWidth: 170 }}>
          <label htmlFor={categories ? "budget-amount" : undefined} className={categories ? "form-label small mb-1" : "visually-hidden"}>
            Monthly limit
          </label>
          <div className="input-group">
            <span className="input-group-text">$</span>
            <input id={categories ? "budget-amount" : undefined} className="form-control" inputMode="decimal" placeholder="0.00"
                   aria-label="Monthly limit" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus={!categories} />
          </div>
        </div>
        <button className="btn btn-brand" disabled={saving}>{saving ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export default function Budgets() {
  const [month, setMonth] = useMonthParam();
  const [data, setData] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (signal) => {
    try {
      const res = await api.get("/budgets", { params: { month }, signal });
      setData(res.data);
      setError("");
    } catch (err) {
      if (!signal?.aborted) setError(errorMessage(err));
    }
  }, [month]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function saveLimit(categoryId, amount) {
    try {
      await api.put(`/budgets/${categoryId}`, { monthly_limit: amount });
      setEditingId(null);
      setNotice("Budget saved.");
      await load();
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }

  async function removeBudget(budget) {
    if (!window.confirm(`Remove the ${money(budget.monthly_limit)} budget for ${budget.category}?`)) return;
    try {
      await api.delete(`/budgets/${budget.category_id}`);
      setNotice(`Removed the ${budget.category} budget.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (!data) return error ? <div className="alert alert-danger py-2">{error}</div> : <p className="text-muted">Loading…</p>;

  const budgeted = data.budgets.filter((b) => b.monthly_limit);
  const unbudgeted = data.budgets.filter((b) => !b.monthly_limit);
  const { totals } = data;

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <MonthNav month={month} onChange={setMonth} title="Budgets" />
        <span className="text-muted small">Budgets</span>
      </div>
      <p className="text-muted small mb-3">
        A budget is a monthly limit for one category. You'll see a warning at {data.warningAt}% and again if you go over.
      </p>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {notice && <div className="alert alert-success py-2" role="status">{notice}</div>}

      <div className="row g-4">
        <div className="col-lg-8">
          <section className="card shadow-sm border-0" aria-labelledby="budgets-title">
            <div className="card-header bg-white d-flex flex-wrap justify-content-between gap-2 align-items-baseline">
              <h2 id="budgets-title" className="h6 mb-0">{monthName(month)} budgets</h2>
              {budgeted.length > 0 && (
                <span className="small text-muted">
                  {money(totals.spent)} of {money(totals.limit)} budgeted
                  {totals.over > 0 && <> · <span className="text-over fw-semibold">{totals.over} over</span></>}
                  {totals.warning > 0 && <> · <span className="text-warn fw-semibold">{totals.warning} near the limit</span></>}
                </span>
              )}
            </div>
            {budgeted.length === 0 ? (
              <div className="empty-state text-center p-4 rounded">No budgets yet. Set your first one with the form.</div>
            ) : (
              <ul className="list-unstyled mb-0">
                {budgeted.map((b) => (
                  <li key={b.category_id} className="budget-row p-3">
                    <BudgetBar
                      budget={b}
                      actions={editingId !== b.category_id && (
                        <div className="d-flex gap-1">
                          <Link className="btn btn-sm btn-link" to={`/?month=${month}&category=${b.category_id}`}>View expenses</Link>
                          <button className="btn btn-sm btn-outline-secondary" onClick={() => { setEditingId(b.category_id); setNotice(""); }}
                                  aria-label={`Edit the ${b.category} budget`}>Edit</button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => removeBudget(b)}
                                  aria-label={`Remove the ${b.category} budget`}>Remove</button>
                        </div>
                      )}
                    />
                    {editingId === b.category_id && (
                      <div className="mt-2">
                        <LimitForm initial={b.monthly_limit} submitLabel="Save"
                                   onSave={(_, amount) => saveLimit(b.category_id, amount)} onCancel={() => setEditingId(null)} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="col-lg-4">
          <section className="card shadow-sm border-0 mb-4" aria-labelledby="set-budget-title">
            <div className="card-body">
              <h2 id="set-budget-title" className="h5 mb-3">Set a budget</h2>
              {unbudgeted.length === 0 ? (
                <p className="small text-muted mb-0">Every category has a budget.</p>
              ) : (
                <LimitForm categories={unbudgeted} submitLabel="Save budget" onSave={saveLimit} />
              )}
            </div>
          </section>
          {unbudgeted.some((c) => c.spent > 0) && (
            <section className="card shadow-sm border-0" aria-labelledby="no-budget-title">
              <div className="card-body">
                <h2 id="no-budget-title" className="h6 mb-2">Spending with no budget</h2>
                <ul className="list-unstyled small mb-0">
                  {unbudgeted.filter((c) => c.spent > 0).map((c) => (
                    <li key={c.category_id} className="d-flex justify-content-between py-1">
                      <span><span className="cat-dot me-2" style={{ background: c.color }} aria-hidden="true" />{c.category}</span>
                      <span>{money(c.spent)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
