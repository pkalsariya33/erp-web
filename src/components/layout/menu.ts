import { ContactRound, FileText, Users, LayoutDashboard, DatabaseBackup } from 'lucide-react';

export const menuItems = [
    { icon: LayoutDashboard, label: 'ડેશબોર્ડ', path: '/' },
    { icon: ContactRound, label: 'ગ્રાહક વિગતો', path: '/customers' },
    { icon: FileText, label: 'ઇન્વૉઇસ', path: '/invoices' },
    { icon: Users, label: 'યુઝર્સ', path: '/users' },
    { icon: DatabaseBackup, label: 'બેકઅપ', path: '/backup' },
] as const;
