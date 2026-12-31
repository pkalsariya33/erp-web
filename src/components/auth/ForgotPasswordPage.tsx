'use client';
import { AuthFooter } from './AuthFooter';
import {
    Eye,
    EyeOff,
    AtSign,
    ArrowLeft,
    ArrowRight,
    Headset,
    Mail,
    MessageSquare,
} from 'lucide-react';
import { OtpField } from './OtpField';

import { emailPattern, mobilePattern } from '@/lib/contactFormat';
import { useState, useEffect, type FormEvent } from 'react';

import { contactMode, recoverPassword } from '@/lib/localAuth';
import { Brand } from '../layout/Brand';
import { useLanguage } from '../layout/language';

export function ForgotPasswordPage() {
    const language = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        language === 'gu' ? gu : language === 'hi' ? hi : en;
    const [contact, setContact] = useState('');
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
        if (!available || busy) return;
        const data = new FormData(event.currentTarget);
        const password = String(data.get('password'));
        if (destination && password !== data.get('confirm')) {
            fail(l('Passwords do not match.', 'પાસવર્ડ સરખા નથી.', 'पासवर्ड मेल नहीं खाते।'));
            return;
        }
        const target = destination || (mobile ? contact.replace(/[\s-]/g, '') : contact.trim());
        if (!destination && !(mobile ? mobilePattern : emailPattern).test(target)) {
            fail(
                mobile
                    ? l(
                          'Enter a valid Indian mobile number.',
                          'સાચો ભારતીય મોબાઇલ નંબર દાખલ કરો.',
                          'सही भारतीय मोबाइल नंबर दर्ज करें।',
                      )
                    : l('Enter a valid email.', 'સાચું ઈમેલ દાખલ કરો.', 'सही ईमेल दर्ज करें।'),
            );
            return;
        }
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
            <div className="auth-recovery">
                <section className="auth-card">
                    <div className="login-brand">
                        <Brand withTagline />
                    </div>
                    <h1>
                        {done
                            ? l('Password updated', 'પાસવર્ડ બદલાયો', 'पासवर्ड बदल गया')
                            : l('Reset your password', 'પાસવર્ડ ભૂલી ગયા?', 'पासवर्ड भूल गए?')}
                    </h1>
                    {done ? (
                        <p role="status">
                            {l(
                                'Sign in with your new password.',
                                'નવા પાસવર્ડથી સાઇન ઇન કરો.',
                                'नए पासवर्ड से साइन इन करें।',
                            )}
                        </p>
                    ) : (
                        <>
                            {!destination && (
                                <p className="auth-intro">
                                    {l(
                                        'Enter your registered email or verified phone number to receive a password reset code.',
                                        'પાસવર્ડ બદલવાનો કોડ મેળવવા નોંધાયેલ ઈમેલ અથવા ચકાસેલો ફોન નંબર દાખલ કરો.',
                                        'पासवर्ड बदलने का कोड पाने के लिए पंजीकृत ईमेल या सत्यापित फ़ोन नंबर दर्ज करें।',
                                    )}
                                </p>
                            )}
                            <form onSubmit={submit}>
                                {!destination ? (
                                    <>
                                        <label>
                                            {l(
                                                'Registered Email or Phone Number',
                                                'નોંધાયેલ ઈમેલ અથવા ફોન નંબર',
                                                'पंजीकृत ईमेल या फ़ोन नंबर',
                                            )}
                                            <span className="auth-input">
                                                <AtSign size={17} />
                                                <input
                                                    placeholder="name@company.com or +91 98765 43210"
                                                    className="form-control info-style"
                                                    name="destination"
                                                    type="text"
                                                    inputMode={mobile ? 'tel' : 'email'}
                                                    autoComplete="username"
                                                    required
                                                    maxLength={254}
                                                    value={contact}
                                                    disabled={busy}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        setContact(value);
                                                        if (value.trim())
                                                            setMobile(/^[+0-9\s-]+$/.test(value));
                                                        fail('');
                                                    }}
                                                    pattern={
                                                        mobile ? undefined : emailPattern.source
                                                    }
                                                />
                                            </span>
                                        </label>
                                        <fieldset className="recovery-methods" disabled={busy}>
                                            <legend>
                                                {l(
                                                    'Select delivery method',
                                                    'કોડ મેળવવાની રીત પસંદ કરો',
                                                    'कोड प्राप्त करने का तरीका चुनें',
                                                )}
                                            </legend>
                                            {[false, true].map((sms) => (
                                                <label key={String(sms)}>
                                                    <input
                                                        type="radio"
                                                        name="delivery"
                                                        value={sms ? 'sms' : 'email'}
                                                        checked={mobile === sms}
                                                        onChange={() => change(sms)}
                                                    />
                                                    <span>
                                                        {sms
                                                            ? l(
                                                                  'Mobile SMS',
                                                                  'મોબાઇલ SMS',
                                                                  'मोबाइल SMS',
                                                              )
                                                            : l(
                                                                  'Official Work Email',
                                                                  'ઓફિસ ઈમેલ',
                                                                  'कार्य ईमेल',
                                                              )}
                                                        <small>
                                                            {sms
                                                                ? l(
                                                                      'OTP by text',
                                                                      'SMS દ્વારા OTP',
                                                                      'SMS से OTP',
                                                                  )
                                                                : l(
                                                                      'OTP by email',
                                                                      'ઈમેલ દ્વારા OTP',
                                                                      'ईमेल से OTP',
                                                                  )}
                                                        </small>
                                                    </span>
                                                    {sms ? (
                                                        <MessageSquare size={16} />
                                                    ) : (
                                                        <Mail size={16} />
                                                    )}
                                                </label>
                                            ))}
                                        </fieldset>
                                    </>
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
                                            <OtpField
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
                                <button disabled={busy || !available} className="btn auth-submit">
                                    {busy
                                        ? '…'
                                        : destination
                                          ? l(
                                                'Verify OTP and reset password',
                                                'OTP ચકાસી પાસવર્ડ બદલો',
                                                'OTP जाँचें और पासवर्ड बदलें',
                                            )
                                          : l(
                                                'Send Recovery Code',
                                                'રિકવરી કોડ મોકલો',
                                                'रिकवरी कोड भेजें',
                                            )}{' '}
                                    {!busy && <ArrowRight size={17} />}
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
                            {!destination && (
                                <aside className="recovery-help" role="status">
                                    <Headset size={20} />
                                    <div>
                                        <strong>
                                            {available === false
                                                ? l(
                                                      'OTP recovery is unavailable',
                                                      'OTP સેવા ઉપલબ્ધ નથી',
                                                      'OTP सेवा उपलब्ध नहीं है',
                                                  )
                                                : l(
                                                      'Unable to access your account?',
                                                      'ખાતું ખોલવામાં મુશ્કેલી છે?',
                                                      'खाता खोलने में समस्या है?',
                                                  )}
                                        </strong>
                                        <p>
                                            {l(
                                                'Contact your account administrator to verify your details and reset your password.',
                                                'વિગતો ચકાસી પાસવર્ડ બદલવા તમારા એડમિનનો સંપર્ક કરો.',
                                                'विवरण सत्यापित करने और पासवर्ड बदलने के लिए अपने एडमिन से संपर्क करें।',
                                            )}
                                        </p>
                                    </div>
                                </aside>
                            )}
                        </>
                    )}
                    <p className="recovery-back">
                        <a href="/admin/signin">
                            <ArrowLeft size={15} />
                            {l(
                                'Return to Secure Sign In',
                                'સાઇન ઇન પર પાછા જાઓ',
                                'साइन इन पर वापस जाएँ',
                            )}
                        </a>
                    </p>
                </section>
            </div>
            <AuthFooter />
        </main>
    );
}
