import { emailPattern, mobilePattern } from '@/lib/contactFormat';
import { VerificationDialog } from './VerificationPage';
import { createPortal } from 'react-dom';
import { SignupFields } from './SignupFields';
import { useContactCheck } from './ContactCheck';
import { useState, type FormEvent } from 'react';
import { smsAuth } from '@/lib/localAuth';

export function SmsForm({
    signup,
    l,
    busy,
    setBusy,
}: {
    signup: boolean;
    l: (en: string, gu: string, hi: string) => string;
    busy: boolean;
    setBusy: (value: boolean) => void;
}) {
    const { verifySignup, dialog } = useContactCheck();
    const [pendingPhone, setPendingPhone] = useState('');
    const link = !!pendingPhone;
    const [pending, setPending] = useState<FormData>();
    const sent = !!pending;
    const [optionalPassword, setOptionalPassword] = useState('');
    const [error, fail] = useState('');
    const action = signup ? 'otpSignup' : link ? 'linkPhone' : 'otpSignin';
    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        return send(new FormData(event.currentTarget));
    };
    const send = async (data: FormData, code?: string) => {
        setBusy(true);
        fail('');
        try {
            const proofs = signup ? await verifySignup(String(data.get('phone'))) : undefined;
            if (signup && !proofs) return;
            const result = await smsAuth({
                ...proofs,
                action,
                name: signup ? String(data.get('name')) : undefined,
                phone: String(data.get('phone')),
                login: data.has('login') ? String(data.get('login')) : undefined,
                password: String(data.get('password') || optionalPassword) || undefined,
                code,
            });
            if (result === 'sent') setPending(data);
            else if (result) location.replace('/admin');
            else
                fail(
                    signup
                        ? l(
                              'Email or number already in use.',
                              'ઈમેલ અથવા નંબર પહેલેથી નોંધાયેલ છે.',
                              'ईमेल या नंबर पहले से दर्ज है।',
                          )
                        : l(
                              'Check your account details and number.',
                              'ખાતાની વિગતો અને નંબર તપાસો.',
                              'खाते की जानकारी और नंबर जाँचें।',
                          ),
                );
        } catch (e) {
            if (action === 'otpSignin' && e instanceof Error && e.message === '422') {
                setPendingPhone(String(data.get('phone')));
                setPending(undefined);
            }
            const messages: Record<string, string> = {
                '400': l('Check the fields and try again.', 'વિગતો તપાસો.', 'जानकारी जाँचें।'),
                '401': l(
                    'Invalid or expired OTP.',
                    'OTP ખોટો છે અથવા સમય પૂરો થયો છે.',
                    'OTP गलत है या समय समाप्त हो गया है।',
                ),
                '403': l(
                    'Registration is not open yet.',
                    'નોંધણી હજી શરૂ થઈ નથી.',
                    'पंजीकरण अभी शुरू नहीं हुआ है।',
                ),
                '422': l(
                    'Verify this number with your existing ID and password.',
                    'આ નંબર ચકાસવા માટે તમારું જૂનું ID અને પાસવર્ડ દાખલ કરો.',
                    'नंबर सत्यापित करने के लिए अपनी पुरानी आईडी और पासवर्ड दर्ज करें।',
                ),
                '429': l(
                    'Too many attempts. Try again later.',
                    'થોડી વાર પછી ફરી પ્રયાસ કરો.',
                    'कुछ देर बाद फिर कोशिश करें।',
                ),
            };
            fail(
                messages[e instanceof Error ? e.message : ''] ??
                    l(
                        'SMS unavailable. Try password or contact your admin.',
                        'SMS ઉપલબ્ધ નથી. પાસવર્ડ વાપરો અથવા એડમિનનો સંપર્ક કરો.',
                        'SMS उपलब्ध नहीं है। पासवर्ड इस्तेमाल करें या एडमिन से संपर्क करें।',
                    ),
            );
        } finally {
            setBusy(false);
        }
    };
    return (
        <form key={action} onSubmit={submit}>
            {dialog}
            {signup && <SignupFields />}
            {(signup || link) && (
                <label>
                    {signup
                        ? l('Email', 'ઈમેલ', 'ईमेल')
                        : l('Email or existing ID', 'ઈમેલ અથવા જૂનું ID', 'ईमेल या पुरानी आईडी')}
                    <input
                        className="form-control info-style"
                        name="login"
                        type={signup ? 'email' : 'text'}
                        pattern={signup ? emailPattern.source : undefined}
                        autoComplete="username"
                        required
                        readOnly={sent}
                        maxLength={254}
                    />
                </label>
            )}
            <label>
                {l('Mobile number', 'મોબાઇલ નંબર', 'मोबाइल नंबर')} (+91)
                <input
                    className="form-control info-style"
                    name="phone"
                    defaultValue={pendingPhone}
                    readOnly={sent || link}
                    type="tel"
                    autoComplete="tel-national"
                    required
                    pattern={mobilePattern.source}
                />
            </label>
            {(link || signup) && (
                <label>
                    {link
                        ? l('Current password', 'હાલનો પાસવર્ડ', 'मौजूदा पासवर्ड')
                        : l(
                              'Set a password if none exists (optional)',
                              'પાસવર્ડ ન હોય તો સેટ કરો (વૈકલ્પિક)',
                              'पासवर्ड न हो तो बनाएँ (वैकल्पिक)',
                          )}
                    <input
                        className="form-control info-style"
                        name="password"
                        type="password"
                        minLength={link ? 1 : 8}
                        maxLength={128}
                        required={link}
                        readOnly={link && sent}
                        autoComplete={link ? 'current-password' : 'new-password'}
                    />
                </label>
            )}
            {pending &&
                createPortal(
                    <VerificationDialog
                        destination={String(pending.get('phone'))}
                        busy={busy}
                        error={error}
                        submit={(code) => send(pending, code)}
                        edit={() => {
                            setPending(undefined);
                            setOptionalPassword('');
                            fail('');
                        }}
                    >
                        {!link && !signup && (
                            <label>
                                {l(
                                    'Set a password if none exists (optional)',
                                    'પાસવર્ડ ન હોય તો સેટ કરો (વૈકલ્પિક)',
                                    'पासवर्ड न हो तो बनाएँ (वैकल्पिक)',
                                )}
                                <input
                                    type="password"
                                    autoComplete="new-password"
                                    className="form-control"
                                    minLength={8}
                                    maxLength={128}
                                    value={optionalPassword}
                                    onChange={(e) => setOptionalPassword(e.target.value)}
                                />
                            </label>
                        )}
                    </VerificationDialog>,
                    document.body,
                )}
            {!sent && error && (
                <div role="alert" className="text-danger">
                    {error}
                </div>
            )}
            <button className="btn auth-submit" disabled={busy || sent}>
                {busy ? '…' : l('Send OTP', 'OTP મોકલો', 'OTP भेजें')}
            </button>
            {!sent && link && (
                <button
                    className="btn btn-link"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                        setPendingPhone('');
                        fail('');
                    }}
                >
                    {l('Change number', 'નંબર બદલો', 'नंबर बदलें')}
                </button>
            )}
        </form>
    );
}
