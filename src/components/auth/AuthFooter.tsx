import { ShieldCheck, BadgeCheck, LockKeyhole } from 'lucide-react';
import { useLanguage } from '../layout/language';
import { brandName } from '../layout/Brand';
export function AuthFooter() {
    const lang = useLanguage();
    const labels = {
        en: ['Account protection', 'OTP verification', 'Private access', 'Business accounting'],
        gu: ['ખાતા સુરક્ષા', 'OTP ચકાસણી', 'ખાનગી ઍક્સેસ', 'વ્યવસાયનો હિસાબ'],
        hi: ['खाता सुरक्षा', 'OTP सत्यापन', 'निजी पहुँच', 'व्यापार का हिसाब'],
    }[lang];
    return (
        <footer className="auth-footer">
            <div>
                {[ShieldCheck, BadgeCheck, LockKeyhole].map((Icon, i) => (
                    <span key={labels[i]}>
                        <Icon size={12} aria-hidden="true" />
                        {labels[i]}
                    </span>
                ))}
            </div>
            <small>
                © {new Date().getFullYear()} {brandName[lang]} · {labels[3]}
            </small>
        </footer>
    );
}
