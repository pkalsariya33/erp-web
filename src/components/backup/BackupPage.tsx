'use client';

import { useTranslation } from '@/components/layout/language';
import { PageHeading } from '@/components/common/PageHeading';
import { toast } from 'sonner';
import { db, uid, markPending } from '@/lib/db';
import { stores } from '@/lib/sync/types';
import { lastExportKey } from './backupStatus';
import { recordSchema, validateBook } from '@/lib/business';

export function BackupPage() {
    const t = useTranslation();
    const exportData = async () => {
        const data = {
            application: 'digital-cashbook',
            version: 1,
            backupDate: new Date().toISOString(),
            stores: {
                business: await db.business.toArray(),
                financialYears: await db.financialYears.toArray(),
                ledgerAccounts: await db.ledgerAccounts.toArray(),
                cashBookTransactions: await db.cashBookTransactions.toArray(),
                ledgerTransactions: await db.ledgerTransactions.toArray(),
                openingBalances: await db.openingBalances.toArray(),
                settings: await db.settings.where('id').notEqual(lastExportKey).toArray(),
                auditLogs: await db.auditLogs.toArray(),
            },
        };
        const a = document.createElement('a');

        a.href = URL.createObjectURL(
            new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
        );
        a.download = `khata-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        try {
            await db.settings.put({ id: lastExportKey, value: data.backupDate });
        } catch {
            toast.warning(t('બેકઅપ બન્યું, પણ તેની તારીખ સાચવી શકાઈ નથી.'));
        }
    };
    const restore = async (f: File) => {
        try {
            const d = JSON.parse(await f.text());

            if (d.application !== 'digital-cashbook' || d.version !== 1 || !d.stores)
                throw Error(t('અમાન્ય બેકઅપ'));
            if (!confirm(t('બેકઅપના રેકોર્ડ ઉમેરવા માટે પુષ્ટિ કરો. સમાન IDના રેકોર્ડ બદલાઈ શકે છે.'))) return;
            await db.transaction(
                'rw',
                [
                    db.business,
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
                    if (d.stores.business) {
                        await db.business.bulkPut(recordSchema.array().parse(d.stores.business));
                        validateBook(await db.business.toArray());
                    }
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
                        for (const row of d.stores[store] ?? []) {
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
                <button className="btn" onClick={exportData}>
                    {t('JSON બેકઅપ ડાઉનલોડ')}{' '}
                </button>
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
            <div className="panel">
                <p>
                    {t('બેકઅપમાં બધા નાણાકીય વર્ષો, ખાતાં, રોજમેળ, ખાતાવહી, સેટિંગ્સ અને ઓડિટ નોંધો શામેલ છે.')}
                </p>
                <p className="sub">
                    {t(
                        'પુનઃસ્થાપન પહેલાં JSON નું માળખું અને આવૃત્તિ તપાસાય છે. સમાન IDના રેકોર્ડ બદલાય શકે છે; પુષ્ટિ જરૂરી છે.',
                    )}{' '}
                </p>
            </div>
        </>
    );
}
