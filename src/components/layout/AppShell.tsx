'use client';
import { SearchSelect } from '@/components/common/SearchSelect';

import { useEffect, useState } from 'react';
import { Brand, brandName, tagline } from './Brand';
import { menuItems } from './menu';
import { LanguageContext, translator, type Language } from './language';
import { navigateClientSide } from '@/lib/utils/navigation';
import { initialize } from '@/lib/db';

import { useWeeklyBackup } from '../backup/weeklyBackup';
import { PlansPage } from '../PlansPage';
import { AppContent } from '@/components/AppContent';
import { useBookSync } from '@/lib/sync/useBookSync';

import { ForgotPasswordPage } from '../auth/ForgotPasswordPage';
import { LoginPage } from '../auth/LoginPage';
import { currentIdentity, signOut, type Identity } from '@/lib/localAuth';
import { LogOut } from 'lucide-react';
import { PlanAccess } from './PlanAccess';
function userRoute(account: Identity, path: string) {
    const f = account.features ?? [];
    return (
        path === '/' ||
        path === '/plans' ||
        (path === '/customers' && (f.includes('customers') || f.includes('invoices'))) ||
        (path === '/cash-book' && f.includes('cashbook'))
    );
}
const sidebarRoutes = ['/', '/customers', '/cash-book', '/plans', '/backup', '/users'];
const authPaths = ['/login', '/signin', '/signup', '/forgot-password', '/verify-otp'];
export function AppShell() {
    const [language, setLanguage] = useState<Language>('gu');
    const t = translator(language);
    useEffect(() => {
        document.documentElement.lang = language;
        document.title = brandName[language] + ' | ' + tagline[language];
    }, [language]);
    useEffect(() => {
        try {
            const saved = localStorage.getItem('rojmel.language');
            if (saved === 'gu' || saved === 'hi' || saved === 'en') setLanguage(saved);
        } catch {
            // Keep the default when browser storage is disabled.
        }
    }, []);
    const [route, setRoute] = useState('/');
    const [startup, setStartup] = useState<'loading' | 'ready' | 'error'>('loading');
    const [startupError, setStartupError] = useState('');
    const [identity, setIdentity] = useState<Identity | null>(null);
    const admin = identity?.role === 'admin';
    useWeeklyBackup(startup === 'ready' && admin ? identity.id : undefined);
    useBookSync(startup === 'ready' && admin);
    const startDatabase = () => {
        setStartup('loading');
        setStartupError('');
        let checkingSession = true;
        currentIdentity()
            .then(async (account) => {
                checkingSession = false;
                if (account) {
                    await initialize(account.role === 'user' ? account.id : undefined);
                    if (account.locked) {
                        history.replaceState({}, '', '/plans');
                        setRoute('/plans');
                    } else if (
                        authPaths.includes(location.pathname) ||
                        (account.role === 'user' && !userRoute(account, location.pathname))
                    ) {
                        history.replaceState({}, '', '/');
                        setRoute('/');
                    }
                } else if (!account && !authPaths.includes(location.pathname)) {
                    history.replaceState({}, '', '/login');
                    setRoute('/login');
                }
                setIdentity(account);
            })
            .then(() => setStartup('ready'))
            .catch((error: unknown) => {
                console.error('Startup failed:', error);
                setStartupError(
                    checkingSession
                        ? 'સર્વર સાથે જોડાણ થયું નથી'
                        : 'Browserમાં આ site માટે IndexedDB ચાલુ છે તેની ખાતરી કરીને ફરી પ્રયત્ન કરો.',
                );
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

    useEffect(() => {
        if (!identity) return;
        const verify = async () => {
            try {
                const next = await currentIdentity();
                if (next?.id === identity.id) {
                    if (next.locked !== identity.locked) {
                        location.replace(next.locked ? '/plans' : '/');
                    } else if (JSON.stringify(next) !== JSON.stringify(identity)) setIdentity(next);
                    return;
                }
            } catch {}
            location.replace('/login');
        };
        const timer = setInterval(verify, 30000);
        addEventListener('storage', verify);
        addEventListener('pageshow', verify);
        addEventListener('focus', verify);
        return () => {
            clearInterval(timer);
            removeEventListener('storage', verify);
            removeEventListener('pageshow', verify);
            removeEventListener('focus', verify);
        };
    }, [identity]);
    if (startup === 'loading')
        return (
            <main className="startup-screen d-grid min-vh-100 p-4" aria-live="polite">
                <span className="startup-spinner" />
                <p>{t('ડેટાબેઝ શરૂ થઈ રહ્યું છે…')}</p>
            </main>
        );
    if (startup === 'error')
        return (
            <main className="startup-screen d-grid min-vh-100 p-4" role="alert">
                <section className="startup-card">
                    <h1>{t('ડેટા ખોલી શકાયા નથી')}</h1>
                    <p>{t(startupError)}</p>
                    <button className="btn mt-2" onClick={startDatabase}>
                        {t('ફરી પ્રયત્ન કરો')}{' '}
                    </button>
                </section>
            </main>
        );
    const languagePicker = (
        <SearchSelect
            className={`info-style form-select language-select ${route === '/signup' ? 'w-100' : 'w-auto'}`}
            aria-label={t('ભાષા')}
            value={language}
            onChange={(event) => {
                const next = event.target.value as Language;
                setLanguage(next);
                try {
                    localStorage.setItem('rojmel.language', next);
                } catch {
                    // The selection still applies for this session.
                }
            }}
        >
            <option lang="gu" value="gu">
                ગુજરાતી
            </option>
            <option lang="hi" value="hi">
                हिन्दी
            </option>
            <option lang="en" value="en">
                English
            </option>
        </SearchSelect>
    );
    if (!identity)
        return (
            <LanguageContext.Provider value={language}>
                {route === '/forgot-password' || route === '/verify-otp' ? (
                    <ForgotPasswordPage />
                ) : (
                    <LoginPage signup={route === '/signup'} picker={languagePicker} />
                )}
            </LanguageContext.Provider>
        );
    const logout = language === 'gu' ? 'સાઇન આઉટ' : language === 'hi' ? 'साइन आउट' : 'Sign out';
    if (identity.locked)
        return (
            <LanguageContext.Provider value={language}>
                <main className="signup-plans">
                    <div>
                        <header className="d-flex align-items-center justify-content-between mb-4">
                            <div className="d-flex align-items-center gap-2">
                                <Brand />
                            </div>
                            <button className="btn secondary" onClick={() => signOut(identity)}>
                                <LogOut size={16} /> {logout}
                            </button>
                        </header>
                        <PlansPage identity={identity} />
                    </div>
                </main>
            </LanguageContext.Provider>
        );
    const visibleMenu = menuItems.filter(({ path }) =>
        admin ? sidebarRoutes.includes(path) : userRoute(identity, path),
    );
    const activeRoute =
        (!admin && !userRoute(identity, route)) || authPaths.includes(route) ? '/' : route;
    const go = (path: string) => {
        navigateClientSide(path);
        window.scrollTo({ top: 0, behavior: 'instant' });
    };

    return (
        <LanguageContext.Provider value={language}>
            <div className="shell min-vh-100 w-100" lang={language}>
                <aside className="side">
                    <div className="brand">
                        <Brand />
                    </div>
                    <nav className="nav flex-column flex-nowrap w-100 d-none d-lg-flex">
                        {visibleMenu.map(({ icon: Icon, label, path }) => (
                            <a
                                key={path}
                                href={path}
                                aria-current={activeRoute === path ? 'page' : undefined}
                                className={activeRoute === path ? 'active' : ''}
                                onClick={(e) => {
                                    e.preventDefault();
                                    go(path);
                                }}
                            >
                                <Icon size={18} strokeWidth={1.8} />
                                <span>{t(label)}</span>
                            </a>
                        ))}
                    </nav>
                    <nav className="app-tabs d-lg-none">
                        {visibleMenu.map(({ path, icon: Icon, label }) => (
                            <a
                                key={path}
                                href={path}
                                aria-current={activeRoute === path ? 'page' : undefined}
                                onClick={(event) => {
                                    event.preventDefault();
                                    go(path);
                                }}
                            >
                                <Icon size={21} />
                                {admin && path === '/customers'
                                    ? { gu: 'ગ્રાહકો', hi: 'ग्राहक', en: 'Customers' }[language]
                                    : t(label)}
                            </a>
                        ))}
                    </nav>
                </aside>
                <main className="main flex-fill">
                    <header className="top account-top">
                        <div className="mobile-logo d-lg-none">
                            <Brand />
                        </div>
                        <div className="top-title">
                            <b className="d-none d-lg-block">{tagline[language]}</b>
                        </div>
                        {activeRoute === '/' && languagePicker}
                        <span className="login-name">{identity.name}</span>
                        <button
                            type="button"
                            aria-label={logout}
                            title={logout}
                            className="btn secondary logout-btn"
                            onClick={() => signOut(identity)}
                        >
                            <LogOut size={17} />
                            <span>{logout}</span>
                        </button>
                    </header>
                    <section className="content w-100 mx-auto">
                        <PlanAccess.Provider value={admin ? undefined : (identity.features ?? [])}>
                            <AppContent route={activeRoute} identity={identity} />
                        </PlanAccess.Provider>
                    </section>
                </main>
            </div>
        </LanguageContext.Provider>
    );
}
