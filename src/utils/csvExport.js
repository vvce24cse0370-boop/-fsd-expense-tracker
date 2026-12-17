const { fromMinorUnits } = require('./money');

function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Convert populated expense documents into a downloadable CSV string.
 */
function expensesToCsv(expenses) {
  const headers = [
    'Expense ID',
    'Title',
    'Category',
    'Amount',
    'Currency',
    'Split Type',
    'Paid By',
    'Participants',
    'Date',
    'Notes',
  ];

  const rows = expenses.map((exp) => {
    const paidByName = exp.paidBy?.name || exp.paidBy?.email || String(exp.paidBy);
    const participants = (exp.splits || [])
      .map((s) => `${s.user?.name || s.user}:${fromMinorUnits(s.amountMinor)}`)
      .join('; ');

    return [
      exp._id,
      exp.title,
      exp.category,
      fromMinorUnits(exp.amountMinor),
      exp.currency,
      exp.splitType,
      paidByName,
      participants,
      new Date(exp.expenseDate || exp.createdAt).toISOString().slice(0, 10),
      exp.notes || '',
    ].map(escapeCsvCell).join(',');
  });

  return [headers.join(','), ...rows].join('\r\n');
}

module.exports = { expensesToCsv };
