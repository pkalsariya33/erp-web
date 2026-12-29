import {
    ContactRound,
    Layers3,
    Users,
    LayoutDashboard,
    BookOpen,
    NotebookTabs,
    WalletCards,
    ChartNoAxesCombined,
    CalendarClock,
    DatabaseBackup,
    ScrollText,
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
    { icon: Layers3, label: '\u0aaa\u0acd\u0ab2\u0abe\u0aa8', path: '/plans' },
    { icon: Users, label: 'યુઝર્સ', path: '/users' },
    { icon: DatabaseBackup, label: 'ડેટાબેઝ', path: '/backup' },
] as const;
