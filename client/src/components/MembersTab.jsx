import { useState } from 'react';
import { UserPlus, UserMinus, Shield } from 'lucide-react';
import { api } from '../api/client';

function uid(userObj) {
  return userObj?.id || userObj?._id || String(userObj || '');
}

export default function MembersTab({ group, currentUser, onUpdated }) {
  const members = group.members || [];
  const currentMembership = members.find((m) => uid(m.user) === currentUser.id);
  const isAdmin = currentMembership?.role === 'admin';

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleAddMember(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await api.addMember(group.id, { email: email.trim(), role });
      setEmail('');
      setSuccess('Member added to the group.');
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRemoveMember(targetId) {
    setError('');
    setSuccess('');
    try {
      await api.removeMember(group.id, targetId);
      setSuccess('Member removed from the group.');
      onUpdated();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="split-layout">
      <div className="panel">
        <div className="panel-header">
          <h4>Group Members ({members.length})</h4>
        </div>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <div className="item-list">
          {members.map((m) => {
            const memberId = uid(m.user);
            const isSelf = memberId === currentUser.id;
            return (
              <div key={memberId} className="list-item">
                <div>
                  <div className="item-title-row">
                    <strong>{m.user?.name}</strong>
                    {isSelf && <span className="badge subtle">You</span>}
                    {m.role === 'admin' && (
                      <span className="badge">
                        <Shield size={11} /> Admin
                      </span>
                    )}
                  </div>
                  <div className="muted sm">{m.user?.email}</div>
                </div>

                {(isAdmin || isSelf) && (
                  <button
                    type="button"
                    className="btn ghost sm danger-text"
                    onClick={() => handleRemoveMember(memberId)}
                  >
                    <UserMinus size={14} />
                    <span>{isSelf ? 'Leave' : 'Remove'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h4>Add Member</h4>
        </div>
        {!isAdmin ? (
          <p className="muted">Only group admins can invite new members.</p>
        ) : (
          <form onSubmit={handleAddMember} className="stack">
            <label className="field">
              <span>Registered User Email</span>
              <input
                type="email"
                required
                placeholder="friend@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Role</span>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </label>

            <button type="submit" className="btn primary" disabled={loading}>
              <UserPlus size={16} />
              <span>{loading ? 'Adding...' : 'Add to Group'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
