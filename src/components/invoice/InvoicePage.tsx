'use client';
import { useContactCheck } from '../auth/ContactCheck';
import { SearchSelect } from '@/components/common/SearchSelect';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FilePlus2, Pencil, Printer, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { listUsers, type ListedUser } from '@/lib/localAuth';
import { db, uid, type Customer } from '@/lib/db';
import { useLanguage } from '../layout/language';
import {
    type Invoice,
    type Line,
    sample,
    blankLine,
    newInvoice,
    totals,
    inWords,
    lineAmount,
    money,
} from './model';
import { loadLogo, download } from '../common/printDocument';
import { draw, pageSize } from './paper';

const prefix = 'invoice:';
type Saved = { id: string; value: Invoice; customerId?: string; userId?: string };
function useLabel() {
    const lang = useLanguage();
    return (en: string, gu: string, hi: string) => (lang === 'gu' ? gu : lang === 'hi' ? hi : en);
}
function Paper({
    invoice,
    page,
    logo,
}: {
    invoice: Invoice;
    page: number;
    logo?: HTMLImageElement | null;
}) {
    const ref = useRef<HTMLCanvasElement>(null);
    useLayoutEffect(() => draw(ref.current!, invoice, page, logo), [invoice, page, logo]);
    return (
        <canvas ref={ref} aria-label={invoice.title + ' ' + invoice.number + ' · ' + (page + 1)} />
    );
}
export function useInvoices() {
    return useLiveQuery(
        async () => (await db.settings.where('id').startsWith(prefix).toArray()) as Saved[],
        [],
    );
}

function withCustomer(source: Invoice, customer: Customer): Invoice {
    const value = { ...source, items: [blankLine(), ...source.items.slice(1)] };
    value.billTo = customer.companyName || customer.name;
    value.party = customer.companyName ? customer.name : '';
    value.buyerAddress = customer.address;
    value.buyerEmail = customer.email;
    value.buyerPhone = customer.phone;
    value.buyerGstin = customer.gstin ?? '';
    value.date = customer.dateTime.slice(0, 10) || source.date;
    const line = value.items[0];
    line.description = [customer.product, customer.unit && '(' + customer.unit + ')']
        .filter(Boolean)
        .join(' ');
    line.qty = customer.quantity || '1';
    line.rate = customer.rate ?? '';

    return value;
}

function CustomerPicker({
    current,
    disabled,
    onChoose,
}: {
    current?: string;
    disabled: boolean;
    onChoose: (customer: Customer) => void;
}) {
    const t = useLabel();
    const rows = useLiveQuery(() => db.customers.orderBy('dateTime').reverse().toArray(), []);
    const label = t('Customer or contact person', 'ગ્રાહક અથવા સંપર્ક વ્યક્તિ', 'ग्राहक या संपर्क व्यक्ति');
    return (
        <div className="invoice-customer">
            <SearchSelect
                className="form-select w-100"
                aria-label={label}
                disabled={disabled || !rows?.length}
                value={rows?.some((row) => row.id === current) ? current : ''}
                onChange={(e) => {
                    const row = rows?.find((r) => r.id === e.target.value);
                    if (row) onChoose(row);
                }}
            >
                <option value="" disabled>
                    {t('Select customer', 'ગ્રાહક પસંદ કરો', 'ग्राहक चुनें')}
                </option>
                {rows?.map((row, i) => (
                    <option
                        key={row.id}
                        value={row.id}
                        data-search={[
                            row.phone,
                            row.email,
                            row.product,
                            row.companyName,
                            row.dateTime?.replace('T', ' '),
                        ].join(' ')}
                    >
                        {row.name ||
                            row.companyName ||
                            t('Unnamed', 'નામ વગર', 'बिना नाम') + ' #' + (i + 1)}
                    </option>
                ))}
            </SearchSelect>
        </div>
    );
}
function InvoicePreview({
    current,
    list,
    choose,
    actions,
}: {
    current: Saved;
    list?: Saved[];
    choose?: (id: string) => void;
    actions?: React.ReactNode;
}) {
    const t = useLabel();
    const d = current.value;
    const [printing, setPrinting] = useState(false);
    const [logo, setLogo] = useState<HTMLImageElement | null>();
    useEffect(() => {
        let active = true;
        loadLogo().then((image) => {
            if (active) setLogo(image);
        });
        return () => {
            active = false;
        };
    }, []);
    const paper = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        paper.current?.scrollTo(0, 0);
    }, [current.id]);
    return (
        <>
            <div className="inv-toolbar">
                <h2>
                    {!choose
                        ? t('PDF preview', 'PDF પ્રિવ્યૂ', 'PDF पूर्वावलोकन')
                        : t(
                              'Invoice · Print & PDF',
                              'ઇન્વૉઇસ · પ્રિન્ટ અને PDF',
                              'इनवॉइस · प्रिंट और PDF',
                          )}
                </h2>
                {choose && list && (
                    <SearchSelect
                        className="form-select"
                        disabled={printing}
                        aria-label={t('Saved invoices', 'સાચવેલા ઇન્વૉઇસ', 'सहेजे गए इनवॉइस')}
                        value={current.id}
                        onChange={(e) => choose(e.target.value)}
                    >
                        {list.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.value.number} · {r.value.billTo}
                            </option>
                        ))}
                    </SearchSelect>
                )}
                <div className="inv-actions">
                    {actions}
                    <button
                        className="btn"
                        disabled={printing || logo === undefined}
                        onClick={async () => {
                            setPrinting(true);
                            try {
                                await download(
                                    Array.from(paper.current!.querySelectorAll('canvas')),
                                    'Invoice-' + d.number,
                                );
                            } catch {
                                toast.error(
                                    t(
                                        'PDF download failed',
                                        'PDF ડાઉનલોડ નિષ્ફળ',
                                        'PDF डाउनलोड विफल',
                                    ),
                                );
                            } finally {
                                setPrinting(false);
                            }
                        }}
                    >
                        <Download size={16} />
                        {printing ? '…' : 'PDF'}
                    </button>
                    <button
                        className="btn"
                        disabled={logo === undefined}
                        onClick={() => window.print()}
                    >
                        <Printer size={16} />
                        {t('Print', 'પ્રિન્ટ', 'प्रिंट')}
                    </button>
                </div>
            </div>
            <div className="inv-paper" ref={paper}>
                {Array.from({ length: Math.ceil(d.items.length / pageSize) }, (_, i) => (
                    <Paper key={i} invoice={d} page={i} logo={logo} />
                ))}
            </div>
        </>
    );
}
export function InvoicePrintPage({ admin }: { admin: boolean }) {
    const t = useLabel();
    const list = useInvoices();
    const params = new URLSearchParams(location.search);
    const customerId = params.get('customer');
    const userId = params.get('user');
    const party = useLiveQuery(async (): Promise<{ customer?: Customer; user?: ListedUser }> => {
        if (customerId) return { customer: await db.customers.get(customerId) };
        if (userId && admin) {
            const user = (await listUsers()).find((r) => r.id === userId);
            return { user: user?.id ? user : undefined };
        }
        return {};
    }, [customerId, userId, admin]);
    if (!list || !party) return <div className="startup-spinner" role="status" />;
    if ((customerId && !party.customer) || (userId && !party.user))
        return (
            <a className="btn" href="/admin/invoices">
                {t('Saved invoices', 'સાચવેલા ઇન્વૉઇસ', 'सहेजे गए इनवॉइस')}
            </a>
        );
    return (
        <InvoiceWorkspace
            list={[...list].sort(
                (a, b) =>
                    b.value.date.localeCompare(a.value.date) ||
                    b.value.number.localeCompare(a.value.number, undefined, { numeric: true }),
            )}
            {...party}
        />
    );
}
function InvoiceWorkspace({
    list,
    customer,
    user,
}: {
    list: Saved[];
    customer?: Customer;
    user?: ListedUser;
}) {
    const t = useLabel();
    const filtered = list.filter((r) =>
        customer ? r.customerId === customer.id : user ? r.userId === user.id : true,
    );
    const linked = filtered[0];
    const [selected, select] = useState(() => new URLSearchParams(location.search).get('invoice'));
    const current = selected ? filtered.find((r) => r.id === selected) : linked;
    const [edit, setEdit] = useState<Saved | undefined>(() =>
        !current && !selected ? draftInvoice() : undefined,
    );
    function choose(id: string) {
        const url = new URL(location.href);
        url.searchParams.set('invoice', id);
        history.replaceState(history.state, '', url);
        select(id);
        setEdit(undefined);
        window.scrollTo(0, 0);
    }
    function draftInvoice(buyer = customer): Saved {
        const n =
            1 +
            list.reduce(
                (m, r) =>
                    Math.max(m, /^\d{1,10}$/.test(r.value.number) ? Number(r.value.number) : 0),
                0,
            );
        const value = newInvoice(linked?.value ?? list[0]?.value ?? sample, String(n));
        if (buyer) {
            return { id: '', customerId: buyer.id, value: withCustomer(value, buyer) };
        } else if (user) {
            value.billTo = user.name;
            value.buyerEmail = user.login.includes('@') ? user.login : '';
            value.buyerPhone = user.phone ?? '';
        }
        return { id: '', userId: user?.id, value };
    }
    return (
        <section className="inv invoice-print-page">
            {edit ? (
                <Editor
                    key={edit.customerId ?? edit.id}
                    initial={edit}
                    onCustomer={(buyer, source) =>
                        setEdit(
                            edit.id
                                ? draftInvoice(buyer)
                                : {
                                      id: '',
                                      customerId: buyer.id,
                                      value: withCustomer(source, buyer),
                                  },
                        )
                    }
                    cancel={() => {
                        if (current) setEdit(undefined);
                        else location.assign(user ? '/admin/users' : '/admin/customers');
                    }}
                    done={(saved) => {
                        if (
                            (customer && customer.id !== saved.customerId) ||
                            (user && user.id !== saved.userId)
                        ) {
                            location.replace(
                                '/admin/invoices?invoice=' + encodeURIComponent(saved.id),
                            );
                            return;
                        }
                        choose(saved.id);
                    }}
                />
            ) : current ? (
                <InvoicePreview
                    current={current}
                    list={filtered}
                    choose={choose}
                    actions={
                        <>
                            <button
                                className="btn secondary"
                                onClick={() => setEdit(draftInvoice())}
                            >
                                <FilePlus2 size={16} />
                                {t('New', 'નવું', 'नया')}
                            </button>
                            <button className="btn secondary" onClick={() => setEdit(current)}>
                                <Pencil size={16} />
                                {t('Edit', 'ફેરફાર', 'संपादन')}
                            </button>
                            {(customer || user) && (
                                <a className="btn secondary" href="/admin/invoices">
                                    {t('All invoices', 'બધા ઇન્વૉઇસ', 'सभी इनवॉइस')}
                                </a>
                            )}
                        </>
                    }
                />
            ) : (
                <a className="btn" href="/admin/invoices">
                    {t('Saved invoices', 'સાચવેલા ઇન્વૉઇસ', 'सहेजे गए इनवॉइस')}
                </a>
            )}
        </section>
    );
}
function Editor({
    initial,
    onCustomer,
    cancel,
    done,
}: {
    initial: Saved;
    onCustomer: (buyer: Customer, source: Invoice) => void;
    cancel: () => void;
    done: (saved: Saved) => void;
}) {
    const t = useLabel();
    const { verify, dialog: contactDialog } = useContactCheck();
    const [d, set] = useState(initial.value);
    const [error, fail] = useState('');
    const [saving, busy] = useState(false);
    const a = totals(d);
    function field(
        key: Exclude<keyof Invoice, 'items'>,
        label: string,
        type = 'text',
        required = false,
    ) {
        const props = {
            name: key,
            required: required || type === 'email' || type === 'tel',
            value: d[key] ?? '',
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                set({ ...d, [key]: e.target.value }),
            className: 'form-control info-style',
            maxLength: key === 'number' ? 28 : 100,
        };
        return (
            <label>
                {label}
                {type === 'textarea' ? (
                    <textarea
                        {...props}
                        maxLength={key === 'terms' ? 350 : 180}
                        rows={key === 'terms' ? 5 : 2}
                        placeholder={key === 'words' ? inWords(a.grand) : ''}
                    />
                ) : (
                    <input
                        {...props}
                        type={type}
                        pattern={type === 'tel' ? String.raw`(\+91)?[6-9][0-9]{9}` : undefined}
                        min={type === 'number' ? 0 : undefined}
                        step={type === 'number' ? '.01' : undefined}
                        max={
                            key === 'percent' ? 100 : key === 'received' ? a.grand / 100 : undefined
                        }
                    />
                )}
            </label>
        );
    }
    function update(i: number, key: keyof Line, v: string) {
        set({
            ...d,
            items: d.items.map((l, j) =>
                j === i
                    ? { ...l, ...(key === 'qty' || key === 'rate' ? { amount: '' } : {}), [key]: v }
                    : l,
            ),
        });
    }
    return (
        <div className="invoice-workspace">
            <form
                className="invoice-editor d-print-none"
                id="invoice-form"
                onSubmit={async (e) => {
                    e.preventDefault();
                    fail('');
                    if (
                        !d.number.trim() ||
                        !d.company.trim() ||
                        !d.billTo.trim() ||
                        d.items.some((l) => !l.description.trim()) ||
                        !Number.isSafeInteger(a.grand) ||
                        a.balance < 0
                    ) {
                        fail(
                            t('Check invoice details', 'ઇન્વૉઇસની વિગતો તપાસો', 'इनवॉइस विवरण जाँचें'),
                        );
                        return;
                    }
                    const id = initial.id || prefix + uid();
                    busy(true);
                    try {
                        if (!(await verify(d.buyerEmail, d.buyerPhone ?? '', true))) return;
                        if (d.email !== d.buyerEmail && !(await verify(d.email, undefined, true)))
                            return;
                        const saved = await db.transaction('rw', db.settings, async () => {
                            const rows = (await db.settings
                                .where('id')
                                .startsWith(prefix)
                                .toArray()) as Saved[];
                            if (
                                rows.some(
                                    (r) =>
                                        r.id !== id &&
                                        r.value.number.trim().toLowerCase() ===
                                            d.number.trim().toLowerCase(),
                                )
                            )
                                return false;
                            const record = {
                                ...initial,
                                id,
                                value: { ...d, number: d.number.trim() },
                            };
                            await db.settings.put(record);
                            return record;
                        });
                        if (saved) done(saved);
                        else
                            fail(
                                t(
                                    'Invoice number already exists',
                                    'ઇન્વૉઇસ નંબર પહેલેથી છે',
                                    'इनवॉइस नंबर पहले से है',
                                ),
                            );
                    } catch {
                        fail(t('Could not save', 'સાચવી શકાયું નહીં', 'सहेजा नहीं जा सका'));
                    } finally {
                        busy(false);
                    }
                }}
            >
                {contactDialog}
                <header>
                    <h2 id="inv-heading" tabIndex={-1}>
                        {initial.id || initial.value === sample
                            ? t('Edit invoice', 'ઇન્વૉઇસમાં ફેરફાર', 'इनवॉइस संपादन')
                            : t('New invoice', 'નવું ઇન્વૉઇસ', 'नया इनवॉइस')}
                    </h2>
                    <CustomerPicker
                        current={initial.customerId}
                        disabled={saving}
                        onChoose={(buyer) => onCustomer(buyer, d)}
                    />
                    <button
                        type="button"
                        className="btn secondary invoice-jump"
                        onClick={() => document.getElementById('invoice-preview')?.scrollIntoView()}
                    >
                        {t('Preview', 'પ્રિવ્યૂ', 'पूर्वावलोकन')}
                    </button>
                    <button
                        type="button"
                        className="btn secondary"
                        aria-label={t('Close', 'બંધ કરો', 'बंद करें')}
                        onClick={cancel}
                    >
                        <X size={18} />
                    </button>
                </header>
                <div className="dialog-body">
                    <h3>{t('Invoice & seller', 'ઇન્વૉઇસ અને વેચનાર', 'इनवॉइस और विक्रेता')}</h3>
                    <div className="inv-grid">
                        {field('title', t('Title', 'શીર્ષક', 'शीर्षक'), 'text', true)}
                        {field('number', t('Invoice no.', 'ઇન્વૉઇસ નં.', 'इनवॉइस नं.'), 'text', true)}
                        {field('date', t('Date', 'તારીખ', 'तारीख'), 'date', true)}
                        {field(
                            'company',
                            t('Company name', 'કંપનીનું નામ', 'कंपनी का नाम'),
                            'text',
                            true,
                        )}
                        {field('address', t('Address', 'સરનામું', 'पता'))}
                        {field('gstin', 'GSTIN')}
                        {field('email', t('Email', 'ઈમેલ', 'ईमेल'), 'email')}
                        {field('pan', 'PAN')}
                    </div>
                    <h3>{t('Customer & payment', 'ગ્રાહક અને ચુકવણી', 'ग्राहक और भुगतान')}</h3>
                    <div className="inv-grid">
                        {field('billTo', t('Bill to', 'બિલ કોને', 'बिल प्राप्तकर्ता'), 'text', true)}
                        {field('party', t('Party name', 'પાર્ટીનું નામ', 'पार्टी का नाम'))}
                        {field('buyerAddress', t('Address', 'સરનામું', 'पता'))}
                        {field('buyerEmail', t('Email', 'ઈમેલ', 'ईमेल'), 'email')}
                        {field('buyerPhone', t('Mobile number', 'મોબાઇલ નંબર', 'मोबाइल नंबर'), 'tel')}
                        {field('buyerGstin', 'GSTIN')}
                        {field(
                            'due',
                            t('Payment due date', 'ચુકવણીની તારીખ', 'भुगतान की अंतिम तारीख'),
                            'date',
                        )}
                        {field('mode', t('Payment mode', 'ચુકવણીની રીત', 'भुगतान विधि'))}
                    </div>
                    <h3>{t('Items', 'વસ્તુઓ', 'वस्तुएँ')}</h3>
                    {d.items.map((l, i) => (
                        <div className="inv-line" key={i}>
                            {(['description', 'hsn', 'qty', 'rate', 'amount'] as const).map(
                                (k, j) => (
                                    <label key={k}>
                                        {
                                            [
                                                t('Description', 'વિગત', 'विवरण'),
                                                'HSN',
                                                t('Qty', 'જથ્થો', 'मात्रा'),
                                                t('Rate', 'ભાવ', 'दर'),
                                                t('Amount', 'રકમ', 'राशि'),
                                            ][j]
                                        }
                                        <input
                                            name={k}
                                            className="form-control info-style"
                                            type={j < 2 ? 'text' : 'number'}
                                            required={j !== 1 && j !== 4}
                                            min={j === 2 ? 0.001 : 0}
                                            max={j === 2 ? 1000000 : 1000000000}
                                            step={j === 2 ? '.001' : '.01'}
                                            maxLength={j ? 14 : 100}
                                            value={l[k]}
                                            placeholder={
                                                k === 'amount'
                                                    ? (lineAmount(l) / 100).toFixed(2)
                                                    : ''
                                            }
                                            onChange={(e) => update(i, k, e.target.value)}
                                        />
                                    </label>
                                ),
                            )}
                            <button
                                className="btn secondary"
                                type="button"
                                aria-label={t('Remove item', 'વસ્તુ દૂર કરો', 'वस्तु हटाएँ')}
                                disabled={d.items.length === 1}
                                onClick={() =>
                                    set({ ...d, items: d.items.filter((_, j) => j !== i) })
                                }
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                    <button
                        className="btn secondary"
                        type="button"
                        onClick={() => set({ ...d, items: [...d.items, blankLine()] })}
                    >
                        + {t('Add item', 'વસ્તુ ઉમેરો', 'वस्तु जोड़ें')}
                    </button>
                    <h3>{t('Tax & totals', 'કર અને કુલ', 'कर और कुल')}</h3>
                    <div className="inv-grid">
                        {field('tax', t('Tax name', 'કરનું નામ', 'कर का नाम'))}
                        {field('percent', t('Tax %', 'કર %', 'कर %'), 'number', true)}
                        {field(
                            'received',
                            t('Balance received', 'મળેલી રકમ', 'प्राप्त राशि'),
                            'number',
                        )}
                        {field(
                            'terms',
                            t('Terms & conditions', 'નિયમો અને શરતો', 'नियम और शर्तें'),
                            'textarea',
                        )}
                        {field(
                            'words',
                            t('Amount in words (auto)', 'શબ્દોમાં રકમ (આપમેળે)', 'राशि शब्दों में (स्वतः)'),
                            'textarea',
                        )}
                        <div>
                            {field('signature', t('For company', 'કંપની વતી', 'कंपनी की ओर से'))}
                            {field(
                                'signer',
                                t('Authorised signatory', 'અધિકૃત સહી', 'अधिकृत हस्ताक्षर'),
                            )}
                        </div>
                    </div>
                </div>
                <footer>
                    {error && <span role="alert">{error}</span>}
                    <div>
                        {t('Balance due', 'બાકી રકમ', 'बकाया')} ₹{money(a.balance)}{' '}
                        <strong>
                            {t('Grand total', 'કુલ રકમ', 'कुल राशि')} ₹{money(a.grand)}
                        </strong>
                    </div>
                    <button type="button" className="btn secondary" onClick={cancel}>
                        {t('Cancel', 'રદ કરો', 'रद्द करें')}
                    </button>
                    <button type="submit" className="btn" disabled={saving}>
                        {t('Save & preview', 'સાચવો અને જુઓ', 'सहेजें और देखें')}
                    </button>
                </footer>
            </form>
            <div id="invoice-preview">
                <InvoicePreview
                    current={{ ...initial, value: d }}
                    actions={
                        <button
                            className="btn secondary invoice-jump"
                            onClick={() =>
                                document.getElementById('invoice-form')?.scrollIntoView()
                            }
                        >
                            <Pencil size={16} />
                            {t('Edit', 'ફેરફાર', 'संपादन')}
                        </button>
                    }
                />
            </div>
        </div>
    );
}
