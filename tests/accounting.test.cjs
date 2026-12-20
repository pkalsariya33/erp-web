const test = require('node:test');
const assert = require('node:assert/strict');
const {
    summarizeEntries,
    financialYearForDate,
    withRunningBalance,
} = require('../.next/unit/lib/accounting.js');

test('an empty year carries its opening balance', () => {
    assert.deepEqual(summarizeEntries([], 500), { receipts: 0, payments: 0, closing: 500 });
});

test('receipt and payment totals use paise, including negative balances', () => {
    const entries = [
        { type: 'receipt', amount: 101 },
        { type: 'payment', amount: 305 },
    ];

    assert.deepEqual(summarizeEntries(entries, 100), {
        receipts: 101,
        payments: 305,
        closing: -104,
    });
});

test('the financial year changes on 1 April', () => {
    assert.equal(financialYearForDate('2026-03-31'), '2025-2026');
    assert.equal(financialYearForDate('2026-04-01'), '2026-2027');
});

test('ledger uses entry date then creation time without changing the source rows', () => {
    const entries = [
        { date: '2026-04-03', createdAt: '09:00', type: 'payment', amount: 20 },
        { date: '2026-04-02', createdAt: '11:00', type: 'payment', amount: 30 },
        { date: '2026-04-02', createdAt: '10:00', type: 'receipt', amount: 100 },
    ];
    const ledger = withRunningBalance(entries, 10);

    assert.deepEqual(
        ledger.map((row) => row.running),
        [110, 80, 60],
    );
    assert.equal(entries[0].amount, 20);
    assert.equal(ledger.at(-1).running, summarizeEntries(entries, 10).closing);
});
