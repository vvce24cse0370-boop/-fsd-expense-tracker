import { useEffect, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EXPENSE_CATEGORIES, formatDate, formatMoney } from '../utils/format';

function uid(userObj) {
  return userObj?.id || userObj?._id || String(userObj || '');
}

export default function ExpensesTab({ group, currentUser, onMutated }) {
  const members = group.members || [];
  const currency = group.currency || 'INR';

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [error, setError] = useState('');

  // New expense form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('food');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(currentUser.id);
  const [splitType, setSplitType] = useState('equal');
  const [selectedIds, setSelectedIds] = useState(() => members.map((m) => uid(m.user)));
  const [customValues, setCustomValues] = useState({});
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedIds(members.map((m) => uid(m.user)));
  }, [group.id, members.length]);

  async function loadExpenses() {
    setLoading(true);
    try {
      const res = await api.listExpenses(group.id, {
        search: search.trim(),
        category: categoryFilter,
        limit: 50,
      });
      setExpenses(res.data.expenses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExpenses();
  }, [group.id, categoryFilter]);

  function toggleParticipant(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const numericAmount = Number(amount);
      const payload = {
        title: title.trim(),
        category,
        amount: numericAmount,
        paidBy,
        splitType,
        notes: notes.trim(),
      };

      if (splitType === 'equal') {
        payload.participantIds = selectedIds;
      } else if (splitType === 'exact') {
        payload.splits = members
          .filter((m) => selectedIds.includes(uid(m.user)))
          .map((m) => ({
            user: uid(m.user),
            amount: Number(customValues[uid(m.user)] || 0),
          }));
      } else if (splitType === 'percentage') {
        payload.splits = members
          .filter((m) => selectedIds.includes(uid(m.user)))
          .map((m) => ({
            user: uid(m.user),
            percentage: Number(customValues[uid(m.user)] || 0),
          }));
      }

      await api.createExpense(group.id, payload);
      setTitle('');
      setAmount('');
      setNotes('');
      setCustomValues({});
      await loadExpenses();
      onMutated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(expenseId) {
    setError('');
    try {
      await api.deleteExpense(group.id, expenseId);
      await loadExpenses();
      onMutated();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExportCsv() {
    setError('');
    try {
      await api.exportExpensesCsv(group.id, group.name);
    } catch (err) {
      setError(err.message);
    }
  }

  const activeTotal = selectedIds.reduce(
    (sum, id) => sum + Number(customValues[id] || 0),
    0
  );

  return (
    <div className="split-layout">
      <div className="panel">
        <div className="panel-header">
          <h4>Add Expense</h4>
        </div>

        <form onSubmit={handleAddExpense} className="stack">
          <label className="field">
            <span>Title *</span>
            <input
              type="text"
              required
              placeholder="e.g. Beach Shack Dinner"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="grid-2">
            <label className="field">
              <span>Amount ({currency}) *</span>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="1500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Paid By</span>
              <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                {members.map((m) => (
                  <option key={uid(m.user)} value={uid(m.user)}>
                    {m.user.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Split Type</span>
              <select value={splitType} onChange={(e) => setSplitType(e.target.value)}>
                <option value="equal">Equal Split</option>
                <option value="exact">Exact Amounts</option>
                <option value="percentage">Percentage (%)</option>
              </select>
            </label>
          </div>

          <div className="split-box">
            <div className="split-box-header">
              <span>Participants ({selectedIds.length})</span>
              {splitType === 'exact' && (
                <span className="muted">
                  Allocated: {formatMoney(activeTotal, currency)} /{' '}
                  {formatMoney(Number(amount || 0), currency)}
                </span>
              )}
              {splitType === 'percentage' && (
                <span className="muted">Allocated: {activeTotal.toFixed(1)}% / 100%</span>
              )}
            </div>

            {members.map((m) => {
              const id = uid(m.user);
              const checked = selectedIds.includes(id);
              return (
                <div key={id} className="split-member-row">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleParticipant(id)}
                    />
                    <span>{m.user.name}</span>
                  </label>

                  {splitType !== 'equal' && checked && (
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="mini-input"
                      placeholder={splitType === 'percentage' ? '%' : currency}
                      value={customValues[id] ?? ''}
                      onChange={(e) =>
                        setCustomValues((prev) => ({ ...prev, [id]: e.target.value }))
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>

          <label className="field">
            <span>Notes (optional)</span>
            <input
              type="text"
              placeholder="Receipt #42 or extra details"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          {error && <div className="alert error">{error}</div>}

          <button type="submit" className="btn primary" disabled={submitting}>
            <Plus size={16} />
            <span>{submitting ? 'Saving...' : 'Add Expense'}</span>
          </button>
        </form>
      </div>

      <div className="panel">
        <div className="panel-header wrap">
          <h4>Group Expenses</h4>
          <button type="button" className="btn ghost sm" onClick={handleExportCsv}>
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>

        <form
          className="filter-bar"
          onSubmit={(e) => {
            e.preventDefault();
            loadExpenses();
          }}
        >
          <div className="search-wrap">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search expenses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
          <button type="submit" className="btn ghost sm">
            Filter
          </button>
        </form>

        {loading ? (
          <p className="muted">Loading expenses...</p>
        ) : expenses.length === 0 ? (
          <p className="muted">No expenses match your filter.</p>
        ) : (
          <div className="item-list">
            {expenses.map((exp) => (
              <div key={exp.id} className="list-item">
                <div className="item-main">
                  <div className="item-title-row">
                    <strong>{exp.title}</strong>
                    <span className="badge">{exp.category}</span>
                    <span className="badge subtle">{exp.splitType}</span>
                  </div>
                  <div className="muted sm">
                    Paid by <strong>{exp.paidBy?.name || 'Member'}</strong> on{' '}
                    {formatDate(exp.expenseDate || exp.createdAt)}
                    {exp.notes ? ` · ${exp.notes}` : ''}
                  </div>
                  <div className="split-chips">
                    {(exp.splits || []).map((s) => (
                      <span key={uid(s.user)} className="chip">
                        {s.user?.name || 'Member'}: {formatMoney(s.amount, currency)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="item-right">
                  <strong className="amount-tag">
                    {formatMoney(exp.amount, currency)}
                  </strong>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Delete expense"
                    onClick={() => handleDelete(exp.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
