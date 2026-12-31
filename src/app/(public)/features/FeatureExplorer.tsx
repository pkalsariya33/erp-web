'use client';
import { useState } from 'react';
import {
    ReceiptText,
    Calculator,
    Package,
    Landmark,
    QrCode,
    Repeat2,
    Truck,
    WifiOff,
    FileCheck2,
    Percent,
    BookOpen,
    ClipboardCheck,
    ChartColumn,
    Wallet,
    Users,
    ChartPie,
} from 'lucide-react';
import { IconBox } from '../Shared';
const categories = ['All Features', 'GST & Billing', 'Inventory', 'Accounting & Bank'];
const cards = [
    {
        category: 1,
        icon: ReceiptText,
        title: '1-Click GST Billing & E-Invoicing',
        body: 'Build an invoice with item quantities, discounts and GST. Review the total before printing a copy for your customer.',
        tags: ['GST details', 'E-way bills', 'Print invoice'],
        rows: [
            ['INV-2026-0842', 'Tax invoice'],
            ['Billed to', 'Patel Industrial Supplies'],
            ['Grand total', '₹1,42,500.00'],
        ],
    },
    {
        category: 1,
        icon: Calculator,
        title: 'Auto GSTR-1, 2B & 3B',
        body: 'Compare invoice totals with return data and identify differences before filing.',
        tags: [],
        rows: [['ITC match', '99.4%']],
    },
    {
        category: 2,
        icon: Package,
        title: 'Multi-Godown Inventory',
        body: 'Compare quantities across locations and identify which warehouse can fulfil an order.',
        tags: [],
        rows: [
            ['Ahmedabad hub', '2,450 units'],
            ['Surat warehouse', '1,840 units'],
        ],
    },
    {
        category: 3,
        icon: Landmark,
        title: 'Real-Time Bank Sync & Receivables',
        body: 'Match incoming payments with invoices and review overdue balances alongside the cash available in your account.',
        tags: ['Bank reconciliation', 'Ageing reports', 'Cash flow'],
        rows: [
            ['30-day cash flow', '+18.4%'],
            ['Receivables', '₹8.42L'],
            ['Payables', '₹3.15L'],
        ],
    },
] as const;
const groups = [
    {
        label: 'Invoicing & POS',
        items: [
            [QrCode, 'UPI dynamic QR', 'Collect the exact invoice amount with a payment QR code.'],
            [
                Repeat2,
                'Recurring billing',
                'Set a billing schedule for regular orders and retainers.',
            ],
            [
                Truck,
                'Delivery challans',
                'Track goods in transit before issuing the final invoice.',
            ],
            [
                WifiOff,
                'Offline billing',
                'Prepare invoices during interruptions and sync when connected.',
            ],
        ],
    },
    {
        label: 'GST & Compliance',
        items: [
            [
                FileCheck2,
                'GST invoices',
                'Record GSTIN, taxable value and tax amounts for each sale.',
            ],
            [Percent, 'Tax breakdown', 'Review CGST, SGST and IGST totals by rate.'],
            [
                BookOpen,
                'Sales register',
                'Group invoices by date and customer for return preparation.',
            ],
            [ClipboardCheck, 'Input tax credit', 'Compare purchases with supplier records.'],
        ],
    },
    {
        label: 'Reports & BI',
        items: [
            [ChartColumn, 'Sales reports', 'Compare sales across financial periods.'],
            [Wallet, 'Cash flow', 'Review collections and outgoing payments.'],
            [Users, 'Customer balances', 'Identify outstanding amounts by customer.'],
            [ChartPie, 'Stock summary', 'Compare product quantities across locations.'],
        ],
    },
] as const;
export function FeatureExplorer() {
    const [category, setCategory] = useState(0);
    const [group, setGroup] = useState(0);
    return (
        <section className="wrap explorer" id="capabilities">
            <div className="feature-switch" role="group" aria-label="Filter features">
                {categories.map((label, i) => (
                    <button
                        key={label}
                        aria-pressed={category === i}
                        onClick={() => setCategory(i)}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="tiles capability-grid" aria-live="polite">
                {cards
                    .filter((item) => !category || item.category === category)
                    .map(({ icon, title, body, tags, rows }) => (
                        <article
                            className="panel-card"
                            key={title}
                            data-category={category}
                            data-wide={!!tags.length}
                        >
                            <div>
                                <IconBox icon={icon} />
                                <h3>{title}</h3>
                                <p>{body}</p>
                                {!!tags.length && (
                                    <div className="tags">
                                        {tags.map((tag) => (
                                            <span key={tag}>{tag}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <dl aria-label="Example data">
                                {rows.map(([key, value]) => (
                                    <div key={key}>
                                        <dt>{key}</dt>
                                        <dd>{value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </article>
                    ))}
            </div>
            <section className="panel-card module-guide" id="modules">
                <div className="module-top">
                    <div>
                        <h2>Explore Every Module in Detail</h2>
                        <p>Choose a module to explore its tools.</p>
                    </div>
                    <div className="feature-switch" role="group" aria-label="Select module">
                        {groups.map(({ label }, i) => (
                            <button
                                key={label}
                                aria-pressed={group === i}
                                onClick={() => setGroup(i)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="module-list" aria-live="polite">
                    {groups[group].items.map(([Icon, title, body]) => (
                        <article key={title}>
                            <Icon size={21} />
                            <h3>{title}</h3>
                            <p>{body}</p>
                        </article>
                    ))}
                </div>
            </section>
        </section>
    );
}
