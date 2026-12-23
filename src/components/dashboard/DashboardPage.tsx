import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, UsersRound, Files, IndianRupee, Clock3 } from 'lucide-react';
import { format, subMonths, startOfMonth } from 'date-fns';
import { db } from '@/lib/db';
import { useLanguage, useTranslation } from '../layout/language';
import { useInvoices } from '../invoice/InvoicePage';
import { totals } from '../invoice/model';
import { formatMoney } from '@/lib/utils/format';

export function DashboardPage() {
    const t = useTranslation();
    const language = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        language === 'gu' ? gu : language === 'hi' ? hi : en;
    const customers = useLiveQuery(() => db.customers.orderBy('dateTime').keys(), []);
    const invoices = useInvoices();
    const [offset, setOffset] = useState(0);
    const [selected, select] = useState(5);
    if (!customers || !invoices) return <div className="startup-spinner" role="status" />;
    const monthFormat = new Intl.DateTimeFormat(language + '-IN', { month: 'short' });
    const today = startOfMonth(new Date());
    const months = Array.from({ length: 6 }, (_, i) => {
        const date = subMonths(today, offset + 5 - i);
        return {
            key: format(date, 'yyyy-MM'),
            label: monthFormat.format(date),
            year: date.getFullYear(),
            customers: 0,
            invoices: 0,
        };
    });
    const byMonth = new Map(months.map((m) => [m.key, m]));
    for (const date of customers) {
        const m = byMonth.get(String(date).slice(0, 7));
        if (m) m.customers++;
    }
    let billed = 0,
        due = 0;
    for (const { value } of invoices) {
        const m = byMonth.get(value.date.slice(0, 7));
        if (m) m.invoices++;
        const { grand, balance } = totals(value);
        billed += grand;
        due += balance;
    }
    const received = billed - due;
    const percent = billed ? (100 * received) / billed : 0;
    const step = Math.ceil(
        Math.max(1, ...months.map((m) => Math.max(m.customers, m.invoices))) / 4,
    );
    const customerLabel = l('Customer records', 'ગ્રાહક નોંધો', 'ग्राहक रिकॉर्ड');
    const invoiceLabel = l('Invoices', 'ઇન્વૉઇસ', 'इनवॉइस');
    const dueLabel = l('Outstanding', 'બાકી રકમ', 'बकाया राशि');
    const paidLabel = l('Received', 'મળેલી રકમ', 'प्राप्त राशि');
    const stats = [
        [customerLabel, customers.length, UsersRound],
        [invoiceLabel, invoices.length, Files],
        [l('Total billed', 'કુલ બિલ રકમ', 'कुल बिल राशि'), formatMoney(billed), IndianRupee],
        [dueLabel, formatMoney(due), Clock3],
    ] as const;
    const current = months[selected];
    return (
        <div className="dashboard-overview">
            <div className="dashboard-heading">
                <h1 className="title mb-0">{t('ડેશબોર્ડ')}</h1>
                <span>{l('All time', 'અત્યાર સુધી', 'अब तक')}</span>
            </div>
            <div className="dashboard-stats">
                {stats.map(([label, value, Icon]) => (
                    <section key={label}>
                        <Icon size={20} />
                        <span>{label}</span>
                        <strong>{value}</strong>
                    </section>
                ))}
            </div>
            <div className="dashboard-charts">
                <section>
                    <h2>{l('Monthly activity', 'માસિક પ્રવૃત્તિ', 'मासिक गतिविधि')}</h2>
                    <div className="dashboard-range">
                        <button
                            aria-label={l('Previous six months', 'પાછલા છ મહિના', 'पिछले छह महीने')}
                            onClick={() => setOffset(offset + 6)}
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <b>
                            {months[0].label} {months[0].year} – {months[5].label} {months[5].year}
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
                        <span>{customerLabel}</span>
                        <span>{invoiceLabel}</span>
                    </div>
                    <div className="dashboard-plot">
                        {[0, 1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                className="dashboard-tick"
                                style={{ bottom: i * 25 + '%' }}
                            >
                                <span>{i * step}</span>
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
                                    customerLabel +
                                    ' ' +
                                    m.customers +
                                    ', ' +
                                    invoiceLabel +
                                    ' ' +
                                    m.invoices
                                }
                            >
                                <i style={{ height: (m.customers * 25) / step + '%' }} />
                                <i style={{ height: (m.invoices * 25) / step + '%' }} />
                                <span>{m.label}</span>
                            </button>
                        ))}
                    </div>
                    <div className="dashboard-detail" aria-live="polite">
                        <b>
                            {current.label} {current.year}
                        </b>
                        <span>
                            {customerLabel} <b>{current.customers}</b>
                        </span>
                        <span>
                            {invoiceLabel} <b>{current.invoices}</b>
                        </span>
                    </div>
                </section>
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
                            <strong>{billed ? Number(percent.toFixed(1)) + '%' : '—'}</strong>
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
            </div>
        </div>
    );
}
