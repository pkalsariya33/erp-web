import { useEffect, useState } from 'react';
import { UsersRound, UserCheck, UserMinus } from 'lucide-react';
import { dashboardCounts, type UserCounts } from '@/lib/localAuth';
import { useLanguage, useTranslation } from '../layout/language';
import styles from './AdminDashboard.module.css';

export function AdminDashboard() {
    const lang = useLanguage(),
        t = useTranslation();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const [data, setData] = useState<UserCounts>();
    const [failed, fail] = useState(false);
    useEffect(() => {
        let active = true;
        async function load() {
            try {
                const result = await dashboardCounts();
                if (active) {
                    setData(result);
                    fail(false);
                }
            } catch {
                if (active) fail(true);
            }
        }
        load();
        const timer = setInterval(load, 30000);
        window.addEventListener('focus', load);
        return () => {
            active = false;
            clearInterval(timer);
            window.removeEventListener('focus', load);
        };
    }, []);
    if (failed)
        return (
            <p role="alert">
                {l(
                    'Cannot load user counts. Retrying…',
                    'યુઝરની માહિતી ફરી લોડ થાય છે…',
                    'यूज़र की जानकारी फिर लोड हो रही है…',
                )}
            </p>
        );
    if (!data) return <div className="startup-spinner" role="status" />;
    const stats = [
        ['total', l('Total users', 'કુલ યુઝર્સ', 'कुल यूज़र'), UsersRound],
        ['active', l('Active users', 'સક્રિય યુઝર્સ', 'सक्रिय यूज़र'), UserCheck],
        ['deleted', l('Deleted users', 'ડિલીટ કરેલા યુઝર્સ', 'हटाए गए यूज़र'), UserMinus],
    ] as const;
    const { total, active } = data;
    const segments = [
        { label: stats[1][1], value: active, color: '#099982' },
        {
            label: l('Inactive users', 'નિષ્ક્રિય યુઝર્સ', 'निष्क्रिय यूज़र'),
            value: total - active,
            color: '#8497b6',
        },
    ];
    let running = 0;
    const stops = segments.map((s) => {
        const start = running;
        running += s.value;
        return (
            s.color +
            ' ' +
            (100 * start) / (total || 1) +
            '% ' +
            (100 * running) / (total || 1) +
            '%'
        );
    });
    return (
        <div className="dashboard-overview">
            <div className="dashboard-heading">
                <h1 className="title mb-0">{t('ડેશબોર્ડ')}</h1>
            </div>
            <div className={`dashboard-stats ${styles.summary}`}>
                {stats.map(([key, label, Icon]) => (
                    <section key={key}>
                        <Icon size={20} />
                        <span>{label}</span>
                        <strong>{data[key]}</strong>
                    </section>
                ))}
            </div>
            <div className={styles.charts}>
                <section>
                    <p className="sub mb-0">
                        {l(
                            'Active users have a current login session. Total users excludes deleted accounts.',
                            'ચાલુ લૉગિન સેશન હોય તે યુઝર સક્રિય છે. કુલ યુઝર્સમાં ડિલીટ કરેલા ખાતાં ગણાતાં નથી.',
                            'चालू लॉगिन सत्र वाले यूज़र सक्रिय हैं। कुल संख्या में हटाए गए खाते शामिल नहीं हैं।',
                        )}
                    </p>
                    <h2>{l('User activity', 'યુઝર પ્રવૃત્તિ', 'यूज़र गतिविधि')}</h2>
                    <div
                        className={styles.ring}
                        style={{
                            background: total
                                ? 'conic-gradient(' + stops.join(',') + ')'
                                : '#edf1f8',
                        }}
                    >
                        <div>
                            <strong>{total}</strong>
                            {stats[0][1]}
                        </div>
                    </div>
                    {segments.map((s, i) => (
                        <div className={styles.item} key={i}>
                            <i style={{ background: s.color }} />
                            {s.label}
                            <b>{s.value}</b>
                            <span>{total ? +((100 * s.value) / total).toFixed(1) + '%' : '—'}</span>
                        </div>
                    ))}
                </section>
            </div>
        </div>
    );
}
