import {
    Headset,
    MessageSquareText,
    Building2,
    HelpCircle,
    ArrowRight,
    BookOpen,
    Mail,
    Phone,
} from 'lucide-react';
import { IconBox } from '../Shared';
import ContactForm from './ContactForm';
export const metadata = { title: 'Contact | VeparSutra' };
export default function Contact() {
    const phone = process.env.SITE_SUPPORT_PHONE;
    const email = process.env.SITE_SUPPORT_EMAIL;
    const whatsapp = process.env.SITE_WHATSAPP?.replace(/\D/g, '');
    return (
        <>
            <section className="hero contact-hero">
                <div className="wrap">
                    <span className="eyebrow">
                        <Headset size={15} />
                        Enterprise & GST support desk
                    </span>
                    <h1>Get in Touch with VeparSutra</h1>
                    <p>
                        Have questions about enterprise plans, GST migration or custom integrations?
                        Tell us how we can help.
                    </p>
                </div>
            </section>
            <section className="band tinted">
                <div className="wrap">
                    <div className="contact-grid">
                        <ContactForm />
                        <aside>
                            {[
                                {
                                    icon: Headset,
                                    title: 'Sales & support desk',
                                    body: 'Ask about pricing, GST billing or help getting your team set up.',
                                    links: (
                                        <>
                                            {phone && (
                                                <a href={'tel:' + phone}>
                                                    <Phone size={14} />
                                                    {phone}
                                                </a>
                                            )}
                                            {email && (
                                                <a href={'mailto:' + email}>
                                                    <Mail size={14} />
                                                    {email}
                                                </a>
                                            )}
                                            {!phone && !email && (
                                                <a href="/plans">
                                                    Compare plans <ArrowRight size={14} />
                                                </a>
                                            )}
                                        </>
                                    ),
                                },
                                {
                                    icon: MessageSquareText,
                                    title: whatsapp
                                        ? 'WhatsApp Business support'
                                        : 'Product support',
                                    body: 'Get help with invoicing, payments or your account.',
                                    links: whatsapp ? (
                                        <a href={'https://wa.me/' + whatsapp}>
                                            Chat on WhatsApp <ArrowRight size={14} />
                                        </a>
                                    ) : (
                                        <a href="/contact?topic=Support#message">
                                            Request support <ArrowRight size={14} />
                                        </a>
                                    ),
                                },
                                {
                                    icon: Building2,
                                    title: 'Enterprise enquiries',
                                    body: 'Planning a move from another billing system? Share your team size, locations and integration requirements.',
                                    links: (
                                        <a href="/contact?topic=Enterprise#message">
                                            Discuss your requirements <ArrowRight size={14} />
                                        </a>
                                    ),
                                },
                            ].map(({ icon, title, body, links }) => (
                                <article key={title} className="panel-card">
                                    <IconBox icon={icon} />
                                    <div>
                                        <h3>{title}</h3>
                                        <p>{body}</p>
                                        {links}
                                    </div>
                                </article>
                            ))}
                        </aside>
                    </div>
                    <div className="notice">
                        <IconBox icon={HelpCircle} />
                        <div>
                            <h3>Looking for instant answers?</h3>
                            <p>Explore the billing tools or review our plans side by side.</p>
                        </div>
                        <div className="actions">
                            <a className="action outline" href="/features#modules">
                                <BookOpen size={16} /> Explore modules
                            </a>
                            <a className="action" href="/plans">
                                See plans
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
