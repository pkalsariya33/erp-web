'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';

export function useBookData() {
    const years = useLiveQuery(() => db.financialYears.toArray(), []) ?? [];
    const accounts = useLiveQuery(() => db.ledgerAccounts.toArray(), []) ?? [];
    const entries = useLiveQuery(() => db.cashBookTransactions.toArray(), []) ?? [];
    const logs = useLiveQuery(() => db.auditLogs.orderBy('at').reverse().toArray(), []) ?? [];
    const active = years.find((x) => x.active) ?? years[0];
    const yearEntries = entries
        .filter((x) => !active || x.yearId === active.id)
        .sort((a, b) => b.date.localeCompare(a.date));

    return { years, accounts, entries, logs, active, yearEntries };
}
