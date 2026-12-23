import { startPage } from '../common/printDocument';
import { type Invoice, totals, lineAmount, inWords, money, paise } from './model';
const date = (v: string) => v.split('-').reverse().join('-');
export const pageSize = 10;
export function draw(
    canvas: HTMLCanvasElement,
    d: Invoice,
    page: number,
    logo?: HTMLImageElement | null,
) {
    const a = totals(d),
        pages = Math.ceil(d.items.length / pageSize),
        last = page === pages - 1;
    const { c, box, text, block, navy, blue, ink, green, color } = startPage(
        canvas,
        logo,
        d.title,
        'INVOICE NO : ' + d.number,
        'DATE : ' + date(d.date),
    );
    box(30, 91, 780, 137);
    text(d.company, 420, 126, 748, 32, true, 'center', navy);
    [d.address, 'GSTIN: ' + d.gstin, 'Email ID: ' + d.email, 'PAN NO. ' + d.pan].forEach((s, i) =>
        text(s, 420, 150 + 21 * i, 742, i === 0 ? 18 : 16, false, 'center'),
    );
    box(30, 228, 398, 154, blue);
    box(428, 228, 382, 154, blue);
    text('Bill To: ' + d.billTo, 37, 255, 382, 19, true, 'left', navy);
    text([d.party, d.buyerPhone].filter(Boolean).join(' · '), 37, 277, 382);
    block('ADDRESS: ' + d.buyerAddress, 37, 282, 382, 49);
    text('Email ID: ' + d.buyerEmail, 37, 349, 382);
    text('GSTIN: ' + d.buyerGstin, 37, 370, 382);
    text('Payment Due Date: ' + date(d.due), 437, 302, 362);
    text('Payment Mode: ' + d.mode, 437, 326, 362);
    const edges = [30, 428, 518, 592, 684, 810];
    const bottom = last ? 778 : 1094;
    ['Description', 'HSN Code', 'Qty', 'Rate', 'Amount'].forEach((label, i) => {
        const x = edges[i],
            w = edges[i + 1] - x;
        box(x, 382, w, 40, navy);
        box(x, 422, w, bottom - 422);
        text(label, i ? x + w / 2 : x + 6, 408, w - 10, 15, true, i ? 'center' : 'left', 'white');
    });
    d.items.slice(page * pageSize, (page + 1) * pageSize).forEach((l, i) => {
        const y = 426 + i * 32;
        block(l.description, 36, y, 386, 31);
        [l.hsn, l.qty, money(paise(l.rate)), money(lineAmount(l))].forEach((v, j) =>
            text(v, edges[j + 2] - 6, y + 21, edges[j + 2] - edges[j + 1] - 12, 15, false, 'right'),
        );
    });
    if (last) {
        box(518, 754, 166, 24);
        box(684, 754, 126, 24);
        text('Total', 524, 772, 155, 15, true);
        text(money(a.subtotal), 804, 772, 114, 15, true, 'right');
        box(30, 778, 398, 151, blue);
        text('Terms & conditions', 37, 803, 382, 16, true, 'left', navy);
        block(d.terms, 37, 810, 382, 111);
        box(428, 778, 382, 112);
        box(428, 890, 382, 39, navy);
        function summary(label: string, value: number, y: number, color = ink) {
            text(label, 435, y, 209, 16, true, 'left', color);
            text(money(value), 802, y, 149, 16, true, 'right', color);
        }
        summary('Add : ' + d.tax + ' @ ' + d.percent + '%', a.tax, 802);
        summary('Balance Received :', paise(d.received), 851, color('--success'));
        summary('Balance Due :', a.balance, 880);
        summary('Grand Total', a.grand, 916, 'white');
        c.fillStyle = green;
        c.fillRect(428, 890, 382, 4);
        box(30, 929, 780, 66);
        text('Total Amount (₹ - In Words):', 37, 951, 756, 15, true, 'left', ink, true);
        block(d.words || inWords(a.grand), 37, 955, 763, 36);
        box(30, 995, 780, 161);
        text(d.signature, 37, 1039, 760, 17, true, 'left', ink, true);
        text(d.signer, 37, 1146, 760, 16, true, 'left', ink, true);
    } else text('Continued…', 804, 1125, 300, 16, true, 'right');
    if (pages > 1) text(page + 1 + ' / ' + pages, 804, 1177, 120, 13, false, 'right');
}
