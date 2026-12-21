'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { UserRound, ShieldCheck, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { hasAdmin, setupAdmin, signIn, type Role } from '@/lib/localAuth';
import { useLanguage } from '../layout/language';
import { Brand } from '../layout/Brand';
import { navigateClientSide } from '@/lib/utils/navigation';

export function LoginPage({ picker }: { picker: ReactNode }) {
    const language = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        language === 'gu' ? gu : language === 'hi' ? hi : en;
    const [setup, setSetup] = useState(false);
    const [role, changeRole] = useState<Role>('user');
    const [show, reveal] = useState(false);
    const [error, fail] = useState('');
    const [notice, setNotice] = useState(false);
    const [busy, setBusy] = useState(false);
    const admin = setup || role === 'admin';
    const title = setup
        ? l('Set up admin', 'એડમિન બનાવો', 'एडमिन बनाएँ')
        : l('Sign in', 'સાઇન ઇન', 'साइन इन');
    const storageError = l(
        'Check the server connection and try again.',
        'સર્વર કનેક્શન તપાસીને ફરી પ્રયાસ કરો.',
        'सर्वर कनेक्शन जाँचकर फिर कोशिश करें।',
    );
    const [configured, setConfigured] = useState(true);
    useEffect(() => {
        hasAdmin()
            .then(setConfigured)
            .catch(() => fail(storageError));
    }, [storageError]);

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const login = String(data.get('login')).trim(),
            password = String(data.get('password'));
        fail('');
        setNotice(false);
        if (setup && password !== data.get('confirm')) {
            fail(l('Passwords do not match.', 'પાસવર્ડ સરખા નથી.', 'पासवर्ड मेल नहीं खाते।'));
            return;
        }
        setBusy(true);
        try {
            if (setup) {
                const ok = await setupAdmin(
                    login,
                    password,
                    String(data.get('code')).trim(),
                    data.has('import'),
                );
                if (!ok) {
                    if (await hasAdmin()) {
                        setConfigured(true);
                        setSetup(false);
                    }
                    fail(
                        l(
                            'That ID is already registered.',
                            'આ ID પહેલેથી નોંધાયેલ છે.',
                            'यह आईडी पहले से दर्ज है।',
                        ),
                    );
                    return;
                }
                setConfigured(true);
                setNotice(true);
                setSetup(false);
                reveal(false);
                changeRole('admin');
                navigateClientSide('/login');
            } else if (await signIn(role, login, password)) {
                location.replace('/');
                return;
            } else
                fail(
                    l(
                        'Incorrect ID or password for this role.',
                        'આ ભૂમિકા માટે ID અથવા પાસવર્ડ ખોટો છે.',
                        'इस भूमिका के लिए आईडी या पासवर्ड गलत है।',
                    ),
                );
        } catch (e) {
            fail(
                e instanceof Error && e.message === '403'
                    ? l('Check the setup key.', 'સેટઅપ કી તપાસો.', 'सेटअप कुंजी जाँचें।')
                    : e instanceof Error && e.message === '429'
                      ? l(
                            'Try again in a minute.',
                            'એક મિનિટ પછી પ્રયાસ કરો.',
                            'एक मिनट बाद प्रयास करें।',
                        )
                      : storageError,
            );
        } finally {
            setBusy(false);
        }
    };
    return (
        <main className="auth-wrap local-login d-grid min-vh-100">
            <div className="login-language">{picker}</div>
            <section className="auth-card">
                <div className="login-brand">
                    <Brand withTagline />
                </div>
                <h1>{title}</h1>
                <p className="auth-subtitle">
                    {setup
                        ? l(
                              'Set the shared admin ID and password.',
                              'શેર કરેલ એડમિન ID અને પાસવર્ડ નક્કી કરો.',
                              'साझा एडमिन आईडी और पासवर्ड चुनें।',
                          )
                        : l(
                              'Choose your account type to continue.',
                              'આગળ વધવા માટે ખાતાનો પ્રકાર પસંદ કરો.',
                              'आगे बढ़ने के लिए खाते का प्रकार चुनें।',
                          )}
                </p>
                {
                    <div className="login-roles">
                        {(['user', 'admin'] as const).map((r) => (
                            <button
                                key={r}
                                disabled={busy}
                                type="button"
                                aria-pressed={role === r}
                                onClick={() => {
                                    setSetup(false);
                                    changeRole(r);
                                    fail('');
                                    setNotice(false);
                                    reveal(false);
                                }}
                            >
                                {r === 'admin' ? (
                                    <ShieldCheck size={17} />
                                ) : (
                                    <UserRound size={17} />
                                )}
                                {r === 'admin'
                                    ? l('Admin', 'એડમિન', 'एडमिन')
                                    : l('User', 'યુઝર', 'यूज़र')}
                            </button>
                        ))}
                    </div>
                }
                {!configured && admin && !setup && (
                    <button
                        type="button"
                        className="btn btn-link"
                        disabled={busy}
                        onClick={() => {
                            setSetup(true);
                            fail('');
                        }}
                    >
                        {l('Set up admin', 'એડમિન બનાવો', 'एडमिन बनाएँ')}
                    </button>
                )}
                <form key={title + role} onSubmit={submit}>
                    <label>
                        {admin
                            ? l('Admin ID', 'એડમિન ID', 'एडमिन आईडी')
                            : l('Email or user ID', 'ઈમેલ અથવા યુઝર ID', 'ईमेल या यूज़र आईडी')}
                        <input
                            name="login"
                            className="form-control info-style"
                            autoComplete="username"
                            required
                            pattern="\S+"
                            maxLength={admin ? 80 : 254}
                        />
                    </label>
                    <label htmlFor="login-password">{l('Password', 'પાસવર્ડ', 'पासवर्ड')}</label>
                    <div className="password-field">
                        <input
                            id="login-password"
                            name="password"
                            className="form-control info-style"
                            type={show ? 'text' : 'password'}
                            autoComplete={setup ? 'new-password' : 'current-password'}
                            required
                            minLength={8}
                            maxLength={128}
                            placeholder={
                                setup
                                    ? l(
                                          'At least 8 characters',
                                          'ઓછામાં ઓછા 8 અક્ષર',
                                          'कम से कम 8 अक्षर',
                                      )
                                    : undefined
                            }
                        />
                        <button
                            type="button"
                            aria-label={l('Show password', 'પાસવર્ડ બતાવો', 'पासवर्ड दिखाएँ')}
                            aria-pressed={show}
                            onClick={() => reveal(!show)}
                        >
                            {show ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                    {setup && (
                        <label>
                            {l('Confirm password', 'પાસવર્ડ ફરી લખો', 'पासवर्ड फिर लिखें')}
                            <input
                                className="form-control info-style"
                                type="password"
                                name="confirm"
                                autoComplete="new-password"
                                required
                                minLength={8}
                                maxLength={128}
                            />
                        </label>
                    )}
                    {setup && (
                        <>
                            <label>
                                {l('Setup key', 'સેટઅપ કી', 'सेटअप कुंजी')}
                                <input
                                    className="form-control info-style"
                                    required
                                    name="code"
                                    type="password"
                                    autoComplete="off"
                                />
                            </label>
                            {Object.keys(localStorage).some((k) =>
                                k.startsWith('rojmel.auth.v1.user.'),
                            ) && (
                                <label>
                                    <input type="checkbox" name="import" defaultChecked />{' '}
                                    {l(
                                        'Import users from this browser',
                                        'આ બ્રાઉઝરના યુઝર આયાત કરો',
                                        'इस ब्राउज़र के यूज़र आयात करें',
                                    )}
                                </label>
                            )}
                        </>
                    )}
                    {error && (
                        <div role="alert" className="text-danger">
                            {error}
                        </div>
                    )}
                    {notice && (
                        <div role="status" className="text-success">
                            {l(
                                'Account created. Sign in to continue.',
                                'ખાતું બન્યું છે. હવે સાઇન ઇન કરો.',
                                'खाता बन गया। अब साइन इन करें।',
                            )}
                        </div>
                    )}
                    <button className="btn auth-submit" disabled={busy}>
                        {busy ? '…' : title}
                        <ArrowRight size={17} />
                    </button>
                </form>
                <div className="auth-note">
                    {l(
                        configured
                            ? 'Use the same account on all devices.'
                            : 'First time? Select Admin to set up your account.',
                        configured
                            ? 'બધા ડિવાઇસ પર એક જ ખાતું વાપરો.'
                            : 'પહેલી વાર ખાતું બનાવવા Admin પસંદ કરો.',
                        configured
                            ? 'सभी डिवाइस पर एक ही खाता इस्तेमाल करें।'
                            : 'पहली बार खाता बनाने के लिए एडमिन चुनें।',
                    )}
                </div>
            </section>
        </main>
    );
}
