const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { toMinorUnits, fromMinorUnits, computeSplits } = require('../src/utils/money');

describe('money utilities', () => {
  it('converts decimal amounts to integer minor units and back cleanly', () => {
    assert.equal(toMinorUnits(19.99), 1999);
    assert.equal(toMinorUnits(0.1 + 0.2), 30);
    assert.equal(fromMinorUnits(1999), 19.99);
  });

  it('distributes equal split remainders deterministically without losing paise/cents', () => {
    const splits = computeSplits({
      totalMinor: 10000, // 100.00 split 3 ways
      splitType: 'equal',
      participantIds: ['u1', 'u2', 'u3'],
    });

    assert.deepEqual(splits, [
      { user: 'u1', amountMinor: 3334 },
      { user: 'u2', amountMinor: 3333 },
      { user: 'u3', amountMinor: 3333 },
    ]);
    const total = splits.reduce((sum, s) => sum + s.amountMinor, 0);
    assert.equal(total, 10000);
  });

  it('validates exact splits match total amount', () => {
    const splits = computeSplits({
      totalMinor: 5000,
      splitType: 'exact',
      splits: [
        { user: 'u1', amount: 32.5 },
        { user: 'u2', amount: 17.5 },
      ],
    });
    assert.deepEqual(splits, [
      { user: 'u1', amountMinor: 3250 },
      { user: 'u2', amountMinor: 1750 },
    ]);

    assert.throws(
      () =>
        computeSplits({
          totalMinor: 5000,
          splitType: 'exact',
          splits: [
            { user: 'u1', amount: 30 },
            { user: 'u2', amount: 15 },
          ],
        }),
      /must equal total expense/
    );
  });

  it('computes percentage splits using largest remainder method', () => {
    const splits = computeSplits({
      totalMinor: 1001, // 10.01
      splitType: 'percentage',
      splits: [
        { user: 'u1', percentage: 33.33 },
        { user: 'u2', percentage: 33.33 },
        { user: 'u3', percentage: 33.34 },
      ],
    });

    const total = splits.reduce((sum, s) => sum + s.amountMinor, 0);
    assert.equal(total, 1001);
  });

  it('rejects percentage splits that do not sum to 100%', () => {
    assert.throws(
      () =>
        computeSplits({
          totalMinor: 1000,
          splitType: 'percentage',
          splits: [
            { user: 'u1', percentage: 50 },
            { user: 'u2', percentage: 40 },
          ],
        }),
      /sum to exactly 100%/
    );
  });
});
