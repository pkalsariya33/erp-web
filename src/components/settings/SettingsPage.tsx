'use client';

import { useTranslation } from '@/components/layout/language';
import { PageHeading } from '@/components/common/PageHeading';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db, saveDepartment } from '@/lib/db';
import type { Year } from '@/types/records';
import { StorageSummary } from './StorageSummary';
import { SyncSettings } from './SyncSettings';

export function SettingsPage({ year }: { year: Year | undefined }) {
    const t = useTranslation();
    const [busy, setBusy] = useState(false);
    const info = useLiveQuery(() => db.syncInfo.get('book'), []);
    const department = useLiveQuery(
        async () => String((await db.settings.get('department'))?.value ?? ''),
        [],
    );

    return (
        <>
            <PageHeading title={t('સેટિંગ્સ')}>
                <button type="submit" form="sync-settings" className="btn" disabled={busy}>
                    {info?.enabled ? t('કી ફરી આપો') : t('સર્વર જોડો')}
                </button>
                <button type="submit" form="department-settings" className="btn">
                    {t('સાચવો')}{' '}
                </button>
            </PageHeading>
            <StorageSummary />
            <SyncSettings info={info} setBusy={setBusy} />
            <div className="panel">
                <form
                    id="department-settings"
                    action={async (f) => {
                        await saveDepartment(String(f.get('department')));
                        toast.success(t('સેટિંગ્સ સાચવાઈ'));
                    }}
                >
                    <label>
                        {t('વિભાગનું નામ')}{' '}
                        <input
                            key={department}
                            className="form-control info-style"
                            name="department"
                            defaultValue={department}
                        />
                    </label>
                    <p className="sub">
                        {t('સક્રિય નાણાકીય વર્ષ:')} {year?.label ?? '—'}
                    </p>
                </form>
                <hr />
                <p className="sub">
                    {t(
                        'ડેટા આ બ્રાઉઝરના IndexedDB માં રહે છે. સર્વર જોડ્યા પછી ફેરફારો આપમેળે સિંક થાય છે.',
                    )}{' '}
                </p>
            </div>
        </>
    );
}
