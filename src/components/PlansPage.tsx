import { useEffect, useState } from 'react';
import { Check, Minus, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import {
    getPlans,
    savePlan,
    getOffers,
    changeOffer,
    startTrial,
    type Identity,
    type Offers,
} from '@/lib/localAuth';
import { features, type Plan } from '@/lib/plans';
import { useLanguage, useTranslation } from './layout/language';
import styles from './PlansPage.module.css';

const money = (n: number) => '₹' + n.toLocaleString('en-IN');

export function PlansPage({ identity }: { identity: Identity }) {
    const userFeatures = features.filter((key) => key !== 'backup');
    const admin = identity.role === 'admin';
    const [offers, setOffers] = useState<Offers>();
    const lang = useLanguage(),
        t = useTranslation();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const [plans, setPlans] = useState<Plan[]>();
    const [contact, setContact] = useState<Plan>();
    const [draft, edit] = useState<Plan>();
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const [retry, reload] = useState(0);
    useEffect(() => {
        let active = true;
        Promise.all([getPlans(), getOffers()])
            .then(([data, settings]) => {
                if (active) {
                    setOffers(settings);
                    setPlans(data);
                    setFailed(false);
                }
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
        };
    }, [retry]);
    const labels = {
        customers: l('Customer records', 'ગ્રાહક વિગતો', 'ग्राहक विवरण'),
        invoices: l('Invoices and history', 'ઇન્વૉઇસ અને ઇતિહાસ', 'इनवॉइस और इतिहास'),
        print: l('PDF download and print', 'PDF ડાઉનલોડ અને પ્રિન્ટ', 'PDF डाउनलोड और प्रिंट'),
        backup: l('Backup and restore', 'બૅકઅપ અને પુનઃસ્થાપન', 'बैकअप और रिस्टोर'),
        tax: l('GSTIN and tax calculation', 'GSTIN અને કરની ગણતરી', 'GSTIN और कर की गणना'),
        payments: l('Payment and balance tracking', 'ચુકવણી અને બાકી રકમ', 'भुगतान और बकाया राशि'),
        charts: l('Monthly activity charts', 'માસિક પ્રવૃત્તિના ચાર્ટ', 'मासिक गतिविधि चार्ट'),
        cashbook: l('Cash book', 'રોજમેળ', 'रोकड़ बही'),
    };
    const names = [
        l('Starter', 'સ્ટાર્ટર', 'स्टार्टर'),
        l('Plus', 'પ્લસ', 'प्लस'),
        l('Pro', 'પ્રો', 'प्रो'),
    ];
    async function save(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!admin || !draft || busy) return;
        setBusy(true);
        try {
            const updated = await savePlan({
                ...draft,
                monthly: Number(new FormData(event.currentTarget).get('monthly')),
            });
            setPlans((old) => old?.map((p) => (p.tier === updated.tier ? updated : p)));
            edit(undefined);
            toast.success(l('Plan saved', 'પ્લાન સાચવ્યો', 'प्लान सहेजा गया'));
        } catch (error) {
            if (error instanceof Error && error.message === '409') {
                edit(undefined);
                reload((n) => n + 1);
                toast.error(
                    l(
                        'Plan changed. Review the latest version.',
                        'પ્લાન બદલાયો છે. ફરી તપાસો.',
                        'प्लान बदल गया है। फिर जाँचें।',
                    ),
                );
            } else
                toast.error(
                    l('Could not save plan.', 'પ્લાન સાચવી શકાયો નથી.', 'प्लान सहेजा नहीं जा सका।'),
                );
        } finally {
            setBusy(false);
        }
    }
    if (failed)
        return (
            <button className="btn" onClick={() => reload((n) => n + 1)}>
                {l('Retry loading plans', 'પ્લાન ફરી લોડ કરો', 'प्लान फिर लोड करें')}
            </button>
        );
    async function update(body: Parameters<typeof changeOffer>[0]) {
        setBusy(true);
        try {
            await changeOffer(body);
            setOffers(await getOffers());
            toast.success(l('Saved', 'સાચવ્યું', 'सहेजा गया'));
        } catch {
            toast.error(
                l('Could not save changes.', 'ફેરફાર સાચવી શકાયા નથી.', 'बदलाव नहीं सहेजे गए।'),
            );
        } finally {
            setBusy(false);
        }
    }

    async function choose() {
        setBusy(true);
        try {
            await startTrial();
            location.replace('/');
        } catch {
            setBusy(false);
            reload((n) => n + 1);
            toast.error(
                l('Please check the current offer and retry.', 'પ્લાન ફરી તપાસો.', 'प्लान फिर जाँचें।'),
            );
        }
    }
    if (!plans || !offers) return <div className="startup-spinner" role="status" />;
    const trialActive = !admin && identity.trialActive && !identity.paidActive;
    const visible = plans.filter(
        (p) => admin || !offers.removed.includes(p.tier) || (p.tier === 0 && trialActive),
    );
    const canTry =
        !admin &&
        identity.managed &&
        !offers.removed.includes(0) &&
        !identity.trialUntil &&
        !identity.paidUntil &&
        offers.days > 0;
    const pending = identity.requestedTier != null;
    const days = offers.days;
    const trialLabel = l(
        days + '-day free trial',
        days + ' દિવસની ફ્રી ટ્રાયલ',
        days + ' दिन का फ्री ट्रायल',
    );
    const date = (value: string) =>
        new Date(value).toLocaleDateString(lang + '-IN', { dateStyle: 'medium' });
    return (
        <section className={styles.page}>
            {contact && (
                <dialog
                    className="app-dialog"
                    aria-labelledby="contact-admin-title"
                    ref={(el) => {
                        if (el && !el.open) el.showModal();
                    }}
                    onClose={() => setContact(undefined)}
                >
                    <form method="dialog">
                        <header>
                            <h2 id="contact-admin-title">
                                {l('Contact admin', 'એડમિનનો સંપર્ક કરો', 'एडमिन से संपर्क करें')}
                            </h2>
                        </header>
                        <div className="dialog-body">
                            <strong>
                                {names[contact.tier]} · {money(contact.monthly)}
                            </strong>
                            <p className="mt-2 mb-0">
                                {l(
                                    'Contact your admin for payment and activation of this monthly plan.',
                                    'આ માસિક પ્લાનના પેમેન્ટ અને તેને શરૂ કરવા માટે એડમિનનો સંપર્ક કરો.',
                                    'इस मासिक प्लान के भुगतान और इसे शुरू करने के लिए एडमिन से संपर्क करें।',
                                )}
                            </p>
                        </div>
                        <footer>
                            <button className="btn">{l('Close', 'બંધ કરો', 'बंद करें')}</button>
                        </footer>
                    </form>
                </dialog>
            )}
            <h1 className="title mb-0">
                {identity.locked
                    ? l('Choose your plan', 'તમારો પ્લાન પસંદ કરો', 'अपना प्लान चुनें')
                    : t('પ્લાન')}
            </h1>
            {admin ? (
                <div className={styles.offer}>
                    <div>
                        <strong>
                            {days
                                ? trialLabel
                                : l('Trial removed', 'ટ્રાયલ દૂર કરી છે', 'ट्रायल हटा दिया गया')}
                        </strong>
                        <p>
                            {l(
                                'Changes apply to new trials only.',
                                'ફેરફાર ફક્ત નવી ટ્રાયલ પર લાગુ થશે.',
                                'बदलाव केवल नए ट्रायल पर लागू होंगे।',
                            )}
                        </p>
                    </div>
                    <form
                        key={days}
                        onSubmit={(e) => {
                            e.preventDefault();
                            update({
                                action: 'trialDays',
                                days: Number(new FormData(e.currentTarget).get('days')),
                            });
                        }}
                    >
                        <label htmlFor="days">{l('Days', 'દિવસ', 'दिन')}</label>
                        <input
                            id="days"
                            className="form-control"
                            name="days"
                            required
                            type="number"
                            min={1}
                            max={365}
                            defaultValue={days || 7}
                        />
                        <button disabled={busy} className="btn">
                            {days
                                ? t('સાચવો')
                                : l('Restore trial', 'ટ્રાયલ ફરી ચાલુ કરો', 'ट्रायल बहाल करें')}
                        </button>
                        {days > 0 && (
                            <button
                                className="btn"
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                    confirm(
                                        l(
                                            'Remove the free trial?',
                                            'ટ્રાયલ દૂર કરવી છે?',
                                            'ट्रायल हटाएँ?',
                                        ),
                                    ) && update({ action: 'trialDays', days: 0 })
                                }
                            >
                                {l('Remove', 'દૂર કરો', 'हटाएँ')}
                            </button>
                        )}
                    </form>
                </div>
            ) : (
                identity.managed && (
                    <>
                        <div className="mt-3" role="status">
                            {identity.paidActive ? (
                                <strong>
                                    {l('Plan active until', 'પ્લાન ચાલુ રહેશે', 'प्लान सक्रिय है')} ·{' '}
                                    {date(identity.paidUntil!)}
                                </strong>
                            ) : identity.trialActive ? (
                                <strong>
                                    {l('Trial ends', 'ટ્રાયલ સમાપ્ત થશે', 'ट्रायल समाप्त होगा')} ·{' '}
                                    {date(identity.trialUntil!)}
                                </strong>
                            ) : (
                                identity.trialUntil && (
                                    <strong>
                                        {l('Trial ended', 'ટ્રાયલ પૂરી થઈ', 'ट्रायल समाप्त')}
                                    </strong>
                                )
                            )}
                            {pending ? (
                                <p className="alert alert-info mt-2">
                                    {money(identity.requestedPrice!)} ·{' '}
                                    {l(
                                        'Request sent. Contact your admin for payment and approval.',
                                        'વિનંતી મોકલાઈ છે. પેમેન્ટ અને મંજૂરી માટે એડમિનનો સંપર્ક કરો.',
                                        'अनुरोध भेजा गया। भुगतान और मंज़ूरी के लिए एडमिन से संपर्क करें।',
                                    )}
                                </p>
                            ) : (
                                !identity.paidActive && (
                                    <p className="mt-2">
                                        {l(
                                            'Contact your admin to activate a paid plan.',
                                            'પેઇડ પ્લાન શરૂ કરવા એડમિનનો સંપર્ક કરો.',
                                            'पेड प्लान शुरू करने के लिए एडमिन से संपर्क करें।',
                                        )}
                                    </p>
                                )
                            )}
                        </div>
                    </>
                )
            )}
            {!visible.length && (
                <p>
                    {l(
                        'No plans available. Contact your admin.',
                        'કોઈ પ્લાન ઉપલબ્ધ નથી. એડમિનનો સંપર્ક કરો.',
                        'कोई प्लान उपलब्ध नहीं है। एडमिन से संपर्क करें।',
                    )}
                </p>
            )}
            <div className={styles.grid}>
                {visible.map((plan) => {
                    const { tier, monthly } = plan;
                    const removed = offers.removed.includes(tier);
                    const trial = tier === 0 && (canTry || trialActive);
                    const editing = admin && draft?.tier === tier;
                    return (
                        <article key={tier} className="panel" data-removed={removed}>
                            <header>
                                <h2>{names[tier]}</h2>
                                {admin && !editing && (
                                    <button
                                        className="btn secondary d-inline-flex align-items-center justify-content-center gap-2"
                                        disabled={!!draft}
                                        onClick={() => edit(plan)}
                                    >
                                        <Pencil size={14} />
                                        {l('Edit', 'ફેરફાર', 'संपादित करें')}
                                    </button>
                                )}
                            </header>
                            {editing ? (
                                <form onSubmit={save}>
                                    <label>
                                        {l('Monthly price (₹)', 'માસિક ભાવ (₹)', 'मासिक कीमत (₹)')}
                                        <input
                                            className="form-control info-style"
                                            name="monthly"
                                            type="number"
                                            min="1"
                                            max="999999"
                                            defaultValue={monthly}
                                            required
                                            disabled={busy}
                                        />
                                    </label>
                                    <div className={styles.list}>
                                        {userFeatures.map((key) => (
                                            <label key={key}>
                                                <input
                                                    type="checkbox"
                                                    disabled={busy}
                                                    checked={draft.features.includes(key)}
                                                    onChange={(e) =>
                                                        edit({
                                                            ...draft,
                                                            features: e.target.checked
                                                                ? [...draft.features, key]
                                                                : draft.features.filter(
                                                                      (f) => f !== key,
                                                                  ),
                                                        })
                                                    }
                                                />
                                                {labels[key]}
                                            </label>
                                        ))}
                                    </div>
                                    {!draft.features.some((key) => key !== 'backup') && (
                                        <p role="alert">
                                            {l(
                                                'Choose at least one feature.',
                                                'એક સુવિધા પસંદ કરો.',
                                                'एक सुविधा चुनें।',
                                            )}
                                        </p>
                                    )}
                                    <div className="d-flex gap-2">
                                        <button
                                            className="btn"
                                            disabled={
                                                busy ||
                                                !draft.features.some((key) => key !== 'backup')
                                            }
                                        >
                                            {t('સાચવો')}
                                        </button>
                                        <button
                                            className="btn secondary"
                                            type="button"
                                            disabled={busy}
                                            onClick={() => edit(undefined)}
                                        >
                                            {l('Cancel', 'રદ કરો', 'रद्द करें')}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div className={styles.price} aria-live="polite">
                                        {trial ? (
                                            <>
                                                <strong className={styles.free}>
                                                    {l('Free Trial', 'ફ્રી ટ્રાયલ', 'फ्री ट्रायल')}
                                                </strong>{' '}
                                                {canTry
                                                    ? l(
                                                          days + ' days',
                                                          days + ' દિવસ',
                                                          days + ' दिन',
                                                      )
                                                    : l('Active', 'ચાલુ છે', 'सक्रिय')}
                                            </>
                                        ) : (
                                            <>
                                                <strong>{money(monthly)}</strong> /{' '}
                                                {l('month', 'મહિનો', 'महीना')}
                                            </>
                                        )}
                                    </div>
                                    <ul className={styles.list}>
                                        {userFeatures.map((key) => {
                                            const has = plan.features.includes(key);
                                            return (
                                                <li key={key} data-included={has}>
                                                    {has ? (
                                                        <Check size={18} />
                                                    ) : (
                                                        <Minus size={18} />
                                                    )}
                                                    <span className="visually-hidden">
                                                        {has
                                                            ? l('Included', 'સામેલ', 'शामिल')
                                                            : l(
                                                                  'Excluded',
                                                                  'સામેલ નથી',
                                                                  'शामिल नहीं',
                                                              )}{' '}
                                                    </span>
                                                    {labels[key]}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    {admin ? (
                                        <button
                                            className="btn secondary w-100 mt-3"
                                            disabled={busy || !!draft}
                                            onClick={() => {
                                                if (
                                                    removed ||
                                                    confirm(
                                                        l(
                                                            'Remove this plan from signup?',
                                                            'આ પ્લાન સાઇન અપમાંથી દૂર કરવો છે?',
                                                            'यह प्लान साइन अप से हटाएँ?',
                                                        ),
                                                    )
                                                )
                                                    update({
                                                        action: 'togglePlan',
                                                        tier,
                                                        removed: !removed,
                                                    });
                                            }}
                                        >
                                            {removed
                                                ? l(
                                                      'Restore plan',
                                                      'પ્લાન ફરી ચાલુ કરો',
                                                      'प्लान बहाल करें',
                                                  )
                                                : l('Remove plan', 'પ્લાન દૂર કરો', 'प्लान हटाएँ')}
                                        </button>
                                    ) : trial && canTry ? (
                                        <button
                                            className="btn w-100 mt-3"
                                            disabled={busy}
                                            onClick={() => choose()}
                                        >
                                            {l(
                                                'Start free trial',
                                                'ફ્રી ટ્રાયલ શરૂ કરો',
                                                'फ्री ट्रायल शुरू करें',
                                            )}
                                        </button>
                                    ) : (
                                        !removed &&
                                        (!identity.paidActive || tier !== identity.tier) && (
                                            <button
                                                className="btn w-100 mt-3"
                                                disabled={busy || pending}
                                                onClick={() => setContact(plan)}
                                            >
                                                {identity.requestedTier === tier
                                                    ? l(
                                                          'Awaiting approval',
                                                          'મંજૂરી બાકી',
                                                          'मंज़ूरी बाकी',
                                                      )
                                                    : trial
                                                      ? l(
                                                            'Continue after trial',
                                                            'ટ્રાયલ પછી ચાલુ રાખો',
                                                            'ट्रायल के बाद जारी रखें',
                                                        )
                                                      : l('Choose', 'પસંદ કરો', 'चुनें') +
                                                        ' ' +
                                                        names[tier]}
                                            </button>
                                        )
                                    )}
                                </>
                            )}
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
