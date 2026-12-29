'use client';

import { useTranslation } from '@/components/layout/language';
import { WeeklyBackupPanel } from './WeeklyBackupPanel';
import { PageHeading } from '@/components/common/PageHeading';
import { toast } from 'sonner';
import { db, uid, markPending } from '@/lib/db';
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
            await db.transaction(
                'rw',
                [
                    db.financialYears,
                    db.ledgerAccounts,
                    db.cashBookTransactions,
                    db.ledgerTransactions,
                    db.openingBalances,
                    db.settings,
                    db.auditLogs,
                    db.syncRows,
                ],
                async () => {
                    await db.financialYears.bulkPut(d.stores.financialYears);
                    await db.ledgerAccounts.bulkPut(d.stores.ledgerAccounts);
                    await db.cashBookTransactions.bulkPut(d.stores.cashBookTransactions);
                    await db.ledgerTransactions.bulkPut(d.stores.ledgerTransactions);
                    await db.openingBalances.bulkPut(d.stores.openingBalances);
                    await db.settings.bulkPut(
                        d.stores.settings.filter(
                            (setting: { id: string }) => setting.id !== lastExportKey,
                        ),
                    );
                    await db.auditLogs.bulkPut(d.stores.auditLogs);
                    for (const store of stores) {
                        for (const row of d.stores[store]) {
                            if (store !== 'settings' || row.id === 'department')
                                await markPending(store, row.id);
                        }
                    }

                    const auditId = uid();

                    await markPending('auditLogs', auditId);
                    await db.auditLogs.add({
                        id: auditId,
                        action: 'બેકઅપ પુનઃસ્થાપન',
                        recordId: 'backup',
                        at: new Date().toISOString(),
                    });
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
            <WeeklyBackupPanel adminId={adminId} />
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
