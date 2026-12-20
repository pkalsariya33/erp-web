import type { Role } from '../access';
import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { syncBook } from './client';

export function useBookSync(active: boolean, role: Role) {
    const enabled = useLiveQuery(
        async () => active && (await db.syncInfo.get('book'))?.enabled,
        [active],
    );
    const pending = useLiveQuery(
        () => (active ? db.syncRows.where('state').equals('pending').count() : Promise.resolve(0)),
        [active],
    );

    useEffect(() => {
        if (active && process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
            navigator.serviceWorker
                .register('/sw.js', { updateViaCache: 'none' })
                .catch((error) => console.error('Offline setup failed', error));
        }
    }, [active]);

    useEffect(() => {
        if (!active || !enabled) return;

        let stopped = false,
            running = false;

        async function run() {
            if (stopped || running) return;
            if (!navigator.onLine) return;
            running = true;
            try {
                if (navigator.locks)
                    await navigator.locks.request(
                        'khata-sync',
                        { ifAvailable: true },
                        async (lock) => {
                            if (lock) await syncBook(role);
                        },
                    );
                else await syncBook(role);
            } catch (error) {
                if (!stopped) console.error('Book sync failed', error);
            } finally {
                running = false;
            }
        }

        const events = ['online', 'offline', 'focus', 'khata-sync'];

        events.forEach((event) => window.addEventListener(event, run));

        const interval = setInterval(run, 15000);
        const timer = setTimeout(run, 150);

        return () => {
            stopped = true;
            clearTimeout(timer);
            clearInterval(interval);
            events.forEach((event) => window.removeEventListener(event, run));
        };
    }, [active, enabled, pending, role]);
}
