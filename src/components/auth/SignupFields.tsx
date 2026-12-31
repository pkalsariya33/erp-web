import { UserRound } from 'lucide-react';
import { useLanguage } from '../layout/language';

export function SignupFields() {
    const lang = useLanguage();
    return (
        <label>
            {{ en: 'Owner Full Name', gu: 'પૂરું નામ', hi: 'पूरा नाम' }[lang]}
            <span className="auth-input">
                <UserRound size={16} />
                <input
                    className="form-control info-style"
                    name="name"
                    placeholder="Aditya Sharma"
                    autoComplete="name"
                    required
                    pattern=".*\S.*"
                    maxLength={200}
                />
            </span>
        </label>
    );
}
