import { ArrowRight, ShieldCheck, LockKeyhole, CheckCircle2, type LucideIcon } from 'lucide-react';
export function CTA({ about = false, features = false }: { about?: boolean; features?: boolean }) {
    return (
        <section className={about ? 'band about-banner' : 'band'}>
            <div className={'wrap callout' + (about ? ' dark' : '')}>
                <div>
                    {about && (
                        <div className="trust-badges">
                            <span>
                                <ShieldCheck size={13} /> Role-based access
                            </span>
                            <span>
                                <LockKeyhole size={13} /> OTP verification
                            </span>
                        </div>
                    )}
                    <h2>
                        {features
                            ? 'Upgrade Your Business Ledger Today'
                            : about
                              ? 'Enterprise-grade controls, ready for your team.'
                              : 'Ready to modernize your financial ledger?'}
                    </h2>
                    <p>
                        {about
                            ? 'Bring GST billing, customer records and payments together. Give each team member the access they need with VeparSutra.'
                            : 'Manage your invoices, customers and payments in one VeparSutra workspace.'}
                    </p>
                </div>
                <div className="actions">
                    <a className="action" href="/admin/signup">
                        {about || features ? 'Start Free Trial' : 'Create Account'}{' '}
                        <ArrowRight size={16} />
                    </a>
                    {features && (
                        <a href="/plans" className="action outline">
                            View Plans
                        </a>
                    )}
                    {about && (
                        <a href="/contact" className="action outline">
                            Contact Sales
                        </a>
                    )}
                </div>
            </div>
        </section>
    );
}
export function IconBox({ icon: Icon }: { icon: LucideIcon }) {
    return (
        <span className="icon-box">
            <Icon size={21} />
        </span>
    );
}
export function Checklist({ items }: { items: string[] }) {
    return (
        <ul>
            {items.map((item) => (
                <li key={item}>
                    <CheckCircle2 size={15} />
                    {item}
                </li>
            ))}
        </ul>
    );
}
