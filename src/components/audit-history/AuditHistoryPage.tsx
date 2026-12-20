'use client';

import { useLanguage, useTranslation } from '@/components/layout/language';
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
    const t = useTranslation();
    const locale = useLanguage() + '-IN';
    const names = new Map(accounts.map((account) => [account.id, account.name]));
    const records = new Map(entries.map((entry) => [entry.id, entry]));
    const recordLabel = (log: Audit) => auditRecordLabel(log, names, records, t);

    return (
        <>
            <h1 className="title">{t('ઓડિટ ઇતિહાસ')}</h1>
            <p className="sub">
                {t('બ્રાઉઝર આધારિત ઇતિહાસ ફેરફાર-પ્રૂફ નથી અને સર્વર-સાઇડ સુરક્ષા આપતો નથી.')}
            </p>
            <div className="panel py-0 border-top-0">
                <DataTable
                    rows={logs}
                    emptyMessage={t('હજુ કોઈ ઓડિટ નોંધ નથી')}
                    columns={[
                        {
                            header: t('સમય'),
                            sortValue: (log) => new Date(log.at).getTime(),
                            render: (log) => new Date(log.at).toLocaleString(locale),
                        },
                        { header: t('ક્રિયા'), render: (log) => t(log.action) },
                        { header: t('રેકોર્ડ'), render: recordLabel },
                    ]}
                />
            </div>
        </>
    );
}
