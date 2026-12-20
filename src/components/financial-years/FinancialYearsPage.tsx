'use client';

import { useTranslation } from '@/components/layout/language';
import type { Entry, Year } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';

export function FinancialYearsPage({ years, entries }: { years: Year[]; entries: Entry[] }) {
    const t = useTranslation();
    return (
        <>
            <h1 className="title">{t('જૂના નાણાકીય વર્ષ')}</h1>
            <div className="panel">
                <div className="financial-year-row d-grid align-items-center gap-2 text-start pb-3">
                    <b>{t('વર્ષ')}</b>
                    <b className="text-center">{t('વ્યવહારો')}</b>
                    <b className="text-end">{t('પ્રારંભિક બેલેન્સ')}</b>
                </div>
                {years.map((y) => (
                    <div
                        className="financial-year-row d-grid align-items-center gap-2 text-start"
                        key={y.id}
                        style={{ padding: '14px 0', borderBottom: '1px solid #e8eee9' }}
                    >
                        <span>
                            {y.label} {y.active && <span className="tag">{t('સક્રિય')}</span>}
                        </span>
                        <span className="text-center">
                            {entries.filter((e) => e.yearId === y.id).length}
                        </span>
                        <span className="text-end">{formatMoney(y.opening)}</span>
                    </div>
                ))}
                <p className="sub">
                    {t(
                        'વર્ષ બંધ અને બેલેન્સ આગળ લઈ જવાની સુવિધા ખાતરીપૂર્વક પુષ્ટિ લીધા પછી જ ઉપલબ્ધ થશે.',
                    )}{' '}
                </p>
            </div>
        </>
    );
}
