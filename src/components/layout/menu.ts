import {
    FileText,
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
    { icon: FileText, label: 'ઇન્વૉઇસ', path: '/invoice' },
    { icon: BookOpen, label: 'રોજમેળ', path: '/cash-book' },
    { icon: NotebookTabs, label: 'ખાતાવહી', path: '/ledger' },
    { icon: WalletCards, label: 'ખાતા વ્યવસ્થાપન', path: '/accounts' },
    { icon: ChartNoAxesCombined, label: 'અહેવાલો', path: '/reports' },
    { icon: CalendarClock, label: 'જૂના નાણાકીય વર્ષ', path: '/previous-records' },
    { icon: DatabaseBackup, label: 'બેકઅપ અને પુનઃસ્થાપન', path: '/backup' },
    { icon: ScrollText, label: 'ઓડિટ ઇતિહાસ', path: '/audit-history' },
    { icon: Users, label: 'યુઝર્સ', path: '/users' },
    { icon: SettingsIcon, label: 'સેટિંગ્સ', path: '/settings' },
] as const;
