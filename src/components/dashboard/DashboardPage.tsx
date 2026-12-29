import { useFeature } from '../layout/PlanAccess';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, UsersRound, IndianRupee, Clock3 } from 'lucide-react';
import { format, subMonths, startOfMonth } from 'date-fns';
import { stockAt, signSale, totals as tradeTotals, outstanding } from '@/lib/business';
import { db } from '@/lib/db';
import { useLanguage, useTranslation } from '../layout/language';
import { useInvoices } from '../invoice/InvoicePage';
import { totals } from '../invoice/model';
import { formatMoney } from '@/lib/utils/format';

export function DashboardPage() {
    const charts = useFeature('charts'),
        payments = useFeature('payments');
    const t = useTranslation();
    const language = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        language === 'gu' ? gu : language === 'hi' ? hi : en;
    const customers = useLiveQuery(() => db.customers.orderBy('dateTime').keys(), []);
    const invoices = useInvoices();
    const business = useLiveQuery(() => db.business.toArray(), []);
    const [offset, setOffset] = useState(0);
    const [selected, select] = useState(5);
    if (!customers || !invoices || !business)
        return <div className="startup-spinner" role="status" />;
    const monthFormat = new Intl.DateTimeFormat(language + '-IN', { month: 'short' });
    const today = startOfMonth(new Date());
    const months = Array.from({ length: 6 }, (_, i) => {
        const date = subMonths(today, offset + 5 - i);
        return {
            key: format(date, 'yyyy-MM'),
            label: monthFormat.format(date),
            year: date.getFullYear(),
            profit: 0,
            paid: 0,
        };
    });
    const byMonth = new Map(months.map((m) => [m.key, m]));
    let received = 0,
        due = 0;
    function add(date: string, paid: number, profit: number) {
        received += paid;
        const m = byMonth.get(date.slice(0, 7));
        if (m) {
            m.paid += paid;
            m.profit += profit;
        }
    }
    for (const { value } of invoices) {
        const { grand, balance, subtotal } = totals(value);
        due += Math.max(balance, 0);
        add(value.date, grand - balance, subtotal);
    }
    const docs = business.filter((r) => r.type === 'Document');
    const { costs } = stockAt(
        business.filter((r) => r.type === 'Inventory'),
        docs,
    );
    for (const doc of docs) {
        const { total, taxable } = tradeTotals(doc);
        const paid = doc.kind === 'Customer receipt' ? total : doc.bank ? signSale(doc) * total : 0;
        if (doc.kind === 'Tax invoice') due += Math.max(0, outstanding(doc, docs));
        add(
            doc.date,
            paid,
            (doc.kind === 'Expense bill' ? -1 : signSale(doc)) * taxable - (costs.get(doc.id) ?? 0),
        );
    }
    const billed = received + due;
    const percent = billed > 0 ? Math.max(0, (100 * received) / billed) : 0;
    const values = months.flatMap((m) => [m.profit, m.paid]);
    const low = Math.min(0, ...values);
    const high = Math.max(0, ...values);
    const step = Math.max(1, Math.ceil((high - low) / 4));
    const height = step * 4;
    const bar = (value: number) => ({
        height: (Math.abs(value) * 100) / height + '%',
        bottom: ((Math.min(0, value) - low) * 100) / height + '%',
        background: value < 0 ? '#c73847' : undefined,
    });
    const axis = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 2 });
    const customerLabel = l('Customer records', 'ગ્રાહક નોંધો', 'ग्राहक रिकॉर्ड');
    const profitLabel = l('Profit', 'નફો', 'लाभ');
    const dueLabel = l('Total outstanding', 'કુલ બાકી રકમ', 'कुल बकाया');
    const paidLabel = l('Total payment', 'કુલ મળેલી ચુકવણી', 'कुल प्राप्त भुगतान');
    const stats = [
        [customerLabel, customers.length, UsersRound],
        [paidLabel, formatMoney(received), IndianRupee],
        [dueLabel, formatMoney(due), Clock3],
    ] as const;
    const current = months[selected];
    return (
        <div className="dashboard-overview">
            <div className="dashboard-heading">
                <h1 className="title mb-0">{t('ડેશબોર્ડ')}</h1>
            </div>
            <div className="dashboard-stats">
                {stats.slice(0, payments ? 3 : 1).map(([label, value, Icon]) => (
                    <section key={label}>
                        <Icon size={20} />
                        <span>{label}</span>
                        <strong>{value}</strong>
                    </section>
                ))}
            </div>
            {(charts || payments) && (
                <div className="dashboard-charts">
                    {charts && (
                        <section>
                            <h2>
                                {l(
                                    'Payments and estimated profit',
                                    'ચુકવણી અને અંદાજિત નફો',
                                    'भुगतान और अनुमानित लाभ',
                                )}
                            </h2>
                            <div className="dashboard-range">
                                <button
                                    aria-label={l(
                                        'Previous six months',
                                        'પાછલા છ મહિના',
                                        'पिछले छह महीने',
                                    )}
                                    onClick={() => setOffset(offset + 6)}
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <b>
                                    {months[0].label} {months[0].year} – {months[5].label}{' '}
                                    {months[5].year}
                                </b>
                                <button
                                    disabled={!offset}
                                    aria-label={l('Next six months', 'આગલા છ મહિના', 'अगले छह महीने')}
                                    onClick={() => setOffset(offset - 6)}
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                            <div className="dashboard-keys">
                                <span>{paidLabel}</span>
                                <span>{profitLabel}</span>
                            </div>
                            <div className="dashboard-plot profit-plot">
                                <div
                                    className="dashboard-tick"
                                    style={{
                                        bottom: (-low * 100) / height + '%',
                                        borderTop: '1px solid #93a6bf',
                                    }}
                                />
                                {[0, 1, 2, 3, 4].map((i) => (
                                    <div
                                        key={i}
                                        className="dashboard-tick"
                                        style={{ bottom: i * 25 + '%' }}
                                    >
                                        <span>{axis.format((low + i * step) / 100)}</span>
                                    </div>
                                ))}
                                {months.map((m, i) => (
                                    <button
                                        key={m.key}
                                        aria-pressed={selected === i}
                                        onClick={() => select(i)}
                                        aria-label={
                                            m.label +
                                            ' ' +
                                            m.year +
                                            ', ' +
                                            paidLabel +
                                            ' ' +
                                            formatMoney(m.paid) +
                                            ', ' +
                                            profitLabel +
                                            ' ' +
                                            formatMoney(m.profit)
                                        }
                                    >
                                        <i style={bar(m.paid)} />
                                        <i style={bar(m.profit)} />
                                        <span>{m.label}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="dashboard-detail" aria-live="polite">
                                <b>
                                    {current.label} {current.year}
                                </b>
                                <span>
                                    {paidLabel} <b>{formatMoney(current.paid)}</b>
                                </span>
                                <span>
                                    {profitLabel} <b>{formatMoney(current.profit)}</b>
                                </span>
                            </div>
                        </section>
                    )}
                    {payments && (
                        <section>
                            <h2>{l('Invoice payments', 'ઇન્વૉઇસની ચુકવણી', 'इनवॉइस भुगतान')}</h2>
                            <div
                                className="dashboard-ring"
                                style={{
                                    background: billed
                                        ? 'conic-gradient(#079c82 ' + percent + '%,#f3a542 0)'
                                        : '#e9eef6',
                                }}
                            >
                                <div>
                                    <strong>
                                        {billed ? Number(percent.toFixed(1)) + '%' : '—'}
                                    </strong>
                                    {paidLabel}
                                </div>
                            </div>
                            <div className="dashboard-amount">
                                <span>{paidLabel}</span>
                                <b>{formatMoney(received)}</b>
                            </div>
                            <div className="dashboard-amount">
                                <span>{dueLabel}</span>
                                <b>{formatMoney(due)}</b>
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
}
