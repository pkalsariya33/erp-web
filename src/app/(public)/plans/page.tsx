'use client';
import { useState } from 'react';
import { BadgeCheck, CircleCheck, ShieldCheck, Star } from 'lucide-react';
import { Checklist } from '../Shared';
const plans = [
    {
        name: 'Starter',
        tag: 'Micro',
        for: 'For freelancers & micro businesses',
        price: 499,
        items: ['1 user', 'GST invoicing', 'Basic reports', 'WhatsApp reminders'],
    },
    {
        name: 'Growth / Pro',
        tag: 'SME',
        for: 'For growing SMEs',
        price: 1299,
        items: [
            '5 users',
            'E-invoicing & e-way bills',
            'Inventory & stock alerts',
            'Bank reconciliation',
            'Admin & vendor portals',
        ],
    },
    {
        name: 'Enterprise',
        tag: 'Scale',
        for: 'For multi-branch enterprises',
        price: 3499,
        items: [
            'Unlimited users',
            'Multi-branch access',
            'Dedicated account manager',
            'Custom API & ERP integrations',
            'Audit logs',
        ],
    },
];
const compare = [
    ['GST Compliance', 'GSTR-1 & 3B', 'Full + E-Invoicing & E-Way', 'Multi-GSTIN Auto-Filing'],
    ['Multi-User Roles', '1 Admin', 'Up to 5 Role-Based Users', 'Unlimited + Custom RBAC'],
    ['Cloud Backup', true, true, 'Real-Time Geo-Redundant'],
    ['24/7 Support', 'Email & Chat', 'Priority Phone & Chat', 'Dedicated Account Manager'],
] as const;
export default function Plans() {
    const [annual, setAnnual] = useState(false);
    return (
        <section className="band plans">
            <div className="wrap">
                <div className="intro center">
                    <span className="eyebrow">VeparSutra · GST billing & accounting</span>
                    <h1>Simple, Transparent Pricing for Every Business</h1>
                    <p>
                        Choose a plan for your team, from everyday billing to multi-branch
                        accounting.
                    </p>
                    <div className="billing">
                        {['Monthly', 'Annual'].map((period, i) => (
                            <button
                                key={period}
                                aria-pressed={annual === !!i}
                                onClick={() => setAnnual(!!i)}
                            >
                                {period}
                                {i === 1 && <em>Save 20%</em>}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="tiles prices">
                    {plans.map(({ name, tag, for: desc, price, items }, i) => (
                        <article className="panel-card" key={name}>
                            {i === 1 && (
                                <span className="popular">
                                    <Star size={13} fill="currentColor" /> Most popular
                                </span>
                            )}
                            <em>{tag}</em>
                            <h3>{name}</h3>
                            <p>{desc}</p>
                            <div className="price">
                                <strong>
                                    ₹
                                    {(annual ? price * 12 * 0.8 : price).toLocaleString('en-IN', {
                                        minimumFractionDigits: annual ? 2 : 0,
                                        maximumFractionDigits: 2,
                                    })}
                                </strong>{' '}
                                /{annual ? 'year' : 'mo'}
                                {i === 2 ? ' + Custom' : ''}
                            </div>
                            <Checklist items={items} />
                            <a
                                className={i === 1 ? 'action' : 'action outline'}
                                href={i === 2 ? '/contact?topic=Enterprise' : '/admin/signup'}
                            >
                                {
                                    [
                                        'Start Free Trial',
                                        'Get Started with Pro',
                                        'Contact Enterprise Sales',
                                    ][i]
                                }
                            </a>
                        </article>
                    ))}
                </div>
                <div className="panel-card comparison">
                    <header className="comparison-head">
                        <div>
                            <h2 id="compare-title">Compare Core Capabilities</h2>
                            <p>
                                Compare GST tools, user roles, cloud backups and support across all
                                three plans.
                            </p>
                        </div>
                        <a className="compare-link" href="/features">
                            <ShieldCheck size={15} /> Explore Features
                        </a>
                    </header>
                    <div tabIndex={0} role="region" aria-label="Compare plans">
                        <table aria-labelledby="compare-title">
                            <thead>
                                <tr>
                                    {['Capability', ...plans.map((p) => p.name)].map((item) => (
                                        <th scope="col" key={item}>
                                            {item}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {compare.map(([label, ...values]) => (
                                    <tr key={label}>
                                        <th scope="row">{label}</th>
                                        {values.map((cell, i) => (
                                            <td key={plans[i].name} data-plan={plans[i].name}>
                                                {cell === true ? (
                                                    <>
                                                        <CircleCheck aria-hidden="true" size={18} />
                                                        <span className="visually-hidden">
                                                            Included
                                                        </span>
                                                    </>
                                                ) : (
                                                    cell
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="notice plan-notice">
                    <BadgeCheck size={19} />
                    <span>
                        <a href="/admin/signup">Start Free Trial</a> · No card required to sign up ·{' '}
                        <a href="/contact">Contact Sales</a>
                    </span>
                </div>
            </div>
        </section>
    );
}
