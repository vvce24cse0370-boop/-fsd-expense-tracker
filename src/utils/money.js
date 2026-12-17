const ApiError = require('./ApiError');

/**
 * Convert a decimal currency amount (e.g. 125.50) to integer minor units (e.g. 12550 paise/cents).
 */
function toMinorUnits(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, 'Amount must be a positive finite number');
  }
  const minor = Math.round(amount * 100);
  if (minor <= 0) {
    throw new ApiError(400, 'Amount must be at least 0.01');
  }
  return minor;
}

/**
 * Convert integer minor units back to a 2-decimal number.
 */
function fromMinorUnits(minorUnits) {
  return Number((minorUnits / 100).toFixed(2));
}

/**
 * Compute per-participant owed amounts in integer minor units for equal, exact, or percentage splits.
 * Guarantees that the sum of returned split amounts equals totalMinor exactly.
 *
 * @param {object} params
 * @param {number} params.totalMinor
 * @param {'equal'|'exact'|'percentage'} params.splitType
 * @param {string[]} params.participantIds - Used for equal splits
 * @param {Array<{ user: string, amount?: number, percentage?: number }>} params.splits - Used for exact/percentage
 * @returns {Array<{ user: string, amountMinor: number }>}
 */
function computeSplits({ totalMinor, splitType, participantIds = [], splits = [] }) {
  if (!Number.isInteger(totalMinor) || totalMinor <= 0) {
    throw new ApiError(400, 'Total amount in minor units must be a positive integer');
  }

  if (splitType === 'equal') {
    const uniqueIds = [...new Set(participantIds.map(String))];
    if (uniqueIds.length === 0) {
      throw new ApiError(400, 'At least one participant is required for an equal split');
    }

    const baseShare = Math.floor(totalMinor / uniqueIds.length);
    let remainder = totalMinor % uniqueIds.length;

    return uniqueIds.map((userId) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      return { user: userId, amountMinor: baseShare + extra };
    });
  }

  if (!Array.isArray(splits) || splits.length === 0) {
    throw new ApiError(400, `Splits array is required for splitType "${splitType}"`);
  }

  const seen = new Set();
  for (const item of splits) {
    const uid = String(item.user);
    if (seen.has(uid)) {
      throw new ApiError(400, 'Duplicate user found in splits');
    }
    seen.add(uid);
  }

  if (splitType === 'exact') {
    const computed = splits.map((item) => {
      if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount < 0) {
        throw new ApiError(400, 'Each exact split amount must be a non-negative number');
      }
      return { user: String(item.user), amountMinor: Math.round(item.amount * 100) };
    });

    const sum = computed.reduce((acc, s) => acc + s.amountMinor, 0);
    if (sum !== totalMinor) {
      throw new ApiError(
        400,
        `Exact split amounts (${fromMinorUnits(sum)}) must equal total expense (${fromMinorUnits(totalMinor)})`
      );
    }
    return computed;
  }

  if (splitType === 'percentage') {
    const totalPctHundredths = splits.reduce((acc, item) => {
      if (typeof item.percentage !== 'number' || !Number.isFinite(item.percentage) || item.percentage < 0) {
        throw new ApiError(400, 'Each percentage split must be a non-negative number');
      }
      return acc + Math.round(item.percentage * 100);
    }, 0);

    if (totalPctHundredths !== 10000) {
      throw new ApiError(400, 'Percentage splits must sum to exactly 100%');
    }

    // Largest-remainder (Hamilton) method so shares sum exactly to totalMinor
    const withRemainders = splits.map((item, idx) => {
      const exactNumerator = totalMinor * Math.round(item.percentage * 100);
      const floored = Math.floor(exactNumerator / 10000);
      const rem = exactNumerator % 10000;
      return { user: String(item.user), floored, rem, idx };
    });

    const assignedSum = withRemainders.reduce((acc, item) => acc + item.floored, 0);
    let leftover = totalMinor - assignedSum;

    const sortedByRem = [...withRemainders].sort((a, b) => b.rem - a.rem || a.idx - b.idx);
    for (let i = 0; i < sortedByRem.length && leftover > 0; i += 1) {
      sortedByRem[i].floored += 1;
      leftover -= 1;
    }

    return withRemainders.map((item) => ({
      user: item.user,
      amountMinor: item.floored,
    }));
  }

  throw new ApiError(400, `Unsupported splitType "${splitType}"`);
}

module.exports = {
  toMinorUnits,
  fromMinorUnits,
  computeSplits,
};
