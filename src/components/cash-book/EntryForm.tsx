import { SearchSelect } from '@/components/common/SearchSelect';
import { useTranslation } from '@/components/layout/language';
import type { Account, Entry } from '@/types/records';

type EntryFormProps = {
    accounts: Account[];
    date: string;
    editing?: Entry;
    setDate: (date: string) => void;
    setEditing: (entry?: Entry) => void;
    submit: (data: FormData) => Promise<void>;
};

export function EntryForm({
    accounts,
    date,
    editing,
    setDate,
    setEditing,
    submit,
}: EntryFormProps) {
    const t = useTranslation();
    return (
        <div className="panel d-print-none">
            <form id="cash-entry-form" key={editing?.id ?? 'new'} action={submit}>
                <div className="inputs">
                    <label>
                        {t('તારીખ')}{' '}
                        <input
                            className="form-control info-style"
                            name="date"
                            type="date"
                            defaultValue={editing?.date ?? date}
                            onChange={(event) => setDate(event.target.value)}
                            required
                            key={editing?.id ?? 'new-date'}
                        />
                    </label>
                    <label>
                        {t('ખાતું')}{' '}
                        <SearchSelect
                            className="form-select info-style"
                            name="account"
                            required
                            defaultValue={editing?.accountId ?? ''}
                        >
                            <option value="">{t('ખાતું પસંદ કરો')}</option>
                            {accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.code} · {a.name}
                                </option>
                            ))}
                        </SearchSelect>
                    </label>
                    <label>
                        {t('રકમ (₹)')}{' '}
                        <input
                            className="form-control info-style"
                            name="amount"
                            type="number"
                            min="0.01"
                            step="0.01"
                            defaultValue={editing ? editing.amount / 100 : ''}
                            required
                            key={editing?.id ?? 'new-amount'}
                        />
                    </label>
                    <label>
                        {t('વિગત')}{' '}
                        <input
                            className="form-control info-style"
                            name="description"
                            required
                            defaultValue={editing?.description}
                            key={editing?.id ?? 'new-desc'}
                        />
                    </label>
                    <label>
                        {t('પહોંચ / વાઉચર નંબર')}{' '}
                        <input
                            className="form-control info-style"
                            name="ref"
                            defaultValue={editing?.ref}
                            key={editing?.id ?? 'new-ref'}
                        />
                    </label>
                    <label>
                        {t('ટિપ્પણી')}{' '}
                        <input
                            className="form-control info-style"
                            name="remarks"
                            defaultValue={editing?.remarks}
                            key={editing?.id ?? 'new-remarks'}
                        />
                    </label>
                </div>
                {editing && (
                    <button
                        type="button"
                        className="btn secondary mt-3"
                        onClick={() => setEditing(undefined)}
                    >
                        {t('રદ કરો')}{' '}
                    </button>
                )}
            </form>
        </div>
    );
}
