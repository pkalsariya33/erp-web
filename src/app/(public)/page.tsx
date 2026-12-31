import {
    ArrowRight,
    CirclePlay,
    ReceiptText,
    Package,
    Landmark,
    Users,
    MessagesSquare,
    ChartNoAxesCombined,
    Building2,
    ShieldCheck,
    IndianRupee,
    Gauge,
    UserRound,
    Monitor,
    CalendarDays,
} from 'lucide-react';
import { CTA, IconBox, Checklist } from './Shared';
const features = [
    [
        ReceiptText,
        'Smart GST billing & invoicing',
        'Create itemised invoices, apply GST and discounts, and print a clean copy for your customer.',
        ['GST details', 'Tax calculation', 'Invoice printing'],
    ],
    [
        Package,
        'Inventory & stock details',
        'Record item quantities, units and prices as you prepare each invoice.',
        ['Unit price', 'Quantity'],
    ],
    [
        Landmark,
        'Payment tracking',
        'Review payments against your invoices and see how much is still outstanding.',
        [],
    ],
    [
        Users,
        'Multi-user role access',
        'Separate administrative work from everyday billing with dedicated user and admin accounts.',
        [],
    ],
    [
        MessagesSquare,
        'Customer contacts',
        'Keep business names, mobile numbers and email addresses close to each transaction.',
        [],
    ],
] as const;
function Preview() {
    return (
        <div className="panel-card ledger-preview">
            <div className="entry">
                <IconBox icon={ChartNoAxesCombined} />
                <div>
                    <strong>Financial overview</strong>
                    <small>FY 2025–26 · Sample ledger</small>
                </div>
                <em>● Overview</em>
            </div>
            <div className="metrics">
                {[
                    ['Total sales', '₹48,92,450'],
                    ['Net cash flow', '₹14,20,800'],
                ].map(([title, amount]) => (
                    <div key={title}>
                        <small>{title}</small>
                        <strong>{amount}</strong>
                        <div className="meter" />
                    </div>
                ))}
            </div>
            <div className="entry">
                <IconBox icon={ReceiptText} />
                <div>
                    <strong>Invoice #VS-8842</strong>
                    <small>GST invoice · Retail sale</small>
                </div>
                <div>
                    <b>₹2,45,000</b>
                    <small>Paid</small>
                </div>
            </div>
            <div className="entry">
                <IconBox icon={Landmark} />
                <div>
                    <strong>HDFC Bank · Auto receipt</strong>
                    <small>Payment received</small>
                </div>
                <em>Cleared</em>
            </div>
        </div>
    );
}
export default function Home() {
    return (
        <>
            <section className="hero">
                <div className="wrap split">
                    <div>
                        <span className="eyebrow">GST billing & accounting</span>
                        <h1>Automate your business accounting & GST in seconds</h1>
                        <p>
                            From the first invoice to the final payment, manage your sales, customer
                            records and accounts in one place.
                        </p>
                        <div className="actions">
                            <a className="action" href="/admin/signup">
                                Start Free Trial <ArrowRight size={16} />
                            </a>
                            <a href="/features" className="action outline">
                                <CirclePlay size={17} />
                                Explore features
                            </a>
                        </div>
                        <div className="fine">
                            <ShieldCheck size={15} /> Account protection <CalendarDays size={15} />{' '}
                            Financial year reporting
                        </div>
                    </div>
                    <Preview />
                </div>
            </section>
            <div className="wrap highlights home-stats">
                {(
                    [
                        [Building2, '100,000+', 'Active Businesses'],
                        [IndianRupee, '₹50,000 Cr+', 'Invoices Processed'],
                        [ShieldCheck, 'OTP', 'Account Verification'],
                        [Gauge, '99.99%', 'Uptime SLA'],
                    ] as const
                ).map(([icon, label, desc]) => (
                    <div key={label}>
                        <IconBox icon={icon} />
                        <div>
                            <strong>{label}</strong>
                            <small>{desc}</small>
                        </div>
                    </div>
                ))}
                <small className="stats-caption">Illustrative figures</small>
            </div>
            <section className="band tinted" id="features">
                <div className="wrap">
                    <div className="intro">
                        <small>Core capabilities</small>
                        <h2>Precision tools engineered for Indian businesses</h2>
                        <p>
                            Spend less time calculating totals and more time running your business.
                        </p>
                    </div>
                    <div className="tiles features">
                        {features.map(([icon, title, body, tags]) => (
                            <article key={title} className="panel-card">
                                <IconBox icon={icon} />
                                <h3>{title}</h3>
                                <p>{body}</p>
                                {tags.length > 0 && (
                                    <div className="tags">
                                        {tags.map((tag) => (
                                            <span key={tag}>{tag}</span>
                                        ))}
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                </div>
            </section>
            <section className="band">
                <div className="wrap">
                    <div className="intro center">
                        <small>One workspace</small>
                        <h2>Three workflows. One synchronized ledger.</h2>
                        <p>
                            Keep daily billing, account administration and customer records
                            connected.
                        </p>
                    </div>
                    <div className="tiles portals">
                        {(
                            [
                                [
                                    UserRound,
                                    'Billing & operations',
                                    'User',
                                    [
                                        'Create and print GST invoices',
                                        'Record payments',
                                        'Review outstanding balances',
                                    ],
                                ],
                                [
                                    ShieldCheck,
                                    'Account management',
                                    'Admin',
                                    [
                                        'Manage user accounts',
                                        'Review access requests',
                                        'Back up business data',
                                    ],
                                ],
                                [
                                    Monitor,
                                    'Customer records',
                                    'Directory',
                                    [
                                        'Save contact information',
                                        'Organise business details',
                                        'Start an invoice from a customer',
                                    ],
                                ],
                            ] as const
                        ).map(([icon, title, tag, items]) => (
                            <article className="panel-card" key={tag}>
                                <em>{tag}</em>
                                <IconBox icon={icon} />
                                <h3>{title}</h3>
                                <Checklist items={[...items]} />
                            </article>
                        ))}
                    </div>
                </div>
            </section>
            <CTA />
        </>
    );
}
