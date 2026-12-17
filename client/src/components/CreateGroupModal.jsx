import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api/client';

export default function CreateGroupModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [budget, setBudget] = useState('');
  const [memberEmailsText, setMemberEmailsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const memberEmails = memberEmailsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: name.trim(),
        description: description.trim(),
        currency: currency.trim().toUpperCase(),
        budget: budget ? Number(budget) : null,
        memberEmails,
      };

      const res = await api.createGroup(payload);
      onCreated(res.data.group);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Create Trip / Expense Group</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Group Name *</span>
            <input
              type="text"
              required
              minLength={2}
              placeholder="e.g. Goa Trip 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Description</span>
            <input
              type="text"
              placeholder="4-day semester break trip"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <div className="grid-2">
            <label className="field">
              <span>Currency (3-letter)</span>
              <input
                type="text"
                maxLength={3}
                minLength={3}
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              />
            </label>

            <label className="field">
              <span>Trip Budget (optional)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="25000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span>Invite Registered Members (comma-separated emails)</span>
            <input
              type="text"
              placeholder="priya@example.com, rohan@example.com"
              value={memberEmailsText}
              onChange={(e) => setMemberEmailsText(e.target.value)}
            />
          </label>

          {error && <div className="alert error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
