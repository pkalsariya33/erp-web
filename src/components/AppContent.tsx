'use client';

import { AccessForm } from './auth/Access';
import { useRecords, Masters } from './trade/Masters';
import { Documents } from './trade/Documents';
import { TradeReports } from './trade/Reports';
import { Chart } from './trade/Chart';
import { flow, split, sum } from '@/lib/business';
import { useTranslation } from '@/components/layout/language';
import { useBookData } from '@/hooks/useBookData';
import { summarizeEntries } from '@/lib/accounting';
import { CashBookPage } from '@/components/cash-book/CashBookPage';
import { LedgerPage } from '@/components/ledger/LedgerPage';
import { AccountsPage } from '@/components/accounts/AccountsPage';
import { useState } from 'react';
import { ReportsPage } from '@/components/reports/ReportsPage';
import { FinancialYearsPage } from '@/components/financial-years/FinancialYearsPage';
import { BackupPage } from '@/components/backup/BackupPage';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { LoginPage } from '@/components/auth/LoginPage';
import { ForgotPasswordPage } from '@/components/auth/ForgotPasswordPage';
import { VerifyOtpPage } from '@/components/auth/VerifyOtpPage';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { AuditHistoryPage } from '@/components/audit-history/AuditHistoryPage';

export function AppContent({ route }: { route: string }) {
    const t = useTranslation();
    const [legacy, toggle] = useState(false);
    const { years, accounts, entries, logs, active, yearEntries } = useBookData();
    const { receipts, payments, closing } = summarizeEntries(yearEntries, active?.opening);

    const records = useRecords();
    const books = { records, entries, accounts, years, active };
    const { docs, banks } = split(records);
    const within = docs.filter((d) => !active || (d.date >= active.start && d.date <= active.end));
    const incoming = sum(within, (d) => Math.max(flow(d), 0)),
        outgoing = sum(within, (d) => Math.max(-flow(d), 0));
    const banksOpening =
        banks.reduce((a, b) => a + b.balance, 0) +
        sum(
            docs.filter((d) => active && d.date < active.start),
            flow,
        );
    if (route === '/users') return <AccessForm />;
    if (route === '/sales') return <Documents group="Sales" records={records} />;
    if (route === '/purchases') return <Documents group="Purchases" records={records} />;
    if (route === '/expenses') return <Documents group="Expenses" records={records} />;
    if (route === '/loans') return <Documents group="Loans" records={records} />;
    if (route === '/inventory') return <Masters type="Inventory" records={records} />;
    if (route === '/parties') return <Masters type="Parties" records={records} />;
    if (route === '/banks') return <Masters type="Bank accounts" records={records} />;
    if (route === '/business') return <Masters type="Business profile" records={records} />;
    if (route === '/')
        return (
            <>
                <DashboardPage
                    count={within.length}
                    opening={(active?.opening ?? 0) + banksOpening}
                    active={active}
                    accounts={accounts}
                    rows={yearEntries}
                    receipts={receipts + incoming}
                    payments={payments + outgoing}
                    closing={closing + banksOpening + incoming - outgoing}
                />
                <Chart books={books} />
                <TradeReports books={books} home />
            </>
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
            <>
                <button className="btn secondary d-print-none" onClick={() => toggle(!legacy)}>
                    {t(legacy ? 'Reports' : 'Cash book export')}
                </button>
                {!legacy ? (
                    <TradeReports books={books} />
                ) : (
                    <ReportsPage
                        rows={yearEntries}
                        accounts={accounts}
                        opening={active?.opening ?? 0}
                    />
                )}
            </>
        );
    if (route === '/previous-records')
        return <FinancialYearsPage years={years} entries={entries} />;
    if (route === '/backup') return <BackupPage />;
    if (route === '/audit-history')
        return <AuditHistoryPage logs={logs} accounts={accounts} entries={entries} />;
    if (route === '/settings') return <SettingsPage year={active} />;
    if (route === '/login') return <LoginPage />;
    if (route === '/forgot-password') return <ForgotPasswordPage />;
    if (route === '/verify-otp') return <VerifyOtpPage />;

    return (
        <div className="panel">
            <h1 className="title">{t('પૃષ્ઠ મળ્યું નથી')}</h1>
            <a className="btn" href="/">
                {t('ડેશબોર્ડ પર પાછા જાઓ')}{' '}
            </a>
        </div>
    );
}
