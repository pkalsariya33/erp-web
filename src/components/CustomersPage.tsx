import { useFeature } from './layout/PlanAccess';
import { useContactCheck } from './auth/ContactCheck';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { db, uid, type Customer } from '@/lib/db';
import { useTranslation } from './layout/language';
import {
    ContactRound,
    Package,
    Search,
    Save,
    UsersRound,
    Pencil,
    Trash2,
    Monitor,
    FileText,
    Plus,
    X,
} from 'lucide-react';
import { InvoicePanel, useInvoices } from './invoice/InvoicePage';

const fields = [
    ['name', 'નામ', 'text'],
    ['phone', 'મોબાઇલ નંબર', 'tel'],
    ['email', 'ઈમેલ', 'email'],
    ['address', 'સરનામું', 'text'],
    ['product', 'પ્રોડક્ટનું નામ', 'text'],
    ['dateTime', 'તારીખ અને સમય', 'datetime-local'],
    ['companyName', 'કંપનીનું નામ', 'text'],
] as const;

const requiredFields = new Set(['name', 'phone', 'email', 'product', 'dateTime']);

function blank(): Customer {
    return {
        id: '',
        name: '',
        address: '',
        dateTime: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        product: '',
        phone: '',
        email: '',
        companyName: '',
    };
}

export function CustomersPage() {
    const billing = useFeature('invoices');
    const t = useTranslation();
    const { verify, dialog } = useContactCheck();
    const [draft, setDraft] = useState(blank);
    const [expanded, expand] = useState(false);
    const invoices = useInvoices();
    const [invoiceFor, openInvoice] = useState<Customer | null>();
    const [busy, setBusy] = useState(false);
    const rows = useLiveQuery(() => db.customers.orderBy('dateTime').reverse().toArray(), []);
    const [query, setQuery] = useState('');
    const search = query.trim().toLowerCase();
    const matches = search
        ? rows?.filter((row) => fields.some(([key]) => row[key]?.toLowerCase().includes(search)))
        : rows;

    async function save() {
        setBusy(true);
        try {
            const record = { ...draft, id: draft.id || uid() };
            for (const [key] of fields) record[key] = (record[key] ?? '').trim();
            if (!(await verify(record.email, record.phone, true))) return;
            await db.customers.put(record);
            expand(false);
            setQuery('');
            setDraft(blank());
            toast.success(t('ગ્રાહક વિગતો સાચવી છે'));
        } catch {
            toast.error(t('ફેરફાર સાચવી શકાયો નથી'));
        } finally {
            setBusy(false);
        }
    }

    async function remove(row: Customer) {
        if (!confirm(row.name + ' — ' + t('આ નોંધ કાઢવી છે?'))) return;
        try {
            await db.customers.delete(row.id);
            if (draft.id === row.id) setDraft(blank());
        } catch {
            toast.error(t('ફેરફાર સાચવી શકાયો નથી'));
        }
    }

    return (
        <div className="d-grid gap-3" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            {dialog}
            {billing && invoiceFor !== undefined && invoices && (
                <InvoicePanel
                    key={invoiceFor?.id ?? 'history'}
                    customer={invoiceFor}
                    list={invoices}
                    close={() => openInvoice(undefined)}
                />
            )}
            <form
                className="users-card customer-editor d-print-none"
                data-expanded={expanded}
                onSubmit={(e) => {
                    e.preventDefault();
                    void save();
                }}
            >
                <h1 className="customer-title">
                    {t('ગ્રાહક વિગતો')}
                    {draft.id && <small>{t('ફેરફાર')}</small>}
                    <button
                        type="button"
                        className="btn mobile-add d-lg-none"
                        aria-expanded={expanded}
                        onClick={() => expand(!expanded)}
                    >
                        {expanded ? <X size={17} /> : <Plus size={17} />}
                        {expanded ? t('બંધ') : draft.id ? t('ફેરફાર') : t('નવા ગ્રાહક')}
                    </button>
                    {billing && !!invoices?.length && (
                        <button
                            type="button"
                            className="btn secondary ms-auto"
                            onClick={() => {
                                openInvoice(null);
                            }}
                        >
                            <FileText size={16} /> {t('સાચવેલા ઇન્વૉઇસ')} ({invoices.length})
                        </button>
                    )}
                </h1>
                <fieldset disabled={busy} className="customer-groups">
                    {[fields.slice(0, 4), fields.slice(4)].map((group, i) => (
                        <section key={i}>
                            <h2>
                                {i ? <Package size={18} /> : <ContactRound size={18} />}
                                {t(i ? 'પ્રોડક્ટ વિગતો' : 'સંપર્ક વિગતો')}
                            </h2>
                            {group.map(([key, label, type]) => (
                                <label
                                    className={key === 'product' ? 'customer-wide' : undefined}
                                    key={key}
                                >
                                    {t(label)}
                                    {requiredFields.has(key) && (
                                        <span className="text-danger"> *</span>
                                    )}
                                    <input
                                        className="form-control info-style mt-1"
                                        type={type}
                                        name={key}
                                        required={requiredFields.has(key)}
                                        pattern={
                                            key === 'phone'
                                                ? String.raw`(\+91)?[6-9][0-9]{9}`
                                                : requiredFields.has(key) &&
                                                    type !== 'datetime-local'
                                                  ? '.*\\S.*'
                                                  : undefined
                                        }
                                        value={draft[key] ?? ''}
                                        onChange={(e) =>
                                            setDraft({ ...draft, [key]: e.target.value })
                                        }
                                    />
                                </label>
                            ))}
                        </section>
                    ))}
                    <div className="customer-footer">
                        <button
                            className="btn secondary"
                            type="button"
                            onClick={() => {
                                setDraft(blank());
                                if (draft.id) expand(false);
                            }}
                        >
                            {t(draft.id ? 'રદ કરો' : 'ફોર્મ સાફ કરો')}
                        </button>
                        <button className="btn" type="submit">
                            <Save size={16} />
                            {t(draft.id ? 'ફેરફાર સાચવો' : 'સાચવો')}
                        </button>
                    </div>
                </fieldset>
            </form>
            <section className="users-card d-print-none">
                <div className="users-bar">
                    <h2>
                        {t('ગ્રાહક નોંધો')} <small>{matches?.length ?? 0}</small>
                    </h2>
                    <label>
                        <Search size={17} />
                        <input
                            type="search"
                            placeholder={t('નોંધો શોધો')}
                            aria-label={t('નોંધો શોધો')}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                    </label>
                </div>
                <div className="table-responsive users-list">
                    <table className="table align-middle mb-0">
                        <thead>
                            <tr>
                                {fields.map(([key, label]) => (
                                    <th key={key}>{t(label)}</th>
                                ))}
                                <th>{t('એક્શન')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {matches?.map((row) => (
                                <tr key={row.id}>
                                    {fields.map(([key, label]) => (
                                        <td className="text-break" data-label={t(label)} key={key}>
                                            {key === 'dateTime'
                                                ? row.dateTime.replace('T', ' ')
                                                : row[key] || '—'}
                                        </td>
                                    ))}
                                    <td>
                                        <div className="d-flex gap-2 justify-content-center">
                                            {billing && (
                                                <button
                                                    disabled={busy || !invoices}
                                                    className="btn secondary flex-grow-0"
                                                    title={t('ઇન્વૉઇસ')}
                                                    aria-label={t('ઇન્વૉઇસ')}
                                                    onClick={() => {
                                                        openInvoice(row);
                                                    }}
                                                >
                                                    <FileText size={15} />
                                                </button>
                                            )}
                                            <button
                                                disabled={busy}
                                                title={t('ફેરફાર')}
                                                aria-label={t('ફેરફાર')}
                                                className="btn secondary"
                                                onClick={() => {
                                                    setDraft(row);
                                                    expand(true);
                                                    requestAnimationFrame(() =>
                                                        document
                                                            .querySelector<HTMLInputElement>(
                                                                'input[name="name"]',
                                                            )
                                                            ?.focus(),
                                                    );
                                                }}
                                            >
                                                <Pencil size={15} />
                                            </button>
                                            <button
                                                disabled={busy}
                                                title={t('કાઢો')}
                                                aria-label={t('કાઢો')}
                                                className="btn secondary text-danger"
                                                onClick={() => remove(row)}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {matches?.length === 0 && (
                    <div className="users-empty">
                        <UsersRound size={28} />
                        {t(search ? 'કોઈ મેળ મળ્યો નથી' : 'હજુ કોઈ નોંધ નથી')}
                    </div>
                )}
                <div className="customer-note">
                    <Monitor size={14} />
                    {t('આ બ્રાઉઝરમાં સાચવેલી નોંધો')}
                </div>
            </section>
        </div>
    );
}
