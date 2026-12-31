import Image from 'next/image';
import {
    ShieldCheck,
    Rocket,
    SlidersHorizontal,
    Globe2,
    Zap,
    ReceiptText,
    ChartNoAxesCombined,
    Building2,
    Sparkles,
    BadgeCheck,
    Headset,
    CloudCheck,
} from 'lucide-react';
import { CTA, IconBox } from '../Shared';
export const metadata = { title: 'About Us | VeparSutra' };
export default function About() {
    return (
        <>
            <section className="hero">
                <div className="wrap center">
                    <span className="eyebrow">Our mission & story</span>
                    <h1>Empowering Indian Businesses with Intelligent Financial Tools</h1>
                    <p>
                        We build VeparSutra for people who need to send invoices, collect payments
                        and keep accurate records in the language they use every day.
                    </p>
                </div>
            </section>
            <section className="band">
                <div className="wrap split story">
                    <div>
                        <div className="intro">
                            <small>
                                <Sparkles size={14} /> The VeparSutra evolution
                            </small>
                            <h2>Replacing clunky legacy software with automated precision.</h2>
                        </div>
                        <p>
                            For many Indian businesses, billing still means switching between
                            desktop software, paper registers and spreadsheets. By the time the
                            books are updated, the day’s numbers have already changed.
                        </p>
                        <p>
                            <strong>VeparSutra</strong> brings customer records, GST invoices and
                            payments together. Create an invoice, record a payment and see the
                            outstanding balance without entering the same details twice.
                        </p>
                        <div className="actions">
                            <span>
                                <Zap size={16} />{' '}
                                <span>
                                    Live balances
                                    <small>Track invoices and see what remains unpaid.</small>
                                </span>
                            </span>
                            <span>
                                <ReceiptText size={16} />{' '}
                                <span>
                                    GST-ready billing
                                    <small>
                                        Review item taxes and invoice totals before printing.
                                    </small>
                                </span>
                            </span>
                        </div>
                    </div>
                    <figure className="panel-card">
                        <Image
                            src="/office-team.jpg"
                            width={1000}
                            height={670}
                            unoptimized
                            alt="Colleagues working together in a shared office"
                        />
                        <figcaption>
                            <IconBox icon={ChartNoAxesCombined} />
                            <span>
                                <small>Annual invoice value · Example</small>
                                <strong>₹42,000+ Cr</strong>
                            </span>
                            <em>
                                <BadgeCheck size={14} /> GST billing
                            </em>
                        </figcaption>
                    </figure>
                </div>
            </section>
            <section className="band tinted reliability">
                <div className="wrap">
                    <div className="intro center">
                        <h2>Scale Engineered for Reliability</h2>
                        <p>Illustrative figures for a nationwide billing platform.</p>
                    </div>
                    <div className="highlights">
                        {(
                            [
                                [Building2, '100,000+', 'Businesses'],
                                [Globe2, '28+', 'States Covered'],
                                [CloudCheck, '99.99%', 'Cloud Reliability'],
                                [Headset, '24/7', 'Priority Support'],
                            ] as const
                        ).map(([icon, title, text]) => (
                            <article className="panel-card" key={title}>
                                <IconBox icon={icon} />
                                <strong>{title}</strong>
                                <small>{text}</small>
                            </article>
                        ))}
                    </div>
                </div>
            </section>
            <section className="band">
                <div className="wrap">
                    <div className="intro">
                        <small>Our principles</small>
                        <h2>Built on unyielding financial rigor.</h2>
                    </div>
                    <div className="tiles principles">
                        {(
                            [
                                [
                                    ShieldCheck,
                                    'Account Security',
                                    'You decide who handles billing and who manages accounts. Separate roles keep administrative controls with your team leads.',
                                ],
                                [
                                    SlidersHorizontal,
                                    'Radical Simplicity',
                                    'Start an invoice directly from a customer record. Reuse saved details, add items and review the total before printing.',
                                ],
                                [
                                    Rocket,
                                    "Built for India's Growth",
                                    'From a local shop to a growing distributor, your team can bill in rupees, track GST and work in English, Gujarati or Hindi.',
                                ],
                            ] as const
                        ).map(([icon, title, text]) => (
                            <article className="panel-card" key={title}>
                                <IconBox icon={icon} />
                                <h3>{title}</h3>
                                <p>{text}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>
            <CTA about />
        </>
    );
}
