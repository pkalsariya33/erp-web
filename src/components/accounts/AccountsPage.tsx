'use client';

import { PageHeading } from '@/components/common/PageHeading';
import { summarizeEntries } from '@/lib/accounting';

import { DataTable } from '@/components/common/DataTable';
import { toast } from 'sonner';
import { addAccount } from '@/lib/db';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function AccountsPage({ accounts, entries }: { accounts: Account[]; entries: Entry[] }) {
    return (
        <>
            <PageHeading title="ખાતા વ્યવસ્થાપન">
                <button type="submit" form="add-account-form" className="btn">
                    ખાતું ઉમેરો
                </button>
            </PageHeading>
            <div className="panel pb-0">
                <h3>નવું ખાતું</h3>
                <form
                    id="add-account-form"
                    className="mb-3"
                    action={async (f) => {
                        try {
                            await addAccount({
                                name: String(f.get('name')),
                                code: String(f.get('code')),
                                category: String(f.get('category')),
                                opening: Math.round(Number(f.get('opening') || 0) * 100),
                            });
                            toast.success('ખાતું બનાવ્યું');
                        } catch {
                            toast.error('ખાતું સાચવી શકાયું નહીં');
                        }
                    }}
                >
                    <div className="inputs">
                        <label>
                            ખાતા કોડ
                            <input className="form-control info-style" name="code" required />
                        </label>
                        <label>
                            ખાતાનું નામ
                            <input className="form-control info-style" name="name" required />
                        </label>
                        <label>
                            વર્ગ
                            <select className="form-select info-style" name="category">
                                <option>સામાન્ય</option>
                                <option>આવક</option>
                                <option>ખર્ચ</option>
                                <option>જમા</option>
                            </select>
                        </label>
                        <label>
                            પ્રારંભિક બેલેન્સ ₹
                            <input
                                className="form-control info-style"
                                name="opening"
                                type="number"
                                step="0.01"
                                defaultValue="0"
                            />
                        </label>
                    </div>
                </form>
                <DataTable
                    rows={accounts.map((account) => {
                        const transactions = entries.filter((x) => x.accountId === account.id);

                        return {
                            ...account,
                            count: transactions.length,
                            total: summarizeEntries(transactions, account.opening).closing,
                        };
                    })}
                    emptyMessage={'ખાતું ઉમેરવાથી શરૂઆત કરો'}
                    columns={[
                        { header: 'કોડ', render: (a) => a.code },
                        { header: 'ખાતું', render: (a) => a.name },
                        { header: 'વર્ગ', render: (a) => a.category },
                        { header: 'વ્યવહાર', render: (a) => a.count },
                        {
                            header: 'બેલેન્સ',
                            amount: true,
                            sortValue: (a) => a.total,
                            render: (a) => formatMoney(a.total),
                        },
                    ]}
                />
            </div>
        </>
    );
}
