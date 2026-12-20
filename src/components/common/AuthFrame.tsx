import { useTranslation } from '@/components/layout/language';
import type { ReactNode } from 'react';

export function AuthFrame({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle: string;
    children: ReactNode;
}) {
    const t = useTranslation();
    return (
        <div className="auth-wrap d-grid min-vh-100">
            <section className="auth-card">
                <div className="auth-mark">{t('રોજમેળ')}</div>
                <div className="auth-dept">{t('ગુજરાત પાણી પુરવઠા વિભાગ')}</div>
                <h1>{title}</h1>
                <p className="auth-subtitle">{subtitle}</p>
                {children}
                <div className="auth-note">
                    {t(
                        'આ સ્થાનિક એપ્લિકેશનમાં login/OTP સેવા જોડાયેલી નથી. આ સ્ક્રીન સુરક્ષિત પ્રમાણિકરણ આપતી નથી.',
                    )}{' '}
                </div>
            </section>
        </div>
    );
}
