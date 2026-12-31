import { emailPattern, mobilePattern } from '@/lib/contactFormat';
import { useContactCheck } from './auth/ContactCheck';
import { SearchSelect } from './common/SearchSelect';
import { useState, type InputHTMLAttributes } from 'react';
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
import { useInvoices } from './invoice/InvoicePage';

const businessTypes = [
    'છૂટક દુકાન',
    'જથ્થાબંધ વેપાર',
    'ઓફિસ અને સેવાઓ',
    'કપાસ જિનિંગ અને પ્રેસિંગ',
    'ખેતી અને કૃષિ વેપાર',
    'ઉત્પાદન અને ફેક્ટરી',
    'બાંધકામ',
    'પરિવહન',
    'હોટેલ અને રેસ્ટોરન્ટ',
    'વ્યક્તિગત ગ્રાહક',
];
const units = [
    'નંગ',
    'કિલો',
    'ક્વિન્ટલ',
    'ટન',
    'ગાંસડી',
    'થેલી',
    'બોક્સ',
    'લીટર',
    'મીટર',
    'કલાક',
    'દિવસ',
    'મહિનો',
    'સેવા',
];
const contactFields = [
    ['name', 'ગ્રાહક અથવા સંપર્ક વ્યક્તિ', 'text'],
    ['phone', 'મોબાઇલ નંબર', 'tel'],
    ['email', 'ઈમેલ', 'email'],
    ['businessType', 'વ્યવસાયનો પ્રકાર', 'text'],
    ['gstin', 'GSTIN', 'text'],
    ['address', 'સરનામું', 'text'],
] as const;
const orderFields = [
    ['product', 'માલ અથવા સેવા', 'text'],
    ['quantity', 'જથ્થો', 'number'],
    ['unit', 'એકમ', 'text'],
    ['rate', 'એકમ દીઠ દર (₹)', 'number'],
    ['dateTime', 'તારીખ અને સમય', 'datetime-local'],
] as const;
const fields = [...contactFields, ...orderFields];
const inputOptions: Partial<Record<keyof Customer, InputHTMLAttributes<HTMLInputElement>>> = {
    email: { pattern: emailPattern.source },
    phone: { pattern: mobilePattern.source },
    quantity: { min: 0.001, max: 1000000, step: 0.001 },
    rate: { min: 0, max: 1000000000, step: 0.01 },
    gstin: { maxLength: 15 },
};

function blank(): Customer {
    return {
        id: '',
        name: '',
        address: '',
        dateTime: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        product: '',
        phone: '',
        email: '',
    };
}

export function CustomersPage() {
    const t = useTranslation();
    const { verify, dialog } = useContactCheck();
    const [draft, setDraft] = useState(blank);
    const [custom, setCustom] = useState({ businessType: false, unit: false });
    function editCustomer(customer = blank()) {
        setCustom({ businessType: false, unit: false });
        setDraft(customer);
    }
    const [expanded, expand] = useState(false);
    const invoices = useInvoices();
    const [busy, setBusy] = useState(false);
    const rows = useLiveQuery(() => db.customers.orderBy('dateTime').reverse().toArray(), []);
    const [query, setQuery] = useState('');
    const industries = [
        ...new Set(rows?.map((r) => r.businessType).filter((v): v is string => !!v)),
    ].sort();
    const choices = {
        businessType: {
            id: 'customer-industry',
            placeholder: 'વ્યવસાય પસંદ કરો',
            other: 'વ્યવસાયનો પ્રકાર લખો',
            maxLength: 80,
            options: [...new Set([...businessTypes.map(t), ...industries])],
        },
        unit: {
            id: 'customer-unit',
            placeholder: 'એકમ પસંદ કરો',
            other: 'એકમ લખો',
            maxLength: 20,
            options: [
                ...new Set([
                    ...units.map(t),
                    ...(rows ?? []).flatMap((row) => (row.unit ? [row.unit] : [])),
                ]),
            ],
        },
    };
    const search = query.trim().toLowerCase();
    const matches = search
        ? rows?.filter((row) => fields.some(([key]) => row[key]?.toLowerCase().includes(search)))
        : rows;

    async function save() {
        setBusy(true);
        try {
            const record = { ...draft, id: draft.id || uid() };
            for (const [key] of fields) record[key] = (record[key] ?? '').trim();
            if (
                (record.email || record.phone) &&
                !(await verify(record.email, record.phone || undefined, true))
            )
                return;
            await db.customers.put(record);
            expand(false);
            setQuery('');
            editCustomer();
            toast.success(t('ગ્રાહક વિગતો સાચવી છે'));
        } catch {
            toast.error(t('ફેરફાર સાચવી શકાયો નથી'));
        } finally {
            setBusy(false);
        }
    }

    async function remove(row: Customer) {
        if (
            !confirm(
                [row.name || row.companyName || row.phone || row.email, t('આ નોંધ કાઢવી છે?')]
                    .filter(Boolean)
                    .join(' — '),
            )
        )
            return;
        try {
            await db.customers.delete(row.id);
            if (draft.id === row.id) editCustomer();
        } catch {
            toast.error(t('ફેરફાર સાચવી શકાયો નથી'));
        }
    }

    return (
        <div className="d-grid gap-3" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            {dialog}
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
                    {!!invoices?.length && (
                        <button
                            type="button"
                            className="btn secondary ms-auto"
                            onClick={() => {
                                location.assign('/admin/invoices');
                            }}
                        >
                            <FileText size={16} /> {t('સાચવેલા ઇન્વૉઇસ')} ({invoices.length})
                        </button>
                    )}
                </h1>
                <fieldset disabled={busy} className="customer-groups">
                    {[contactFields, orderFields].map((group, i) => (
                        <section key={i}>
                            <h2>
                                {i ? <Package size={18} /> : <ContactRound size={18} />}
                                {t(i ? 'માલ અને સેવાઓ' : 'સંપર્ક વિગતો')}
                            </h2>
                            {group.map(([key, label, type]) =>
                                key === 'businessType' || key === 'unit' ? (
                                    <div key={key}>
                                        <label htmlFor={choices[key].id}>{t(label)}</label>
                                        <SearchSelect
                                            triggerId={choices[key].id}
                                            className="form-select info-style mt-1 w-100"
                                            aria-label={t(label)}
                                            value={
                                                custom[key]
                                                    ? 'custom'
                                                    : draft[key]
                                                      ? 'type:' + draft[key]
                                                      : ''
                                            }
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                setCustom({ ...custom, [key]: value === 'custom' });
                                                setDraft({
                                                    ...draft,
                                                    [key]: value.startsWith('type:')
                                                        ? value.slice(5)
                                                        : '',
                                                });
                                            }}
                                        >
                                            <option value="">{t(choices[key].placeholder)}</option>
                                            {choices[key].options.map((v) => (
                                                <option key={v} value={'type:' + v}>
                                                    {v}
                                                </option>
                                            ))}
                                            <option value="custom">{t('અન્ય')}</option>
                                        </SearchSelect>
                                        {custom[key] && (
                                            <input
                                                className="form-control info-style mt-1"
                                                maxLength={choices[key].maxLength}
                                                aria-label={t(choices[key].other)}
                                                placeholder={t(choices[key].other)}
                                                value={draft[key] ?? ''}
                                                onChange={(e) =>
                                                    setDraft({
                                                        ...draft,
                                                        [key]: e.target.value,
                                                    })
                                                }
                                            />
                                        )}
                                    </div>
                                ) : (
                                    <label
                                        className={
                                            ['name', 'product', 'address'].includes(key)
                                                ? 'customer-wide'
                                                : undefined
                                        }
                                        key={key}
                                    >
                                        {t(label)}
                                        <input
                                            className="form-control info-style mt-1"
                                            type={type}
                                            name={key}
                                            {...inputOptions[key]}
                                            value={draft[key] ?? ''}
                                            onChange={(e) =>
                                                setDraft({
                                                    ...draft,
                                                    [key]:
                                                        key === 'gstin'
                                                            ? e.target.value.toUpperCase()
                                                            : e.target.value,
                                                })
                                            }
                                        />
                                    </label>
                                ),
                            )}
                        </section>
                    ))}
                    <div className="customer-footer">
                        <button
                            className="btn secondary"
                            type="button"
                            onClick={() => {
                                editCustomer();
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
                <div className="table-responsive users-list customer-records">
                    <table className="table align-middle mb-0">
                        <thead>
                            <tr>
                                {fields.map(([key, label]) => (
                                    <th scope="col" key={key}>
                                        {t(label)}
                                    </th>
                                ))}
                                <th>{t('એક્શન')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {matches?.map((row) => (
                                <tr key={row.id}>
                                    {fields.map(([key, label]) => (
                                        <td key={key} data-label={t(label)} className="text-break">
                                            {key === 'dateTime'
                                                ? row.dateTime.replace('T', ' ') || '—'
                                                : row[key] || '—'}
                                        </td>
                                    ))}
                                    <td>
                                        <div className="d-flex gap-2 justify-content-center">
                                            <button
                                                disabled={busy || !invoices}
                                                className="btn secondary flex-grow-0"
                                                title={t('ઇન્વૉઇસ')}
                                                aria-label={t('ઇન્વૉઇસ')}
                                                onClick={() => {
                                                    location.assign(
                                                        '/admin/invoices?customer=' +
                                                            encodeURIComponent(row.id),
                                                    );
                                                }}
                                            >
                                                <FileText size={15} />
                                            </button>
                                            <button
                                                disabled={busy}
                                                title={t('ફેરફાર')}
                                                aria-label={t('ફેરફાર')}
                                                className="btn secondary"
                                                onClick={() => {
                                                    editCustomer(row);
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
