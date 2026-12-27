'use client';
import { SearchSelect } from '@/components/common/SearchSelect';

import { useEffect, useRef, useState } from 'react';
import { Brand, brandName, tagline } from './Brand';
import { menuItems } from './menu';
import { LanguageContext, translator, type Language } from './language';
import { navigateClientSide } from '@/lib/utils/navigation';
import { initialize } from '@/lib/db';

import { AppContent } from '@/components/AppContent';
import { useBookSync } from '@/lib/sync/useBookSync';

import { LoginPage } from '../auth/LoginPage';
import { currentIdentity, signOut, type Identity } from '@/lib/localAuth';
import { LogOut, LayoutGrid, X } from 'lucide-react';
const userRoutes = ['/', '/customers', '/cash-book', '/backup'];
const sidebarRoutes = ['/', '/customers', '/settings', '/backup', '/users'];
const authPaths = ['/login', '/signin', '/signup', '/forgot-password', '/verify-otp'];
export function AppShell() {
    const sheet = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const desktop = matchMedia('(min-width: 992px)');
        const close = () => sheet.current?.close();
        desktop.addEventListener('change', close);
        window.addEventListener('popstate', close);
        return () => {
            desktop.removeEventListener('change', close);
            window.removeEventListener('popstate', close);
        };
    }, []);
    const [language, setLanguage] = useState<Language>('en');
    const t = translator(language);
    useEffect(() => {
        document.documentElement.lang = language;
        document.title = brandName[language] + ' | ' + tagline[language];
    }, [language]);
    useEffect(() => {
        try {
            const saved = localStorage.getItem('rojmel.language');
            if (saved === 'gu' || saved === 'hi') setLanguage(saved);
        } catch {
            // Keep the default when browser storage is disabled.
        }
    }, []);
    const [route, setRoute] = useState('/');
    const [startup, setStartup] = useState<'loading' | 'ready' | 'error'>('loading');
    const [startupError, setStartupError] = useState('');
    const [identity, setIdentity] = useState<Identity | null>(null);
    const admin = identity?.role === 'admin';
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
                    if (
                        authPaths.includes(location.pathname) ||
                        (account.role === 'user' && !userRoutes.includes(location.pathname))
                    ) {
                        history.replaceState({}, '', '/');
                        setRoute('/');
                    }
                } else if (!['/login', '/signin', '/signup'].includes(location.pathname)) {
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
                if ((await currentIdentity())?.id === identity.id) return;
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
            className="info-style form-select language-select w-auto"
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
                <LoginPage signup={route === '/signup'} picker={languagePicker} />
            </LanguageContext.Provider>
        );
    const visibleMenu = menuItems.filter(
        ({ path }) => sidebarRoutes.includes(path) && (admin || userRoutes.includes(path)),
    );
    const activeRoute =
        (!admin && !userRoutes.includes(route)) || authPaths.includes(route) ? '/' : route;
    const tabs = admin ? ['/', '/customers', '/cash-book', '/users'] : userRoutes;
    const more = language === 'gu' ? 'વધુ' : language === 'hi' ? 'और' : 'More';
    const go = (path: string) => {
        sheet.current?.close();
        navigateClientSide(path);
        window.scrollTo({ top: 0, behavior: 'instant' });
    };
    const logout = language === 'gu' ? 'સાઇન આઉટ' : language === 'hi' ? 'साइन आउट' : 'Sign out';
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
                        {menuItems
                            .filter((item) => tabs.includes(item.path))
                            .map(({ path, icon: Icon, label }) => (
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
                                    {t(
                                        path === '/'
                                            ? 'હોમ'
                                            : path === '/customers'
                                              ? 'ગ્રાહકો'
                                              : label,
                                    )}
                                </a>
                            ))}
                        {admin && (
                            <button
                                type="button"
                                aria-haspopup="dialog"
                                data-active={!tabs.includes(activeRoute)}
                                onClick={() => sheet.current?.showModal()}
                            >
                                <LayoutGrid size={21} />
                                {more}
                            </button>
                        )}
                    </nav>
                </aside>
                {admin && (
                    <dialog
                        ref={sheet}
                        className="app-menu"
                        aria-label={more}
                        onClick={(e) => {
                            if (e.target === e.currentTarget) sheet.current?.close();
                        }}
                    >
                        <section>
                            <header>
                                <strong>{more}</strong>
                                <button
                                    type="button"
                                    aria-label={
                                        language === 'gu'
                                            ? 'બંધ કરો'
                                            : language === 'hi'
                                              ? 'बंद करें'
                                              : 'Close'
                                    }
                                    onClick={() => sheet.current?.close()}
                                >
                                    <X size={20} />
                                </button>
                            </header>
                            <nav>
                                {menuItems
                                    .filter((item) => !tabs.includes(item.path))
                                    .map(({ path, icon: Icon, label }) => (
                                        <a
                                            key={path}
                                            href={path}
                                            aria-current={activeRoute === path ? 'page' : undefined}
                                            onClick={(event) => {
                                                event.preventDefault();
                                                go(path);
                                            }}
                                        >
                                            <Icon size={20} />
                                            {t(label)}
                                        </a>
                                    ))}
                            </nav>
                        </section>
                    </dialog>
                )}
                <main className="main flex-fill">
                    <header className="top account-top">
                        <div className="mobile-logo d-lg-none">
                            <Brand />
                        </div>
                        <div className="top-title">
                            <b className="d-none d-lg-block">{tagline[language]}</b>
                        </div>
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
                        <AppContent route={activeRoute} />
                    </section>
                </main>
            </div>
        </LanguageContext.Provider>
    );
}
