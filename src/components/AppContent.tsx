'use client';

import { InvoicePage } from './invoice/InvoicePage';
import { UsersPage } from './auth/UsersPage';
import { useTranslation } from '@/components/layout/language';
import { useBookData } from '@/hooks/useBookData';
import { summarizeEntries } from '@/lib/accounting';
import { CashBookPage } from '@/components/cash-book/CashBookPage';
import { LedgerPage } from '@/components/ledger/LedgerPage';
import { AccountsPage } from '@/components/accounts/AccountsPage';
import { ReportsPage } from '@/components/reports/ReportsPage';
import { FinancialYearsPage } from '@/components/financial-years/FinancialYearsPage';
import { BackupPage } from '@/components/backup/BackupPage';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { AuditHistoryPage } from '@/components/audit-history/AuditHistoryPage';

export function AppContent({ route }: { route: string }) {
    const t = useTranslation();
    const { years, accounts, entries, logs, active, yearEntries } = useBookData();
    const { receipts, payments, closing } = summarizeEntries(yearEntries, active?.opening);

    if (route === '/invoice') return <InvoicePage />;
    if (route === '/users') return <UsersPage />;
    if (route === '/')
        return (
            <DashboardPage
                active={active}
                accounts={accounts}
                rows={yearEntries}
                receipts={receipts}
                payments={payments}
                closing={closing}
            />
        );
    if (route === '/cash-book')
        return (
            <CashBookPage
                rows={yearEntries}
                accounts={accounts}
                year={active?.id ?? ''}
                opening={active?.opening ?? 0}
            />
        );
    if (route === '/ledger') return <LedgerPage rows={entries} accounts={accounts} />;
    if (route === '/accounts') return <AccountsPage accounts={accounts} entries={entries} />;
    if (route === '/reports')
        return (
            <ReportsPage rows={yearEntries} accounts={accounts} opening={active?.opening ?? 0} />
        );
    if (route === '/previous-records')
        return <FinancialYearsPage years={years} entries={entries} />;
    if (route === '/backup') return <BackupPage />;
    if (route === '/audit-history')
        return <AuditHistoryPage logs={logs} accounts={accounts} entries={entries} />;
    if (route === '/settings') return <SettingsPage year={active} />;

    return (
        <div className="panel">
            <h1 className="title">{t('પૃષ્ઠ મળ્યું નથી')}</h1>
            <a className="btn" href="/">
                {t('ડેશબોર્ડ પર પાછા જાઓ')}{' '}
            </a>
        </div>
    );
}
