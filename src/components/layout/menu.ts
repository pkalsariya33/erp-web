import {
    ContactRound,
    Users,
    LayoutDashboard,
    BookOpen,
    NotebookTabs,
    WalletCards,
    ChartNoAxesCombined,
    CalendarClock,
    DatabaseBackup,
    ScrollText,
    Settings as SettingsIcon,
} from 'lucide-react';

export const menuItems = [
    { icon: LayoutDashboard, label: 'ડેશબોર્ડ', path: '/' },
    { icon: ContactRound, label: 'ગ્રાહક વિગતો', path: '/customers' },
    { icon: BookOpen, label: 'રોજમેળ', path: '/cash-book' },
    { icon: NotebookTabs, label: 'ખાતાવહી', path: '/ledger' },
    { icon: WalletCards, label: 'ખાતા વ્યવસ્થાપન', path: '/accounts' },
    { icon: ChartNoAxesCombined, label: 'અહેવાલો', path: '/reports' },
    { icon: CalendarClock, label: 'જૂના નાણાકીય વર્ષ', path: '/previous-records' },
    { icon: ScrollText, label: 'ઓડિટ ઇતિહાસ', path: '/audit-history' },
    { icon: Users, label: 'યુઝર્સ', path: '/users' },
    { icon: SettingsIcon, label: 'સેટિંગ્સ', path: '/settings' },
    { icon: DatabaseBackup, label: 'ડેટાબેઝ', path: '/backup' },
] as const;
