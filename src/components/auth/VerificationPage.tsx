'use client';
import { AuthFooter } from './AuthFooter';
import { useState, useRef, useEffect, type ReactNode } from 'react';
import { ArrowRight, Timer, Shield, MessageCircle, Phone, SquarePen } from 'lucide-react';
import { Brand } from '../layout/Brand';
import { useLanguage } from '../layout/language';
import { OtpField } from './OtpField';

type Challenge = {
    destination: string;
    busy: boolean;
    error: string;
    demoCode?: string;
    edit: () => void;
    submit: (code?: string) => Promise<void>;
    children?: ReactNode;
};

export function VerificationDialog(props: Challenge) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const dialog = ref.current!;
        dialog.showModal();
        return () => dialog.close();
    }, []);
    return (
        <dialog
            ref={ref}
            className="verification-dialog"
            aria-labelledby="verification-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!props.busy) props.edit();
            }}
        >
            <VerificationPage challenge={props} />
        </dialog>
    );
}

export function VerificationPage({ challenge: c }: { challenge?: Challenge } = {}) {
    const lang = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const [code, setCode] = useState('');
    const [seconds, setSeconds] = useState(c ? 30 : 0);
    useEffect(() => {
        if (!seconds) return;
        const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
        return () => clearTimeout(timer);
    }, [seconds]);
    const dest = c?.destination ?? '';
    const email = dest.includes('@');
    const masked = email
        ? dest[0] + '••••' + dest.slice(dest.indexOf('@'))
        : '+91 ' + dest.slice(-10, -5) + ' •••••';
    const edit = l('Edit details', 'વિગતો બદલો', 'विवरण बदलें');
    const unavailable = l('Unavailable', 'ઉપલબ્ધ નથી', 'उपलब्ध नहीं');
    return (
        <main className="auth-wrap local-login verification-page d-grid min-vh-100">
            <section className="auth-card">
                <div className="login-brand">
                    <Brand withTagline />
                </div>
                <h1 id="verification-title">
                    {l('Two-Step Verification', 'બે પગલાંમાં ચકાસણી', 'दो चरणों में सत्यापन')}
                </h1>
                <p className="auth-intro">
                    {c ? (
                        <>
                            {l(
                                'Enter the verification code for',
                                'ચકાસણી કોડ દાખલ કરો',
                                'सत्यापन कोड दर्ज करें',
                            )}{' '}
                            <strong dir="ltr">{masked}</strong>
                        </>
                    ) : (
                        l(
                            'Request a code from sign in or sign up to start verification.',
                            'ચકાસણી માટે સાઇન ઇન અથવા સાઇન અપ પેજ પરથી કોડ મેળવો.',
                            'सत्यापन के लिए साइन इन या साइन अप से कोड प्राप्त करें।',
                        )
                    )}
                </p>
                {c ? (
                    <button
                        className="verify-edit"
                        type="button"
                        disabled={c.busy}
                        onClick={c.edit}
                    >
                        <SquarePen size={14} />
                        {edit}
                    </button>
                ) : (
                    <a className="verify-edit" href="/admin/signup">
                        {l('Sign up', 'સાઇન અપ', 'साइन अप')} →
                    </a>
                )}
                {c?.demoCode && (
                    <div role="status" className="verify-demo">
                        {l(
                            'Local test only. No message sent.',
                            'ફક્ત લોકલ ટેસ્ટ. સંદેશ મોકલ્યો નથી.',
                            'केवल स्थानीय परीक्षण। संदेश नहीं भेजा गया।',
                        )}{' '}
                        OTP <strong>{c.demoCode}</strong>
                    </div>
                )}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (c && !c.busy) void c.submit(code);
                    }}
                >
                    <OtpField
                        className="form-control info-style"
                        aria-label="OTP"
                        autoFocus={!!c}
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        pattern="[0-9]{4,10}"
                        required
                        disabled={!c}
                        readOnly={c?.busy}
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    />
                    <div className="verify-resend">
                        <span>
                            <Timer size={15} />
                            {l('Resend code in', 'ફરી મોકલો', 'फिर भेजें')}{' '}
                            <b>00:{String(seconds).padStart(2, '0')}</b>
                        </span>
                        <button
                            type="button"
                            disabled={!c || c.busy || seconds > 0}
                            onClick={() => {
                                if (!c) return;
                                setCode('');
                                setSeconds(30);
                                void c.submit();
                            }}
                        >
                            {email
                                ? l('Resend email', 'ઈમેલ ફરી મોકલો', 'ईमेल फिर भेजें')
                                : l('Resend SMS', 'SMS ફરી મોકલો', 'SMS फिर भेजें')}
                        </button>
                    </div>
                    {c?.children}
                    {c?.error && (
                        <div role="alert" className="text-danger">
                            {c.error}
                        </div>
                    )}
                    {c ? (
                        <button className="btn auth-submit" disabled={c.busy}>
                            {c.busy
                                ? '…'
                                : l('Verify & Continue', 'ચકાસો અને આગળ વધો', 'सत्यापित करें और आगे बढ़ें')}
                            <ArrowRight size={17} />
                        </button>
                    ) : (
                        <a className="btn auth-submit" href="/admin/signin">
                            {l('Continue to Sign In', 'સાઇન ઇન પર જાઓ', 'साइन इन पर जाएँ')}
                            <ArrowRight size={17} />
                        </a>
                    )}
                </form>
                <div className="verify-options">
                    {l('Alternative options', 'અન્ય વિકલ્પો', 'अन्य विकल्प')}
                </div>
                <div className="verify-channels" title={unavailable}>
                    <button disabled>
                        <MessageCircle size={16} />
                        Via WhatsApp
                    </button>
                    <button disabled>
                        <Phone size={16} />
                        {l('Call me', 'કૉલ કરો', 'कॉल करें')}
                    </button>
                </div>
                <aside>
                    <Shield size={18} />
                    <div>
                        <strong>{l('Security Alert', 'સુરક્ષા સૂચના', 'सुरक्षा चेतावनी')}</strong> ·{' '}
                        {l(
                            'Never share your OTP, PIN or password over a call or message.',
                            'કૉલ કે મેસેજ પર ક્યારેય OTP, PIN કે પાસવર્ડ આપશો નહીં.',
                            'कॉल या संदेश पर कभी भी OTP, PIN या पासवर्ड साझा न करें।',
                        )}
                    </div>
                </aside>
            </section>
            <AuthFooter />
        </main>
    );
}
