const test = require('node:test');
const assert = require('node:assert/strict');
const { blankLine, lineAmount, newInvoice, sample, totals } = require('../.next/unit/model.js');

test('fractional quantities are rounded to the nearest paise', () => {
    assert.equal(lineAmount({ ...blankLine(), qty: '1.125', rate: '10.04' }), 1130);
});

test('an explicit amount overrides the calculated price, including zero', () => {
    const line = { ...blankLine(), qty: '3', rate: '25' };
    assert.equal(lineAmount({ ...line, amount: '0' }), 0);
    assert.equal(lineAmount({ ...line, amount: '72.50' }), 7250);
});

test('tax and payments apply to the complete invoice', () => {
    const items = ['100', '50'].map((rate) => ({ ...blankLine(), rate }));
    assert.deepEqual(totals({ ...sample, items, percent: '18', received: '70' }), {
        subtotal: 15000,
        tax: 2700,
        grand: 17700,
        balance: 10700,
    });
});

test('a new invoice starts without the previous customer or items', () => {
    const invoice = newInvoice({ ...sample, buyerPhone: '9876543210' }, '2');
    for (const key of ['billTo', 'buyerEmail', 'buyerPhone', 'buyerAddress', 'buyerGstin']) {
        assert.equal(invoice[key], '');
    }
    assert.deepEqual(invoice.items, [blankLine()]);
});
