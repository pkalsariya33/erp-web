import { useState } from 'react';
import { toast } from 'sonner';
import { useTranslation } from '../layout/language';
import type { Account, Entry } from '@/types/records';
import { formatMoney } from '@/lib/utils/format';
import { summarizeEntries } from '@/lib/accounting';

export async function loadLogo() {
    for (const src of ['/veparsutra.svg', '/icon-192.png']) {
        const image = new Image();
        image.src = src;
        try {
            await image.decode();
            return image;
        } catch {
            continue;
        }
    }
    return null;
}

export function startPage(
    canvas: HTMLCanvasElement,
    logo: HTMLImageElement | null | undefined,
    title: string,
    detail: string,
    subtitle: string,
) {
    const theme = getComputedStyle(document.documentElement);
    const color = (name: string) => theme.getPropertyValue(name).trim();
    const navy = color('--brand'),
        blue = color('--brand-soft'),
        ink = color('--ink'),
        green = color('--growth');
    const c = canvas.getContext('2d')!;
    const rule = color('--invoice-rule');
    canvas.width = 1680;
    canvas.height = 2376;
    c.scale(2, 2);
    c.fillStyle = 'white';
    c.fillRect(0, 0, 840, 1188);
    function box(x: number, y: number, w: number, h: number, color = 'white') {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
        c.strokeStyle = rule;
        c.lineWidth = 1;
        c.strokeRect(x, y, w, h);
    }
    function text(
        v: string,
        x: number,
        y: number,
        w: number,
        size = 16,
        bold = false,
        align: CanvasTextAlign = 'left',
        color = ink,
        italic = false,
    ) {
        c.font = (italic ? 'italic ' : '') + (bold ? 'bold ' : '') + size + 'px Arial, sans-serif';
        c.textAlign = align;
        c.fillStyle = color;
        c.fillText(v.replace(/\s*\n\s*/g, ' · '), x, y, w);
    }
    function block(value: string, x: number, y: number, w: number, h: number) {
        let lines: string[] = [];
        let size = 16;
        for (; size >= 10; size--) {
            c.font = size + 'px Arial, sans-serif';
            lines = [];
            for (const paragraph of value.split('\n')) {
                let current = '';
                for (const word of paragraph.split(' ')) {
                    if (current && c.measureText(current + ' ' + word).width > w) {
                        lines.push(current);
                        current = '';
                    }
                    current += (current ? ' ' : '') + word;
                }
                lines.push(current);
            }
            if (lines.length * (size + 3) <= h) break;
        }
        const step = Math.min(h / lines.length, size + 3);
        lines.forEach((s, i) => text(s, x, y + step * (i + 0.8), w, Math.min(size, step * 0.87)));
    }
    box(30, 30, 780, 60, navy);
    if (logo) c.drawImage(logo, 38, 35, 48, 48);
    text('VeparSutra', logo ? 89 : 46, 67, 130, 21, true, 'left', 'white');
    text(title, 414, 69, 338, 27, true, 'center', 'white');
    text(detail, 793, 55, 192, 15, true, 'right', 'white');
    text(subtitle, 793, 75, 192, 15, true, 'right', 'white');
    c.fillStyle = green;
    c.fillRect(30, 86, 780, 5);
    return { c, box, text, block, navy, blue, ink, green, color };
}
export async function download(
    pages: Iterable<HTMLCanvasElement>,
    filename: string,
    canDownload?: () => Promise<boolean>,
) {
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    for (const canvas of pages) {
        const img = await pdf.embedPng(canvas.toDataURL('image/png'));
        pdf.addPage([595.28, 841.89]).drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const blob = new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' });
    if (canDownload && !(await canDownload())) throw Error('Session changed');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace(/[\\/:*?"<>|]/g, '-') + '.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

type Register = { rows: Entry[]; accounts: Account[]; filter: string } & (
    { closing: number; opening?: never } | { opening: number; closing?: never }
);

function* registerPages(
    { rows, accounts, filter, opening, closing }: Register,
    t: (key: string) => string,
    logo: HTMLImageElement | null,
) {
    const names = new Map(accounts.map((a) => [a.id, a.name]));
    const { receipts, payments } = summarizeEntries(rows);
    const perPage = 23;
    const pages = Math.max(1, Math.ceil(rows.length / perPage));
    const edges = [30, 139, 232, 383, 589, 681, 810];
    const labels = ['તારીખ', 'પ્રકાર', 'ખાતું', 'વિગત', 'નંબર', 'રકમ'].map((key) => t(key));
    const canvas = document.createElement('canvas');
    const today = new Date().toLocaleDateString('en-GB');
    for (let page = 0; page < pages; page++) {
        const { box, text, block, navy, blue, green, c } = startPage(
            canvas,
            logo,
            t(closing === undefined ? 'અહેવાલો' : 'રોજમેળ'),
            today,
            page + 1 + ' / ' + pages,
        );
        box(30, 91, 780, 65, blue);
        text(t('વ્યવહાર નોંધપોથી'), 46, 131, 375, 21, true, 'left', navy);
        text(filter, 794, 130, 350, 16, true, 'right', navy);
        function row(values: string[], y: number, header = false) {
            values.forEach((value, i) => {
                const x = edges[i],
                    w = edges[i + 1] - x;
                box(x, y, w, 40, header ? navy : 'white');
                if (header) text(value, x + 6, y + 26, w - 12, 15, true, 'left', 'white');
                else if (i === 5) text(value, x + w - 6, y + 26, w - 12, 15, true, 'right');
                else block(value, x + 6, y + 3, w - 12, 34);
            });
        }
        row(labels, 156, true);
        const entries = rows.slice(page * perPage, (page + 1) * perPage);
        entries.forEach((e, i) =>
            row(
                [
                    e.date,
                    t(e.type === 'receipt' ? 'જમા' : 'ઉપાડ'),
                    names.get(e.accountId) ?? '—',
                    e.description,
                    e.ref || '—',
                    formatMoney(e.amount),
                ],
                196 + i * 40,
            ),
        );
        if (!entries.length) text(t('હજુ કોઈ વ્યવહાર નથી'), 420, 240, 730, 17, false, 'center');
        if (page === pages - 1) {
            const y = 196 + Math.max(entries.length, 1) * 40;
            const amounts =
                closing === undefined
                    ? [[t('પ્રારંભિક સિલક'), formatMoney(opening)]]
                    : [[t('અંતિમ સિલક'), formatMoney(closing)]];
            [
                [t('કુલ આવક'), formatMoney(receipts)],
                [t('કુલ જાવક'), formatMoney(payments)],
                ...amounts,
            ].forEach(([label, value], i) => {
                const x = 30 + i * 260;
                box(x, y, 260, 58, navy);
                text(label, x + 10, y + 23, 240, 15, true, 'left', 'white');
                text(value, x + 10, y + 46, 240, 17, true, 'left', 'white');
            });
            c.fillStyle = green;
            c.fillRect(30, y, 780, 4);
        }
        yield canvas;
    }
}

export function EntryPdfButton(props: Register) {
    const t = useTranslation();
    const [busy, setBusy] = useState(false);
    async function save() {
        setBusy(true);
        try {
            await download(
                registerPages(props, t, await loadLogo()),
                props.closing === undefined
                    ? 'Report' + (props.filter ? '-' + props.filter : '')
                    : 'Cash-Book',
            );
        } catch {
            toast.error(t('PDF ડાઉનલોડ નિષ્ફળ'));
        } finally {
            setBusy(false);
        }
    }
    return (
        <button
            className={props.closing === undefined ? 'btn' : 'btn secondary'}
            disabled={busy}
            onClick={save}
        >
            {busy ? '…' : t('છાપો / PDF')}
        </button>
    );
}
