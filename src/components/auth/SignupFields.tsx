import { useLanguage } from '../layout/language';

export function SignupFields() {
    const lang = useLanguage();
    return (
        <label>
            {{ en: 'Full name', gu: 'પૂરું નામ', hi: 'पूरा नाम' }[lang]}
            <input
                className="form-control info-style"
                name="name"
                autoComplete="name"
                required
                pattern=".*\S.*"
                maxLength={200}
            />
        </label>
    );
}
