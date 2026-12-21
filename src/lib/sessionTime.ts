import type { UserSession } from './localAuth';
export type Period = 'all' | 'day' | 'month' | 'year';

export function timeRange(period: Period, date: string) {
    const [year, month, day] = date.split('-').map(Number);
    if (period === 'year')
        return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    if (period === 'month')
        return [new Date(year, month - 1, 1).getTime(), new Date(year, month, 1).getTime()];
    if (period === 'day')
        return [
            new Date(year, month - 1, day).getTime(),
            new Date(year, month - 1, day + 1).getTime(),
        ];
    return [0, Infinity];
}

export function sessionRows(sessions: UserSession[], now: number, period: Period, date: string) {
    const [from, to] = timeRange(period, date);
    return sessions.flatMap((row) => {
        const live = row.reason === 'expired' && row.ended > now;
        const end = live ? now : row.ended;
        const startsHere = row.started >= from && row.started < to;
        const duration = Math.max(0, Math.min(end, to) - Math.max(row.started, from));
        if (!startsHere && !duration) return [];
        return [{ ...row, startsHere, duration, live }];
    });
}

export function elapsed(ms: number) {
    const seconds = Math.floor(ms / 1000);
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map((n) => String(n).padStart(2, '0'))
        .join(':');
}
