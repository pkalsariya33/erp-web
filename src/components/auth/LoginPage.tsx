'use client';

import { useTranslation } from '@/components/layout/language';
import { AuthFrame } from '@/components/common/AuthFrame';
import { navigateClientSide } from '@/lib/utils/navigation';

export function LoginPage() {
    const t = useTranslation();
    return (
        <AuthFrame title={t('સ્વાગત છે')} subtitle={t('ડિજિટલ રોજમેળ અને ખાતાવહીમાં આગળ વધો')}>
            <div className="auth-info">
                <span>▣</span>
                <p>{t('આ એપ્લિકેશનનો ડેટા આ ઉપકરણના browserમાં જ સંગ્રહાય છે.')}</p>
            </div>
            <button className="btn auth-submit" onClick={() => navigateClientSide('/')}>
                {t('સ્થાનિક ડેશબોર્ડ ખોલો')} <span>→</span>
            </button>
            <div className="auth-links">
                <a href="/forgot-password">{t('પાસવર્ડ ભૂલી ગયા?')}</a>
            </div>
        </AuthFrame>
    );
}
