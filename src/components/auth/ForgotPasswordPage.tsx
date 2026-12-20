'use client';

import { useTranslation } from '@/components/layout/language';
import { useState } from 'react';
import { toast } from 'sonner';
import { AuthFrame } from '@/components/common/AuthFrame';
import { navigateClientSide } from '@/lib/utils/navigation';

export function ForgotPasswordPage() {
    const t = useTranslation();
    const [contact, setContact] = useState('');

    return (
        <AuthFrame title={t('પાસવર્ડ ભૂલી ગયા?')} subtitle={t('OTP દ્વારા ખાતું પુનઃપ્રાપ્ત કરવાની વિનંતી')}>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    if (!contact.trim()) {
                        toast.error(t('મોબાઇલ નંબર અથવા ઈમેલ દાખલ કરો'));

                        return;
                    }
                    navigateClientSide('/verify-otp');
                }}
            >
                <label>
                    {t('રજિસ્ટર થયેલો મોબાઇલ નંબર અથવા ઈમેલ')}{' '}
                    <input
                        className="form-control info-style"
                        value={contact}
                        onChange={(event) => setContact(event.target.value)}
                        placeholder={t('મોબાઇલ નંબર / ઈમેલ')}
                        autoComplete="username"
                        required
                    />
                </label>
                <button className="btn auth-submit" type="submit">
                    {t('OTP સ્ક્રીન પર જાઓ')} <span>→</span>
                </button>
                <p className="auth-warning">
                    {t(
                        'OTP મોકલવા માટે SMS અથવા ઈમેલ સેવા જોડાયેલી નથી. અહીંથી કોઈ OTP મોકલાશે નહીં.',
                    )}{' '}
                </p>
            </form>
            <div className="auth-links">
                <a href="/login">{t('← પ્રવેશ પૃષ્ઠ પર પાછા જાઓ')}</a>
            </div>
        </AuthFrame>
    );
}
