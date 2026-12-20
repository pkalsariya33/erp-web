'use client';

import { useTranslation } from '@/components/layout/language';
import { DataTable } from '@/components/common/DataTable';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function EntryTable({ rows, accounts }: { rows: Entry[]; accounts: Account[] }) {
    const t = useTranslation();
    return (
        <div className="entry-register">
            <div className="between pb-3 mt-2">
                <h3>{t('વ્યવહાર નોંધપોથી')}</h3>
                <span className="tag">
                    {rows.length} {t(rows.length === 1 ? 'એક નોંધ' : 'નોંધ')}
                </span>
            </div>
            <DataTable
                rows={rows}
                emptyMessage={t('હજુ કોઈ વ્યવહાર નથી')}
                columns={[
                    { header: t('તારીખ'), render: (e) => e.date },
                    {
                        header: t('પ્રકાર'),
                        render: (e) => (e.type === 'receipt' ? t('જમા') : t('ઉપાડ')),
                    },
                    {
                        header: t('ખાતું'),
                        render: (e) => accounts.find((a) => a.id === e.accountId)?.name ?? '—',
                    },
                    { header: t('વિગત'), render: (e) => e.description },
                    { header: t('નંબર'), render: (e) => e.ref || '—' },
                    {
                        header: t('રકમ'),
                        amount: true,
                        sortValue: (e) => e.amount,
                        render: (e) => formatMoney(e.amount),
                    },
                ]}
            />
        </div>
    );
}
