'use client';
import { useRef, useState, useEffect } from 'react';
import { VerificationDialog } from './VerificationPage';
import { OtpField } from './OtpField';
import { createPortal } from 'react-dom';
import { ManualCheck } from './ManualCheck';
import { contactMode, type ContactProofs, contactOtp } from '@/lib/localAuth';
import { useLanguage } from '../layout/language';

function useLabel() {
    const lang = useLanguage();
    return (en: string, gu: string, hi: string) => (lang === 'gu' ? gu : lang === 'hi' ? hi : en);
}

type Step = {
    demoCode?: string;
    signup?: boolean;
    destination: string;
    customer: boolean;
    finish: (proof: string | null) => void;
};
export function useContactCheck() {
    const [step, setStep] = useState<Step>();
    const [manual, setManual] = useState<{
        email: string;
        phone?: string;
        customer: boolean;
        setup: boolean;
        finish: (proof: ContactProofs | null) => void;
    }>();
    async function verifySignup(destination: string): Promise<ContactProofs | null> {
        const result = await contactOtp(destination, false, undefined, false, true);
        const token = await new Promise<string | null>((finish) =>
            setStep({
                destination,
                customer: false,
                signup: true,
                finish,
                demoCode: typeof result === 'string' ? undefined : result.demoCode,
            }),
        );
        setStep(undefined);
        if (!token) return null;
        return destination.includes('@')
            ? { emailProof: token, phoneProof: '' }
            : { emailProof: '', phoneProof: token };
    }
    async function verify(email: string, phone?: string, customer = false, setup = false) {
        const mode = await contactMode();
        if (customer ? mode.customerManual : mode.manual) {
            return new Promise<ContactProofs | null>((resolve) =>
                setManual({
                    email: email.trim(),
                    phone: phone?.trim(),
                    customer,
                    setup,
                    finish: (proof) => {
                        setManual(undefined);
                        resolve(proof);
                    },
                }),
            );
        }
        const check = async (destination: string) => {
            if (customer) {
                try {
                    if ((await contactOtp(destination, true, undefined, true)) === 'verified')
                        return 'verified';
                } catch {}
            }
            return new Promise<string | null>((resolve) => {
                setStep({ destination: destination.trim(), customer, finish: resolve });
            });
        };
        const emailProof = customer && !email ? '' : await check(email);
        const phoneProof = emailProof !== null && phone !== undefined ? await check(phone) : '';
        setStep(undefined);
        if (emailProof === null || phoneProof === null) return null;
        return { emailProof, phoneProof };
    }
    return {
        verify,
        verifySignup,
        dialog: manual
            ? createPortal(<ManualCheck {...manual} />, document.body)
            : step
              ? createPortal(<CheckDialog key={step.destination} {...step} />, document.body)
              : null,
    };
}
function CheckDialog({
    destination,
    customer,
    finish,
    signup = false,
    demoCode: initialCode,
}: Step) {
    const [demoCode, setDemoCode] = useState(initialCode);
    const ref = useRef<HTMLDialogElement>(null);
    const l = useLabel();
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(signup);
    const [error, setError] = useState('');
    const [code, setCode] = useState('');
    const email = destination.includes('@');
    useEffect(() => {
        if (signup) return;
        const el = ref.current!;
        el.showModal();
        return () => el.close();
    }, [signup]);
    async function submit(otp?: string) {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
            const result = await contactOtp(destination, customer, otp, false, signup);
            if (result === 'sent' || typeof result === 'object') {
                setDemoCode(typeof result === 'object' ? result.demoCode : undefined);
                setSent(true);
                setCode('');
            } else finish(result);
        } catch (e) {
            const status = e instanceof Error ? e.message : '';
            setError(
                status === '400'
                    ? l(
                          'Enter a valid email or Indian mobile number.',
                          'માન્ય ઈમેલ અથવા ભારતીય મોબાઇલ નંબર લખો.',
                          'मान्य ईमेल या भारतीय मोबाइल नंबर लिखें।',
                      )
                    : status === '401'
                      ? l(
                            'Incorrect or expired OTP.',
                            'OTP ખોટો છે અથવા સમય પૂરો થયો છે.',
                            'OTP गलत है या समय समाप्त हो गया है।',
                        )
                      : status === '429'
                        ? l(
                              'Please wait before retrying.',
                              'થોડી વાર પછી પ્રયત્ન કરો.',
                              'थोड़ी देर बाद प्रयास करें।',
                          )
                        : l(
                              'Verification service unavailable. Contact your administrator.',
                              'ચકાસણી સેવા ઉપલબ્ધ નથી. એડમિનનો સંપર્ક કરો.',
                              'सत्यापन सेवा उपलब्ध नहीं है। एडमिन से संपर्क करें।',
                          ),
            );
        } finally {
            setBusy(false);
        }
    }
    if (signup)
        return (
            <VerificationDialog
                destination={destination}
                busy={busy}
                error={error}
                demoCode={demoCode}
                edit={() => finish(null)}
                submit={submit}
            />
        );
    return (
        <dialog
            ref={ref}
            className="app-dialog user-dialog"
            aria-labelledby="contact-check-title"
            onCancel={(e) => {
                e.preventDefault();
                if (!busy) finish(null);
            }}
        >
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void submit(sent ? code : undefined);
                }}
            >
                <header>
                    <h2 id="contact-check-title">
                        {email
                            ? l('Verify email', 'ઈમેલ ચકાસો', 'ईमेल सत्यापित करें')
                            : l(
                                  'Verify mobile number',
                                  'મોબાઇલ નંબર ચકાસો',
                                  'मोबाइल नंबर सत्यापित करें',
                              )}
                    </h2>
                </header>
                <div className="dialog-body">
                    <p className="text-break">
                        <strong>{destination}</strong>
                    </p>
                    {demoCode && (
                        <div role="status" className="alert alert-info">
                            <strong>
                                {email ? 'Demo Email' : 'Demo SMS'} · OTP {demoCode}
                            </strong>
                            <div>
                                {l(
                                    'Local test only. No message sent. Valid for 5 minutes.',
                                    'ફક્ત લોકલ ટેસ્ટ માટે. કોઈ સંદેશ મોકલ્યો નથી. કોડ ૫ મિનિટ માટે માન્ય છે.',
                                    'केवल लोकल टेस्ट के लिए। कोई संदेश नहीं भेजा गया। कोड 5 मिनट के लिए मान्य है।',
                                )}
                            </div>
                        </div>
                    )}
                    {sent ? (
                        <label className="w-100">
                            {l('Enter OTP', 'OTP દાખલ કરો', 'OTP दर्ज करें')}
                            <OtpField
                                autoFocus
                                className="form-control info-style"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                pattern="[0-9]{4,10}"
                                maxLength={10}
                                required
                                value={code}
                                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                            />
                        </label>
                    ) : (
                        <p>
                            {l(
                                'Confirm access to this contact to continue.',
                                'આગળ વધવા માટે આ સંપર્કની ચકાસણી કરો.',
                                'आगे बढ़ने के लिए इस संपर्क को सत्यापित करें।',
                            )}
                        </p>
                    )}
                    {sent && (
                        <button
                            type="button"
                            className="btn secondary mt-2"
                            disabled={busy}
                            onClick={() => submit()}
                        >
                            {l('Resend OTP', 'ફરી OTP મોકલો', 'OTP फिर भेजें')}
                        </button>
                    )}
                    {error && (
                        <p role="alert" className="text-danger mt-2">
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
                        {l('Cancel', 'રદ કરો', 'रद्द करें')}
                    </button>
                    <button className="btn" disabled={busy}>
                        {busy
                            ? '…'
                            : sent
                              ? l('Verify OTP', 'OTP ચકાસો', 'OTP जाँचें')
                              : l('Send OTP', 'OTP મોકલો', 'OTP भेजें')}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
