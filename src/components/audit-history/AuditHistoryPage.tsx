'use client';

import { DataTable } from '@/components/common/DataTable';
import { auditRecordLabel } from '@/lib/auditRecordLabel';
import type { Account, Audit, Entry } from '@/types/records';

export function AuditHistoryPage({
    logs,
    accounts,
    entries,
}: {
    logs: Audit[];
    accounts: Account[];
    entries: Entry[];
}) {
    const names = new Map(accounts.map((account) => [account.id, account.name]));
    const records = new Map(entries.map((entry) => [entry.id, entry]));
    const recordLabel = (log: Audit) => auditRecordLabel(log, names, records);

    return (
        <>
            <h1 className="title">ઓડિટ ઇતિહાસ</h1>
            <p className="sub">બ્રાઉઝર આધારિત ઇતિહાસ ફેરફાર-પ્રૂફ નથી અને સર્વર-સાઇડ સુરક્ષા આપતો નથી.</p>
            <div className="panel py-0 border-top-0">
                <DataTable
                    rows={logs}
                    emptyMessage={'હજુ કોઈ ઓડિટ નોંધ નથી'}
                    columns={[
                        {
                            header: 'સમય',
                            sortValue: (log) => new Date(log.at).getTime(),
                            render: (log) => new Date(log.at).toLocaleString('gu-IN'),
                        },
                        { header: 'ક્રિયા', render: (log) => log.action },
                        { header: 'રેકોર્ડ', render: recordLabel },
                    ]}
                />
            </div>
        </>
    );
}
