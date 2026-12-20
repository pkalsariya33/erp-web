import { z } from 'zod';
export const groups = {
    Sales: [
        'Tax invoice',
        'Sales return',
        'Quotation',
        'Proforma invoice',
        'Sales order',
        'Delivery challan',
        'Customer receipt',
    ],
    Purchases: ['Purchase bill', 'Purchase order', 'Supplier payment'],
    Expenses: ['Expense bill', 'Expense order', 'Expense payment'],
    Loans: ['Loan received', 'Loan repayment'],
} as const;
export type Kind = (typeof groups)[keyof typeof groups][number];
export const kinds = Object.values(groups).flat() as [Kind, ...Kind[]];
export const links: Partial<Record<Kind, Kind>> = {
    'Expense payment': 'Expense bill',
    'Customer receipt': 'Tax invoice',
    'Supplier payment': 'Purchase bill',
    'Sales return': 'Tax invoice',
    'Loan repayment': 'Loan received',
};
export const billKinds: Kind[] = ['Tax invoice', 'Purchase bill', 'Expense bill', 'Sales return'];
const money = z.number().int().nonnegative().max(1e14);
const text = z.string().max(500);
const date = z.iso.date();
const base = { id: text.min(1), name: text.trim().min(1) };
const contact = { phone: text, address: text, gstin: text };
const line = z.object({
    product: text,
    name: text.min(1),
    hsn: text,
    qty: z.number().min(0.01).max(1e8),
    rate: money,
    gst: z.number().min(0).max(100),
});
export const recordSchema = z.discriminatedUnion('type', [
    z.object({
        ...base,
        type: z.literal('Inventory'),
        date,
        price: money,
        cost: money,
        mrp: money,
        qty: z.number().nonnegative(),
        hsn: text,
        gst: z.number().min(0).max(100),
        inter: z.boolean(),
    }),
    z.object({
        ...base,
        type: z.literal('Bank accounts'),
        number: text.min(1),
        holder: text.min(1),
        branch: text,
        ifsc: text,
        category: text,
        balance: z.number().int(),
    }),

    z.object({ ...base, ...contact, type: z.literal('Business profile') }),
    z.object({ ...base, ...contact, type: z.literal('Parties') }),
    z.object({
        ...base,
        type: z.literal('Document'),
        kind: z.enum(kinds),
        date,
        created: text,
        party: text.min(1),
        bank: text,
        ref: text,
        inter: z.boolean(),
        lines: z.array(line).min(1),
        buyer: z.object({ name: text, ...contact }),
        seller: z.object({ name: text, ...contact }),
        place: text,
    }),
]);
export type RecordRow = z.infer<typeof recordSchema>;
export type Doc = Extract<RecordRow, { type: 'Document' }>;
export type Item = Extract<RecordRow, { type: 'Inventory' }>;
export type Line = Doc['lines'][number];
export function totals(d: Pick<Doc, 'lines' | 'inter'>) {
    let taxable = 0,
        igst = 0,
        cgst = 0,
        sgst = 0;
    for (const l of d.lines) {
        const value = Math.round(l.rate * l.qty),
            tax = Math.round((value * l.gst) / 100);
        taxable += value;
        if (d.inter) igst += tax;
        else {
            cgst += Math.floor(tax / 2);
            sgst += tax - Math.floor(tax / 2);
        }
    }
    return { taxable, igst, cgst, sgst, total: taxable + igst + cgst + sgst };
}
export function flow(d: Doc) {
    if (!d.bank) return 0;
    const sign: Partial<Record<Kind, number>> = {
        'Tax invoice': 1,
        'Sales return': -1,
        'Purchase bill': -1,
        'Expense bill': -1,
        'Expense payment': -1,
        'Customer receipt': 1,
        'Supplier payment': -1,
        'Loan received': 1,
        'Loan repayment': -1,
    };
    return (sign[d.kind] ?? 0) * totals(d).total;
}
export const sum = (docs: Doc[], fn: (d: Doc) => number) => docs.reduce((a, d) => a + fn(d), 0);
export function outstanding(d: Doc, docs: Doc[]) {
    return (
        (d.bank && d.kind !== 'Loan received' ? 0 : totals(d).total) -
        sum(
            docs.filter((x) => x.ref === d.id && (x.kind !== 'Sales return' || !x.bank)),
            (x) => totals(x).total,
        )
    );
}
export const signSale = (d: Doc) =>
    d.kind === 'Tax invoice' ? 1 : d.kind === 'Sales return' ? -1 : 0;
export function stockAt(items: Item[], docs: Doc[], end = '9999-12-31') {
    const stock = new Map(
        items
            .filter((i) => i.date <= end)
            .map((i) => [i.id, { qty: i.qty, value: Math.round(i.qty * i.cost) }]),
    );
    const costs = new Map<string, number>();
    const unitCosts = new Map<string, number>();
    const returned = new Map<string, number>();
    const sorted = docs
        .filter((d) => d.date <= end)
        .sort((a, b) => a.date.localeCompare(b.date) || a.created.localeCompare(b.created));
    for (const d of sorted) {
        const sign = signSale(d);
        if (!sign && d.kind !== 'Purchase bill') continue;
        for (const l of d.lines) {
            const s = stock.get(l.product);
            if (!s) throw Error('Check item date');
            if (!sign) {
                s.qty += l.qty;
                s.value += Math.round(l.qty * l.rate);
                continue;
            }
            const key = JSON.stringify([sign > 0 ? d.id : d.ref, l.product]);
            if (sign > 0) {
                if (s.qty + 1e-8 < l.qty) throw Error('Insufficient stock');
                unitCosts.set(key, s.value / s.qty);
            } else {
                const original = docs
                    .find((x) => x.id === d.ref)
                    ?.lines.find((x) => x.product === l.product);
                const count = (returned.get(key) ?? 0) + l.qty;
                if (
                    !original ||
                    count > original.qty + 1e-8 ||
                    original.rate !== l.rate ||
                    original.gst !== l.gst ||
                    !unitCosts.has(key)
                )
                    throw Error('Check return against invoice');
                returned.set(key, count);
            }
            const average = unitCosts.get(key)!;
            const count = returned.get(key) ?? 0;
            const cost =
                sign > 0
                    ? Math.round(l.qty * average)
                    : Math.round((count - l.qty) * average) - Math.round(count * average);
            s.qty = Math.round((s.qty - sign * l.qty) * 1e8) / 1e8;
            s.value -= cost;
            costs.set(d.id, (costs.get(d.id) ?? 0) + cost);
        }
    }
    return { stock, costs };
}
export function split(records: RecordRow[]) {
    return {
        docs: records.filter((r) => r.type === 'Document'),
        items: records.filter((r) => r.type === 'Inventory'),
        banks: records.filter((r) => r.type === 'Bank accounts'),
        parties: records.filter((r) => r.type === 'Parties'),
        profile: records.find((r) => r.type === 'Business profile'),
    };
}
export function validateBook(records: RecordRow[]) {
    const { docs, items, banks, parties } = split(records);
    const refs = new Set<string>();
    for (const d of docs) {
        const key = JSON.stringify([
            d.kind,
            d.kind.startsWith('Purchase') ? d.party : '',
            +d.date.slice(0, 4) - Number(d.date.slice(5, 7) < '04'),
            d.name.toUpperCase(),
        ]);
        if (refs.has(key)) throw Error('Duplicate number');
        refs.add(key);
        const amount = totals(d).total;
        if (
            !Number.isSafeInteger(amount) ||
            amount <= 0 ||
            new Set(d.lines.map((l) => l.product)).size !== d.lines.length
        )
            throw Error('Check amount and duplicate items');
        if (
            !parties.some((p) => p.id === d.party) ||
            (d.bank && d.bank !== 'cash' && !banks.some((b) => b.id === d.bank))
        )
            throw Error('Check party and bank');
        if (links[d.kind]) {
            const source = docs.find(
                (x) =>
                    x.id === d.ref &&
                    x.kind === links[d.kind] &&
                    x.party === d.party &&
                    x.date <= d.date,
            );
            if (!source || outstanding(source, docs) < 0)
                throw Error('Check linked bill and balance');
            if (
                d.kind === 'Sales return' &&
                (d.inter !== source.inter || (Boolean(source.bank) && !d.bank))
            )
                throw Error('Check return against invoice');
        }
    }
    stockAt(items, docs);
}
