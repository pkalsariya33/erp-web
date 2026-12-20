'use client';

import type { Account, Entry, Year } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';
import { EntryTable } from '@/components/common/EntryTable';

export function DashboardPage({
    active,
    accounts,
    rows,
    receipts,
    payments,
    closing,
}: {
    active: Year | undefined;
    accounts: Account[];
    rows: Entry[];
    receipts: number;
    payments: number;
    closing: number;
}) {
    return (
        <>
            <h1 className="title">ડેશબોર્ડ</h1>
            <div className="sub">નાણાકીય વર્ષ {active?.label}</div>
            <div className="cards">
                {[
                    ['પ્રારંભિક સિલક', formatMoney(active?.opening ?? 0)],
                    ['કુલ આવક', formatMoney(receipts)],
                    ['કુલ જાવક', formatMoney(payments)],
                    ['અંતિમ સિલક', formatMoney(closing)],
                ].map(([a, b]) => (
                    <div className="card" key={a}>
                        <small>{a}</small>
                        <strong>{b}</strong>
                    </div>
                ))}
            </div>
            <div className="cards">
                {[
                    ['ખાતા', accounts.length],
                    ['વ્યવહારો', rows.length],
                    ['નાણાકીય વર્ષ', active?.label ?? '—'],
                    ['રેકોર્ડિંગ સ્થિતિ', 'ચાલુ'],
                ].map(([a, b]) => (
                    <div className="card" key={String(a)}>
                        <small>{a}</small>
                        <strong>{b}</strong>
                    </div>
                ))}
            </div>
            <div className="panel pb-0">
                <EntryTable rows={rows} accounts={accounts} />
            </div>
        </>
    );
}
