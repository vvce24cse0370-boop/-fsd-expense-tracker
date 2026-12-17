const { fromMinorUnits } = require('./money');

/**
 * Compute net balances (in integer minor units) for each member from expenses and settlements.
 * Positive net => member is owed money (creditor).
 * Negative net => member owes money (debtor).
 *
 * @param {string[]} memberIds
 * @param {Array<{ paidBy: string, amountMinor: number, splits: Array<{ user: string, amountMinor: number }> }>} expenses
 * @param {Array<{ fromUser: string, toUser: string, amountMinor: number }>} settlements
 * @returns {Map<string, number>}
 */
function computeNetBalances(memberIds, expenses, settlements = []) {
  const balances = new Map();
  for (const id of memberIds) {
    balances.set(String(id), 0);
  }

  const addDelta = (userId, delta) => {
    const key = String(userId);
    balances.set(key, (balances.get(key) || 0) + delta);
  };

  for (const expense of expenses) {
    addDelta(expense.paidBy, expense.amountMinor);
    for (const split of expense.splits) {
      addDelta(split.user, -split.amountMinor);
    }
  }

  // When fromUser pays toUser in a settlement, fromUser's debt decreases (+delta)
  // and toUser's owed credit decreases (-delta).
  for (const settlement of settlements) {
    addDelta(settlement.fromUser, settlement.amountMinor);
    addDelta(settlement.toUser, -settlement.amountMinor);
  }

  return balances;
}

/**
 * Greedy minimum-cash-flow debt simplification.
 * Matches largest debtor with largest creditor until all balances settle to zero.
 *
 * @param {Map<string, number>} netBalances
 * @returns {Array<{ from: string, to: string, amountMinor: number, amount: number }>}
 */
function simplifyDebts(netBalances) {
  const creditors = [];
  const debtors = [];

  for (const [userId, balance] of netBalances.entries()) {
    if (balance > 0) {
      creditors.push({ userId, amount: balance });
    } else if (balance < 0) {
      debtors.push({ userId, amount: -balance });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));
  debtors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settled = Math.min(debtor.amount, creditor.amount);

    if (settled > 0) {
      transfers.push({
        from: debtor.userId,
        to: creditor.userId,
        amountMinor: settled,
        amount: fromMinorUnits(settled),
      });
    }

    debtor.amount -= settled;
    creditor.amount -= settled;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return transfers;
}

module.exports = {
  computeNetBalances,
  simplifyDebts,
};
