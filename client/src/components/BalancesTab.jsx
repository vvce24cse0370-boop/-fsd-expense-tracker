import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { PAYMENT_METHODS, formatDate, formatMoney } from '../utils/format';

function uid(userObj) {
  return userObj?.id || userObj?._id || String(userObj || '');
}

export default function BalancesTab({ group, currentUser, onMutated }) {
  const members = group.members || [];
  const currency = group.currency || 'INR';

  const [memberBalances, setMemberBalances] = useState([]);
  const [simplified, setSimplified] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Settlement form
  const [fromUser, setFromUser] = useState(currentUser.id);
  const [toUser, setToUser] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('upi');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [balRes, setRes] = await Promise.all([
        api.getBalances(group.id),
        api.listSettlements(group.id),
      ]);
      setMemberBalances(balRes.data.memberBalances || []);
      setSimplified(balRes.data.simplifiedTransactions || []);
      setSettlements(setRes.data.settlements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    const other = members.find((m) => uid(m.user) !== currentUser.id);
    setFromUser(currentUser.id);
    setToUser(other ? uid(other.user) : '');
  }, [group.id]);

  function prefillSettlement(tx) {
    setFromUser(tx.from.id);
    setToUser(tx.to.id);
    setAmount(String(tx.amount));
    setNote('Simplified balance settlement');
  }

  async function handleRecordSettlement(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createSettlement(group.id, {
        fromUser,
        toUser,
        amount: Number(amount),
        method,
        note: note.trim(),
      });
      setAmount('');
      setNote('');
      await loadData();
      onMutated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteSettlement(settlementId) {
    setError('');
    try {
      await api.deleteSettlement(group.id, settlementId);
      await loadData();
      onMutated();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <p className="muted">Calculating group balances...</p>;
  }

  return (
    <div className="stack-lg">
      {error && <div className="alert error">{error}</div>}

      <div className="panel">
        <div className="panel-header">
          <h4>Member Net Balances</h4>
        </div>
        <div className="balance-grid">
          {memberBalances.map((item) => (
            <div key={item.user.id} className={`balance-card ${item.status}`}>
              <div className="balance-name">{item.user.name}</div>
              <div className="balance-amount">
                {item.netMinor === 0
                  ? 'Settled up'
                  : item.status === 'owed'
                    ? `+${formatMoney(item.net, currency)}`
                    : `-${formatMoney(Math.abs(item.net), currency)}`}
              </div>
              <span className="muted sm">
                {item.status === 'owed'
                  ? 'Gets back'
                  : item.status === 'owes'
                    ? 'Owes group'
                    : 'Zero balance'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="split-layout">
        <div className="panel">
          <div className="panel-header">
            <h4>Simplified Settlement Plan</h4>
            <span className="badge">{simplified.length} transfer(s)</span>
          </div>

          {simplified.length === 0 ? (
            <div className="settled-banner">
              <CheckCircle2 size={20} />
              <span>Everyone in this group is completely settled up!</span>
            </div>
          ) : (
            <div className="item-list">
              {simplified.map((tx, idx) => (
                <div key={`${tx.from.id}-${tx.to.id}-${idx}`} className="list-item">
                  <div className="tx-flow">
                    <strong>{tx.from.name}</strong>
                    <ArrowRight size={15} />
                    <strong>{tx.to.name}</strong>
                  </div>
                  <div className="item-right">
                    <strong className="amount-tag">{formatMoney(tx.amount, currency)}</strong>
                    <button
                      type="button"
                      className="btn primary sm"
                      onClick={() => prefillSettlement(tx)}
                    >
                      Settle Up
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h4>Record Settlement Payment</h4>
          </div>

          <form onSubmit={handleRecordSettlement} className="stack">
            <div className="grid-2">
              <label className="field">
                <span>From (Payer)</span>
                <select value={fromUser} onChange={(e) => setFromUser(e.target.value)}>
                  {members.map((m) => (
                    <option key={uid(m.user)} value={uid(m.user)}>
                      {m.user.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>To (Recipient)</span>
                <select value={toUser} required onChange={(e) => setToUser(e.target.value)}>
                  <option value="">Select member</option>
                  {members.map((m) => (
                    <option key={uid(m.user)} value={uid(m.user)}>
                      {m.user.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid-2">
              <label className="field">
                <span>Amount ({currency})</span>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  placeholder="500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>

              <label className="field">
                <span>Method</span>
                <select value={method} onChange={(e) => setMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm.value} value={pm.value}>
                      {pm.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span>Note (optional)</span>
              <input
                type="text"
                placeholder="GPay ref / cash handover"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>

            <button type="submit" className="btn primary" disabled={submitting}>
              {submitting ? 'Recording...' : 'Record Payment'}
            </button>
          </form>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h4>Settlement History</h4>
        </div>
        {settlements.length === 0 ? (
          <p className="muted">No settlements recorded yet.</p>
        ) : (
          <div className="item-list">
            {settlements.map((s) => (
              <div key={s.id} className="list-item">
                <div>
                  <div className="tx-flow">
                    <strong>{s.fromUser?.name || 'Member'}</strong>
                    <span>paid</span>
                    <strong>{s.toUser?.name || 'Member'}</strong>
                    <span className="badge subtle">{s.method}</span>
                  </div>
                  <div className="muted sm">
                    {formatDate(s.settledAt || s.createdAt)}
                    {s.note ? ` · ${s.note}` : ''}
                  </div>
                </div>
                <div className="item-right">
                  <strong className="amount-tag">{formatMoney(s.amount, currency)}</strong>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Delete settlement"
                    onClick={() => handleDeleteSettlement(s.id)}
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
