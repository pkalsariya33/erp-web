import { useState } from 'react';
import { format, startOfMonth, subDays } from 'date-fns';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '../layout/language';
import type { Identity } from '@/lib/localAuth';
import { useTranslation } from '../layout/language';
export function BackupPage({ identity }: { identity: Identity }) {
    const t = useTranslation();
    const [busy, setBusy] = useState(false);
    const [range, setRange] = useState({ from: '', to: '' });
    const { from, to } = range;
    const invalid = !!from && !!to && from > to;
    const today = new Date();
    const date = (value: Date) => format(value, 'yyyy-MM-dd');
    const lang = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    return (
        <>
            <h1 className="title">{t('બેકઅપ')}</h1>
            <section className="panel mb-3">
                <div>
                    <h2 className="h5 mb-0">
                        {identity.role === 'admin'
                            ? l('User list', 'યુઝરની યાદી', 'यूज़र सूची')
                            : l('Customer list', 'ગ્રાહક યાદી', 'ग्राहक सूची')}
                    </h2>
                    <p className="small mt-2">
                        {identity.role === 'admin'
                            ? l(
                                  'Filter by registration date (IST). Users without a registration date appear only under All dates.',
                                  'નોંધણીની તારીખ (IST) પ્રમાણે પસંદ કરો. તારીખ વગરના યુઝર્સ ફક્ત બધી તારીખોમાં દેખાશે.',
                                  'पंजीकरण की तारीख (IST) चुनें। बिना तारीख वाले यूज़र केवल सभी तारीखों में दिखेंगे।',
                              )
                            : l(
                                  'Filter by customer record date. Leave both dates blank for all records.',
                                  'ગ્રાહકની નોંધની તારીખ પસંદ કરો. બધી નોંધો માટે બંને તારીખ ખાલી રાખો.',
                                  'ग्राहक रिकॉर्ड की तारीख चुनें। सभी रिकॉर्ड के लिए दोनों तारीखें खाली रखें।',
                              )}
                    </p>
                    <fieldset disabled={busy}>
                        <div className="d-flex flex-wrap gap-2 mb-3">
                            {[
                                [l('All dates', 'બધી તારીખો', 'सभी तारीखें'), '', ''],
                                [l('Today', 'આજે', 'आज'), date(today), date(today)],
                                [
                                    l('Last 7 days', 'છેલ્લા ૭ દિવસ', 'पिछले 7 दिन'),
                                    date(subDays(today, 6)),
                                    date(today),
                                ],
                                [
                                    l('This month', 'આ મહિનો', 'इस महीने'),
                                    date(startOfMonth(today)),
                                    date(today),
                                ],
                            ].map(([title, start, end]) => (
                                <button
                                    type="button"
                                    key={title}
                                    aria-pressed={from === start && to === end}
                                    className={
                                        from === start && to === end ? 'btn' : 'btn secondary'
                                    }
                                    onClick={() => setRange({ from: start, to: end })}
                                >
                                    {title}
                                </button>
                            ))}
                        </div>
                        <div className="row g-3 mb-3">
                            <label className="col-12 col-sm-6 col-lg-4">
                                {l('From date', 'તારીખથી', 'इस तारीख से')}
                                <input
                                    type="date"
                                    className="form-control info-style"
                                    value={from}
                                    onChange={(e) => setRange({ ...range, from: e.target.value })}
                                />
                            </label>
                            <label className="col-12 col-sm-6 col-lg-4">
                                {l('To date', 'તારીખ સુધી', 'इस तारीख तक')}
                                <input
                                    type="date"
                                    className="form-control info-style"
                                    value={to}
                                    onChange={(e) => setRange({ ...range, to: e.target.value })}
                                />
                            </label>
                        </div>
                        {invalid && (
                            <p role="alert" className="text-danger">
                                {l(
                                    'End date must be on or after the start date.',
                                    'અંતિમ તારીખ શરૂઆતની તારીખ કરતાં પહેલાં ન હોઈ શકે.',
                                    'अंतिम तारीख शुरुआती तारीख से पहले नहीं हो सकती।',
                                )}
                            </p>
                        )}
                    </fieldset>
                    <button
                        type="button"
                        className="btn d-flex align-items-center gap-2"
                        disabled={busy || invalid}
                        onClick={async () => {
                            setBusy(true);
                            try {
                                const { exportList } = await import('./customerPdf');
                                if (!(await exportList(identity, range)))
                                    toast.info(
                                        l(
                                            'No records found for these dates.',
                                            'આ તારીખોમાં કોઈ નોંધ મળી નથી.',
                                            'इन तारीखों में कोई रिकॉर्ड नहीं मिला।',
                                        ),
                                    );
                            } catch {
                                toast.error(
                                    l(
                                        'PDF download failed',
                                        'PDF ડાઉનલોડ નિષ્ફળ',
                                        'PDF डाउनलोड विफल',
                                    ),
                                );
                            } finally {
                                setBusy(false);
                            }
                        }}
                    >
                        <Download size={16} />
                        {busy ? '…' : l('Download PDF', 'PDF ડાઉનલોડ કરો', 'PDF डाउनलोड करें')}
                    </button>
                </div>
            </section>
        </>
    );
}
