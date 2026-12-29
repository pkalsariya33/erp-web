'use client';

import { useTranslation } from '@/components/layout/language';
import { WeeklyBackupPanel } from './WeeklyBackupPanel';
import { PageHeading } from '@/components/common/PageHeading';
import { toast } from 'sonner';
import { db, markPending } from '@/lib/db';
import { stores } from '@/lib/sync/types';
import { lastExportKey } from './backupStatus';

export function BackupPage({ adminId }: { adminId: string }) {
    const t = useTranslation();
    const restore = async (f: File) => {
        try {
            const d = JSON.parse(await f.text());

            if (d.application !== 'digital-cashbook' || d.version !== 1 || !d.stores)
                throw Error(t('અમાન્ય બેકઅપ'));
            if (!confirm(t('બેકઅપના રેકોર્ડ ઉમેરવા માટે પુષ્ટિ કરો. સમાન IDના રેકોર્ડ બદલાઈ શકે છે.'))) return;
            const legacyStores = [...stores, 'ledgerTransactions'] as const;
            await db.transaction(
                'rw',
                [...legacyStores.map((store) => db.table(store)), db.syncRows],
                async () => {
                    for (const store of legacyStores) {
                        const rows = d.stores[store] as { id: string }[];
                        const restored =
                            store === 'settings'
                                ? rows.filter((row) => row.id !== lastExportKey)
                                : rows;
                        await db.table(store).bulkPut(restored);
                        if (store === 'ledgerTransactions') continue;
                        for (const row of restored) {
                            if (store !== 'settings' || row.id === 'department')
                                await markPending(store, row.id);
                        }
                    }
                },
            );
            toast.success(t('બેકઅપ પુનઃસ્થાપિત થયું'));
        } catch (e) {
            toast.error(e instanceof Error ? t(e.message) : t('પુનઃસ્થાપન નિષ્ફળ'));
        }
    };

    return (
        <>
            <PageHeading title={t('બેકઅપ અને પુનઃસ્થાપન')}>
                <label className="btn secondary">
                    {t('JSON પુનઃસ્થાપિત કરો')}{' '}
                    <input
                        className="form-control info-style"
                        type="file"
                        accept="application/json,.json"
                        hidden
                        onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])}
                    />
                </label>
            </PageHeading>
            <WeeklyBackupPanel accountId={adminId} weekly />
            <div className="panel">
                <p className="sub">
                    {t(
                        'પુનઃસ્થાપન પહેલાં JSON નું માળખું અને આવૃત્તિ તપાસાય છે. સમાન IDના રેકોર્ડ બદલાય શકે છે; પુષ્ટિ જરૂરી છે.',
                    )}{' '}
                </p>
            </div>
        </>
    );
}
