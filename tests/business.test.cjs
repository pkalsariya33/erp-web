const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');
const {
    totals,
    flow,
    outstanding,
    stockAt,
    validateBook,
} = require('../.next/unit/lib/business.js');
const { allowed } = require('../.next/unit/lib/access.js');
const item = { id: 'a', type: 'Inventory', qty: 5, cost: 10000, date: '2026-04-01' };
const party = { id: 'p', type: 'Parties' };
const sale = {
    id: 'sale',
    type: 'Document',
    name: '1',
    kind: 'Tax invoice',
    date: '2026-04-03',
    created: '1',
    party: 'p',
    bank: 'cash',
    lines: [{ product: 'a', qty: 2, rate: 15000, gst: 18 }],
};
test('GST, cash and credit are separate', () => {
    assert.deepEqual(totals(sale), {
        taxable: 30000,
        igst: 0,
        cgst: 2700,
        sgst: 2700,
        total: 35400,
    });
    assert.equal(totals({ ...sale, inter: true }).igst, 5400);
    assert.equal(flow(sale), 35400);
    const credit = { ...sale, bank: '' };
    assert.equal(flow(credit), 0);
    assert.equal(outstanding(credit, [{ ...sale, kind: 'Customer receipt', ref: sale.id }]), 0);
    assert.equal(flow({ ...sale, kind: 'Sales order' }), 0);
});
test('purchases update moving average, returns restore the sale cost', () => {
    const buy = {
        ...sale,
        id: 'buy',
        kind: 'Purchase bill',
        date: '2026-04-02',
        lines: [{ product: 'a', qty: 5, rate: 12000, gst: 0 }],
    };
    const ret = { ...sale, id: 'ret', kind: 'Sales return', created: '2', ref: sale.id };
    const { stock, costs } = stockAt([item], [sale, buy, ret]);
    assert.equal(costs.get('sale'), 22000);
    assert.equal(costs.get('ret'), -22000);
    assert.deepEqual(stock.get('a'), { qty: 10, value: 110000 });
    assert.throws(() => stockAt([item], [sale, ret, ret]), /return/);
    assert.throws(() => validateBook([item, party, sale, { ...sale, id: 'other' }]), /Duplicate/);
    assert.throws(() => stockAt([{ ...item, qty: 0 }], [sale]), /Insufficient/);
});
test('administrator setup, role isolation, session and logout in a temporary workspace', async () => {
    process.env.KHATA_ACCESS_DIR = mkdtempSync(join(tmpdir(), 'book-auth-'));
    const auth = require('../.next/unit/lib/session.js');
    const password = randomUUID();
    for (const role of ['Admin', 'Viewer', 'Accountant']) {
        const email = role + '@example.test';
        await auth.addUser({ email, role, name: role }, password, role === 'Admin');
        assert.equal(await auth.login(email, randomUUID()), null);
        const token = await auth.login(email, password);
        const req = { cookies: { get: () => ({ value: token }) } };
        assert.equal((await auth.current(req)).role, role);
        assert.equal(allowed(role, '/users'), role === 'Admin');
        assert.equal(allowed(role, '/cash-book'), role !== 'Viewer');
        await auth.logout(req);
        assert.equal(await auth.current(req), null);
    }
    assert.equal((await auth.users()).length, 3);
    assert.ok(await auth.enabled());
});
