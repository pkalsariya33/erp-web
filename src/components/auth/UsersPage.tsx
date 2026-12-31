'use client';
import { emailPattern, mobilePattern } from '@/lib/contactFormat';
import { ContactQueue } from './ManualCheck';
import { useContactCheck } from './ContactCheck';
import { useEffect, useRef, useState } from 'react';
import {
    FileText,
    Search,
    UsersRound,
    Eye,
    EyeOff,
    MailPen,
    KeyRound,
    X,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { listUsers, saveUser, type DirectoryRow, type ListedUser } from '@/lib/localAuth';
import { useLanguage, useTranslation } from '../layout/language';
type Editor = { action: 'add' } | { action: 'email' | 'password' | 'delete'; user: ListedUser };
export function UsersPage() {
    const lang = useLanguage(),
        t = useTranslation();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const { verify, dialog: contactDialog } = useContactCheck();
    const [users, setUsers] = useState<DirectoryRow[]>();
    const [query, setQuery] = useState('');
    const search = query.trim().toLowerCase();
    const matches = users?.filter((row) =>
        [row.name, row.login, row.phone, row.createdDate].some((value) =>
            value?.toLowerCase().includes(search),
        ),
    );
    const mobileLabel = l('Mobile number', 'મોબાઇલ નંબર', 'मोबाइल नंबर');
    const [editor, setEditor] = useState<Editor>();
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const el = dialog.current;
        if (!editor || !el) return;
        el.showModal();
        el.querySelector('input')?.focus();
        return () => el.close();
    }, [editor]);
    const [error, fail] = useState('');
    const [busy, setBusy] = useState(false);
    const [show, reveal] = useState(false);
    const storageError = l(
        'Check your admin session and server connection.',
        'એડમિન લૉગિન અને સર્વર કનેક્શન તપાસો.',
        'एडमिन लॉगिन और सर्वर कनेक्शन जाँचें।',
    );
    useEffect(() => {
        function load() {
            listUsers()
                .then(setUsers)
                .catch(() => fail(storageError));
        }
        load();
        const timer = window.setInterval(() => {
            if (!document.hidden && !dialog.current) load();
        }, 15000);
        addEventListener('storage', load);
        addEventListener('focus', load);
        return () => {
            clearInterval(timer);
            removeEventListener('storage', load);
            removeEventListener('focus', load);
        };
    }, [storageError]);
    const labels = {
        add: l('Add user', 'યુઝર ઉમેરો', 'यूज़र जोड़ें'),
        delete: l('Delete user', 'યુઝર કાઢી નાખો', 'यूज़र हटाएँ'),
        email: l('Edit email', 'ઈમેલ બદલો', 'ईमेल बदलें'),
        password: l('Reset password', 'પાસવર્ડ બદલો', 'पासवर्ड बदलें'),
    };
    function edit(next?: Editor) {
        setEditor(next);
        fail('');
        reveal(false);
    }
    const emailLabel = l('Email', 'ઈમેલ', 'ईमेल');
    const nameLabel = l('Full name', 'પૂરું નામ', 'पूरा नाम');
    const registeredLabel = l('Signed up (IST)', 'નોંધણી (IST)', 'पंजीकरण (IST)');
    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!editor || busy) return;
        const values = new FormData(event.currentTarget);
        const email = String(values.get('email') ?? ''),
            password = String(values.get('password') ?? '');
        if (
            (editor.action === 'add' || editor.action === 'password') &&
            password !== values.get('confirm')
        ) {
            fail(l('Passwords do not match.', 'પાસવર્ડ સરખા નથી.', 'पासवर्ड मेल नहीं खाते।'));
            return;
        }
        setBusy(true);
        fail('');
        try {
            const phone = String(values.get('phone') ?? '');
            const proofs =
                editor.action === 'add' || editor.action === 'email'
                    ? await verify(email, editor.action === 'add' ? phone : undefined)
                    : undefined;
            if (proofs === null) return;
            const result = await saveUser(
                editor.action === 'add'
                    ? {
                          action: 'add',
                          name: String(values.get('name')),
                          phone,
                          ...proofs!,
                          email,
                          password,
                      }
                    : editor.action === 'delete'
                      ? { action: 'delete', user: editor.user }
                      : editor.action === 'email'
                        ? {
                              action: 'email',
                              user: editor.user,
                              email,
                              emailProof: proofs!.emailProof,
                          }
                        : { action: 'password', user: editor.user, password },
            );
            if (result !== 'saved') {
                const messages: Record<string, string> = {
                    duplicate:
                        editor.action === 'add'
                            ? l(
                                  'Email or mobile number already in use.',
                                  'ઈમેલ અથવા મોબાઇલ નંબર પહેલેથી વપરાય છે.',
                                  'ईमेल या मोबाइल नंबर पहले से उपयोग में है।',
                              )
                            : l(
                                  'Email already in use.',
                                  'ઈમેલ પહેલેથી વપરાય છે.',
                                  'ईमेल पहले से उपयोग में है।',
                              ),
                    same: l('Enter a different email.', 'બીજું ઈમેલ લખો.', 'दूसरा ईमेल दर्ज करें।'),
                    stale: l('Select the user again.', 'ફરી યુઝર પસંદ કરો.', 'यूज़र फिर चुनें।'),
                };
                fail(messages[result] ?? storageError);
                return;
            }
            edit();
            if (editor.action === 'add') setQuery('');
            setUsers(await listUsers());
            if (editor.action === 'delete') {
                toast.success(l('User deleted', 'યુઝર કાઢી નાખ્યો', 'यूज़र हटा दिया गया'));
                return;
            }
            toast.success(l('User saved', 'યુઝર સાચવ્યો', 'यूज़र सहेजा गया'));
        } catch {
            fail(storageError);
        } finally {
            setBusy(false);
        }
    }
    return (
        <>
            <ContactQueue />
            {contactDialog}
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
                                    {editor.action === 'delete'
                                        ? l(
                                              'Permanently delete this account and its login history? This cannot be undone.',
                                              'આ ખાતું અને તેનો લૉગિન ઇતિહાસ કાયમ માટે કાઢી નાખવા છે? આ ફેરફાર પાછો લઈ શકાશે નહીં.',
                                              'यह खाता और इसका लॉगिन इतिहास हमेशा के लिए हटाएँ? इसे वापस नहीं ला सकेंगे।',
                                          )
                                        : l(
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
                                            maxLength={200}
                                            pattern=".*\S.*"
                                            autoComplete="off"
                                        />
                                    </label>
                                )}
                                {(editor.action === 'email' || editor.action === 'add') && (
                                    <label>
                                        {emailLabel}
                                        <input
                                            className="form-control info-style"
                                            name="email"
                                            type="email"
                                            pattern={emailPattern.source}
                                            autoComplete="off"
                                            required
                                            maxLength={254}
                                            defaultValue={
                                                editor.action === 'email' &&
                                                editor.user.login.includes('@')
                                                    ? editor.user.login
                                                    : ''
                                            }
                                        />
                                    </label>
                                )}
                                {editor.action === 'add' && (
                                    <label>
                                        {mobileLabel} (+91)
                                        <input
                                            className="form-control info-style"
                                            name="phone"
                                            required
                                            type="tel"
                                            pattern={mobilePattern.source}
                                            placeholder="9876543210"
                                            autoComplete="off"
                                        />
                                    </label>
                                )}
                                {(editor.action === 'add' || editor.action === 'password') && (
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
                            <button
                                type="submit"
                                className={
                                    editor.action === 'delete' ? 'btn bg-danger text-white' : 'btn'
                                }
                                disabled={busy}
                            >
                                {editor.action === 'delete' || editor.action === 'add'
                                    ? labels[editor.action]
                                    : t('સાચવો')}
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

            <section className="users-card d-print-none">
                <div className="users-bar">
                    <h2 className="me-auto">
                        {t('યુઝર્સ')} <small>{matches?.length ?? 0}</small>
                    </h2>
                    <button className="btn" disabled={busy} onClick={() => edit({ action: 'add' })}>
                        + {labels.add}
                    </button>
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
                                <th>{nameLabel}</th>
                                <th>{mobileLabel}</th>
                                <th>{emailLabel}</th>
                                <th>{registeredLabel}</th>
                                <th>{t('એક્શન')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {matches?.map((user) => (
                                <tr key={user.id ?? 'sms-' + user.phone}>
                                    <td className="text-break" data-label={nameLabel}>
                                        {user.name === user.login && user.login?.includes('@')
                                            ? '—'
                                            : user.name || '—'}
                                    </td>
                                    <td data-label={mobileLabel}>
                                        {user.phone ||
                                            (user.login &&
                                            /^(?:\+91)?[6-9][0-9]{9}$/.test(user.login)
                                                ? user.login
                                                : '—')}
                                    </td>
                                    <td className="text-break" data-label={emailLabel}>
                                        {user.login?.includes('@') ? user.login : '—'}
                                    </td>
                                    <td data-label={registeredLabel}>
                                        {user.createdDate ? (
                                            <time className="text-nowrap">
                                                {user.createdDate}
                                                <br />
                                                {user.createdTime}
                                            </time>
                                        ) : (
                                            '—'
                                        )}
                                    </td>
                                    <td>
                                        {user.id !== null ? (
                                            <div className="d-flex gap-2 justify-content-center">
                                                <button
                                                    className="btn secondary"
                                                    disabled={busy}
                                                    title={t('ઇન્વૉઇસ')}
                                                    aria-label={t('ઇન્વૉઇસ') + ' ' + user.login}
                                                    onClick={() =>
                                                        location.assign(
                                                            '/admin/invoices?user=' +
                                                                encodeURIComponent(user.id),
                                                        )
                                                    }
                                                >
                                                    <FileText size={15} />
                                                </button>
                                                <button
                                                    className="btn secondary flex-grow-0"
                                                    title={labels.email}
                                                    aria-label={labels.email}
                                                    disabled={busy}
                                                    onClick={() => edit({ action: 'email', user })}
                                                >
                                                    <MailPen size={15} />
                                                </button>
                                                <button
                                                    className="btn secondary"
                                                    title={labels.password}
                                                    aria-label={labels.password}
                                                    disabled={busy}
                                                    onClick={() =>
                                                        edit({ action: 'password', user })
                                                    }
                                                >
                                                    <KeyRound size={15} />
                                                </button>
                                                <button
                                                    className="btn secondary text-danger"
                                                    title={labels.delete}
                                                    aria-label={labels.delete + ' ' + user.login}
                                                    disabled={busy}
                                                    onClick={() => edit({ action: 'delete', user })}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        ) : (
                                            l(
                                                'No account yet',
                                                'ખાતું હજી બન્યું નથી',
                                                'अभी खाता नहीं बना',
                                            )
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {!error && !matches?.length && (
                    <div className="users-empty">
                        <UsersRound size={28} />
                        {users
                            ? search
                                ? t('કોઈ મેળ મળ્યો નથી')
                                : l('No users yet', 'હજુ કોઈ યુઝર નથી', 'अभी कोई यूज़र नहीं है')
                            : '…'}
                    </div>
                )}
            </section>
        </>
    );
}
