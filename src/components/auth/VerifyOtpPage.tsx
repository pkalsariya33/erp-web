'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { AuthFrame } from '@/components/common/AuthFrame';

export function VerifyOtpPage() {
    const [otp, setOtp] = useState('');

    return (
        <AuthFrame title="OTP ચકાસણી" subtitle="તમારા 6 અંકના OTP દાખલ કરો">
            <div className="auth-info warning">
                <span>!</span>
                <p>આ એપ્લિકેશન OTP મોકલતી કે ચકાસતી નથી. આ સ્ક્રીન માત્ર UI નમૂનો છે.</p>
            </div>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    toast.error('OTP ચકાસણી માટે સુરક્ષિત backend સેવા જરૂરી છે');
                }}
            >
                <label>
                    6 અંકનો OTP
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
                        placeholder="૦ ૦ ૦ ૦ ૦ ૦"
                        required
                    />
                </label>
                <button className="btn auth-submit" type="submit">
                    OTP ચકાસો
                </button>
            </form>
            <div className="auth-links">
                <button
                    className="auth-link-button"
                    onClick={() => toast.info('OTP મોકલવાની સેવા જોડાયેલી નથી')}
                >
                    OTP ફરી મોકલો
                </button>
                <a href="/forgot-password">નંબર / ઈમેલ બદલો</a>
            </div>
            <div className="auth-links centered">
                <a href="/login">← પ્રવેશ પૃષ્ઠ પર પાછા જાઓ</a>
            </div>
        </AuthFrame>
    );
}
