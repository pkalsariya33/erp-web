import type { Entry } from '../types/records';

type Transaction = Pick<Entry, 'type' | 'amount'>;

export function financialYearForDate(date: string) {
    const day = new Date(date + 'T12:00:00');
    const start = day.getMonth() >= 3 ? day.getFullYear() : day.getFullYear() - 1;

    return start + '-' + (start + 1);
}

export function summarizeEntries(entries: readonly Transaction[], opening = 0) {
    let receipts = 0;
    let payments = 0;

    for (const entry of entries) {
        if (entry.type === 'receipt') receipts += entry.amount;
        else payments += entry.amount;
    }

    return { receipts, payments, closing: opening + receipts - payments };
}

export function withRunningBalance(entries: readonly Entry[], opening: number) {
    let running = opening;
    // Calculate in date order before the table applies display sorting.
    return [...entries]
        .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
        .map((entry) => {
            running += entry.type === 'receipt' ? entry.amount : -entry.amount;

            return { ...entry, running };
        });
}
