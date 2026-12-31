'use client';
import { AuthFooter } from './AuthFooter';
import { emailPattern, mobilePattern, validEmail, validLogin } from '@/lib/contactFormat';
import { SignupFields } from './SignupFields';
import { useContactCheck } from './ContactCheck';
import { useEffect, useState, type ReactNode } from 'react';
import { SmsForm } from './SmsForm';
import {
    BriefcaseBusiness,
    MessageCircle,
    Zap,
    BadgeCheck,
    KeyRound,
    ShieldCheck,
    Eye,
    EyeOff,
    ArrowRight,
    Mail,
    Phone,
    LockKeyhole,
    MessageSquare,
} from 'lucide-react';
import {
    contactMode,
    hasAdmin,
    registeredLogin,
    setupAdmin,
    signIn,
    signUp,
} from '@/lib/localAuth';
import { useLanguage } from '../layout/language';
import { Brand } from '../layout/Brand';
import { navigateClientSide } from '@/lib/utils/navigation';

export function LoginPage({ picker, signup }: { picker: ReactNode; signup: boolean }) {
    const [registered, remember] = useState<string | null>();
    const language = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        language === 'gu' ? gu : language === 'hi' ? hi : en;
    const [setup, setSetup] = useState(false);
    const [smsAvailable, setSmsAvailable] = useState(false);
    const [passwordLength, setPasswordLength] = useState(0);
    const [admin, setAdmin] = useState(false);
    const [otp, setOtp] = useState(false);
    const [show, reveal] = useState(false);
    const [error, fail] = useState('');
    const [notice, setNotice] = useState(false);
    const [busy, setBusy] = useState(false);
    const { verify, verifySignup, dialog } = useContactCheck();
    const unavailable = l('Unavailable', 'ઉપલબ્ધ નથી', 'उपलब्ध नहीं');
    const creating = setup || signup;
    const signInTitle = l('Sign In', 'સાઇન ઇન', 'साइन इन');
    const signUpTitle = l('Sign Up', 'સાઇન અપ', 'साइन अप');
    const title = setup
        ? l('Set up admin', 'એડમિન બનાવો', 'एडमिन बनाएँ')
        : signup
          ? l('Create your VeparSutra account', 'વેપારસૂત્ર ખાતું બનાવો', 'VeparSutra खाता बनाएँ')
          : signInTitle;
    const storageError = l(
        'Check the server connection and try again.',
        'સર્વર કનેક્શન તપાસીને ફરી પ્રયાસ કરો.',
        'सर्वर कनेक्शन जाँचकर फिर कोशिश करें।',
    );

    useEffect(() => {
        let active = true;
        function refresh() {
            Promise.all([hasAdmin(), registeredLogin(), contactMode()])
                .then(([configured, login, mode]) => {
                    if (!active) return;
                    setSetup(
                        !configured &&
                            location.pathname === '/admin/login' &&
                            new URLSearchParams(location.search).get('setup') === 'admin',
                    );
                    setSmsAvailable(mode.sms);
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
        const phone = String(data.get('phone') ?? '').trim();
        if (creating ? !validEmail(login) : !validLogin(login)) {
            fail(
                creating
                    ? l(
                          'Enter a valid email address.',
                          'સાચું ઈમેલ સરનામું દાખલ કરો.',
                          'सही ईमेल पता दर्ज करें।',
                      )
                    : l(
                          'Enter a valid email, mobile number or account ID.',
                          'સાચું ઈમેલ, મોબાઇલ નંબર અથવા ખાતાનું ID દાખલ કરો.',
                          'सही ईमेल, मोबाइल नंबर या खाता आईडी दर्ज करें।',
                      ),
            );
            return;
        }
        if (creating && !mobilePattern.test(phone)) {
            fail(
                l(
                    'Enter a valid Indian mobile number.',
                    'સાચો ભારતીય મોબાઇલ નંબર દાખલ કરો.',
                    'सही भारतीय मोबाइल नंबर दर्ज करें।',
                ),
            );
            return;
        }
        if (setup && password !== data.get('confirm')) {
            fail(l('Passwords do not match.', 'પાસવર્ડ સરખા નથી.', 'पासवर्ड मेल नहीं खाते।'));
            return;
        }
        setBusy(true);
        try {
            if (creating) {
                const proofs = signup
                    ? await verifySignup(data.get('otpChannel') === 'email' ? login : phone)
                    : await verify(login, phone, false, setup);
                if (!proofs) return;
                let ok: boolean;
                if (signup) {
                    ok = await signUp(
                        String(data.get('name')),
                        login,
                        phone,
                        password,
                        language,
                        proofs,
                        String(data.get('industry') ?? ''),
                    );
                } else {
                    ok = await setupAdmin(
                        login,
                        password,
                        String(data.get('code')).trim(),
                        data.has('import'),
                        phone,
                        proofs,
                    );
                }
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

                if (signup) {
                    location.replace('/admin');
                    return;
                }
                setNotice(true);
                setSetup(false);
                reveal(false);

                navigateClientSide('/admin/signin');
            } else if (await signIn(login, password, data.has('rememberLogin'))) {
                location.replace('/admin');
                return;
            } else
                fail(
                    l(
                        'Check your email, mobile number or ID and your password.',
                        'ઈમેલ, મોબાઇલ નંબર કે ID અને પાસવર્ડ તપાસો.',
                        'ईमेल, मोबाइल नंबर या आईडी और पासवर्ड जाँचें।',
                    ),
                );
        } catch (e) {
            if (signup && e instanceof Error && e.message === '503') {
                fail(
                    l(
                        'OTP delivery is unavailable. Try another channel or contact support.',
                        'OTP મોકલી શકાતો નથી. બીજો વિકલ્પ પસંદ કરો અથવા સપોર્ટનો સંપર્ક કરો.',
                        'OTP नहीं भेज सके। दूसरा विकल्प चुनें या सहायता लें।',
                    ),
                );
                return;
            }
            if (e instanceof Error && e.message === '401') {
                fail(
                    l(
                        'Request a new OTP and try again.',
                        'નવો OTP મેળવીને ફરી પ્રયાસ કરો.',
                        'नया OTP लेकर फिर कोशिश करें।',
                    ),
                );
                return;
            }
            if (e instanceof Error && e.message === '409') {
                location.replace('/admin/signin');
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
        <main
            data-signup={signup}
            data-signin={!creating}
            className="auth-wrap local-login d-grid min-vh-100"
        >
            {dialog}
            <section className="auth-card">
                <div className="login-brand">
                    <Brand withTagline />
                </div>
                <h1>
                    {creating
                        ? title
                        : l(
                              'Sign In to VeparSutra',
                              'વેપારસૂત્રમાં સાઇન ઇન કરો',
                              'VeparSutra में साइन इन करें',
                          )}
                </h1>
                {!creating && (
                    <p className="auth-intro">
                        {l(
                            'Enter your credentials to access your financial dashboard.',
                            'ડેશબોર્ડ ખોલવા માટે તમારી વિગતો દાખલ કરો.',
                            'डैशबोर्ड खोलने के लिए अपना विवरण दर्ज करें।',
                        )}
                    </p>
                )}
                {!creating && (
                    <div className="login-roles account-tabs">
                        <button
                            type="button"
                            aria-pressed={!admin}
                            disabled={busy}
                            onClick={() => setAdmin(false)}
                        >
                            {l('User', 'યુઝર', 'यूज़र')}
                        </button>
                        <button
                            type="button"
                            aria-pressed={admin}
                            disabled={busy}
                            onClick={() => {
                                setAdmin(true);
                                setOtp(false);
                            }}
                        >
                            {l('Admin', 'એડમિન', 'एडमिन')}
                        </button>
                        <button type="button" disabled title={unavailable}>
                            {l('Vendor', 'વેન્ડર', 'वेंडर')}
                        </button>
                    </div>
                )}
                {!creating && (
                    <div className="login-roles my-3">
                        <button
                            type="button"
                            disabled={busy}
                            aria-pressed={!otp}
                            onClick={() => setOtp(false)}
                        >
                            <LockKeyhole size={15} />
                            {l('Password Login', 'પાસવર્ડ', 'पासवर्ड')}
                        </button>
                        <button
                            type="button"
                            disabled={busy || admin || !smsAvailable}
                            title={admin || !smsAvailable ? unavailable : undefined}
                            aria-pressed={otp}
                            onClick={() => setOtp(true)}
                        >
                            <MessageSquare size={15} />
                            {l('Login with OTP', 'મોબાઇલ OTP', 'मोबाइल OTP')}
                            <small className="fast-tag">{l('Fast', 'ઝડપી', 'तेज़')}</small>
                        </button>
                    </div>
                )}
                {signup && (
                    <>
                        <p className="auth-intro">
                            {l(
                                'Enter your business details and verify your email or mobile number with an OTP.',
                                'વ્યવસાયની વિગતો ભરો અને OTP વડે ઈમેલ અથવા મોબાઇલ ચકાસો.',
                                'व्यवसाय की जानकारी भरें और OTP से ईमेल या मोबाइल सत्यापित करें।',
                            )}
                        </p>
                        <div className="signup-caption">
                            {l('Account role', 'ખાતાનો પ્રકાર', 'खाते का प्रकार')}
                        </div>
                        <div className="login-roles account-tabs">
                            <button type="button" aria-pressed="true" disabled>
                                {l('User', 'યુઝર', 'यूज़र')}
                            </button>
                            <button disabled type="button" title={unavailable}>
                                {l('Admin', 'એડમિન', 'एडमिन')}
                            </button>
                            <button disabled type="button" title={unavailable}>
                                {l('Vendor', 'વેન્ડર', 'वेंडर')}
                            </button>
                        </div>
                        <div className="signin-providers" title={unavailable}>
                            <button type="button" disabled>
                                <b aria-hidden="true">G</b> Google Workspace
                            </button>
                            <button type="button" disabled>
                                <MessageCircle size={16} color="#05a968" /> WhatsApp Business
                            </button>
                        </div>
                        <div className="signin-divider">
                            {l('Register with work details', 'વ્યવસાયની વિગતો', 'व्यवसाय का विवरण')}
                        </div>
                    </>
                )}
                {otp && !setup && !signup ? (
                    <SmsForm
                        key={String(signup)}
                        signup={signup}
                        busy={busy}
                        setBusy={setBusy}
                        l={l}
                    />
                ) : (
                    <form key={setup ? 'setup' : signup ? 'signup' : 'signin'} onSubmit={submit}>
                        {signup && (
                            <div className="signup-pair">
                                <SignupFields />
                                <label>
                                    {l('Industry Vertical', 'વ્યવસાયનો પ્રકાર', 'व्यवसाय का प्रकार')}
                                    <span className="auth-input">
                                        <BriefcaseBusiness size={15} />
                                        <select
                                            className="form-select"
                                            name="industry"
                                            defaultValue=""
                                        >
                                            <option value="">
                                                {l(
                                                    'Select Business Category',
                                                    'પ્રકાર પસંદ કરો',
                                                    'प्रकार चुनें',
                                                )}
                                            </option>
                                            {[
                                                ['Retail', 'છૂટક વેપાર', 'खुदरा'],
                                                ['Wholesale', 'જથ્થાબંધ વેપાર', 'थोक'],
                                                ['Manufacturing', 'ઉત્પાદન', 'विनिर्माण'],
                                                ['Services', 'સેવાઓ', 'सेवाएँ'],
                                                ['Construction', 'બાંધકામ', 'निर्माण'],
                                                ['Agriculture', 'ખેતી', 'कृषि'],
                                                ['Other', 'અન્ય', 'अन्य'],
                                            ].map(([en, gu, hi]) => (
                                                <option key={en} value={en}>
                                                    {l(en, gu, hi)}
                                                </option>
                                            ))}
                                        </select>
                                    </span>
                                </label>
                            </div>
                        )}{' '}
                        {creating && (
                            <label>
                                <span>
                                    {l(
                                        'Business Phone Number',
                                        'બિઝનેસ ફોન નંબર',
                                        'व्यावसायिक फ़ोन नंबर',
                                    )}{' '}
                                    {signup && (
                                        <small>{l('For OTP', 'OTP માટે', 'OTP के लिए')}</small>
                                    )}
                                </span>
                                <span className="auth-input signup-phone">
                                    {signup ? <b>IN +91</b> : <Phone size={16} />}
                                    <input
                                        className="form-control info-style"
                                        type="tel"
                                        name="phone"
                                        autoComplete="tel"
                                        placeholder="9876543210"
                                        pattern={mobilePattern.source}
                                        required
                                    />
                                </span>
                            </label>
                        )}
                        <label>
                            {creating
                                ? l(signup ? 'Official Work Email' : 'Email', 'ઈમેલ', 'ईमेल')
                                : l(
                                      admin
                                          ? 'Admin email or account ID'
                                          : 'Account ID, work email or registered mobile',
                                      'ઈમેલ, ID અથવા મોબાઇલ નંબર',
                                      'ईमेल, आईडी या मोबाइल नंबर',
                                  )}
                            <span className="auth-input">
                                {creating ? <Mail size={16} /> : <BadgeCheck size={16} />}
                                <input
                                    name="login"
                                    placeholder="name@company.com"
                                    type={creating ? 'email' : 'text'}
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    key={String(admin)}
                                    defaultValue={creating || admin ? '' : (registered ?? '')}
                                    className="form-control info-style"
                                    autoComplete="username"
                                    required
                                    pattern={creating ? emailPattern.source : String.raw`\S+`}
                                    maxLength={254}
                                />{' '}
                            </span>
                        </label>
                        <div className="auth-row">
                            {' '}
                            {signup && (
                                <small>
                                    {l('Min. 8 characters', 'ઓછામાં ઓછા ૮ અક્ષર', 'कम से कम ८ अक्षर')}
                                </small>
                            )}
                            <label htmlFor="login-password">
                                {l(
                                    signup
                                        ? 'Create Master Password'
                                        : creating
                                          ? 'Password'
                                          : 'Account Password',
                                    'પાસવર્ડ',
                                    'पासवर्ड',
                                )}
                            </label>
                            {!creating && (
                                <div className="d-flex justify-content-end">
                                    <a className="small text-end" href="/admin/forgot-password">
                                        {l('Forgot password?', 'પાસવર્ડ ભૂલી ગયા?', 'पासवर्ड भूल गए?')}
                                    </a>
                                </div>
                            )}
                        </div>
                        <div className="password-field auth-input">
                            <KeyRound size={16} />
                            <input
                                id="login-password"
                                onChange={
                                    signup
                                        ? (e) => setPasswordLength(e.target.value.length)
                                        : undefined
                                }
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
                                        : '••••••••'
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
                        {signup && (
                            <>
                                <div className="signup-meter" aria-hidden="true">
                                    {[2, 4, 6, 8].map((n) => (
                                        <span key={n} data-active={passwordLength >= n} />
                                    ))}
                                </div>
                                <details className="signup-preferences">
                                    <summary>
                                        {l(
                                            'Language & OTP delivery',
                                            'ભાષા અને OTP માધ્યમ',
                                            'भाषा और OTP माध्यम',
                                        )}
                                    </summary>
                                    <div className="auth-options">
                                        <div>
                                            <label htmlFor="language-picker">
                                                {l('Language', 'ભાષા', 'भाषा')}
                                            </label>
                                            <div className="d-flex mb-3">{picker}</div>
                                        </div>
                                        <label>
                                            {l('Send OTP to', 'OTP મોકલો', 'OTP भेजें')}
                                            <select
                                                className="form-select info-style"
                                                name="otpChannel"
                                                defaultValue="sms"
                                            >
                                                <option value="sms">
                                                    {l(
                                                        'Mobile (SMS)',
                                                        'મોબાઇલ (SMS)',
                                                        'मोबाइल (SMS)',
                                                    )}
                                                </option>
                                                <option value="email">
                                                    {l('Email', 'ઈમેલ', 'ईमेल')}
                                                </option>
                                            </select>
                                        </label>
                                    </div>
                                </details>
                                <label className="signup-confirm">
                                    <input type="checkbox" required />
                                    {l(
                                        'I confirm that my email and phone number are correct.',
                                        'મારું ઈમેલ અને ફોન નંબર સાચાં છે.',
                                        'मेरा ईमेल और फ़ोन नंबर सही हैं।',
                                    )}
                                </label>
                            </>
                        )}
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
                        {!creating && (
                            <div className="signin-settings">
                                <label key={String(admin)}>
                                    <input
                                        type="checkbox"
                                        name="rememberLogin"
                                        defaultChecked={!admin}
                                    />
                                    {l(
                                        'Remember ID for 30 days',
                                        '૩૦ દિવસ ID યાદ રાખો',
                                        '३० दिन ID याद रखें',
                                    )}
                                </label>
                                <span>
                                    <ShieldCheck size={12} />
                                    {l('Secure Session', 'સુરક્ષિત સેશન', 'सुरक्षित सत्र')}
                                </span>
                            </div>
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
                            {busy
                                ? '…'
                                : signup
                                  ? l('Create Account', 'ખાતું બનાવો', 'खाता बनाएँ')
                                  : setup
                                    ? title
                                    : l('Sign In to Dashboard', 'સાઇન ઇન કરો', 'साइन इन करें')}
                            <ArrowRight size={17} />
                        </button>
                        {signup && (
                            <div className="signup-note">
                                <Zap size={14} />
                                {l(
                                    'Verify your OTP to finish setup',
                                    'ખાતું બનાવવા OTP ચકાસો',
                                    'खाता बनाने के लिए OTP सत्यापित करें',
                                )}
                            </div>
                        )}
                    </form>
                )}
                {!creating && (
                    <>
                        <div className="signin-divider">{l('Or continue with', 'અથવા', 'या')}</div>
                        <div className="signin-providers" title={unavailable}>
                            <button disabled type="button">
                                <b aria-hidden="true">G</b>Google
                            </button>
                            <button disabled type="button">
                                <i aria-hidden="true" />
                                Microsoft
                            </button>
                        </div>
                    </>
                )}
                {!setup && (
                    <p className="text-center mt-3 mb-0 small">
                        {signup
                            ? l('Already have an account?', 'પહેલેથી ખાતું છે?', 'पहले से खाता है?')
                            : l(
                                  "Don't have an account?",
                                  'નવું ખાતું બનાવવું છે?',
                                  'नया खाता बनाना है?',
                              )}{' '}
                        <a
                            className="fw-semibold"
                            href={signup ? '/admin/signin' : '/admin/signup'}
                        >
                            {signup ? signInTitle : signUpTitle + ' →'}
                        </a>
                    </p>
                )}
            </section>
            <AuthFooter />
        </main>
    );
}
