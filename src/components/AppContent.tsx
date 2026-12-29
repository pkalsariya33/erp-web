'use client';

import { InvoicePrintPage } from './invoice/InvoicePage';
import { CustomersPage } from './CustomersPage';
import type { Identity } from '@/lib/localAuth';
import { UsersPage } from './auth/UsersPage';
import { useTranslation } from '@/components/layout/language';
import { WeeklyBackupPanel } from './backup/WeeklyBackupPanel';
import { BackupPage } from '@/components/backup/BackupPage';
import { AdminDashboard } from './dashboard/AdminDashboard';
import { DashboardPage } from '@/components/dashboard/DashboardPage';

export function AppContent({ route, identity }: { route: string; identity: Identity }) {
    const adminId = identity.role === 'admin' ? identity.id : undefined;
    const t = useTranslation();

    if (route === '/customers') return <CustomersPage />;
    if (route === '/invoices') return <InvoicePrintPage admin={!!adminId} />;
    if (route === '/users') return <UsersPage />;
    if (route === '/') return identity.role === 'admin' ? <AdminDashboard /> : <DashboardPage />;
    if (route === '/backup')
        return adminId ? (
            <BackupPage adminId={adminId} />
        ) : (
            <>
                <h1 className="title">{t('બેકઅપ')}</h1>
                <WeeklyBackupPanel accountId={identity.id} />
            </>
        );

    return (
        <div className="panel">
            <h1 className="title">{t('પૃષ્ઠ મળ્યું નથી')}</h1>
            <a className="btn" href="/">
                {t('ડેશબોર્ડ પર પાછા જાઓ')}{' '}
            </a>
        </div>
    );
}
