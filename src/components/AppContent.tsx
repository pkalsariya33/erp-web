'use client';

import { CustomersPage } from './CustomersPage';
import type { Identity } from '@/lib/localAuth';
import { PlansPage } from './PlansPage';
import { UsersPage } from './auth/UsersPage';
import { useLanguage, useTranslation } from '@/components/layout/language';
import { useState } from 'react';
import { useBookData } from '@/hooks/useBookData';
import { CashBookPage } from '@/components/cash-book/CashBookPage';
import { LedgerPage } from '@/components/ledger/LedgerPage';
import { AccountsPage } from '@/components/accounts/AccountsPage';
import { ReportsPage } from '@/components/reports/ReportsPage';
import { FinancialYearsPage } from '@/components/financial-years/FinancialYearsPage';
import { BackupPage } from '@/components/backup/BackupPage';
import { AdminDashboard } from './dashboard/AdminDashboard';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { AuditHistoryPage } from '@/components/audit-history/AuditHistoryPage';

export function AppContent({ route, identity }: { route: string; identity: Identity }) {
    const adminId = identity.role === 'admin' ? identity.id : undefined;
    const t = useTranslation();
    const { years, accounts, entries, logs, active, yearEntries } = useBookData();

    if (route === '/customers') return <CustomersPage />;
    if (route === '/plans') return <PlansPage identity={identity} />;
    if (route === '/users') return <UsersPage />;
    if (route === '/') return adminId ? <AdminOverview /> : <DashboardPage />;
    if (route === '/cash-book')
        return (
            <>
                {adminId && (
                    <div className="d-flex justify-content-end mb-2 d-print-none">
                        <a className="btn secondary" href="/accounts">
                            {t('ખાતા વ્યવસ્થાપન')}
                        </a>
                    </div>
                )}
                <CashBookPage
                    rows={yearEntries}
                    accounts={accounts}
                    year={active?.id ?? ''}
                    opening={active?.opening ?? 0}
                />
            </>
        );
    if (route === '/ledger') return <LedgerPage rows={entries} accounts={accounts} />;
    if (route === '/accounts') return <AccountsPage accounts={accounts} entries={entries} />;
    if (route === '/reports')
        return (
            <ReportsPage rows={yearEntries} accounts={accounts} opening={active?.opening ?? 0} />
        );
    if (route === '/previous-records')
        return <FinancialYearsPage years={years} entries={entries} />;
    if (route === '/backup' && adminId) return <BackupPage adminId={adminId} />;
    if (route === '/audit-history')
        return <AuditHistoryPage logs={logs} accounts={accounts} entries={entries} />;

    return (
        <div className="panel">
            <h1 className="title">{t('પૃષ્ઠ મળ્યું નથી')}</h1>
            <a className="btn" href="/">
                {t('ડેશબોર્ડ પર પાછા જાઓ')}{' '}
            </a>
        </div>
    );
}

function AdminOverview() {
    const [business, setBusiness] = useState(false);
    const language = useLanguage();
    const labels = {
        gu: ['એડમિન', 'મારો વ્યવસાય'],
        hi: ['एडमिन', 'मेरा व्यवसाय'],
        en: ['Admin', 'My business'],
    }[language];
    return (
        <>
            <div className="login-roles mb-3 d-print-none">
                {labels.map((label, i) => (
                    <button
                        key={label}
                        type="button"
                        aria-pressed={business === (i === 1)}
                        onClick={() => setBusiness(i === 1)}
                    >
                        {label}
                    </button>
                ))}
            </div>
            {business ? <DashboardPage /> : <AdminDashboard />}
        </>
    );
}
