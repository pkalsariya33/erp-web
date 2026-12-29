import { useEffect } from 'react';
import { toast } from 'sonner';

export const week = 7 * 24 * 60 * 60 * 1000;
const key = (id: string) => 'veparsutra.weeklyPdf.' + id;
export function lastPdf(id: string) {
    try {
        return Number(localStorage.getItem(key(id))) || 0;
    } catch {
        return 0;
    }
}
let running: Promise<void> | undefined;
export function runPdf(id: string, manual = false) {
    if (running) return running;
    const execute = async () => {
        if (!manual && Date.now() - lastPdf(id) < week) return;
        const { exportCustomers } = await import('./customerPdf');
        await exportCustomers(id);
        localStorage.setItem(key(id), String(Date.now()));
        window.dispatchEvent(new Event('weekly-pdf'));
    };
    running = Promise.resolve(
        navigator.locks ? navigator.locks.request(key(id), execute) : execute(),
    ).finally(() => {
        running = undefined;
    });
    return running;
}

export function useWeeklyBackup(id?: string) {
    useEffect(() => {
        if (!id) return;
        let retryAfter = 0;
        function check() {
            if (
                !id ||
                document.hidden ||
                !navigator.onLine ||
                Date.now() < retryAfter ||
                Date.now() - lastPdf(id) < week
            )
                return;
            retryAfter = Date.now() + 15 * 60 * 1000;
            runPdf(id).catch(() => toast.error('Weekly PDF failed. Retry on the Backup page.'));
        }
        const start = setTimeout(check, 500);
        const timer = setInterval(check, 60000);
        document.addEventListener('visibilitychange', check);
        window.addEventListener('online', check);
        return () => {
            clearTimeout(start);
            clearInterval(timer);
            document.removeEventListener('visibilitychange', check);
            window.removeEventListener('online', check);
        };
    }, [id]);
}
