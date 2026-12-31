'use client';
import { useState, useEffect, type FormEvent } from 'react';
import { Send, ShieldCheck } from 'lucide-react';
import { topics } from './topics';
export default function ContactForm() {
    const [topic, setTopic] = useState(topics[0]);
    const [state, setState] = useState('idle');
    useEffect(() => {
        const value = new URLSearchParams(location.search).get('topic');
        if (value && topics.includes(value)) setTopic(value);
    }, []);
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        if (state === 'busy') return;
        setState('busy');
        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(Object.fromEntries(new FormData(form))),
            });
            if (!response.ok) {
                setState(response.status === 400 ? 'invalid' : 'error');
                return;
            }
            form.reset();
            setTopic(topics[0]);
            setState('sent');
        } catch {
            setState('error');
        }
    }
    return (
        <form className="panel-card" id="message" onSubmit={submit}>
            <h2>Send us a message</h2>
            <p>Share your requirements and a work email where we can reach you.</p>
            <div className="fields">
                <label>
                    <span>Full name</span>
                    <input
                        name="name"
                        autoComplete="name"
                        required
                        maxLength={100}
                        placeholder="Aarav Sharma"
                    />
                </label>
                <label>
                    <span>Work email</span>
                    <input
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        maxLength={254}
                        placeholder="aarav@company.in"
                    />
                </label>
                <label>
                    <span>Business phone</span>
                    <div className="phone">
                        <b>+91</b>
                        <input
                            name="phone"
                            type="tel"
                            autoComplete="tel-national"
                            pattern="[6-9][0-9]{9}"
                            required
                            maxLength={10}
                            placeholder="9876543210"
                        />
                    </div>
                </label>
                <label>
                    <span>Inquiry type</span>
                    <select name="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                        {topics.map((t) => (
                            <option key={t}>{t}</option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>Message</span>
                    <textarea
                        name="message"
                        required
                        maxLength={3000}
                        rows={6}
                        placeholder="Tell us about your GST billing needs, team size or integrations…"
                    />
                </label>
            </div>
            <div className="actions">
                <small>
                    <ShieldCheck size={15} /> Please omit passwords and OTPs.
                </small>
                <button className="action" disabled={state === 'busy'}>
                    {state === 'busy' ? 'Sending…' : 'Send Message'}
                    <Send size={15} />
                </button>
            </div>
            {state === 'sent' ? (
                <p role="status">Thank you. Your enquiry has been received.</p>
            ) : state === 'invalid' || state === 'error' ? (
                <p role="alert">
                    {state === 'invalid'
                        ? 'Check your contact details and message.'
                        : 'Could not save your enquiry. Please try again later.'}
                </p>
            ) : null}
        </form>
    );
}
