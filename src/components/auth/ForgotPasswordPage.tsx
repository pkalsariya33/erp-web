'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { AuthFrame } from '@/components/common/AuthFrame';
import { navigateClientSide } from '@/lib/utils/navigation';

export function ForgotPasswordPage() {
    const [contact, setContact] = useState('');

    return (
        <AuthFrame title="પાસવર્ડ ભૂલી ગયા?" subtitle="OTP દ્વારા ખાતું પુનઃપ્રાપ્ત કરવાની વિનંતી">
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    if (!contact.trim()) {
                        toast.error('મોબાઇલ નંબર અથવા ઈમેલ દાખલ કરો');

                        return;
                    }
                    navigateClientSide('/verify-otp');
                }}
            >
                <label>
                    રજિસ્ટર થયેલો મોબાઇલ નંબર અથવા ઈમેલ
                    <input
                        className="form-control info-style"
                        value={contact}
                        onChange={(event) => setContact(event.target.value)}
                        placeholder="મોબાઇલ નંબર / ઈમેલ"
                        autoComplete="username"
                        required
                    />
                </label>
                <button className="btn auth-submit" type="submit">
                    OTP સ્ક્રીન પર જાઓ <span>→</span>
                </button>
                <p className="auth-warning">
                    OTP મોકલવા માટે SMS અથવા ઈમેલ સેવા જોડાયેલી નથી. અહીંથી કોઈ OTP મોકલાશે નહીં.
                </p>
            </form>
            <div className="auth-links">
                <a href="/login">← પ્રવેશ પૃષ્ઠ પર પાછા જાઓ</a>
            </div>
        </AuthFrame>
    );
}
