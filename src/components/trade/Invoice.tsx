import { billKinds, links, totals, type Doc } from '@/lib/business';
import { formatMoney as money } from '@/lib/utils/format';
import { useTranslation } from '../layout/language';
import { toast } from 'sonner';

export function invoiceRows(d: Doc, t: (s: string) => string) {
    const a = totals(d);
    const contact = (p: Doc['buyer']) =>
        [p.name, p.address, p.phone, p.gstin && 'GSTIN ' + p.gstin].filter(Boolean).join(' · ');
    return [
        [t(d.kind), d.name, d.date],
        [t('Business profile'), contact(d.seller)],
        [t('Party'), contact(d.buyer)],
        [t('Place of supply'), d.place || '—'],
        ['#', t('Item'), 'HSN', t('Quantity'), t('Rate'), 'GST', t('Taxable')],
        ...d.lines.map((l, i) => [
            String(i + 1),
            l.name,
            l.hsn,
            String(l.qty),
            money(l.rate),
            l.gst + '%',
            money(Math.round(l.qty * l.rate)),
        ]),
        [t('Taxable'), money(a.taxable)],
        ['IGST', money(a.igst)],
        ['CGST', money(a.cgst)],
        ['SGST', money(a.sgst)],
        [t('Total'), money(a.total)],
        ...(billKinds.includes(d.kind) || links[d.kind] || d.kind === 'Loan received'
            ? [[t('Payment'), t(d.bank ? (d.bank === 'cash' ? 'Cash' : 'Bank') : 'Credit')]]
            : []),
        [t('Authorised signature'), ''],
    ];
}
async function download(d: Doc, rows: string[][]) {
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    await document.fonts.ready;
    const canvas = document.createElement('canvas');
    canvas.width = 1240;
    canvas.height = 1754;
    const ctx = canvas.getContext('2d')!;
    let y = 0;
    function start() {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 1240, 1754);
        ctx.fillStyle = '#4056cf';
        ctx.fillRect(60, 55, 1120, 6);
        y = 90;
    }
    async function finish() {
        const page = pdf.addPage([595, 842]);
        const img = await pdf.embedJpg(canvas.toDataURL('image/jpeg', 0.96));
        page.drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
    }
    start();
    for (const [index, row] of rows.entries()) {
        const widths =
            row.length === 7
                ? [60, 310, 145, 115, 170, 110, 210]
                : row.length === 3
                  ? [500, 360, 260]
                  : index < 4
                    ? [300, 820]
                    : [720, 400];
        ctx.font = (index === 0 ? 'bold 32px ' : '23px ') + 'Arial, sans-serif';
        const columns = row.map((cell, i) => {
            const lines = [''];
            for (const c of cell) {
                if (ctx.measureText(lines[lines.length - 1] + c).width > widths[i] - 28)
                    lines.push('');
                lines[lines.length - 1] += c;
            }
            return lines;
        });
        const height = 32 * Math.max(...columns.map((c) => c.length)) + 28;
        if (y + height > 1680) {
            await finish();
            start();
        }
        ctx.fillStyle = index === 4 || index === rows.length - 3 ? '#edf1ff' : '#fff';
        ctx.fillRect(60, y, 1120, height);
        let x = 60;
        ctx.fillStyle = '#182447';
        columns.forEach((lines, i) => {
            lines.forEach((text, j) => ctx.fillText(text, x + 12, y + 36 + 32 * j));
            x += widths[i];
        });
        y += height;
        ctx.fillStyle = '#d9dfed';
        ctx.fillRect(60, y, 1120, 1);
    }
    await finish();
    const a = document.createElement('a');
    a.download = d.name.replace(/[^a-zA-Z0-9_-]/g, '-') + '.pdf';
    a.href = URL.createObjectURL(
        new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function Invoice({ doc, onClose }: { doc: Doc; onClose: () => void }) {
    const t = useTranslation();
    const rows = invoiceRows(doc, t);
    const phone = doc.buyer.phone.replace(/\D/g, '');
    function save(chat = false) {
        if (chat)
            window.open(
                'https://wa.me/' +
                    (phone.length === 10 ? '91' : '') +
                    phone +
                    '?text=' +
                    encodeURIComponent(
                        t(doc.kind) + ' ' + doc.name + ' · ' + money(totals(doc).total),
                    ),
                '_blank',
                'noopener,noreferrer',
            );
        download(doc, rows).catch(() => toast.error(t('PDF failed')));
    }
    return (
        <article className="panel invoice">
            <div className="d-flex flex-wrap gap-2 mb-3 d-print-none">
                <button className="btn secondary" onClick={onClose}>
                    {t('Back')}
                </button>
                <button className="btn" onClick={() => window.print()}>
                    {t('Print')}
                </button>
                <button className="btn secondary" onClick={() => save()}>
                    PDF
                </button>
                {phone && doc.kind === 'Tax invoice' && (
                    <>
                        <button className="btn" onClick={() => save(true)}>
                            PDF + WhatsApp
                        </button>
                        <small>{t('Attach the downloaded PDF in WhatsApp')}</small>
                    </>
                )}
            </div>
            {rows.map((row, i) => (
                <div key={i} className={'invoice-line cols-' + row.length}>
                    {row.map((c, j) => (
                        <span key={j}>{c}</span>
                    ))}
                </div>
            ))}
        </article>
    );
}
