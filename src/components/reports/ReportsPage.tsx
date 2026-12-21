'use client';

import { EntryPdfButton } from '../common/printDocument';
import { useTranslation } from '@/components/layout/language';
import { summarizeEntries } from '@/lib/accounting';
import { exportReport } from './exportReport';
import { useState } from 'react';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';
import { EntryTable } from '@/components/common/EntryTable';

export function ReportsPage({
    rows,
    accounts,
    opening,
}: {
    rows: Entry[];
    accounts: Account[];
    opening: number;
}) {
    const t = useTranslation();
    const [month, setMonth] = useState('');
    const result = rows.filter((e) => !month || e.date.startsWith(month));
    const { receipts, payments } = summarizeEntries(result);

    return (
        <>
            <h1 className="title">{t('અહેવાલો')}</h1>
            <div className="panel pb-0">
                <div className="between">
                    <label>
                        {t('માસ')}{' '}
                        <input
                            className="form-control info-style"
                            type="month"
                            value={month}
                            onChange={(e) => setMonth(e.target.value)}
                        />
                    </label>
                    <EntryPdfButton
                        rows={result}
                        accounts={accounts}
                        filter={month}
                        opening={opening}
                    />
                    <button
                        className="btn secondary"
                        onClick={() => exportReport(result, accounts, t)}
                    >
                        {t('Excel નિકાસ')}{' '}
                    </button>
                </div>
                <p className="balance-summary">
                    {t('પ્રારંભિક સિલક')} {formatMoney(opening)}　{t('· આવક')} {formatMoney(receipts)}
                    　{t('· જાવક')} {formatMoney(payments)}
                </p>
                <EntryTable rows={result} accounts={accounts} />
            </div>
        </>
    );
}
