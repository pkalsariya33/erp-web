'use client';

import { DataTable } from '@/components/common/DataTable';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function EntryTable({ rows, accounts }: { rows: Entry[]; accounts: Account[] }) {
    return (
        <div className="entry-register">
            <div className="between pb-3 mt-2">
                <h3>વ્યવહાર નોંધપોથી</h3>
                <span className="tag">{rows.length} નોંધ</span>
            </div>
            <DataTable
                rows={rows}
                emptyMessage={'હજુ કોઈ વ્યવહાર નથી'}
                columns={[
                    { header: 'તારીખ', render: (e) => e.date },
                    { header: 'પ્રકાર', render: (e) => (e.type === 'receipt' ? 'જમા' : 'ઉપાડ') },
                    {
                        header: 'ખાતું',
                        render: (e) => accounts.find((a) => a.id === e.accountId)?.name ?? '—',
                    },
                    { header: 'વિગત', render: (e) => e.description },
                    { header: 'નંબર', render: (e) => e.ref || '—' },
                    {
                        header: 'રકમ',
                        amount: true,
                        sortValue: (e) => e.amount,
                        render: (e) => formatMoney(e.amount),
                    },
                ]}
            />
        </div>
    );
}
