'use client';
import { SearchSelect } from '@/components/common/SearchSelect';

import { useTranslation } from '@/components/layout/language';
import { PageHeading } from '@/components/common/PageHeading';
import { summarizeEntries } from '@/lib/accounting';

import { DataTable } from '@/components/common/DataTable';
import { toast } from 'sonner';
import { addAccount } from '@/lib/db';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function AccountsPage({ accounts, entries }: { accounts: Account[]; entries: Entry[] }) {
    const t = useTranslation();
    return (
        <>
            <PageHeading title={t('ખાતા વ્યવસ્થાપન')}>
                <button type="submit" form="add-account-form" className="btn">
                    {t('ખાતું ઉમેરો')}{' '}
                </button>
            </PageHeading>
            <div className="panel pb-0">
                <h3>{t('નવું ખાતું')}</h3>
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
                            toast.success(t('ખાતું બનાવ્યું'));
                        } catch {
                            toast.error(t('ખાતું સાચવી શકાયું નહીં'));
                        }
                    }}
                >
                    <div className="inputs">
                        <label>
                            {t('ખાતા કોડ')}{' '}
                            <input className="form-control info-style" name="code" required />
                        </label>
                        <label>
                            {t('ખાતાનું નામ')}{' '}
                            <input className="form-control info-style" name="name" required />
                        </label>
                        <label>
                            {t('વર્ગ')}{' '}
                            <SearchSelect className="form-select info-style" name="category">
                                <option value="સામાન્ય">{t('સામાન્ય')}</option>
                                <option value="આવક">{t('આવક')}</option>
                                <option value="ખર્ચ">{t('ખર્ચ')}</option>
                                <option value="જમા">{t('જમા')}</option>
                            </SearchSelect>
                        </label>
                        <label>
                            {t('પ્રારંભિક બેલેન્સ ₹')}{' '}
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
                    emptyMessage={t('ખાતું ઉમેરવાથી શરૂઆત કરો')}
                    columns={[
                        { header: t('કોડ'), render: (a) => a.code },
                        { header: t('ખાતું'), render: (a) => a.name },
                        { header: t('વર્ગ'), render: (a) => t(a.category) },
                        { header: t('વ્યવહાર'), render: (a) => a.count },
                        {
                            header: t('બેલેન્સ'),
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
