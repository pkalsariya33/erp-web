'use client';
import { SearchSelect } from '@/components/common/SearchSelect';

import { useTranslation } from '@/components/layout/language';
import { withRunningBalance } from '@/lib/accounting';
import { DataTable } from '@/components/common/DataTable';
import { useState } from 'react';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function LedgerPage({ rows, accounts }: { rows: Entry[]; accounts: Account[] }) {
    const t = useTranslation();
    const [account, setAccount] = useState('');
    const selectedAccount = accounts.find((item) => item.id === account);
    const opening = selectedAccount?.opening ?? 0;
    const entries = rows.filter((entry) => !account || entry.accountId === account);
    const ledgerRows = withRunningBalance(entries, opening);
    const closing = ledgerRows.at(-1)?.running ?? opening;

    return (
        <>
            <h1 className="title">{t('ખાતાવહી')}</h1>
            <div className="panel pb-0">
                <label>
                    {t('ખાતું પસંદ કરો')}{' '}
                    <SearchSelect
                        className="form-select info-style"
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                    >
                        <option value="">{t('બધાં ખાતાં')}</option>
                        {accounts.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.code} · {a.name}
                            </option>
                        ))}
                    </SearchSelect>
                </label>
                <p className="balance-summary mt-1">
                    {t('પ્રારંભિક બેલેન્સ:')} {formatMoney(opening)}　{t('· વર્તમાન બેલેન્સ:')}{' '}
                    {formatMoney(closing)}
                </p>
                <DataTable
                    rows={ledgerRows}
                    emptyMessage={t('આ ખાતાની નોંધ નથી')}
                    columns={[
                        { header: t('તારીખ'), render: (e) => e.date },
                        {
                            header: t('ખાતું / વિગત'),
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
                        { header: t('પહોંચ / વાઉચર'), render: (e) => e.ref || '—' },
                        {
                            header: t('જમા ₹'),
                            sortValue: (e) => (e.type === 'receipt' ? e.amount : 0),
                            amount: true,
                            render: (e) => (e.type === 'receipt' ? formatMoney(e.amount) : '—'),
                        },
                        {
                            header: t('ઉપાડ ₹'),
                            sortValue: (e) => (e.type === 'payment' ? e.amount : 0),
                            amount: true,
                            render: (e) => (e.type === 'payment' ? formatMoney(e.amount) : '—'),
                        },
                        {
                            header: t('સિલક ₹'),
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
