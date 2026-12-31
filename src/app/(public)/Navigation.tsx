'use client';
import { SiteNav, siteLinks } from '@/components/layout/SiteNav';
function Logo() {
    return (
        <a className="site-logo" href="/">
            <span className="brand-mark" />
            VeparSutra
        </a>
    );
}
export function Header() {
    return (
        <header className="site-head">
            <div className="wrap">
                <Logo />
                <SiteNav />
                <div className="actions">
                    <a className="action outline" href="/admin/signin">
                        Sign In
                    </a>
                    <a className="action" href="/admin/signup">
                        Start Free Trial
                    </a>
                </div>
            </div>
        </header>
    );
}
export function Footer() {
    return (
        <footer className="site-foot">
            <div className="wrap">
                <div>
                    <Logo />
                    <nav>
                        {siteLinks.map(([url, label]) => (
                            <a key={url} href={url}>
                                {label === 'Plans' ? 'Plans & Pricing' : label}
                            </a>
                        ))}
                        <a href="/admin/signin">Sign In</a>
                        <a href="/admin/signup">Sign Up</a>
                    </nav>
                </div>
                <div>
                    <span>© {new Date().getFullYear()} VeparSutra. All rights reserved.</span>
                    <span>GST Billing & Accounting</span>
                </div>
            </div>
        </footer>
    );
}
