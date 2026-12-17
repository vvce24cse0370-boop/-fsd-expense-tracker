const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { computeNetBalances, simplifyDebts } = require('../src/utils/simplifyDebts');

describe('debt simplification algorithm', () => {
  it('computes net balances and minimizes transfers across a group', () => {
    const members = ['alice', 'bob', 'charlie'];
    const expenses = [
      // Alice pays 300.00 split equally (100.00 each) -> Alice +200, Bob -100, Charlie -100
      {
        paidBy: 'alice',
        amountMinor: 30000,
        splits: [
          { user: 'alice', amountMinor: 10000 },
          { user: 'bob', amountMinor: 10000 },
          { user: 'charlie', amountMinor: 10000 },
        ],
      },
      // Bob pays 150.00 split equally (50.00 each) -> Alice +150, Bob 0, Charlie -150
      {
        paidBy: 'bob',
        amountMinor: 15000,
        splits: [
          { user: 'alice', amountMinor: 5000 },
          { user: 'bob', amountMinor: 5000 },
          { user: 'charlie', amountMinor: 5000 },
        ],
      },
    ];

    const balances = computeNetBalances(members, expenses, []);
    assert.equal(balances.get('alice'), 15000);
    assert.equal(balances.get('bob'), 0);
    assert.equal(balances.get('charlie'), -15000);

    const transfers = simplifyDebts(balances);
    assert.deepEqual(transfers, [
      {
        from: 'charlie',
        to: 'alice',
        amountMinor: 15000,
        amount: 150,
      },
    ]);
  });

  it('offsets net balances after a settlement payment is recorded', () => {
    const members = ['alice', 'bob'];
    const expenses = [
      {
        paidBy: 'alice',
        amountMinor: 10000,
        splits: [
          { user: 'alice', amountMinor: 5000 },
          { user: 'bob', amountMinor: 5000 },
        ],
      },
    ];
    const settlements = [
      {
        fromUser: 'bob',
        toUser: 'alice',
        amountMinor: 5000,
      },
    ];

    const balances = computeNetBalances(members, expenses, settlements);
    assert.equal(balances.get('alice'), 0);
    assert.equal(balances.get('bob'), 0);
    assert.deepEqual(simplifyDebts(balances), []);
  });

  it('handles multi-creditor and multi-debtor chain simplification', () => {
    const balances = new Map([
      ['u1', 5000],
      ['u2', 3000],
      ['u3', -6000],
      ['u4', -2000],
    ]);

    const transfers = simplifyDebts(balances);
    assert.equal(transfers.length, 3);

    // Verify net effect of all transfers zeroes out every balance
    const after = new Map(balances);
    for (const t of transfers) {
      after.set(t.from, after.get(t.from) + t.amountMinor);
      after.set(t.to, after.get(t.to) - t.amountMinor);
    }
    for (const val of after.values()) {
      assert.equal(val, 0);
    }
  });
});
