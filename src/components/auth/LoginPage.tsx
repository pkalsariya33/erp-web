'use client';

import { AuthFrame } from '@/components/common/AuthFrame';
import { navigateClientSide } from '@/lib/utils/navigation';

export function LoginPage() {
    return (
        <AuthFrame title="સ્વાગત છે" subtitle="ડિજિટલ રોજમેળ અને ખાતાવહીમાં આગળ વધો">
            <div className="auth-info">
                <span>▣</span>
                <p>આ એપ્લિકેશનનો ડેટા આ ઉપકરણના browserમાં જ સંગ્રહાય છે.</p>
            </div>
            <button className="btn auth-submit" onClick={() => navigateClientSide('/')}>
                સ્થાનિક ડેશબોર્ડ ખોલો <span>→</span>
            </button>
            <div className="auth-links">
                <a href="/forgot-password">પાસવર્ડ ભૂલી ગયા?</a>
            </div>
        </AuthFrame>
    );
}
