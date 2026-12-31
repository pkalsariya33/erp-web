'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Layers3, Tags, Info, MessageCircle } from 'lucide-react';
export const siteLinks = [
    ['/', 'Home', House],
    ['/features', 'Features', Layers3],
    ['/plans', 'Plans', Tags],
    ['/about', 'About Us', Info],
    ['/contact', 'Contact', MessageCircle],
] as const;
export function SiteNav() {
    const path = usePathname();
    return (
        <nav className="site-nav" aria-label="Main navigation">
            {siteLinks.map(([url, label, Icon]) => (
                <Link key={url} href={url} aria-current={path === url ? 'page' : undefined}>
                    <Icon size={21} aria-hidden="true" />
                    {label}
                </Link>
            ))}
        </nav>
    );
}
