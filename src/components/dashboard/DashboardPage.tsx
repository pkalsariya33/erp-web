'use client';

import { useTranslation } from '@/components/layout/language';
import type { Account, Entry, Year } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function DashboardPage({
    active,
    opening,
    count,
    accounts,
    rows,
    receipts,
    payments,
    closing,
}: {
    count: number;
    opening: number;
    active: Year | undefined;
    accounts: Account[];
    rows: Entry[];
    receipts: number;
    payments: number;
    closing: number;
}) {
    const t = useTranslation();
    return (
        <>
            <h1 className="title">{t('ડેશબોર્ડ')}</h1>
            <div className="sub">
                {t('નાણાકીય વર્ષ')} {active?.label}
            </div>
            <div className="cards">
                {[
                    [t('પ્રારંભિક સિલક'), formatMoney(opening)],
                    [t('કુલ આવક'), formatMoney(receipts)],
                    [t('કુલ જાવક'), formatMoney(payments)],
                    [t('અંતિમ સિલક'), formatMoney(closing)],
                ].map(([a, b]) => (
                    <div className="card" key={a}>
                        <small>{a}</small>
                        <strong>{b}</strong>
                    </div>
                ))}
            </div>
            <div className="cards">
                {[
                    [t('ખાતા'), accounts.length],
                    [t('વ્યવહારો'), rows.length + count],
                    [t('નાણાકીય વર્ષ'), active?.label ?? '—'],
                    [t('રેકોર્ડિંગ સ્થિતિ'), t('ચાલુ')],
                ].map(([a, b]) => (
                    <div className="card" key={String(a)}>
                        <small>{a}</small>
                        <strong>{b}</strong>
                    </div>
                ))}
            </div>
        </>
    );
}
