import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '../layout/language';
import { lastPdf, runPdf, week } from './weeklyBackup';

export function WeeklyBackupPanel({ adminId }: { adminId: string }) {
    const lang = useLanguage();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const [last, setLast] = useState(() => lastPdf(adminId));
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        const update = () => setLast(lastPdf(adminId));
        update();
        window.addEventListener('weekly-pdf', update);
        window.addEventListener('storage', update);
        return () => {
            window.removeEventListener('weekly-pdf', update);
            window.removeEventListener('storage', update);
        };
    }, [adminId]);
    const date = (n: number) =>
        new Date(n).toLocaleString(lang + '-IN', { dateStyle: 'medium', timeStyle: 'short' });
    return (
        <section className="panel mb-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h2 className="h5 mb-0">
                    {l('Weekly user directory PDF', 'યુઝર્સનું સાપ્તાહિક PDF', 'यूज़र सूची की साप्ताहिक PDF')}
                </h2>
                <button
                    className="btn d-flex align-items-center gap-2"
                    disabled={busy}
                    onClick={async () => {
                        setBusy(true);
                        try {
                            await runPdf(adminId, true);
                        } catch {
                            toast.error(
                                l('PDF download failed', 'PDF ડાઉનલોડ નિષ્ફળ', 'PDF डाउनलोड विफल'),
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
            <p>
                {l(
                    'Every 7 days while signed in here. Missed downloads start when you return. Check browser downloads and keep the file private.',
                    'આ બ્રાઉઝરમાં એડમિન લૉગિન હોય ત્યારે દર 7 દિવસે PDF ડાઉનલોડ થશે. એપ બંધ હશે તો ફરી ખોલતાં થશે. ડાઉનલોડ તપાસો અને ફાઇલ ખાનગી રાખો.',
                    'इस ब्राउज़र में एडमिन लॉगिन होने पर हर 7 दिन में PDF डाउनलोड होगी। ऐप बंद होने पर अगली बार खुलते ही डाउनलोड होगी। डाउनलोड जाँचें और फ़ाइल निजी रखें।',
                )}
            </p>
            <p className="small" role="status">
                {last ? (
                    <>
                        {l('Last download started', 'છેલ્લું ડાઉનલોડ શરૂ થયું', 'पिछला डाउनलोड शुरू हुआ')} ·{' '}
                        {date(last)}
                        <br />
                        {l('Next download', 'આગલું ડાઉનલોડ', 'अगला डाउनलोड')} · {date(last + week)}
                    </>
                ) : (
                    l('First download pending', 'પ્રથમ ડાઉનલોડ બાકી છે', 'पहला डाउनलोड बाकी है')
                )}
            </p>
            <p className="sub mb-0">
                {l(
                    'Only registered users’ names, mobile numbers and emails or IDs are included.',
                    'ફક્ત નોંધાયેલા યુઝર્સનાં નામ, મોબાઇલ નંબર અને ઈમેલ અથવા ID સામેલ છે.',
                    'केवल पंजीकृत यूज़र के नाम, मोबाइल नंबर और ईमेल या आईडी शामिल हैं।',
                )}
            </p>
        </section>
    );
}
