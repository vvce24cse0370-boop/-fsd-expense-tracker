import { useState } from 'react';
import { Wallet, ArrowRightLeft, PieChart, ShieldCheck } from 'lucide-react';
import { api, setAuthSession } from '../api/client';

export default function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ name: name.trim(), email: email.trim(), password })
          : await api.login({ email: email.trim(), password });

      setAuthSession(res.data.token, res.data.user);
      onAuthSuccess(res.data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-hero">
        <div className="brand-pill">
          <Wallet size={18} />
          <span>SplitTrip</span>
        </div>
        <h1>Split group expenses &amp; manage trip budgets effortlessly.</h1>
        <p className="hero-subtitle">
          Built on Node.js, Express, MongoDB, and React with integer-precision split math and greedy
          debt simplification.
        </p>

        <div className="feature-list">
          <div className="feature-item">
            <ArrowRightLeft size={18} />
            <div>
              <strong>Debt Simplification</strong>
              <span>Minimizes group transfers automatically</span>
            </div>
          </div>
          <div className="feature-item">
            <PieChart size={18} />
            <div>
              <strong>Trip Budget Tracking</strong>
              <span>Live category breakdown &amp; utilization alerts</span>
            </div>
          </div>
          <div className="feature-item">
            <ShieldCheck size={18} />
            <div>
              <strong>Equal, Exact &amp; % Splits</strong>
              <span>Zero rounding drift with paise/cent precision</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <div className="tab-switch">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          {mode === 'register' && (
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                required
                minLength={2}
                placeholder="e.g. Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              required
              placeholder="aarav@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <div className="alert error">{error}</div>}

          <button type="submit" className="btn primary full" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'register' ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
