import { useLanguage } from './language';

export const brandName = { en: 'VeparSutra', gu: 'વેપારસૂત્ર', hi: 'VeparSutra' };
export const tagline = {
    en: 'The Formula for Smart Business.',
    gu: 'સરળ હિસાબ, સફળ વેપારનું સૂત્ર.',
    hi: 'Har Vyapar Ka Smart Sutra.',
};

export function Brand({ withTagline = false }: { withTagline?: boolean }) {
    const language = useLanguage();
    return (
        <>
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-copy">
                <strong>{brandName[language]}</strong>
                {withTagline && <small>{tagline[language]}</small>}
            </span>
        </>
    );
}
