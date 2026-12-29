'use client';
import { useFeature } from '../layout/PlanAccess';

import { EntryPdfButton } from '../common/printDocument';
import { useTranslation } from '@/components/layout/language';
import { PageHeading } from '@/components/common/PageHeading';
import { EntryForm } from './EntryForm';
import { CashBookTables } from './CashBookTables';
import { summarizeEntries } from '@/lib/accounting';
import { EntryTable } from '@/components/common/EntryTable';
import { useState } from 'react';
import { toast } from 'sonner';
import { deleteEntry, saveEntry } from '@/lib/db';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function CashBookPage({
    rows,
    accounts,
    year,
    opening,
}: {
    rows: Entry[];
    accounts: Account[];
    year: string;
    opening: number;
}) {
    const t = useTranslation();
    const print = useFeature('print');
    const [type, setType] = useState<'receipt' | 'payment'>('receipt');
    const [editing, setEditing] = useState<Entry | undefined>();
    const [search, setSearch] = useState('');
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const filtered = rows.filter((e) =>
        `${e.description} ${e.ref} ${e.date} ${accounts.find((a) => a.id === e.accountId)?.name ?? ''}`
            .toLowerCase()
            .includes(search.toLowerCase()),
    );
    const submit = async (form: FormData) => {
        try {
            const amount = Number(form.get('amount'));

            await saveEntry(
                {
                    yearId: year,
                    date: String(form.get('date')),
                    type: editing?.type ?? type,
                    accountId: String(form.get('account')),
                    description: String(form.get('description')),
                    ref: String(form.get('ref')),
                    amount: Math.round(amount * 100),
                    remarks: String(form.get('remarks') ?? ''),
                },
                editing,
            );
            toast.success(t('વ્યવહાર સાચવાયો'));
            setEditing(undefined);
        } catch (e) {
            toast.error(e instanceof Error ? t(e.message) : t('સાચવી શકાયું નહીં'));
        }
    };
    const edit = (e: Entry) => {
        setEditing(e);
        setType(e.type);
    };
    const remove = (e: Entry) => {
        if (confirm(t('આ વ્યવહાર અને તેની ખાતાવહી નોંધ કાઢી નાખવી છે?')))
            deleteEntry(e)
                .then(() => toast.success(t('વ્યવહાર કાઢી નાખ્યો')))
                .catch(() => toast.error(t('કાઢી શકાયું નહીં')));
    };
    const { receipts, payments } = summarizeEntries(filtered);
    // Search affects the visible totals, but the closing balance covers the whole year.
    const { closing } = summarizeEntries(rows, opening);

    return (
        <>
            <div className="cash-print-register">
                <EntryTable rows={filtered} accounts={accounts} />
            </div>
            <div className="d-print-none">
                <PageHeading title={t('રોજમેળ')}>
                    {(['receipt', 'payment'] as const).map((kind) => (
                        <button
                            key={kind}
                            type="button"
                            aria-pressed={type === kind}
                            className={type === kind ? 'btn' : 'btn secondary'}
                            onClick={() => {
                                setType(kind);
                                setEditing(undefined);
                            }}
                        >
                            {kind === 'receipt' ? t('＋ જમા ઉમેરો') : t('− ઉપાડ ઉમેરો')}
                        </button>
                    ))}
                    <button type="submit" form="cash-entry-form" className="btn">
                        {editing ? t('ફેરફાર સાચવો') : t('વ્યવહાર સાચવો')}
                    </button>
                </PageHeading>
            </div>
            <EntryForm
                accounts={accounts}
                editing={editing}
                date={date}
                setDate={setDate}
                setEditing={setEditing}
                submit={submit}
            />
            <div className="between filterbar">
                <h3 className="m-0">{t('રોજમેળ નોંધ')}</h3>
                <input
                    className="form-control info-style"
                    placeholder={t('તારીખ, ખાતું, વિગત કે નંબર શોધો…')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>
            <CashBookTables
                rows={filtered}
                accounts={accounts}
                receipts={receipts}
                payments={payments}
                edit={edit}
                remove={remove}
            />
            <div className="panel book-total">
                <b>
                    {t('કુલ આવક:')} {formatMoney(receipts)}
                </b>
                <b>
                    {t('કુલ જાવક:')} {formatMoney(payments)}
                </b>
                <b>
                    {t('સિલક:')} {formatMoney(closing)}
                </b>
                {print && (
                    <EntryPdfButton
                        rows={filtered}
                        accounts={accounts}
                        filter={search}
                        closing={closing}
                    />
                )}
            </div>
        </>
    );
}
