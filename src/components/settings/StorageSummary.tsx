'use client';

import { useLanguage, useTranslation } from '@/components/layout/language';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { navigateClientSide } from '@/lib/utils/navigation';
import { lastExportKey } from '../backup/backupStatus';

function formatBytes(bytes: number) {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let unit = 0;

    while (bytes >= 1000 && unit < units.length - 1) {
        bytes /= 1000;
        unit++;
    }

    return bytes.toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' ' + units[unit];
}

export function StorageSummary() {
    const t = useTranslation();
    const locale = useLanguage() + '-IN';
    const [estimate, setEstimate] = useState<StorageEstimate | null>();
    const lastExport = useLiveQuery(async () => {
        const record = await db.settings.get(lastExportKey);

        return typeof record?.value === 'string' ? record.value : null;
    }, []);

    useEffect(() => {
        async function refresh() {
            try {
                setEstimate(await navigator.storage.estimate());
            } catch {
                setEstimate(null);
            }
        }

        refresh();
        window.addEventListener('focus', refresh);

        return () => window.removeEventListener('focus', refresh);
    }, []);

    const { quota, usage } = estimate ?? {};
    const available =
        quota !== undefined && usage !== undefined ? Math.max(0, quota - usage) : undefined;
    const metrics = [
        { label: t('કુલ સ્ટોરેજ'), bytes: quota },
        { label: t('વપરાયેલ સ્ટોરેજ'), bytes: usage },
        { label: t('ઉપલબ્ધ સ્ટોરેજ'), bytes: available },
    ];

    return (
        <section aria-label={t('સ્ટોરેજ અને બેકઅપ')}>
            <div className="cards" aria-live="polite">
                {metrics.map(({ label, bytes }) => (
                    <div className="card" key={label}>
                        <small>{label}</small>
                        <strong>
                            {bytes !== undefined
                                ? formatBytes(bytes)
                                : estimate === undefined
                                  ? '…'
                                  : t('ઉપલબ્ધ નથી')}
                        </strong>
                    </div>
                ))}
                <div className="card backup-status">
                    <small>{t('બેકઅપ સ્થિતિ')}</small>
                    <strong>
                        {lastExport === undefined
                            ? '…'
                            : lastExport
                              ? t('છેલ્લું JSON બેકઅપ બનાવ્યું')
                              : t('બેકઅપની નોંધ નથી')}
                    </strong>
                    {lastExport && (
                        <time dateTime={lastExport}>
                            {new Date(lastExport).toLocaleString(locale, {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                            })}
                        </time>
                    )}
                    <button
                        className="text-action"
                        type="button"
                        onClick={() => navigateClientSide('/backup')}
                    >
                        {t('બેકઅપ પેજ ખોલો →')}{' '}
                    </button>
                </div>
            </div>
            <p className="sub">
                {t(
                    'આ સાઇટ માટે બ્રાઉઝરે આપેલી સ્ટોરેજ મર્યાદા અને વપરાશ અંદાજિત છે. બેકઅપનો સમય ફાઇલ બનાવ્યાનો છે. ડાઉનલોડ પૂર્ણ થયું છે કે નહીં તે તપાસો.',
                )}{' '}
            </p>
        </section>
    );
}
