'use client';
import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, UserPlus, MailPen, KeyRound, X } from 'lucide-react';
import { toast } from 'sonner';
import { trackingData, saveUser, type Identity } from '@/lib/localAuth';
import { useLanguage, useTranslation } from '../layout/language';
import { UserActivity } from './UserActivity';
import { PageHeading } from '../common/PageHeading';

type Editor = { action: 'add' } | { action: 'email' | 'password'; user: Identity };
export function UsersPage() {
    const lang = useLanguage(),
        t = useTranslation();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const [data, setData] = useState<Awaited<ReturnType<typeof trackingData>>>({
        users: [],
        sessions: [],
    });
    const [userId, select] = useState('');
    const [editor, setEditor] = useState<Editor>();
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const el = dialog.current;
        if (!editor || !el) return;
        el.showModal();
        el.querySelector('input')?.focus();
        return () => el.close();
    }, [editor]);
    const [search, setSearch] = useState('');
    const [error, fail] = useState('');
    const [busy, setBusy] = useState(false);
    const [show, reveal] = useState(false);
    const [recent, setRecent] = useState<{ id: string; password: string }>();
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        if (!recent) return;
        const clear = () => {
            setRecent(undefined);
            setVisible(false);
        };
        const timer = window.setTimeout(clear, 60000);
        window.addEventListener('pagehide', clear);
        window.addEventListener('storage', clear);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('pagehide', clear);
            window.removeEventListener('storage', clear);
        };
    }, [recent]);
    const storageError = l(
        'Check your admin session and server connection.',
        'એડમિન લૉગિન અને સર્વર કનેક્શન તપાસો.',
        'एडमिन लॉगिन और सर्वर कनेक्शन जाँचें।',
    );
    useEffect(() => {
        function load() {
            trackingData()
                .then(setData)
                .catch(() => fail(storageError));
        }
        load();
        addEventListener('storage', load);
        addEventListener('focus', load);
        return () => {
            removeEventListener('storage', load);
            removeEventListener('focus', load);
        };
    }, [storageError]);
    const labels = {
        add: l('Add user', 'યુઝર ઉમેરો', 'यूज़र जोड़ें'),
        email: l('Change user ID', 'યુઝર ID બદલો', 'यूज़र आईडी बदलें'),
        password: l('Reset password', 'પાસવર્ડ બદલો', 'पासवर्ड बदलें'),
    };
    function edit(next?: Editor) {
        setVisible(false);
        setEditor(next);
        fail('');
        reveal(false);
    }
    const emailLabel = l('User ID', 'યુઝર ID', 'यूज़र आईडी');
    const nameLabel = l('Full name', 'પૂરું નામ', 'पूरा नाम');
    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!editor || busy) return;
        const values = new FormData(event.currentTarget);
        const email = String(values.get('email') ?? ''),
            password = String(values.get('password') ?? '');
        if (editor.action !== 'email' && password !== values.get('confirm')) {
            fail(l('Passwords do not match.', 'પાસવર્ડ સરખા નથી.', 'पासवर्ड मेल नहीं खाते।'));
            return;
        }
        setBusy(true);
        fail('');
        try {
            const result = await saveUser(
                editor.action === 'add'
                    ? { action: 'add', name: String(values.get('name')), email, password }
                    : editor.action === 'email'
                      ? { action: 'email', user: editor.user, email }
                      : { action: 'password', user: editor.user, password },
            );
            if (result !== 'saved') {
                const messages: Record<string, string> = {
                    duplicate: l(
                        'This ID is already in use.',
                        'આ ID પહેલેથી વપરાય છે.',
                        'यह आईडी पहले से उपयोग में है।',
                    ),
                    same: l('Enter a different user ID.', 'બીજું ID લખો.', 'दूसरा आईडी दर्ज करें।'),
                    email: l('Enter a valid user ID.', 'યોગ્ય ID લખો.', 'सही आईडी दर्ज करें।'),
                    stale: l('Select the user again.', 'ફરી યુઝર પસંદ કરો.', 'यूज़र फिर चुनें।'),
                    name: l('Enter a name.', 'નામ લખો.', 'नाम दर्ज करें।'),
                };
                fail(messages[result] ?? storageError);
                return;
            }
            const updated = await trackingData();
            setData(updated);
            if (editor.action === 'add') select('');
            if (editor.action !== 'email') {
                const id =
                    editor.action === 'add'
                        ? updated.users.find((row) => row.login === email.trim().toLowerCase())?.id
                        : editor.user.id;
                setRecent(id ? { id, password } : undefined);
            }
            edit();
            setSearch('');
            toast.success(l('User saved', 'યુઝર સાચવ્યો', 'यूज़र सहेजा गया'));
        } catch {
            fail(storageError);
        } finally {
            setBusy(false);
        }
    }
    return (
        <>
            <PageHeading title={t('યુઝર્સ')}>
                <button className="btn" disabled={busy} onClick={() => edit({ action: 'add' })}>
                    <UserPlus size={16} /> {labels.add}
                </button>
            </PageHeading>
            {recent && (
                <p className="sub d-print-none">
                    {l(
                        'Use the eye icon to view the new password for up to one minute.',
                        'નવો પાસવર્ડ એક મિનિટ સુધી આંખના આઇકનથી જોઈ શકશો.',
                        'नया पासवर्ड एक मिनट तक आँख के आइकन से देख सकते हैं।',
                    )}
                </p>
            )}
            {editor && (
                <dialog
                    ref={dialog}
                    className="app-dialog user-dialog"
                    aria-labelledby="user-heading"
                    onCancel={(event) => {
                        event.preventDefault();
                        if (!busy) edit();
                    }}
                >
                    <form onSubmit={submit}>
                        <header>
                            <h2 id="user-heading">{labels[editor.action]}</h2>
                            <button
                                type="button"
                                className="btn secondary user-icon"
                                disabled={busy}
                                aria-label={l('Close', 'બંધ કરો', 'बंद करें')}
                                onClick={() => edit()}
                            >
                                <X size={18} />
                            </button>
                        </header>
                        <div className="dialog-body">
                            {editor.action !== 'add' && (
                                <p className="text-break">
                                    {editor.user.name} · {editor.user.login}
                                    <br />
                                    {l(
                                        'Saving signs this user out.',
                                        'સાચવવાથી આ યુઝર લૉગઆઉટ થશે.',
                                        'सहेजने पर यह यूज़र लॉगआउट होगा।',
                                    )}
                                </p>
                            )}
                            <fieldset disabled={busy} className="d-grid gap-3">
                                {editor.action === 'add' && (
                                    <label>
                                        {nameLabel}
                                        <input
                                            className="form-control info-style"
                                            name="name"
                                            required
                                            maxLength={80}
                                        />
                                    </label>
                                )}
                                {editor.action !== 'password' && (
                                    <label>
                                        {emailLabel}
                                        <input
                                            className="form-control info-style"
                                            name="email"
                                            type="text"
                                            pattern="\S+"
                                            autoComplete="off"
                                            required
                                            maxLength={254}
                                            defaultValue={
                                                editor.action === 'email' ? editor.user.login : ''
                                            }
                                        />
                                    </label>
                                )}
                                {editor.action !== 'email' && (
                                    <>
                                        <div>
                                            <label htmlFor="new-user-password">
                                                {l('New password', 'નવો પાસવર્ડ', 'नया पासवर्ड')}
                                            </label>
                                            <div className="password-field mt-1 mb-0">
                                                <input
                                                    id="new-user-password"
                                                    name="password"
                                                    className="form-control info-style"
                                                    type={show ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    placeholder={l(
                                                        'At least 8 characters',
                                                        'ઓછામાં ઓછા 8 અક્ષર',
                                                        'कम से कम 8 अक्षर',
                                                    )}
                                                    required
                                                    minLength={8}
                                                    maxLength={128}
                                                />
                                                <button
                                                    type="button"
                                                    aria-label={l(
                                                        'Show password',
                                                        'પાસવર્ડ બતાવો',
                                                        'पासवर्ड दिखाएँ',
                                                    )}
                                                    aria-pressed={show}
                                                    onClick={() => reveal(!show)}
                                                >
                                                    {show ? (
                                                        <EyeOff size={18} />
                                                    ) : (
                                                        <Eye size={18} />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                        <label>
                                            {l(
                                                'Confirm password',
                                                'પાસવર્ડ ફરી લખો',
                                                'पासवर्ड फिर लिखें',
                                            )}
                                            <input
                                                type="password"
                                                name="confirm"
                                                required
                                                minLength={8}
                                                maxLength={128}
                                                autoComplete="new-password"
                                                className="form-control info-style"
                                            />
                                        </label>
                                    </>
                                )}
                            </fieldset>
                            {error && (
                                <p className="mt-3 mb-0" role="alert">
                                    {error}
                                </p>
                            )}
                        </div>
                        <footer>
                            <button
                                type="button"
                                className="btn secondary"
                                disabled={busy}
                                onClick={() => edit()}
                            >
                                {t('રદ કરો')}
                            </button>
                            <button type="submit" className="btn" disabled={busy}>
                                {t('સાચવો')}
                            </button>
                        </footer>
                    </form>
                </dialog>
            )}
            {!editor && error && (
                <p role="alert" className="text-danger">
                    {error}
                </p>
            )}
            <UserActivity
                data={data}
                userId={userId}
                select={select}
                search={search}
                setSearch={setSearch}
                passwordCell={(user) =>
                    recent?.id === user.id ? (
                        <div className="d-flex justify-content-center align-items-center gap-2 d-print-none">
                            {visible ? (
                                <code className="user-password">{recent.password}</code>
                            ) : (
                                <span className="user-mask">••••••••</span>
                            )}
                            <button
                                type="button"
                                className="btn secondary user-icon flex-shrink-0"
                                aria-label={
                                    visible
                                        ? l('Hide password', 'પાસવર્ડ છુપાવો', 'पासवर्ड छिपाएँ')
                                        : l('Show password', 'પાસવર્ડ બતાવો', 'पासवर्ड दिखाएँ')
                                }
                                onClick={() => setVisible(!visible)}
                            >
                                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                            </button>
                        </div>
                    ) : (
                        <span
                            className="user-mask"
                            aria-label={l('Password hidden', 'પાસવર્ડ છુપાવેલો છે', 'पासवर्ड छिपा है')}
                        >
                            ••••••••
                        </span>
                    )
                }
                actionsCell={(user) => (
                    <div className="d-flex gap-2 justify-content-center">
                        {(['email', 'password'] as const).map((action) => (
                            <button
                                key={action}
                                className="btn secondary user-icon"
                                title={labels[action]}
                                aria-label={labels[action]}
                                disabled={busy}
                                onClick={() => edit({ action, user })}
                            >
                                {action === 'email' ? (
                                    <MailPen size={17} />
                                ) : (
                                    <KeyRound size={17} />
                                )}
                            </button>
                        ))}
                    </div>
                )}
            />
        </>
    );
}
