import { SearchSelect } from '@/components/common/SearchSelect';
import { endOfMonth, format, parseISO } from 'date-fns';
import { useState } from 'react';
import {
    flow,
    signSale,
    split,
    stockAt,
    sum,
    totals,
    type Doc,
    type RecordRow,
} from '@/lib/business';
import type { Entry, Account, Year } from '@/types/records';
import { formatMoney as money } from '@/lib/utils/format';
import { useTranslation } from '../layout/language';
import { today } from './Masters';
import { Invoice } from './Invoice';
import { DataTable } from '../common/DataTable';
export type Books = {
    records: RecordRow[];
    entries: Entry[];
    accounts: Account[];
    active?: Year;
    years: Year[];
};
const options = [
    'Sales report',
    'Purchase report',
    'All transactions',
    'Bill-wise profit',
    'Profit and loss',
    'Cash flow statement',
    'Balance sheet',
    'GSTR-1',
    'GSTR-2',
    'GSTR-3B',
    'Expense report',
    'Loan report',
];
type Row = {
    id: string;
    date: string;
    name: string;
    party: string;
    partyId: string;
    kind: string;
    amount: number;
    cash: number;
    doc?: Doc;
    detail: string;
};
export function transactions({ records, entries, accounts }: Books): Row[] {
    const { docs } = split(records);
    return [
        ...docs.map((d) => ({
            id: d.id,
            date: d.date,
            name: d.name,
            party: d.buyer.name,
            partyId: d.party,
            kind: d.kind,
            amount: totals(d).total * (signSale(d) || 1),
            cash: flow(d),
            doc: d,
            detail: d.lines.map((l) => l.name).join(', '),
        })),
        ...entries.map((e) => ({
            id: e.id,
            date: e.date,
            name: e.ref,
            partyId: e.accountId,
            party: accounts.find((a) => a.id === e.accountId)?.name ?? '',
            kind: e.type === 'receipt' ? 'Receipt' : 'Payment',
            amount: e.amount,
            cash: e.type === 'receipt' ? e.amount : -e.amount,
            detail: e.description,
        })),
    ].sort((a, b) => b.date.localeCompare(a.date));
}
export function TradeReports({ books, home = false }: { books: Books; home?: boolean }) {
    const t = useTranslation();
    const [report, select] = useState(home ? 'All transactions' : options[0]);
    const [period, periodChange] = useState(home ? 'All' : 'Financial year');
    const [date, setDate] = useState(today());
    const [year, setYear] = useState(books.active?.id ?? '');
    const [q, search] = useState(''),
        [filter, setFilter] = useState('');
    const [preview, open] = useState<Doc>();
    const [partyId, setPartyId] = useState('');
    const [partyView, showParties] = useState(false);
    const [group, setGroup] = useState('Month');
    const { docs, items, banks, parties } = split(books.records);
    const fy = books.years.find((y) => y.id === year) ?? books.active;
    const start =
        period === 'All'
            ? ''
            : period === 'Financial year'
              ? (fy?.start ?? '')
              : period === 'Year'
                ? date.slice(0, 4) + '-01-01'
                : period === 'Month'
                  ? date.slice(0, 7) + '-01'
                  : date;
    const end =
        period === 'All'
            ? '9999-12-31'
            : period === 'Financial year'
              ? (fy?.end ?? '9999-12-31')
              : period === 'Year'
                ? date.slice(0, 4) + '-12-31'
                : period === 'Month'
                  ? format(endOfMonth(parseISO(date)), 'yyyy-MM-dd')
                  : date;
    const balance = report === 'Balance sheet',
        cash = report === 'Cash flow statement',
        profit = report === 'Profit and loss',
        gst = report.startsWith('GSTR'),
        summary = balance || cash || profit || report === 'GSTR-3B';
    const matches = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
    const all = transactions(books);
    const inPeriod = (day: string) => day <= end && (balance || day >= start);
    const periodDocs = docs.filter((d) => inPeriod(d.date));
    const inwards = (d: Doc) => ['Purchase bill', 'Expense bill'].includes(d.kind);
    const loan = (d: Doc) => d.kind === 'Loan received' || d.kind === 'Loan repayment';
    const accepted = (r: Row) => {
        const d = r.doc;
        switch (report) {
            case 'Sales report':
            case 'Bill-wise profit':
            case 'GSTR-1':
                return d && signSale(d);
            case 'Purchase report':
                return d?.kind === 'Purchase bill';
            case 'Expense report':
                return d?.kind === 'Expense bill' || d?.kind === 'Expense payment';
            case 'Loan report':
                return d && loan(d);
            case 'GSTR-2':
                return d && inwards(d);
            default:
                return true;
        }
    };
    const rows = all.filter(
        (r) =>
            (!partyId || r.partyId === partyId) &&
            inPeriod(r.date) &&
            accepted(r) &&
            (!filter || r.kind === filter) &&
            matches([r.name, r.party, r.detail, t(r.kind), r.date, r.doc?.buyer.gstin].join(' ')),
    );
    const { costs, stock } = stockAt(items, docs, end);
    const amount = (kind: string) =>
        sum(
            periodDocs.filter((d) => d.kind === kind),
            (d) => totals(d).total,
        );
    const sales = sum(periodDocs, (d) => signSale(d) * totals(d).taxable);
    const expenses = sum(
        periodDocs.filter((d) => d.kind === 'Expense bill'),
        (d) => totals(d).taxable,
    );
    const cost = sum(periodDocs, (d) => costs.get(d.id) ?? 0);
    const net = sales - expenses - cost;
    const tax = (fn: (d: Doc) => number) =>
        sum(periodDocs, (d) => fn(d) * (totals(d).total - totals(d).taxable));
    const input = tax((d) => Number(inwards(d))),
        output = tax(signSale);
    const cashRows = all.filter((r) => inPeriod(r.date) && r.cash);
    const liquid = cashRows.reduce((n, r) => n + r.cash, 0);
    const manual = (before: string) =>
        books.entries
            .filter((e) => e.date < before)
            .reduce((n, e) => n + (e.type === 'receipt' ? 1 : -1) * e.amount, 0);
    const opening =
        (fy?.opening ?? 0) - manual(fy?.start ?? '') + banks.reduce((a, b) => a + b.balance, 0);
    const openingCash = opening + all.filter((r) => r.date < start).reduce((a, r) => a + r.cash, 0);
    const loans = amount('Loan received') - amount('Loan repayment');
    const inventory = [...stock.values()].reduce((a, s) => a + s.value, 0);
    const credit = periodDocs.filter((d) => !d.bank);
    const due = sum(credit, (d) => signSale(d) * totals(d).total) - amount('Customer receipt');
    const owed =
        sum(credit.filter(inwards), (d) => totals(d).total) -
        amount('Supplier payment') -
        amount('Expense payment');
    const capital =
        opening +
        items.filter((i) => i.date <= end).reduce((a, i) => a + Math.round(i.cost * i.qty), 0);
    const unclassified = cashRows.filter((r) => !r.doc).reduce((a, r) => a + r.cash, 0);
    const lines: [string, number][] = profit
        ? [
              ['Net sales', sales],
              ['Cost of goods sold', cost],
              ['Gross profit', sales - cost],
              ['Expenses', expenses],
              ['Net profit', net],
          ]
        : balance
          ? [
                ['Cash and bank', opening + liquid],
                ['Receivables', due],
                ['Inventory', inventory],
                ['Input GST', input],
                ['Total assets', opening + liquid + due + inventory + input],
                ['Payables', owed],
                ['Loans', loans],
                ['Output GST', output],
                ['Opening capital', capital],
                ['Unclassified cash book', unclassified],
                ['Net profit', net],
                ['Liabilities and equity', owed + loans + output + capital + unclassified + net],
            ]
          : cash
            ? [
                  ['Opening balance', openingCash],
                  ['Receipts', cashRows.reduce((a, r) => a + Math.max(0, r.cash), 0)],
                  ['Payments', cashRows.reduce((a, r) => a + Math.max(0, -r.cash), 0)],
                  ['Net flow', liquid],
                  ['Closing balance', openingCash + liquid],
              ]
            : [
                  ['Net sales', sales],
                  ['Output GST', output],
                  ['Input GST', input],
              ];
    const buckets = new Map<string, number[]>();
    for (const r of cashRows) {
        const key = r.date.slice(0, group === 'Year' ? 4 : group === 'Month' ? 7 : 10);
        const v = buckets.get(key) ?? [0, 0];
        v[r.cash > 0 ? 0 : 1] += Math.abs(r.cash);
        buckets.set(key, v);
    }
    if (preview) return <Invoice doc={preview} onClose={() => open(undefined)} />;
    const taxCols = ['taxable', 'igst', 'cgst', 'sgst'] as const;
    const partyRows = [
        ...parties,
        ...books.accounts.map((a) => ({ ...a, phone: '', gstin: '', address: '' })),
    ];
    return (
        <section className="trade panel">
            <div className="trade-tabs d-print-none">
                {home ? (
                    <>
                        {['All transactions', 'Parties'].map((label, i) => (
                            <button
                                key={label}
                                className={'btn ' + (partyView === !!i ? '' : 'secondary')}
                                onClick={() => {
                                    showParties(!!i);
                                    setPartyId('');
                                    search('');
                                    setFilter('');
                                }}
                            >
                                {t(label)}
                            </button>
                        ))}
                    </>
                ) : (
                    <SearchSelect
                        aria-label={t('Reports')}
                        value={report}
                        onChange={(e) => {
                            select(e.target.value);
                            search('');
                            setFilter('');
                        }}
                    >
                        {options.map((k) => (
                            <option key={k} value={k}>
                                {t(k)}
                            </option>
                        ))}
                    </SearchSelect>
                )}
                {!partyView && (
                    <>
                        <SearchSelect
                            aria-label={t('Period')}
                            value={period}
                            onChange={(e) => periodChange(e.target.value)}
                        >
                            {['All', 'Financial year', 'Year', 'Month', 'Date'].map((k) => (
                                <option key={k} value={k}>
                                    {t(k)}
                                </option>
                            ))}
                        </SearchSelect>
                        {period === 'Financial year' ? (
                            <SearchSelect
                                value={fy?.id ?? ''}
                                onChange={(e) => setYear(e.target.value)}
                            >
                                {books.years.map((y) => (
                                    <option key={y.id} value={y.id}>
                                        {y.label}
                                    </option>
                                ))}
                            </SearchSelect>
                        ) : period === 'Year' ? (
                            <SearchSelect
                                value={date.slice(0, 4)}
                                onChange={(e) => setDate(e.target.value + '-01-01')}
                            >
                                {Array.from(
                                    new Set(
                                        [today(), date, ...all.map((x) => x.date)].map((x) =>
                                            x.slice(0, 4),
                                        ),
                                    ),
                                )
                                    .sort()
                                    .map((y) => (
                                        <option key={y}>{y}</option>
                                    ))}
                            </SearchSelect>
                        ) : (
                            period !== 'All' && (
                                <input
                                    type={period === 'Month' ? 'month' : 'date'}
                                    value={period === 'Month' ? date.slice(0, 7) : date}
                                    onChange={(e) =>
                                        e.target.value &&
                                        setDate(e.target.value + (period === 'Month' ? '-01' : ''))
                                    }
                                />
                            )
                        )}
                        {cash && (
                            <label>
                                {t('Group by')}
                                <SearchSelect
                                    value={group}
                                    onChange={(e) => setGroup(e.target.value)}
                                >
                                    {['Year', 'Month', 'Date'].map((k) => (
                                        <option key={k} value={k}>
                                            {t(k)}
                                        </option>
                                    ))}
                                </SearchSelect>
                            </label>
                        )}
                    </>
                )}
                {!summary && (
                    <>
                        {home && !partyView && (
                            <SearchSelect
                                aria-label={t('Party')}
                                value={partyId}
                                onChange={(e) => setPartyId(e.target.value)}
                            >
                                <option value="">{t('Parties')}</option>
                                {partyRows.map((p) => (
                                    <option value={p.id} key={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </SearchSelect>
                        )}
                        <input
                            type="search"
                            placeholder={t('Search')}
                            value={q}
                            onChange={(e) => search(e.target.value)}
                        />
                        <SearchSelect
                            aria-label={t('Filter')}
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                        >
                            <option value="">{t('All')}</option>
                            {(partyView
                                ? ['With transactions', 'Without transactions']
                                : Array.from(new Set(all.filter(accepted).map((r) => r.kind)))
                            ).map((k) => (
                                <option key={k} value={k}>
                                    {t(k)}
                                </option>
                            ))}
                        </SearchSelect>
                    </>
                )}
                <button className="btn secondary ms-auto" onClick={() => window.print()}>
                    {t('Print / PDF')}
                </button>
            </div>
            <h3 className="mb-3">
                {t(partyView ? 'Parties' : report)}{' '}
                {!partyView && period !== 'All' && (balance ? end : start + ' – ' + end)}
            </h3>
            {gst && <p>{t('Book summary only. Reconcile with the GST portal before filing.')}</p>}
            {(profit || balance) && (
                <p>
                    {t(
                        'Moving average cost. Manual cash entries are unclassified and excluded from profit.',
                    )}
                </p>
            )}
            {summary ? (
                <>
                    <div className="trade-statement">
                        {lines.map(([label, n]) => (
                            <div key={label}>
                                <span>{t(label)}</span>
                                <b>{money(n)}</b>
                            </div>
                        ))}
                    </div>
                    {cash && (
                        <DataTable
                            rows={[...buckets].sort().map(([id, [a, b]]) => ({ id, a, b }))}
                            emptyMessage={t('No records')}
                            columns={[
                                { header: t(group), render: (r) => r.id },
                                { header: t('Receipts'), render: (r) => money(r.a) },
                                { header: t('Payments'), render: (r) => money(r.b) },
                                { header: t('Net flow'), render: (r) => money(r.a - r.b) },
                            ]}
                        />
                    )}
                    {gst && (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>{t('Type')}</th>
                                    {taxCols.map((k) => (
                                        <th key={k}>{t(k.toUpperCase())}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {['Output GST', 'Input GST'].map((k, i) => (
                                    <tr key={k}>
                                        <td>{t(k)}</td>
                                        {taxCols.map((c) => (
                                            <td key={c}>
                                                {money(
                                                    sum(
                                                        periodDocs,
                                                        (d) =>
                                                            (i ? Number(inwards(d)) : signSale(d)) *
                                                            totals(d)[c],
                                                    ),
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            ) : partyView ? (
                <DataTable
                    rows={partyRows.filter(
                        (p) =>
                            matches([p.name, p.phone, p.gstin, p.address].join(' ')) &&
                            (!filter ||
                                all.some((r) => r.partyId === p.id) ===
                                    (filter === 'With transactions')),
                    )}
                    emptyMessage={t('No records')}
                    columns={[
                        { header: t('Party'), render: (p) => p.name },
                        { header: t('WhatsApp number'), render: (p) => p.phone },
                        { header: 'GSTIN', render: (p) => p.gstin },
                        { header: t('Address'), render: (p) => p.address },
                        {
                            header: t('All transactions'),
                            render: (p) => (
                                <button
                                    className="btn secondary"
                                    onClick={() => {
                                        showParties(false);
                                        setFilter('');
                                        search('');
                                        setPartyId(p.id);
                                        periodChange('All');
                                    }}
                                >
                                    {t('View')}
                                </button>
                            ),
                        },
                    ]}
                />
            ) : (
                <>
                    {!home && report !== 'All transactions' && (
                        <p>
                            <b>
                                {t(
                                    report === 'Loan report'
                                        ? 'Net flow'
                                        : report === 'Bill-wise profit'
                                          ? 'Gross profit'
                                          : 'Total',
                                )}{' '}
                                {money(
                                    rows.reduce(
                                        (a, r) =>
                                            a +
                                            (report === 'Loan report'
                                                ? r.cash
                                                : report === 'Bill-wise profit'
                                                  ? signSale(r.doc!) * totals(r.doc!).taxable -
                                                    (costs.get(r.id) ?? 0)
                                                  : r.kind === 'Expense payment' &&
                                                      filter !== 'Expense payment'
                                                    ? 0
                                                    : r.amount),
                                        0,
                                    ),
                                )}
                            </b>
                        </p>
                    )}
                    <DataTable
                        rows={rows}
                        emptyMessage={t('No records')}
                        columns={[
                            { header: t('Date'), render: (r) => r.date },
                            { header: t('Type'), render: (r) => t(r.kind) },
                            { header: t('Number'), render: (r) => r.name },
                            { header: t('Party'), render: (r) => r.party },
                            { header: t('Description'), render: (r) => r.detail },
                            ...(gst
                                ? [
                                      { header: 'GSTIN', render: (r: Row) => r.doc!.buyer.gstin },
                                      ...taxCols.map((k) => ({
                                          header: t(k.toUpperCase()),
                                          render: (r: Row) =>
                                              money(totals(r.doc!)[k] * (signSale(r.doc!) || 1)),
                                      })),
                                  ]
                                : []),
                            {
                                header: t('Amount'),
                                render: (r) => money(r.amount),
                                sortValue: (r) => r.amount,
                            },
                            ...(report === 'Bill-wise profit'
                                ? [
                                      {
                                          header: t('Gross profit'),
                                          render: (r: Row) =>
                                              money(
                                                  signSale(r.doc!) * totals(r.doc!).taxable -
                                                      (costs.get(r.id) ?? 0),
                                              ),
                                      },
                                  ]
                                : []),
                            {
                                header: t('Net flow'),
                                render: (r) => money(r.cash),
                                sortValue: (r) => r.cash,
                            },
                            {
                                header: t('Print'),
                                sortable: false,
                                render: (r) =>
                                    r.doc ? (
                                        <button
                                            className="btn secondary d-print-none"
                                            onClick={() => open(r.doc)}
                                        >
                                            {t('View')}
                                        </button>
                                    ) : (
                                        '—'
                                    ),
                            },
                        ]}
                    />
                </>
            )}
        </section>
    );
}
