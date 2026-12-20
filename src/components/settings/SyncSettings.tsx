'use client';

import { useLanguage, useTranslation } from '@/components/layout/language';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/lib/db';
import type { SyncInfo } from '@/lib/sync/types';
import { connect, disconnect, resolveConflict } from '@/lib/sync/client';

export function SyncSettings({
    info,
    setBusy,
}: {
    info: SyncInfo | undefined;
    setBusy: (busy: boolean) => void;
}) {
    const t = useTranslation();
    const locale = useLanguage() + '-IN';
    const conflicts =
        useLiveQuery(async () => {
            const rows = await db.syncRows.where('state').equals('conflict').toArray();

            return Promise.all(
                rows.map(async (row) => ({ row, local: await db.table(row.store).get(row.id) })),
            );
        }, []) ?? [];

    return (
        <section className="panel sync-settings mb-3">
            <h3>{t('સર્વર સિંક')}</h3>
            <p className="sub">
                {info?.enabled ? t('સર્વર જોડાયેલું છે.') : t('હાલ ફક્ત આ બ્રાઉઝરમાં ડેટા સચવાય છે.')}{' '}
                {info?.lastSync &&
                    t('છેલ્લી સિંક:') + ' ' + new Date(info.lastSync).toLocaleString(locale)}
            </p>
            <form
                id="sync-settings"
                onSubmit={async (event) => {
                    event.preventDefault();

                    const form = event.currentTarget;
                    const key = String(new FormData(form).get('key')).trim();

                    setBusy(true);
                    try {
                        await connect(key);
                        form.reset();
                        toast.success(t('સર્વર જોડાયું'));
                        window.dispatchEvent(new Event('khata-sync'));
                    } catch (error) {
                        toast.error(error instanceof Error ? t(error.message) : t('જોડાણ નિષ્ફળ'));
                    } finally {
                        setBusy(false);
                    }
                }}
            >
                <label>
                    {t('સિંક કી')}{' '}
                    <input
                        className="form-control info-style"
                        type="password"
                        autoComplete="off"
                        required
                        minLength={32}
                        name="key"
                        placeholder={t('સર્વરની SYNC_KEY')}
                    />
                </label>
                <p className="sub">
                    {t(
                        'જોડવાથી આ બ્રાઉઝરનાં બધાં વર્ષોની નોંધો સર્વર સાથે વહેંચાશે. પહેલાં JSON બેકઅપ લો. દરેક ખાતાવહી માટે અલગ બ્રાઉઝર પ્રોફાઇલ વાપરો.',
                    )}{' '}
                </p>
                {info?.enabled && (
                    <div className="row align-items-center">
                        <button
                            type="button"
                            className="btn secondary"
                            onClick={() => window.dispatchEvent(new Event('khata-sync'))}
                        >
                            {t('હમણાં સિંક કરો')}{' '}
                        </button>
                        <button
                            type="button"
                            className="btn secondary"
                            onClick={() =>
                                disconnect().catch(() =>
                                    toast.warning(
                                        t('સિંક અટકી છે. સર્વર સત્ર બંધ કરવા ઇન્ટરનેટ સાથે ફરી પ્રયત્ન કરો.'),
                                    ),
                                )
                            }
                        >
                            {t('સિંક બંધ કરો')}{' '}
                        </button>
                    </div>
                )}
            </form>
            {conflicts.map(({ row, local }) => (
                <details key={row.key}>
                    <summary>
                        {t('ફેરફાર તપાસો ·')} {row.store} · {row.id}
                    </summary>
                    {row.remote?.conflict === 'duplicate' && (
                        <p>{t('આ પહોંચ અથવા વાઉચર નંબર પહેલેથી છે. રોજમેળમાં નંબર બદલો.')}</p>
                    )}
                    <b>{t('આ ડિવાઇસ')}</b>
                    <pre>{JSON.stringify(local ?? null, null, 2)}</pre>
                    <b>{t('સર્વર')}</b>
                    <pre>{JSON.stringify(row.remote?.value, null, 2)}</pre>
                    <p>
                        {t('રકમ પૈસામાં છે. null એટલે નોંધ નથી. પસંદ કરેલી આવૃત્તિ બીજી આવૃત્તિની જગ્યા લેશે.')}
                    </p>
                    <div className="row align-items-center">
                        {row.remote?.conflict !== 'duplicate' && row.store !== 'auditLogs' && (
                            <button
                                className="btn"
                                onClick={() =>
                                    confirm(t('સ્થાનિક આવૃત્તિ સર્વર પર મોકલવી છે?')) &&
                                    resolveConflict(row, true)
                                }
                            >
                                {t('સ્થાનિક રાખો')}{' '}
                            </button>
                        )}
                        <button
                            className="btn secondary"
                            onClick={() =>
                                confirm(t('સ્થાનિક ફેરફાર છોડીને સર્વરની આવૃત્તિ રાખવી છે?')) &&
                                resolveConflict(row, false)
                            }
                        >
                            {t('સર્વરનું રાખો')}{' '}
                        </button>
                    </div>
                </details>
            ))}
        </section>
    );
}
