'use client';
import { emailPattern, mobilePattern } from '@/lib/contactFormat';
import { useState, useEffect, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { contactMode, recoverPassword } from '@/lib/localAuth';
import { Brand } from '../layout/Brand';
import { useLanguage } from '../layout/language';

export function ForgotPasswordPage() {
    const language = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        language === 'gu' ? gu : language === 'hi' ? hi : en;
    const [mobile, setMobile] = useState(false);
    const [available, setAvailable] = useState<boolean>();
    useEffect(() => {
        contactMode()
            .then((mode) => setAvailable(mode.reset))
            .catch(() => setAvailable(false));
    }, []);
    const [destination, setDestination] = useState('');
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);
    const [show, setShow] = useState(false);
    const [error, fail] = useState('');
    function change(channel: boolean) {
        setMobile(channel);
        setDestination('');
        setShow(false);
        fail('');
    }
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const password = String(data.get('password'));
        if (destination && password !== data.get('confirm')) {
            fail(l('Passwords do not match.', 'પાસવર્ડ સરખા નથી.', 'पासवर्ड मेल नहीं खाते।'));
            return;
        }
        const target = destination || String(data.get('destination')).trim();
        setBusy(true);
        fail('');
        try {
            const result = await recoverPassword(
                target,
                destination ? { code: String(data.get('code')), password } : undefined,
            );
            if (result === 'sent') setDestination(target);
            else setDone(true);
        } catch (e) {
            const status = e instanceof Error ? e.message : '';
            fail(
                status === '429'
                    ? l(
                          'Please wait before trying again.',
                          'થોડી વાર પછી ફરી પ્રયત્ન કરો.',
                          'थोड़ी देर बाद फिर कोशिश करें।',
                      )
                    : status === '401'
                      ? l(
                            'Invalid or expired OTP.',
                            'OTP ખોટો છે અથવા સમય પૂરો થયો છે.',
                            'OTP गलत है या समय समाप्त हो गया है।',
                        )
                      : status === '400'
                        ? l('Check the entered details.', 'વિગતો તપાસો.', 'जानकारी जाँचें।')
                        : l(
                              'OTP service unavailable. Try again later.',
                              'OTP સેવા ઉપલબ્ધ નથી. પછી ફરી પ્રયત્ન કરો.',
                              'OTP सेवा उपलब्ध नहीं है। बाद में कोशिश करें।',
                          ),
            );
        } finally {
            setBusy(false);
        }
    }
    return (
        <main className="auth-wrap local-login d-grid min-vh-100">
            <section className="auth-card">
                <div className="login-brand">
                    <Brand withTagline />
                </div>
                <h1>
                    {done
                        ? l('Password updated', 'પાસવર્ડ બદલાયો', 'पासवर्ड बदल गया')
                        : l('Forgot password?', 'પાસવર્ડ ભૂલી ગયા?', 'पासवर्ड भूल गए?')}
                </h1>
                {available === undefined ? (
                    <p role="status">…</p>
                ) : !available ? (
                    <p>
                        {l(
                            'Contact your admin to verify your email and mobile number and reset your password.',
                            'પાસવર્ડ બદલવા માટે એડમિનનો સંપર્ક કરો. તેઓ તમારું ઈમેલ અને મોબાઇલ નંબર ચકાસશે.',
                            'पासवर्ड बदलने के लिए एडमिन से संपर्क करें। वे आपका ईमेल और मोबाइल नंबर जाँचेंगे।',
                        )}
                    </p>
                ) : done ? (
                    <p role="status">
                        {l(
                            'Sign in with your new password.',
                            'નવા પાસવર્ડથી સાઇન ઇન કરો.',
                            'नए पासवर्ड से साइन इन करें।',
                        )}
                    </p>
                ) : (
                    <>
                        <div className="login-roles my-3">
                            <button
                                disabled={busy}
                                aria-pressed={!mobile}
                                onClick={() => change(false)}
                            >
                                {l('Email OTP', 'ઈમેલ OTP', 'ईमेल OTP')}
                            </button>
                            <button
                                disabled={busy}
                                aria-pressed={mobile}
                                onClick={() => change(true)}
                            >
                                {l('Mobile OTP', 'મોબાઇલ OTP', 'मोबाइल OTP')}
                            </button>
                        </div>
                        <form key={String(mobile)} onSubmit={submit}>
                            {!destination ? (
                                <label key="contact">
                                    {mobile
                                        ? l(
                                              'Verified mobile number (+91)',
                                              'ચકાસેલો મોબાઇલ નંબર (+91)',
                                              'सत्यापित मोबाइल नंबर (+91)',
                                          )
                                        : l('Registered email', 'નોંધાયેલ ઈમેલ', 'पंजीकृत ईमेल')}
                                    <input
                                        className="form-control info-style"
                                        name="destination"
                                        type={mobile ? 'tel' : 'email'}
                                        required
                                        autoComplete={mobile ? 'tel' : 'email'}
                                        maxLength={mobile ? undefined : 254}
                                        pattern={
                                            mobile ? mobilePattern.source : emailPattern.source
                                        }
                                    />
                                </label>
                            ) : (
                                <>
                                    <p className="small mb-0 text-break" role="status">
                                        {l(
                                            'If this contact is eligible, an OTP will arrive at',
                                            'જો વિગતો માન્ય હશે તો અહીં OTP આવશે',
                                            'यदि जानकारी मान्य है तो यहाँ OTP आएगा',
                                        )}{' '}
                                        <strong>{destination}</strong>
                                    </p>
                                    <label>
                                        OTP
                                        <input
                                            className="form-control info-style"
                                            required
                                            autoFocus
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            pattern="[0-9]{4,10}"
                                            maxLength={10}
                                            name="code"
                                        />
                                    </label>
                                    {['password', 'confirm'].map((field) => (
                                        <div key={field}>
                                            <label htmlFor={field}>
                                                {field === 'password'
                                                    ? l(
                                                          'New password (8+ characters)',
                                                          'નવો પાસવર્ડ (ઓછામાં ઓછા 8 અક્ષર)',
                                                          'नया पासवर्ड (कम से कम 8 अक्षर)',
                                                      )
                                                    : l(
                                                          'Confirm password',
                                                          'પાસવર્ડ ફરી લખો',
                                                          'पासवर्ड दोहराएँ',
                                                      )}
                                            </label>
                                            <div className="password-field">
                                                <input
                                                    className="form-control info-style"
                                                    name={field}
                                                    id={field}
                                                    type={show ? 'text' : 'password'}
                                                    required
                                                    minLength={8}
                                                    maxLength={128}
                                                    autoComplete="new-password"
                                                />
                                                {field === 'password' && (
                                                    <button
                                                        type="button"
                                                        aria-label={l(
                                                            'Show passwords',
                                                            'પાસવર્ડ બતાવો',
                                                            'पासवर्ड दिखाएँ',
                                                        )}
                                                        aria-pressed={show}
                                                        onClick={() => setShow(!show)}
                                                    >
                                                        {show ? (
                                                            <EyeOff size={18} />
                                                        ) : (
                                                            <Eye size={18} />
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </>
                            )}
                            {error && (
                                <div role="alert" className="text-danger">
                                    {error}
                                </div>
                            )}
                            <button disabled={busy} className="btn auth-submit">
                                {busy
                                    ? '…'
                                    : destination
                                      ? l(
                                            'Verify OTP and reset password',
                                            'OTP ચકાસી પાસવર્ડ બદલો',
                                            'OTP जाँचें और पासवर्ड बदलें',
                                        )
                                      : l('Send OTP', 'OTP મોકલો', 'OTP भेजें')}
                            </button>
                            {destination && (
                                <button
                                    className="btn btn-link"
                                    type="button"
                                    disabled={busy}
                                    onClick={() => change(mobile)}
                                >
                                    {l(
                                        'Change details or resend OTP',
                                        'વિગતો બદલો અથવા OTP ફરી મોકલો',
                                        'जानकारी बदलें या OTP फिर भेजें',
                                    )}
                                </button>
                            )}
                        </form>
                    </>
                )}
                <p className="text-center mt-3 mb-0 small">
                    <a href="/signin">
                        {l('Back to sign in', 'સાઇન ઇન પર પાછા જાઓ', 'साइन इन पर वापस जाएँ')}
                    </a>
                </p>
            </section>
        </main>
    );
}
