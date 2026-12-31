import { ContactRound, FileText, Users, LayoutDashboard, DatabaseBackup } from 'lucide-react';

export const menuItems = [
    { icon: LayoutDashboard, label: 'ડેશબોર્ડ', path: '/admin' },
    { icon: ContactRound, label: 'ગ્રાહક વિગતો', path: '/admin/customers' },
    { icon: FileText, label: 'ઇન્વૉઇસ', path: '/admin/invoices' },
    { icon: Users, label: 'યુઝર્સ', path: '/admin/users' },
    { icon: DatabaseBackup, label: 'બેકઅપ', path: '/admin/backup' },
] as const;
