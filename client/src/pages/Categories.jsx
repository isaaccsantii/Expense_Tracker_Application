import { useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";

// Colors offered for new categories; the first one not already in use is preselected
const PALETTE = ["#7b2cbf", "#bc6c25", "#0096c7", "#d62828", "#588157", "#ff8fab", "#264653", "#c9a227"];

function CategoryForm({ initial, usedColors = [], onSave, onCancel, submitLabel }) {
  const [name, setName] = useState(initial?.name || "");
  const [color, setColor] = useState(initial?.color || PALETTE.find((c) => !usedColors.includes(c)) || PALETTE[0]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const idp = initial ? `edit-${initial.category_id}` : "new-cat";

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError("Give the category a name.");
    if (trimmed.length > 30) return setError("Names can be at most 30 characters.");
    setSaving(true);
    setError("");
    try {
      await onSave({ name: trimmed, color });
      if (!initial) setName("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {error && <div className="alert alert-danger py-1 px-2 small mb-2">{error}</div>}
      <div className="d-flex flex-wrap gap-2 align-items-end">
        <div className="flex-grow-1">
          <label htmlFor={`${idp}-name`} className={initial ? "visually-hidden" : "form-label small mb-1"}>Name</label>
          <input id={`${idp}-name`} className="form-control" maxLength={30} placeholder="e.g. Coffee"
                 value={name} onChange={(e) => setName(e.target.value)} autoFocus={Boolean(initial)} />
        </div>
        <div>
          <label htmlFor={`${idp}-color`} className={initial ? "visually-hidden" : "form-label small mb-1 d-block"}>Color</label>
          <input id={`${idp}-color`} type="color" className="form-control form-control-color" value={color}
                 onChange={(e) => setColor(e.target.value)} title="Choose a color" />
        </div>
        <button className="btn btn-brand" disabled={saving}>{saving ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const res = await api.get("/categories");
      setCategories(res.data.categories);
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addCategory(values) {
    try {
      const res = await api.post("/categories", values);
      setNotice(`Added "${res.data.category.name}". It's now in the expense form, filters, charts and budgets.`);
      await load();
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }

  async function updateCategory(id, values) {
    try {
      await api.put(`/categories/${id}`, values);
      setEditingId(null);
      setNotice("Category updated.");
      await load();
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }

  async function deleteCategory(c) {
    const moved = c.expense_count
      ? ` Its ${c.expense_count} ${c.expense_count === 1 ? "expense" : "expenses"} will move to Other, and any budget for it will be removed.`
      : "";
    if (!window.confirm(`Delete "${c.name}"?${moved}`)) return;
    try {
      const res = await api.delete(`/categories/${c.category_id}`);
      const n = res.data.movedExpenses;
      setNotice(`Deleted "${c.name}".${n ? ` ${n} ${n === 1 ? "expense was" : "expenses were"} moved to Other.` : ""}`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const custom = categories.filter((c) => c.is_custom);
  const builtIn = categories.filter((c) => !c.is_custom);

  return (
    <>
      <h1 className="h4 mb-1">Categories</h1>
      <p className="text-muted small mb-3">
        Add your own categories alongside the built-in ones. They work everywhere: the expense form, filters, charts and budgets.
      </p>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {notice && <div className="alert alert-success py-2" role="status">{notice}</div>}

      <div className="row g-4">
        <div className="col-lg-7">
          <section className="card shadow-sm border-0 mb-4" aria-labelledby="add-cat-title">
            <div className="card-body">
              <h2 id="add-cat-title" className="h5 mb-3">Add a category</h2>
              {/* key: start a fresh form (with the next unused color) whenever the list changes size */}
              <CategoryForm key={categories.length} submitLabel="Add category" usedColors={categories.map((c) => c.color)}
                            onSave={addCategory} />
            </div>
          </section>

          <section className="card shadow-sm border-0" aria-labelledby="your-cat-title">
            <div className="card-header bg-white">
              <h2 id="your-cat-title" className="h6 mb-0">Your categories <span className="text-muted fw-normal">({custom.length})</span></h2>
            </div>
            {loading ? (
              <p className="text-muted p-3 mb-0">Loading…</p>
            ) : custom.length === 0 ? (
              <div className="empty-state text-center p-4 rounded">You haven't added any categories yet.</div>
            ) : (
              <ul className="list-unstyled mb-0">
                {custom.map((c) => (
                  <li key={c.category_id} className="expense-row px-3 py-2">
                    {editingId === c.category_id ? (
                      <div className="py-1">
                        <CategoryForm initial={c} submitLabel="Save" onSave={(values) => updateCategory(c.category_id, values)}
                                      onCancel={() => setEditingId(null)} />
                      </div>
                    ) : (
                      <div className="d-flex align-items-center gap-3">
                        <span className="cat-swatch" style={{ background: c.color }} aria-hidden="true" />
                        <div className="flex-grow-1 min-w-0">
                          <div className="fw-semibold text-truncate">{c.name}</div>
                          <div className="small text-muted">{c.expense_count} {c.expense_count === 1 ? "expense" : "expenses"}</div>
                        </div>
                        <div className="d-flex gap-1">
                          <button className="btn btn-sm btn-outline-secondary" onClick={() => { setEditingId(c.category_id); setNotice(""); }}
                                  aria-label={`Edit ${c.name}`}>Edit</button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteCategory(c)}
                                  aria-label={`Delete ${c.name}`}>Delete</button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="col-lg-5">
          <section className="card shadow-sm border-0" aria-labelledby="builtin-title">
            <div className="card-body">
              <h2 id="builtin-title" className="h6 mb-1">Built-in categories</h2>
              <p className="small text-muted">Shared by every account, so they can't be renamed or deleted.</p>
              <ul className="list-unstyled d-flex flex-wrap gap-2 mb-0">
                {builtIn.map((c) => (
                  <li key={c.category_id} className="category-chip">
                    <span className="cat-dot me-2" style={{ background: c.color }} aria-hidden="true" />{c.name}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
