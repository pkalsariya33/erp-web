'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { SmsForm } from './SmsForm';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { hasAdmin, registeredLogin, setupAdmin, signIn, signUp } from '@/lib/localAuth';
import { useLanguage } from '../layout/language';
import { Brand } from '../layout/Brand';
import { navigateClientSide } from '@/lib/utils/navigation';

export function LoginPage({ picker, signup }: { picker: ReactNode; signup: boolean }) {
    const [registered, remember] = useState<string | null>();
    const language = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        language === 'gu' ? gu : language === 'hi' ? hi : en;
    const [setup, setSetup] = useState(false);
    const [otp, setOtp] = useState(false);
    const [show, reveal] = useState(false);
    const [error, fail] = useState('');
    const [notice, setNotice] = useState(false);
    const [busy, setBusy] = useState(false);
    const creating = setup || signup;
    const signInTitle = l('Sign In', 'સાઇન ઇન', 'साइन इन');
    const signUpTitle = l('Sign Up', 'સાઇન અપ', 'साइन अप');
    const title = setup
        ? l('Set up admin', 'એડમિન બનાવો', 'एडमिन बनाएँ')
        : signup
          ? signUpTitle
          : signInTitle;
    const storageError = l(
        'Check the server connection and try again.',
        'સર્વર કનેક્શન તપાસીને ફરી પ્રયાસ કરો.',
        'सर्वर कनेक्शन जाँचकर फिर कोशिश करें।',
    );

    useEffect(() => {
        let active = true;
        function refresh() {
            Promise.all([hasAdmin(), registeredLogin()])
                .then(([configured, login]) => {
                    if (!active) return;
                    setSetup(
                        !configured &&
                            location.pathname === '/login' &&
                            new URLSearchParams(location.search).get('setup') === 'admin',
                    );
                    remember(login);
                })
                .catch(() => {
                    if (active) fail(storageError);
                });
        }
        refresh();
        window.addEventListener('focus', refresh);
        return () => {
            active = false;
            window.removeEventListener('focus', refresh);
        };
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
            if (creating) {
                const ok = signup
                    ? await signUp(login, String(data.get('phone')), password)
                    : await setupAdmin(
                          login,
                          password,
                          String(data.get('code')).trim(),
                          data.has('import'),
                      );
                if (!ok) {
                    if (await hasAdmin()) {
                        setSetup(false);
                    }
                    fail(
                        l(
                            'Email or mobile number already registered.',
                            'ઈમેલ અથવા મોબાઇલ નંબર પહેલેથી નોંધાયેલ છે.',
                            'ईमेल या मोबाइल नंबर पहले से दर्ज है।',
                        ),
                    );
                    return;
                }

                if (signup) remember(login);
                setNotice(true);
                setSetup(false);
                reveal(false);

                navigateClientSide('/signin');
            } else if (await signIn(login, password)) {
                location.replace('/');
                return;
            } else
                fail(
                    l(
                        'Incorrect ID or password.',
                        'ID અથવા પાસવર્ડ ખોટો છે.',
                        'आईडी या पासवर्ड गलत है।',
                    ),
                );
        } catch (e) {
            if (e instanceof Error && e.message === '409') {
                location.replace('/signin');
                return;
            }
            fail(
                e instanceof Error && e.message === '400'
                    ? l(
                          'Check your email and mobile number.',
                          'ઈમેલ અને મોબાઇલ નંબર તપાસો.',
                          'ईमेल और मोबाइल नंबर जाँचें।',
                      )
                    : e instanceof Error && e.message === '403'
                      ? signup
                          ? l('Admin setup is pending.', 'એડમિન સેટઅપ બાકી છે.', 'एडमिन सेटअप बाकी है।')
                          : l('Check the setup key.', 'સેટઅપ કી તપાસો.', 'सेटअप कुंजी जाँचें।')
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
            {signup && <div className="login-language">{picker}</div>}
            <section className="auth-card">
                <div className="login-brand">
                    <Brand withTagline />
                </div>
                <h1>{title}</h1>
                {!setup && (
                    <div className="login-roles my-3">
                        <button
                            type="button"
                            disabled={busy}
                            aria-pressed={!otp}
                            onClick={() => setOtp(false)}
                        >
                            {l('Password', 'પાસવર્ડ', 'पासवर्ड')}
                        </button>
                        <button
                            type="button"
                            disabled={busy}
                            aria-pressed={otp}
                            onClick={() => setOtp(true)}
                        >
                            {l('Mobile OTP', 'મોબાઇલ OTP', 'मोबाइल OTP')}
                        </button>
                    </div>
                )}
                {otp && !setup ? (
                    <SmsForm
                        key={String(signup)}
                        signup={signup}
                        busy={busy}
                        setBusy={setBusy}
                        l={l}
                    />
                ) : (
                    <form key={setup ? 'setup' : signup ? 'signup' : 'signin'} onSubmit={submit}>
                        <label>
                            {setup
                                ? l('Admin email or ID', 'એડમિન ઈમેલ અથવા ID', 'एडमिन ईमेल या आईडी')
                                : signup
                                  ? l('Email', 'ઈમેલ', 'ईमेल')
                                  : l(
                                        'Email, ID or mobile number',
                                        'ઈમેલ, ID અથવા મોબાઇલ નંબર',
                                        'ईमेल, आईडी या मोबाइल नंबर',
                                    )}
                            <input
                                name="login"
                                type={signup ? 'email' : 'text'}
                                autoCapitalize="none"
                                spellCheck={false}
                                defaultValue={creating ? '' : (registered ?? '')}
                                className="form-control info-style"
                                autoComplete="username"
                                required
                                pattern={
                                    signup ? String.raw`[^\s@]+@[^\s@]+\.[^\s@]+` : String.raw`\S+`
                                }
                                maxLength={254}
                            />
                        </label>
                        {signup && (
                            <label>
                                {l('Mobile number', 'મોબાઇલ નંબર', 'मोबाइल नंबर')}
                                <input
                                    className="form-control info-style"
                                    type="tel"
                                    name="phone"
                                    autoComplete="tel"
                                    placeholder="9876543210"
                                    pattern="(\+91)?[0-9]{10}"
                                    required
                                    maxLength={13}
                                />
                            </label>
                        )}
                        <label htmlFor="login-password">{l('Password', 'પાસવર્ડ', 'पासवर्ड')}</label>
                        <div className="password-field">
                            <input
                                id="login-password"
                                name="password"
                                className="form-control info-style"
                                type={show ? 'text' : 'password'}
                                autoComplete={creating ? 'new-password' : 'current-password'}
                                required
                                minLength={creating ? 8 : 1}
                                maxLength={128}
                                placeholder={
                                    creating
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
                )}
                {!setup && (
                    <p className="text-center mt-3 mb-0 small">
                        {signup
                            ? l('Already have an account?', 'પહેલેથી ખાતું છે?', 'पहले से खाता है?')
                            : l('New here?', 'નવું ખાતું બનાવવું છે?', 'नया खाता बनाना है?')}{' '}
                        <a className="fw-semibold" href={signup ? '/signin' : '/signup'}>
                            {signup ? signInTitle : signUpTitle}
                        </a>
                    </p>
                )}
            </section>
        </main>
    );
}
