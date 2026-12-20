import { useTranslation } from '@/components/layout/language';
import { Pencil, Trash2 } from 'lucide-react';
import type { Account, Entry } from '@/types/records';
import { DataTable } from '@/components/common/DataTable';
import { formatMoney } from '@/lib/utils/format';

type CashBookTablesProps = {
    rows: Entry[];
    accounts: Account[];
    receipts: number;
    payments: number;
    edit: (entry: Entry) => void;
    remove: (entry: Entry) => void;
};

export function CashBookTables({
    rows,
    accounts,
    receipts,
    payments,
    edit,
    remove,
}: CashBookTablesProps) {
    const t = useTranslation();
    return (
        <div className="cash-spread">
            {(['receipt', 'payment'] as const).map((type) => {
                const isReceipt = type === 'receipt';

                return (
                    <div className="cash-page pb-0" key={type}>
                        <div className="cash-heading d-flex align-items-center justify-content-between gap-2">
                            {isReceipt ? (
                                <>
                                    {t('જમા')}{' '}
                                    <span>
                                        {t('કુલ આવક')} {formatMoney(receipts)}
                                    </span>
                                </>
                            ) : (
                                <>
                                    {t('ઉપાડ')}{' '}
                                    <span>
                                        {t('કુલ જાવક')} {formatMoney(payments)}
                                    </span>
                                </>
                            )}
                        </div>
                        <DataTable
                            rows={rows.filter((e) => e.type === type)}
                            emptyMessage={isReceipt ? t('આવકની નોંધ નથી') : t('જાવકની નોંધ નથી')}
                            columns={[
                                { header: t('તારીખ'), render: (e) => e.date },
                                {
                                    header: isReceipt ? t('જમા વિગત / ખાતું') : t('ઉપાડ વિગત / ખાતું'),
                                    sortValue: (e) =>
                                        e.description +
                                        ' ' +
                                        (accounts.find((a) => a.id === e.accountId)?.name ?? ''),
                                    render: (e) => (
                                        <>
                                            {e.description}
                                            <small className="sub d-inline-block">
                                                {accounts.find((a) => a.id === e.accountId)?.name}
                                            </small>
                                        </>
                                    ),
                                },
                                {
                                    header: isReceipt ? t('પહોંચ નં.') : t('વાઉચર નં.'),
                                    render: (e) => e.ref || '—',
                                },
                                {
                                    header: t('રકમ ₹'),
                                    sortValue: (e) => e.amount,
                                    amount: true,
                                    render: (e) => formatMoney(e.amount),
                                },
                                {
                                    header: t('એક્શન'),
                                    sortable: false,
                                    render: (e) => (
                                        <div className="d-print-none d-inline-flex gap-1">
                                            <button
                                                type="button"
                                                className="text-action p-2"
                                                aria-label={t('ફેરફાર')}
                                                title={t('ફેરફાર')}
                                                onClick={() => edit(e)}
                                            >
                                                <Pencil size={16} aria-hidden="true" />
                                            </button>
                                            <button
                                                type="button"
                                                className="text-action danger-text p-2"
                                                aria-label={t('કાઢો')}
                                                title={t('કાઢો')}
                                                onClick={() => remove(e)}
                                            >
                                                <Trash2 size={16} aria-hidden="true" />
                                            </button>
                                        </div>
                                    ),
                                },
                            ]}
                        />
                    </div>
                );
            })}
        </div>
    );
}
