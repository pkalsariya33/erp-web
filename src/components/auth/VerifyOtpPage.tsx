'use client';

import { useTranslation } from '@/components/layout/language';
import { useState } from 'react';
import { toast } from 'sonner';
import { AuthFrame } from '@/components/common/AuthFrame';

export function VerifyOtpPage() {
    const t = useTranslation();
    const [otp, setOtp] = useState('');

    return (
        <AuthFrame title={t('OTP ચકાસણી')} subtitle={t('તમારા 6 અંકના OTP દાખલ કરો')}>
            <div className="auth-info warning">
                <span>!</span>
                <p>{t('આ એપ્લિકેશન OTP મોકલતી કે ચકાસતી નથી. આ સ્ક્રીન માત્ર UI નમૂનો છે.')}</p>
            </div>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    toast.error(t('OTP ચકાસણી માટે સુરક્ષિત backend સેવા જરૂરી છે'));
                }}
            >
                <label>
                    {t('6 અંકનો OTP')}{' '}
                    <input
                        className="form-control info-style otp-input"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        pattern="[0-9]{6}"
                        value={otp}
                        onChange={(event) =>
                            setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder={t('૦ ૦ ૦ ૦ ૦ ૦')}
                        required
                    />
                </label>
                <button className="btn auth-submit" type="submit">
                    {t('OTP ચકાસો')}{' '}
                </button>
            </form>
            <div className="auth-links">
                <button
                    className="auth-link-button"
                    onClick={() => toast.info(t('OTP મોકલવાની સેવા જોડાયેલી નથી'))}
                >
                    {t('OTP ફરી મોકલો')}{' '}
                </button>
                <a href="/forgot-password">{t('નંબર / ઈમેલ બદલો')}</a>
            </div>
            <div className="auth-links centered">
                <a href="/login">{t('← પ્રવેશ પૃષ્ઠ પર પાછા જાઓ')}</a>
            </div>
        </AuthFrame>
    );
}
