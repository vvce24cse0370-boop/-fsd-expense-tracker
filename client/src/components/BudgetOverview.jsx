import { AlertTriangle, TrendingUp, Wallet, Receipt } from 'lucide-react';
import { formatMoney } from '../utils/format';

export default function BudgetOverview({ group, summary }) {
  if (!summary) return null;

  const currency = group.currency || 'INR';
  const hasBudget = summary.budget !== null && summary.budget !== undefined;
  const pct = Math.min(summary.budgetUtilizationPercent || 0, 100);

  return (
    <div className="stack-lg">
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <Wallet size={16} />
            <span>Total Spent</span>
          </div>
          <div className="kpi-value">{formatMoney(summary.totalSpent, currency)}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <TrendingUp size={16} />
            <span>Trip Budget</span>
          </div>
          <div className="kpi-value">
            {hasBudget ? formatMoney(summary.budget, currency) : 'Not set'}
          </div>
        </div>

        <div className={`kpi-card ${summary.isOverBudget ? 'danger-card' : ''}`}>
          <div className="kpi-label">
            {summary.isOverBudget ? <AlertTriangle size={16} /> : <Wallet size={16} />}
            <span>{summary.isOverBudget ? 'Over Budget By' : 'Remaining Budget'}</span>
          </div>
          <div className="kpi-value">
            {hasBudget
              ? formatMoney(Math.abs(summary.remainingBudget), currency)
              : '—'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <Receipt size={16} />
            <span>Expenses Logged</span>
          </div>
          <div className="kpi-value">{summary.expenseCount}</div>
        </div>
      </div>

      {hasBudget && (
        <div className="panel">
          <div className="panel-header">
            <h4>Budget Utilization</h4>
            <span className={`badge ${summary.isOverBudget ? 'danger' : 'ok'}`}>
              {summary.budgetUtilizationPercent ?? 0}% used
            </span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${summary.isOverBudget ? 'danger' : ''}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-header">
          <h4>Spending by Category</h4>
        </div>
        {summary.categoryBreakdown.length === 0 ? (
          <p className="muted">No expenses recorded yet. Add your first expense in the Expenses tab.</p>
        ) : (
          <div className="category-bars">
            {summary.categoryBreakdown
              .slice()
              .sort((a, b) => b.amountMinor - a.amountMinor)
              .map((item) => {
                const share =
                  summary.totalSpentMinor > 0
                    ? Math.round((item.amountMinor / summary.totalSpentMinor) * 100)
                    : 0;
                return (
                  <div key={item.category} className="cat-row">
                    <div className="cat-meta">
                      <span className="cat-name">{item.category}</span>
                      <span>
                        {formatMoney(item.amount, currency)} ({share}%)
                      </span>
                    </div>
                    <div className="progress-track thin">
                      <div className="progress-fill" style={{ width: `${share}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
