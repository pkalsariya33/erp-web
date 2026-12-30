import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { savePreferences, type Preferences } from '@/lib/localAuth';
import type { Language } from './language';

export const settingsTitle = { en: 'Settings', hi: 'सेटिंग्स', gu: 'સેટિંગ્સ' };
const key = 'erp.preferences';
const defaults: Preferences = { language: 'en', darkMode: false, font: 'inter' };
const fonts = { inter: 'Inter', system: 'System', arial: 'Arial', georgia: 'Georgia' };

export function usePreferences(account: Preferences | null) {
    const [local, setLocal] = useState(defaults);
    useEffect(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(key) || 'null');
            if (
                saved &&
                ['en', 'gu', 'hi'].includes(saved.language) &&
                Object.hasOwn(fonts, saved.font) &&
                typeof saved.darkMode === 'boolean'
            )
                setLocal(saved);
        } catch {}
    }, []);
    const { language, font, darkMode } = account ?? local;
    useEffect(() => {
        const root = document.documentElement;
        root.dataset.bsTheme = darkMode ? 'dark' : 'light';
        root.dataset.font = font;
        if (account || local !== defaults) {
            try {
                localStorage.setItem(key, JSON.stringify({ language, font, darkMode }));
            } catch {}
        }
    }, [language, font, darkMode, account, local]);
    return {
        language,
        setSignupLanguage: (language: Language) => setLocal({ ...local, language }),
    };
}

export function SettingsPage({
    identity,
    onSave,
}: {
    identity: Preferences;
    onSave: (value: Preferences) => void;
}) {
    const { language, font, darkMode } = identity;
    const [busy, setBusy] = useState(false);
    const l = (en: string, gu: string, hi: string) => ({ en, gu, hi })[language];
    async function change(update: Partial<Preferences>) {
        const next = { language, font, darkMode, ...update };
        setBusy(true);
        try {
            if (await savePreferences(next)) onSave(next);
            else throw new Error();
        } catch {
            toast.error(
                l(
                    'Could not save settings. Try again.',
                    'સેટિંગ્સ સાચવી શકાઈ નથી. ફરી પ્રયાસ કરો.',
                    'सेटिंग्स सेव नहीं हुईं। फिर कोशिश करें।',
                ),
            );
        } finally {
            setBusy(false);
        }
    }
    return (
        <section className="preferences">
            <h1 className="h4 fw-bold">{settingsTitle[language]}</h1>
            <p>
                {l(
                    'Changes are saved automatically to your account.',
                    'ફેરફારો આપમેળે તમારા ખાતામાં સાચવાય છે.',
                    'बदलाव आपके खाते में अपने आप सेव होते हैं।',
                )}
            </p>
            <fieldset disabled={busy} aria-busy={busy}>
                <label>
                    {l('Language', 'ભાષા', 'भाषा')}
                    <select
                        className="form-select"
                        value={language}
                        onChange={(e) => change({ language: e.target.value as Language })}
                    >
                        <option value="en">English</option>
                        <option value="gu">ગુજરાતી</option>
                        <option value="hi">हिन्दी</option>
                    </select>
                </label>
                <label>
                    {l('Font family', 'ફોન્ટ પરિવાર', 'फ़ॉन्ट परिवार')}
                    <select
                        className="form-select"
                        value={font}
                        onChange={(e) => change({ font: e.target.value as Preferences['font'] })}
                    >
                        {Object.entries(fonts).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="form-switch">
                    {l('Dark mode', 'ડાર્ક મોડ', 'डार्क मोड')}
                    <input
                        type="checkbox"
                        role="switch"
                        className="form-check-input m-0"
                        checked={darkMode}
                        onChange={(e) => change({ darkMode: e.target.checked })}
                    />
                </label>
            </fieldset>
        </section>
    );
}
