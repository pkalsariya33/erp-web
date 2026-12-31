'use client';

import { InvoicePrintPage } from './invoice/InvoicePage';
import { CustomersPage } from './CustomersPage';
import type { Identity } from '@/lib/localAuth';
import { UsersPage } from './auth/UsersPage';
import { useTranslation } from '@/components/layout/language';
import { BackupPage } from '@/components/backup/BackupPage';
import { AdminDashboard } from './dashboard/AdminDashboard';
import { DashboardPage } from '@/components/dashboard/DashboardPage';

export function AppContent({ route, identity }: { route: string; identity: Identity }) {
    const t = useTranslation();

    if (route === '/admin/customers') return <CustomersPage />;
    if (route === '/admin/invoices') return <InvoicePrintPage admin={identity.role === 'admin'} />;
    if (route === '/admin/users') return <UsersPage />;
    if (route === '/admin')
        return identity.role === 'admin' ? <AdminDashboard /> : <DashboardPage />;
    if (route === '/admin/backup') return <BackupPage identity={identity} />;

    return (
        <div className="panel">
            <h1 className="title">{t('પૃષ્ઠ મળ્યું નથી')}</h1>
            <a className="btn" href="/admin">
                {t('ડેશબોર્ડ પર પાછા જાઓ')}{' '}
            </a>
        </div>
    );
}
