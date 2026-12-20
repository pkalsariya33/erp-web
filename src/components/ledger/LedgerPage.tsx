'use client';

import { withRunningBalance } from '@/lib/accounting';
import { DataTable } from '@/components/common/DataTable';
import { useState } from 'react';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function LedgerPage({ rows, accounts }: { rows: Entry[]; accounts: Account[] }) {
    const [account, setAccount] = useState('');
    const selectedAccount = accounts.find((item) => item.id === account);
    const opening = selectedAccount?.opening ?? 0;
    const entries = rows.filter((entry) => !account || entry.accountId === account);
    const ledgerRows = withRunningBalance(entries, opening);
    const closing = ledgerRows.at(-1)?.running ?? opening;

    return (
        <>
            <h1 className="title">ખાતાવહી</h1>
            <div className="panel pb-0">
                <label>
                    ખાતું પસંદ કરો
                    <select
                        className="form-select info-style"
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                    >
                        <option value="">બધાં ખાતાં</option>
                        {accounts.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.code} · {a.name}
                            </option>
                        ))}
                    </select>
                </label>
                <p className="balance-summary mt-1">
                    પ્રારંભિક બેલેન્સ: {formatMoney(opening)}　·　વર્તમાન બેલેન્સ: {formatMoney(closing)}
                </p>
                <DataTable
                    rows={ledgerRows}
                    emptyMessage={'આ ખાતાની નોંધ નથી'}
                    columns={[
                        { header: 'તારીખ', render: (e) => e.date },
                        {
                            header: 'ખાતું / વિગત',
                            sortValue: (e) =>
                                (accounts.find((a) => a.id === e.accountId)?.name ?? '') +
                                ' ' +
                                e.description,
                            render: (e) => (
                                <>
                                    {accounts.find((x) => x.id === e.accountId)?.name} ·{' '}
                                    {e.description}
                                </>
                            ),
                        },
                        { header: 'પહોંચ / વાઉચર', render: (e) => e.ref || '—' },
                        {
                            header: 'જમા ₹',
                            sortValue: (e) => (e.type === 'receipt' ? e.amount : 0),
                            amount: true,
                            render: (e) => (e.type === 'receipt' ? formatMoney(e.amount) : '—'),
                        },
                        {
                            header: 'ઉપાડ ₹',
                            sortValue: (e) => (e.type === 'payment' ? e.amount : 0),
                            amount: true,
                            render: (e) => (e.type === 'payment' ? formatMoney(e.amount) : '—'),
                        },
                        {
                            header: 'સિલક ₹',
                            amount: true,
                            sortValue: (e) => e.running,
                            render: (e) => formatMoney(e.running),
                        },
                    ]}
                />
            </div>
        </>
    );
}
