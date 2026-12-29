import { SearchSelect } from '../common/SearchSelect';
import { useEffect, useState } from 'react';
import { UsersRound, UserCheck, UserMinus } from 'lucide-react';
import { dashboardCounts, getPlans, type PlanCounts } from '@/lib/localAuth';
import type { Plan } from '@/lib/plans';
import { useLanguage, useTranslation } from '../layout/language';
import styles from './AdminDashboard.module.css';

export function AdminDashboard() {
    const lang = useLanguage(),
        t = useTranslation();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const [data, setData] = useState<[PlanCounts[], Plan[]]>();
    const [failed, fail] = useState(false);
    const [tier, setTier] = useState('all');
    useEffect(() => {
        let active = true;
        async function load() {
            try {
                const result = await Promise.all([dashboardCounts(), getPlans()]);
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
    const [counts, plans] = data;
    const rows = counts
        .filter((r) => tier === 'all' || r.tier === Number(tier))
        .sort((a, b) => (a.tier < 0 ? 3 : a.tier) - (b.tier < 0 ? 3 : b.tier));
    const name = (id: number) =>
        id === -1
            ? l('No plan', 'પ્લાન નથી', 'कोई प्लान नहीं')
            : '₹' + plans.find((p) => p.tier === id)?.monthly;
    const stats = [
        ['total', l('Total users', 'કુલ યુઝર્સ', 'कुल यूज़र'), UsersRound],
        ['active', l('Active users', 'સક્રિય યુઝર્સ', 'सक्रिय यूज़र'), UserCheck],
        ['deleted', l('Deleted users', 'ડિલીટ કરેલા યુઝર્સ', 'हटाए गए यूज़र'), UserMinus],
    ] as const;
    const max = Math.max(1, ...rows.flatMap((r) => [r.total, r.deleted]));
    const unit = 10 ** Math.floor(Math.log10(max / 4));
    const step = Math.max(
        1,
        [1, 2, 2.5, 5, 10].map((n) => Math.ceil(n * unit)).find((n) => n * 4 >= max) ?? max,
    );
    const ticks = Math.ceil(max / step);
    const total = rows.reduce((sum, r) => sum + r.total, 0);
    const active = rows.reduce((sum, r) => sum + r.active, 0);
    const colors = ['#375ed2', '#099982', '#eb805e'];
    const segments =
        tier === 'all'
            ? rows.map((r, i) => ({
                  label: name(r.tier),
                  value: r.total,
                  color: [colors[0], colors[1], '#8963d6', '#8497b6'][i],
              }))
            : [
                  { label: stats[1][1], value: active, color: colors[1] },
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
                <SearchSelect
                    className="w-auto"
                    aria-label={t('પ્લાન')}
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                >
                    <option value="all">{l('All', 'બધા', 'सभी')}</option>
                    {plans.map((p) => (
                        <option key={p.tier} value={p.tier}>
                            {name(p.tier)}
                        </option>
                    ))}
                    <option value="-1">{name(-1)}</option>
                </SearchSelect>
            </div>
            <div className={`dashboard-stats ${styles.summary}`}>
                {stats.map(([key, label, Icon]) => (
                    <section key={key}>
                        <Icon size={20} />
                        <span>{label}</span>
                        <strong>{rows.reduce((n, r) => n + r[key], 0)}</strong>
                    </section>
                ))}
            </div>
            <div className={styles.charts}>
                <section>
                    <h2>
                        {l(
                            'Users by monthly plan',
                            'માસિક પ્લાન પ્રમાણે યુઝર્સ',
                            'मासिक प्लान के अनुसार यूज़र',
                        )}
                    </h2>
                    <div className={styles.legend}>
                        {stats.map(([key, label], i) => (
                            <span key={key}>
                                <i style={{ background: colors[i] }} />
                                {label}
                            </span>
                        ))}
                    </div>
                    <div className={styles.plot}>
                        {Array.from({ length: ticks + 1 }, (_, i) => (
                            <div
                                key={i}
                                className={styles.tick}
                                style={{ bottom: (100 * i) / ticks + '%' }}
                            >
                                <span>{i * step}</span>
                            </div>
                        ))}
                        {rows.map((row) => {
                            const summary =
                                name(row.tier) +
                                ' · ' +
                                stats.map(([k, label]) => label + ' ' + row[k]).join(', ');
                            return (
                                <button
                                    type="button"
                                    key={row.tier}
                                    title={summary}
                                    aria-label={summary}
                                    aria-pressed={tier !== 'all'}
                                    className={styles.group}
                                    onClick={() =>
                                        setTier(tier === 'all' ? String(row.tier) : 'all')
                                    }
                                >
                                    {stats.map(([key], i) => (
                                        <span
                                            key={key}
                                            style={{
                                                background: colors[i],
                                                height: (100 * row[key]) / (ticks * step) + '%',
                                            }}
                                        >
                                            <b>{row[key]}</b>
                                        </span>
                                    ))}
                                    <strong>{name(row.tier)}</strong>
                                </button>
                            );
                        })}
                    </div>
                    <p className="sub mb-0">
                        {l(
                            'Active users have a current login session. Total users excludes deleted accounts.',
                            'ચાલુ લૉગિન સેશન હોય તે યુઝર સક્રિય છે. કુલ યુઝર્સમાં ડિલીટ કરેલા ખાતાં ગણાતાં નથી.',
                            'चालू लॉगिन सत्र वाले यूज़र सक्रिय हैं। कुल संख्या में हटाए गए खाते शामिल नहीं हैं।',
                        )}
                    </p>
                </section>
                <section>
                    <h2>
                        {tier === 'all'
                            ? l('Plan distribution', 'પ્લાન પ્રમાણે વહેંચણી', 'प्लान वितरण')
                            : l('User activity', 'યુઝર પ્રવૃત્તિ', 'यूज़र गतिविधि')}
                    </h2>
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
