'use client';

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
    const [month, setMonth] = useState('');
    const result = rows.filter((e) => !month || e.date.startsWith(month));
    const { receipts, payments } = summarizeEntries(result);

    return (
        <>
            <h1 className="title">અહેવાલો</h1>
            <div className="panel pb-0">
                <div className="between">
                    <label>
                        માસ
                        <input
                            className="form-control info-style"
                            type="month"
                            value={month}
                            onChange={(e) => setMonth(e.target.value)}
                        />
                    </label>
                    <button className="btn" onClick={() => window.print()}>
                        છાપો / PDF
                    </button>
                    <button
                        className="btn secondary"
                        onClick={() => exportReport(result, accounts)}
                    >
                        Excel નિકાસ
                    </button>
                </div>
                <p className="balance-summary">
                    પ્રારંભિક સિલક {formatMoney(opening)}　· આવક {formatMoney(receipts)}
                    　· જાવક {formatMoney(payments)}
                </p>
                <EntryTable rows={result} accounts={accounts} />
            </div>
        </>
    );
}
