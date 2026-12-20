'use client';

import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { menuItems } from './menu';
import { navigateClientSide } from '@/lib/utils/navigation';
import { initialize } from '@/lib/db';

import { AppContent } from '@/components/AppContent';
import { useBookSync } from '@/lib/sync/useBookSync';

export function AppShell() {
    const [route, setRoute] = useState('/');
    const [startup, setStartup] = useState<'loading' | 'ready' | 'error'>('loading');
    const [startupError, setStartupError] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);
    const authRoute = ['/login', '/forgot-password', '/verify-otp'].includes(route);
    useBookSync(startup === 'ready' && !authRoute);

    const startDatabase = () => {
        setStartup('loading');
        setStartupError('');
        initialize()
            .then(() => setStartup('ready'))
            .catch((error: unknown) => {
                console.error('Database startup failed:', error);
                setStartupError(error instanceof Error ? error.message : 'ડેટાબેઝ શરૂ થઈ શક્યું નથી.');
                setStartup('error');
            });
    };

    useEffect(() => {
        startDatabase();

        const syncRoute = () => setRoute(location.pathname);

        syncRoute();
        addEventListener('popstate', syncRoute);

        return () => removeEventListener('popstate', syncRoute);
    }, []);

    if (startup === 'loading')
        return (
            <main className="startup-screen d-grid min-vh-100 p-4" aria-live="polite">
                <span className="startup-spinner" />
                <p>ડેટાબેઝ શરૂ થઈ રહ્યું છે…</p>
            </main>
        );
    if (startup === 'error')
        return (
            <main className="startup-screen d-grid min-vh-100 p-4" role="alert">
                <section className="startup-card">
                    <h1>ડેટા ખોલી શકાયા નથી</h1>
                    <p>{startupError}</p>
                    <p>Browserમાં આ site માટે IndexedDB ચાલુ છે તેની ખાતરી કરીને ફરી પ્રયત્ન કરો.</p>
                    <button className="btn mt-2" onClick={startDatabase}>
                        ફરી પ્રયત્ન કરો
                    </button>
                </section>
            </main>
        );
    if (authRoute) return <AppContent route={route} />;

    return (
        <div className="shell min-vh-100 w-100">
            {menuOpen && (
                <button
                    className="drawer-backdrop"
                    aria-label="મેનુ બંધ કરો"
                    onClick={() => setMenuOpen(false)}
                />
            )}
            <aside className={menuOpen ? 'side open' : 'side'}>
                <div className="brand">
                    <span className="brand-mark">
                        <BookOpen size={21} />
                    </span>
                    <span>
                        <strong>રોજમેળ</strong>
                    </span>
                </div>
                <nav className="nav flex-column flex-nowrap w-100">
                    {menuItems.map(({ icon: Icon, label, path }) => (
                        <a
                            key={path}
                            href={path}
                            className={route === path ? 'active' : ''}
                            onClick={(e) => {
                                e.preventDefault();
                                navigateClientSide(path);
                                setMenuOpen(false);
                            }}
                        >
                            <Icon size={18} strokeWidth={1.8} />
                            <span>{label}</span>
                        </a>
                    ))}
                </nav>
            </aside>
            <main className="main flex-fill">
                <header className="top">
                    <button
                        className="menu-toggle btn secondary d-lg-none"
                        aria-label="મેનુ ખોલો"
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        ☰
                    </button>
                    <div className="top-title">
                        <b>ડિજિટલ રોજમેળ અને ખાતાવહી</b>
                    </div>
                </header>
                <section className="content w-100 mx-auto">
                    <AppContent route={route} />
                </section>
            </main>
        </div>
    );
}
