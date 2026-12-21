'use client';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import type { ReactNode } from 'react';
import type { trackingData, Identity } from '@/lib/localAuth';
import { elapsed, sessionRows, type Period } from '@/lib/sessionTime';
import { useLanguage, useTranslation } from '../layout/language';
import { DataTable } from '../common/DataTable';

type Props = {
    data: Awaited<ReturnType<typeof trackingData>>;
    userId: string;
    select: (id: string) => void;
    search: string;
    setSearch: (value: string) => void;
    passwordCell: (user: Identity) => ReactNode;
    actionsCell: (user: Identity) => ReactNode;
};
export function UserActivity({
    data,
    userId,
    select,
    search,
    setSearch,
    passwordCell,
    actionsCell,
}: Props) {
    const lang = useLanguage(),
        t = useTranslation();
    const l = (en: string, gu: string, hi: string) =>
        lang === 'gu' ? gu : lang === 'hi' ? hi : en;
    const [now, tick] = useState(Date.now);

    const [period, setPeriod] = useState<Period>('all');
    const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
    useEffect(() => {
        const timer = setInterval(() => tick(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const periods = {
        all: l('All time', 'બધો સમય', 'सभी समय'),
        day: l('Day', 'દિવસ', 'दिन'),
        month: t('માસ'),
        year: t('વર્ષ'),
    };
    const labels = {
        active: l('Signed in', 'લૉગિન ચાલુ', 'लॉगिन चालू'),
        logout: l('Signed out', 'લૉગઆઉટ', 'लॉगआउट'),
        expired: l('Expired', 'સમય પૂરો', 'समय समाप्त'),
        reset: l('Credentials changed', 'લૉગિન વિગતો બદલાઈ', 'लॉगिन विवरण बदले'),
        replaced: l('New sign-in', 'ફરી લૉગિન', 'दोबारा लॉगिन'),
    };
    const userLabel = l('User', 'યુઝર', 'यूज़र'),
        totalLabel = l('Total time', 'કુલ સમય', 'कुल समय'),
        countLabel = l('Sign-ins', 'લૉગિન સંખ્યા', 'लॉगिन संख्या'),
        status = l('Status', 'સ્થિતિ', 'स्थिति');
    const display = (ms: number) => format(ms, 'dd/MM/yyyy HH:mm:ss');
    const query = search.trim().toLowerCase();
    const users = data.users.filter(
        (u) =>
            (!userId || u.id === userId) && (u.name + ' ' + u.login).toLowerCase().includes(query),
    );
    const names = new Map(users.map((u) => [u.id, u.name]));
    const sessions = sessionRows(
        data.sessions.filter((r) => names.has(r.userId)),
        now,
        period,
        date,
    );
    const summary = users.map((u) => ({ ...u, count: 0, duration: 0, active: false, last: 0 }));
    const lookup = new Map(summary.map((row) => [row.id, row]));
    for (const session of sessions) {
        const user = lookup.get(session.userId)!;
        user.duration += session.duration;
        if (session.startsHere) user.count++;
        if (session.live) user.active = true;
        user.last = Math.max(user.last, session.started);
    }
    const years = Array.from(
        new Set([
            new Date(now).getFullYear(),
            Number(date.slice(0, 4)),
            ...data.sessions.flatMap((s) => [
                new Date(s.started).getFullYear(),
                new Date(Math.min(now, s.ended)).getFullYear(),
            ]),
        ]),
    ).sort((a, b) => b - a);
    const filterKey = userId + period + date + query;
    return (
        <>
            <p className="sub">
                {l(
                    'This browser only. Time includes inactivity until sign-out or session expiry (8 hours).',
                    'ફક્ત આ બ્રાઉઝરની નોંધો. લૉગઆઉટ કે સેશન પૂરું થાય (8 કલાક) ત્યાં સુધીનો નિષ્ક્રિય સમય પણ ગણાય છે.',
                    'केवल इस ब्राउज़र की जानकारी। लॉगआउट या सत्र समाप्ति (8 घंटे) तक का निष्क्रिय समय भी शामिल है।',
                )}
            </p>
            <div className="panel mb-3">
                <div className="between flex-wrap">
                    <input
                        type="search"
                        className="form-control info-style w-auto mw-100"
                        placeholder={l(
                            'Search by name or email',
                            'નામ કે ઈમેલ શોધો',
                            'नाम या ईमेल खोजें',
                        )}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <div className="d-flex gap-2 flex-wrap">
                        <span className="tag">
                            {countLabel} · {sessions.filter((s) => s.startsHere).length}
                        </span>
                        <span className="tag">
                            {totalLabel} · {elapsed(sessions.reduce((n, s) => n + s.duration, 0))}
                        </span>
                    </div>
                </div>
                <DataTable
                    key={filterKey}
                    rows={summary}
                    filters={
                        <div className="activity-filters">
                            <label>
                                {userLabel}
                                <select
                                    className="form-select info-style"
                                    value={userId}
                                    onChange={(e) => select(e.target.value)}
                                >
                                    <option value="">
                                        {l('All users', 'બધા યુઝર્સ', 'सभी यूज़र')}
                                    </option>
                                    {data.users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name} · {u.login}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                {l('Period', 'સમયગાળો', 'अवधि')}
                                <select
                                    className="form-select info-style"
                                    value={period}
                                    onChange={(e) => setPeriod(e.target.value as Period)}
                                >
                                    {Object.entries(periods).map(([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {period !== 'all' && (
                                <label>
                                    {periods[period]}
                                    {period === 'year' ? (
                                        <select
                                            className="form-select info-style"
                                            value={date.slice(0, 4)}
                                            onChange={(e) => setDate(e.target.value + '-01-01')}
                                        >
                                            {years.map((y) => (
                                                <option key={y}>{y}</option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            className="form-control info-style"
                                            type={period === 'day' ? 'date' : 'month'}
                                            value={period === 'day' ? date : date.slice(0, 7)}
                                            onChange={(e) => {
                                                if (e.target.value)
                                                    setDate(
                                                        e.target.value +
                                                            (period === 'month' ? '-01' : ''),
                                                    );
                                            }}
                                        />
                                    )}
                                </label>
                            )}
                        </div>
                    }
                    emptyMessage={l('No users', 'કોઈ યુઝર નથી', 'कोई यूज़र नहीं')}
                    columns={[
                        {
                            header: l('Full name', 'પૂરું નામ', 'पूरा नाम'),
                            render: (u) => (
                                <button className="auth-link-button" onClick={() => select(u.id)}>
                                    {u.name}
                                </button>
                            ),
                            sortValue: (u) => u.name,
                        },
                        { header: l('Email', 'ઈમેલ', 'ईमेल'), render: (u) => u.login },
                        {
                            header: l('Password', 'પાસવર્ડ', 'पासवर्ड'),
                            sortable: false,
                            render: passwordCell,
                        },
                        { header: countLabel, render: (u) => u.count },
                        {
                            header: totalLabel,
                            render: (u) => elapsed(u.duration),
                            sortValue: (u) => u.duration,
                        },
                        {
                            header: l('Last sign-in', 'છેલ્લું લૉગિન', 'अंतिम लॉगिन'),
                            render: (u) => (u.last ? display(u.last) : '—'),
                            sortValue: (u) => u.last,
                        },
                        {
                            header: status,
                            render: (u) =>
                                u.active ? labels.active : u.last ? labels.logout : '—',
                        },
                        { header: t('ક્રિયા'), sortable: false, render: actionsCell },
                    ]}
                />
            </div>
            <div className="panel">
                <h3 className="mb-3">{l('Session history', 'સેશન ઇતિહાસ', 'सत्र इतिहास')}</h3>
                <DataTable
                    key={filterKey}
                    rows={sessions}
                    emptyMessage={l(
                        'No sessions for this period',
                        'આ સમયગાળામાં કોઈ સેશન નથી',
                        'इस अवधि में कोई सत्र नहीं',
                    )}
                    columns={[
                        { header: userLabel, render: (r) => names.get(r.userId) },
                        {
                            header: l('Sign-in time', 'લૉગિન સમય', 'लॉगिन समय'),
                            render: (r) => display(r.started),
                            sortValue: (r) => r.started,
                        },
                        {
                            header: l('End time', 'સમાપ્તિ સમય', 'समाप्ति समय'),
                            render: (r) => (r.live ? '—' : display(r.ended)),
                            sortValue: (r) => (r.live ? Infinity : r.ended),
                        },
                        {
                            header: l('Time in period', 'સમયગાળામાં સમય', 'अवधि में समय'),
                            render: (r) => elapsed(r.duration),
                            sortValue: (r) => r.duration,
                        },
                        {
                            header: status,
                            render: (r) => (r.live ? labels.active : labels[r.reason]),
                        },
                    ]}
                />
            </div>
        </>
    );
}
