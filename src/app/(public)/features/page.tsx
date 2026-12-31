import { ArrowRight, ShieldCheck, Users, BriefcaseBusiness } from 'lucide-react';
import { CTA } from '../Shared';
import { FeatureExplorer } from './FeatureExplorer';
export const metadata = {
    title: 'Features | VeparSutra',
    description: 'Explore GST billing, inventory, payments and reporting in VeparSutra.',
};
export default function Features() {
    return (
        <div className="feature-page">
            <section className="hero">
                <div className="wrap center">
                    <span className="eyebrow">VeparSutra · Built for Indian businesses</span>
                    <h1>
                        Every Financial Workflow,
                        <br /> Unified in One Ledger
                    </h1>
                    <p>
                        Explore how GST invoicing, inventory and payments fit together, from the
                        first sale to the final bank entry.
                    </p>
                    <div className="actions">
                        <a className="action" href="#capabilities">
                            Explore Capabilities <ArrowRight size={16} />
                        </a>
                        <a
                            className="action outline"
                            href="/contact?topic=Sales%20%26%20Demo#message"
                        >
                            Book a Guided Demo
                        </a>
                    </div>
                </div>
            </section>
            <FeatureExplorer />
            <section className="wrap audiences">
                <div className="intro center">
                    <h2>Dedicated Portals for Every Stakeholder</h2>
                    <p>See how each team works with the same business records.</p>
                </div>
                <div className="tiles">
                    {(
                        [
                            [
                                ShieldCheck,
                                'Admin portal',
                                'Founders & finance leads',
                                'Manage users, review access requests and back up business records.',
                            ],
                            [
                                Users,
                                'User portal',
                                'Sales & billing staff',
                                'Create invoices, record payments and check customer balances.',
                            ],
                            [
                                BriefcaseBusiness,
                                'Vendor & CA portal',
                                'Suppliers & auditors',
                                'Explore ledger sharing and document exchange with your accountant.',
                            ],
                        ] as const
                    ).map(([Icon, label, title, body]) => (
                        <article key={label} className="panel-card">
                            <Icon size={19} />
                            <em>{label}</em>
                            <h3>{title}</h3>
                            <p>{body}</p>
                        </article>
                    ))}
                </div>
            </section>
            <p className="wrap center feature-note">
                Illustrative workflows and sample figures.{' '}
                <a href="/contact">Confirm module availability with sales</a> before choosing a
                plan.
            </p>
            <CTA features />
        </div>
    );
}
