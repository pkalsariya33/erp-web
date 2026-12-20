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
    return (
        <div className="cash-spread">
            {(['receipt', 'payment'] as const).map((type) => {
                const isReceipt = type === 'receipt';

                return (
                    <div className="cash-page pb-0" key={type}>
                        <div className="cash-heading d-flex align-items-center justify-content-between gap-2">
                            {isReceipt ? (
                                <>
                                    જમા <span>કુલ આવક {formatMoney(receipts)}</span>
                                </>
                            ) : (
                                <>
                                    ઉપાડ <span>કુલ જાવક {formatMoney(payments)}</span>
                                </>
                            )}
                        </div>
                        <DataTable
                            rows={rows.filter((e) => e.type === type)}
                            emptyMessage={isReceipt ? 'આવકની નોંધ નથી' : 'જાવકની નોંધ નથી'}
                            columns={[
                                { header: 'તારીખ', render: (e) => e.date },
                                {
                                    header: isReceipt ? 'જમા વિગત / ખાતું' : 'ઉપાડ વિગત / ખાતું',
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
                                    header: isReceipt ? 'પહોંચ નં.' : 'વાઉચર નં.',
                                    render: (e) => e.ref || '—',
                                },
                                {
                                    header: 'રકમ ₹',
                                    sortValue: (e) => e.amount,
                                    amount: true,
                                    render: (e) => formatMoney(e.amount),
                                },
                                {
                                    header: 'એક્શન',
                                    sortable: false,
                                    render: (e) => (
                                        <div className="d-print-none d-inline-flex gap-1">
                                            <button
                                                type="button"
                                                className="text-action p-2"
                                                aria-label="ફેરફાર"
                                                title="ફેરફાર"
                                                onClick={() => edit(e)}
                                            >
                                                <Pencil size={16} aria-hidden="true" />
                                            </button>
                                            <button
                                                type="button"
                                                className="text-action danger-text p-2"
                                                aria-label="કાઢો"
                                                title="કાઢો"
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
