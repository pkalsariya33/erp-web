'use client';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    manualContacts,
    pendingContacts,
    reviewContacts,
    type ContactProofs,
    type ContactReview,
} from '@/lib/localAuth';
import { useLanguage } from '../layout/language';

function useLabel() {
    const lang = useLanguage();
    return (en: string, gu: string, hi: string) => (lang === 'gu' ? gu : lang === 'hi' ? hi : en);
}

export function ManualCheck({
    email,
    phone,
    customer,
    setup,
    finish,
}: {
    email: string;
    phone?: string;
    customer: boolean;
    setup: boolean;
    finish: (proof: ContactProofs | null) => void;
}) {
    const l = useLabel();
    const dialog = useRef<HTMLDialogElement>(null);
    const [reference, setReference] = useState('');
    const [error, fail] = useState('');
    const [direct, setDirect] = useState(false);
    const [busy, setBusy] = useState(false);
    const started = useRef(false);
    const [ticket] = useState(() => {
        const key =
            'contact-review:' + JSON.stringify([email.toLowerCase(), phone, customer, setup]);
        const id = sessionStorage.getItem(key) || crypto.randomUUID();
        sessionStorage.setItem(key, id);
        return { key, id };
    });
    async function check(poll = false, confirm = false) {
        if (started.current) return;
        started.current = true;
        setBusy(true);
        fail('');
        try {
            const result = await manualContacts(
                { email, phone, customer, setup, ticket: ticket.id },
                poll,
                confirm,
            );
            if (!dialog.current) return;
            if (result.status === 'pending') setReference(result.reference);
            else if (result.status === 'confirm') setDirect(true);
            else {
                sessionStorage.removeItem(ticket.key);
                setReference('');
                if (result.status === 'verified')
                    finish({
                        emailProof: result.emailProof ?? '',
                        phoneProof: result.phoneProof ?? '',
                    });
                else
                    fail(
                        l(
                            'Request declined. Check the details with your admin.',
                            'વિનંતી નામંજૂર થઈ. એડમિન સાથે વિગતો તપાસો.',
                            'अनुरोध अस्वीकृत। एडमिन से विवरण जाँचें।',
                        ),
                    );
            }
        } catch (e) {
            const status = e instanceof Error ? e.message : '';
            if (status === '410') {
                setReference('');
                sessionStorage.removeItem(ticket.key);
            }
            fail(
                status === '400'
                    ? l(
                          'Check your email and Indian mobile number.',
                          'ઈમેલ અને ભારતીય મોબાઇલ નંબર તપાસો.',
                          'ईमेल और भारतीय मोबाइल नंबर जाँचें।',
                      )
                    : status === '409'
                      ? l(
                            'Contact already registered or admin setup incomplete.',
                            'સંપર્ક પહેલેથી નોંધાયેલ છે અથવા એડમિન સેટઅપ બાકી છે.',
                            'संपर्क पहले से दर्ज है या एडमिन सेटअप बाकी है।',
                        )
                      : status === '429'
                        ? l(
                              'Too many pending requests. Contact your admin.',
                              'ઘણી વિનંતીઓ બાકી છે. એડમિનનો સંપર્ક કરો.',
                              'कई अनुरोध लंबित हैं। एडमिन से संपर्क करें।',
                          )
                        : status === '410'
                          ? l(
                                'Request expired. Submit again.',
                                'સમય પૂરો થયો છે. ફરી વિનંતી કરો.',
                                'समय समाप्त। फिर अनुरोध करें।',
                            )
                          : l(
                                'Could not check approval. Retry shortly.',
                                'મંજૂરી તપાસી શકાઈ નથી. ફરી પ્રયાસ કરો.',
                                'मंज़ूरी जाँची नहीं जा सकी। फिर कोशिश करें।',
                            ),
            );
        } finally {
            started.current = false;
            setBusy(false);
        }
    }
    useEffect(() => {
        const el = dialog.current!;
        el.showModal();
        void check();
        return () => el.close();
    }, []);
    useEffect(() => {
        if (!reference) return;
        const refresh = () => {
            if (!document.hidden) void check(true);
        };
        const timer = setInterval(refresh, 5000);
        window.addEventListener('focus', refresh);
        return () => {
            clearInterval(timer);
            window.removeEventListener('focus', refresh);
        };
    }, [reference]);
    return (
        <dialog
            ref={dialog}
            className="app-dialog user-dialog"
            aria-labelledby="manual-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!busy) finish(null);
            }}
        >
            <header>
                <h2 id="manual-title">
                    {direct
                        ? l('Confirm contacts', 'સંપર્કની ખાતરી કરો', 'संपर्क की पुष्टि करें')
                        : l('Admin verification', 'એડમિન ચકાસણી', 'एडमिन सत्यापन')}
                </h2>
            </header>
            <div className="dialog-body">
                <strong className="d-block text-break">{email}</strong>
                {phone && <strong className="d-block">{phone}</strong>}
                {reference && (
                    <div role="status" className="mt-3">
                        <div className="alert alert-info">
                            {l('Reference', 'રેફરન્સ', 'संदर्भ')} <b>{reference}</b>
                        </div>
                        <p>
                            {l(
                                'Give this reference to your admin. They must check the listed contacts directly. No OTP will be sent.',
                                'આ રેફરન્સ એડમિનને આપો. એડમિન આપેલા સંપર્કની સીધી ચકાસણી કરશે. OTP મોકલાશે નહીં.',
                                'यह संदर्भ एडमिन को दें। वे दिए गए संपर्क सीधे जाँचेंगे। OTP नहीं भेजा जाएगा।',
                            )}
                        </p>
                        <p className="small mb-0">
                            {l(
                                'Keep this page open. It continues automatically after approval. The request expires in 24 hours.',
                                'પેજ ખુલ્લું રાખો. મંજૂરી મળતાં આપમેળે આગળ વધશે. વિનંતી 24 કલાક માન્ય છે.',
                                'पेज खुला रखें। मंज़ूरी मिलने पर यह अपने आप आगे बढ़ेगा। अनुरोध 24 घंटे मान्य है।',
                            )}
                        </p>
                    </div>
                )}
                {direct && (
                    <p className="mt-3">
                        {l(
                            'Confirm only after checking each listed contact directly.',
                            'દરેક સંપર્ક જાતે ચકાસ્યા પછી જ ખાતરી આપો.',
                            'हर संपर्क को सीधे जाँचने के बाद ही पुष्टि करें।',
                        )}
                    </p>
                )}
                {error && (
                    <p role="alert" className="text-danger mt-3">
                        {error}
                    </p>
                )}
            </div>
            <footer>
                <button
                    type="button"
                    className="btn secondary"
                    disabled={busy}
                    onClick={() => finish(null)}
                >
                    {l('Back', 'પાછા', 'वापस')}
                </button>
                <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={() => check(!!reference, direct)}
                >
                    {busy
                        ? '…'
                        : direct
                          ? l('I verified the details', 'મેં વિગતો ચકાસી છે', 'मैंने विवरण जाँचे हैं')
                          : l('Check status', 'સ્થિતિ તપાસો', 'स्थिति जाँचें')}
                </button>
            </footer>
        </dialog>
    );
}

export function ContactQueue() {
    const l = useLabel();
    const [rows, setRows] = useState<ContactReview[]>([]);
    const [busy, setBusy] = useState(false);
    const [failed, fail] = useState(false);
    useEffect(() => {
        let active = true;
        async function refresh() {
            if (document.hidden) return;
            try {
                const result = await pendingContacts();
                if (active) {
                    setRows(result);
                    fail(false);
                }
            } catch {
                if (active) fail(true);
            }
        }
        refresh();
        const timer = setInterval(refresh, 10000);
        window.addEventListener('focus', refresh);
        return () => {
            active = false;
            clearInterval(timer);
            window.removeEventListener('focus', refresh);
        };
    }, []);
    async function review(row: ContactReview, approve: boolean) {
        if (
            !confirm(
                [
                    row.reference,
                    row.email,
                    row.phone,
                    approve
                        ? l(
                              'Have you independently verified all these contacts?',
                              'આ બધા સંપર્ક તમે જાતે ચકાસ્યા છે?',
                              'क्या आपने सभी संपर्क खुद जाँचे हैं?',
                          )
                        : l('Decline this request?', 'વિનંતી નકારવી છે?', 'अनुरोध अस्वीकार करें?'),
                ]
                    .filter(Boolean)
                    .join('\n'),
            )
        )
            return;
        setBusy(true);
        try {
            await reviewContacts(row.reference, approve);
            setRows((old) => old.filter((r) => r.reference !== row.reference));
        } catch {
            toast.error(l('Check the request again.', 'વિનંતી ફરી તપાસો.', 'अनुरोध फिर जाँचें।'));
        } finally {
            setBusy(false);
        }
    }
    if (failed)
        return (
            <p role="alert">
                {l(
                    'Cannot load contact requests. Retrying…',
                    'વિનંતીઓ ફરી લોડ થાય છે…',
                    'अनुरोध फिर लोड हो रहे हैं…',
                )}
            </p>
        );
    if (!rows.length) return null;
    return (
        <section className="panel mb-3">
            <h2 className="h5">
                {l('Contact approvals', 'સંપર્કની મંજૂરી', 'संपर्क की मंज़ूरी')} ({rows.length})
            </h2>
            <p className="sub">
                {l(
                    'Check the reference with the owner by email and by phone before approving.',
                    'મંજૂરી પહેલાં ઈમેલ અને ફોન બંનેથી માલિક સાથે રેફરન્સ ચકાસો.',
                    'मंज़ूरी से पहले ईमेल और फ़ोन दोनों से मालिक के साथ संदर्भ जाँचें।',
                )}
            </p>
            {rows.map((row) => (
                <div
                    className="d-flex flex-wrap align-items-center gap-2 border-top py-2"
                    key={row.reference}
                >
                    <div className="me-auto text-break">
                        <small>
                            {row.customer
                                ? l('Customer', 'ગ્રાહક', 'ग्राहक')
                                : l('Account', 'ખાતું', 'खाता')}{' '}
                            · {row.reference}
                        </small>
                        <strong className="d-block">{row.email}</strong>
                        {row.phone}
                    </div>
                    <button
                        type="button"
                        disabled={busy}
                        className="btn"
                        onClick={() => review(row, true)}
                    >
                        {l('Approve', 'મંજૂર કરો', 'मंज़ूर करें')}
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        className="btn secondary"
                        onClick={() => review(row, false)}
                    >
                        {l('Decline', 'નકારો', 'अस्वीकार करें')}
                    </button>
                </div>
            ))}
        </section>
    );
}
