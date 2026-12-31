'use client';
import { SiteNav } from './SiteNav';
import { SearchSelect } from '@/components/common/SearchSelect';

import { useEffect, useState } from 'react';
import { Brand, brandName, tagline } from './Brand';
import { menuItems } from './menu';
import { LanguageContext, translator, type Language } from './language';
import { navigateClientSide } from '@/lib/utils/navigation';
import { initialize } from '@/lib/db';

import { AppContent } from '@/components/AppContent';
import { useBookSync } from '@/lib/sync/useBookSync';

import { VerificationPage } from '../auth/VerificationPage';
import { ForgotPasswordPage } from '../auth/ForgotPasswordPage';
import { LoginPage } from '../auth/LoginPage';
import { currentIdentity, signOut, type Identity } from '@/lib/localAuth';
import { SettingsPage, settingsTitle, usePreferences } from './SettingsPage';
import { LogOut, Settings } from 'lucide-react';
const userRoutes = [
    '/admin',
    '/admin/customers',
    '/admin/invoices',
    '/admin/backup',
    '/admin/settings',
];
const adminRoutes = ['/admin', '/admin/users', '/admin/backup', '/admin/settings'];
const routesFor = (role: Identity['role']) => (role === 'admin' ? adminRoutes : userRoutes);
const authPaths = [
    '/admin/login',
    '/admin/signin',
    '/admin/signup',
    '/admin/forgot-password',
    '/admin/verify-otp',
];
export function AppShell() {
    const [identity, setIdentity] = useState<Identity | null>(null);
    const { language, setSignupLanguage } = usePreferences(identity);
    const t = translator(language);
    useEffect(() => {
        document.documentElement.lang = language;
        document.title = brandName[language] + ' | ' + tagline[language];
    }, [language]);
    const [route, setRoute] = useState('/admin');
    const [startup, setStartup] = useState<'loading' | 'ready' | 'error'>('loading');
    const [startupError, setStartupError] = useState('');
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
                    if (!routesFor(account.role).includes(location.pathname)) {
                        history.replaceState({}, '', '/admin');
                        setRoute('/admin');
                    }
                } else if (!account && !authPaths.includes(location.pathname)) {
                    history.replaceState({}, '', '/admin/login');
                    setRoute('/admin/login');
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
                    if (JSON.stringify(next) !== JSON.stringify(identity)) setIdentity(next);
                    return;
                }
            } catch {}
            location.replace('/admin/login');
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
            triggerId="language-picker"
            className="info-style form-select language-select w-100"
            aria-label={t('ભાષા')}
            value={language}
            onChange={(event) => setSignupLanguage(event.target.value as Language)}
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
                <SiteNav />
                {route === '/admin/verify-otp' ? (
                    <VerificationPage />
                ) : route === '/admin/forgot-password' ? (
                    <ForgotPasswordPage />
                ) : (
                    <LoginPage signup={route === '/admin/signup'} picker={languagePicker} />
                )}
            </LanguageContext.Provider>
        );
    const logout = language === 'gu' ? 'સાઇન આઉટ' : language === 'hi' ? 'साइन आउट' : 'Sign out';
    const routes = routesFor(identity.role);
    const visibleMenu = menuItems.filter(({ path }) => routes.includes(path));
    const activeRoute = routes.includes(route) ? route : '/admin';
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
                    <nav className="app-tabs d-lg-none" aria-label="Workspace">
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
                                <span>{path === '/admin/customers' ? t('ગ્રાહકો') : t(label)}</span>
                            </a>
                        ))}
                        <a
                            href="/admin/settings"
                            aria-current={activeRoute === '/admin/settings' ? 'page' : undefined}
                            onClick={(e) => {
                                e.preventDefault();
                                go('/admin/settings');
                            }}
                        >
                            <Settings size={21} />
                            <span>{settingsTitle[language]}</span>
                        </a>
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
                        <span className="login-name">{identity.name}</span>
                        <button
                            type="button"
                            className="btn secondary settings-button d-none d-lg-flex"
                            title={settingsTitle[language]}
                            aria-label={settingsTitle[language]}
                            onClick={() => go('/admin/settings')}
                        >
                            <Settings size={18} />
                        </button>
                        <button
                            type="button"
                            aria-label={logout}
                            title={logout}
                            className="btn secondary logout-btn"
                            onClick={() => signOut(identity)}
                        >
                            <LogOut size={17} />
                        </button>
                    </header>
                    <section className="content w-100 mx-auto">
                        {activeRoute === '/admin/settings' ? (
                            <SettingsPage
                                identity={identity}
                                onSave={(prefs) => setIdentity({ ...identity, ...prefs })}
                            />
                        ) : (
                            <AppContent route={activeRoute} identity={identity} />
                        )}
                    </section>
                </main>
            </div>
        </LanguageContext.Provider>
    );
}
