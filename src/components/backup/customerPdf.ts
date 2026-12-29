import { currentIdentity } from '@/lib/localAuth';
import { db, type Customer } from '@/lib/db';
import { download } from '../common/printDocument';

const columns = [
    ['Customer / contact', 190, 'name'],
    ['Mobile number', 142, 'phone'],
    ['Email', 195, 'email'],
    ['Business type', 150, 'businessType'],
    ['GSTIN', 160, 'gstin'],
    ['Address', 165, 'address'],
    ['Product / service', 165, 'product'],
    ['Qty', 72, 'quantity'],
    ['Unit', 85, 'unit'],
    ['Rate (₹)', 106, 'rate'],
    ['Date & time', 170, 'dateTime'],
] as const satisfies readonly (readonly [string, number, keyof Customer])[];

// Use the same A4 resolution as invoices. The previous 15px font was drawn at 2x.
const margin = 40;
const lineHeight = 21;
const padding = 8;
function newPage() {
    const canvas = document.createElement('canvas');
    canvas.width = 1680;
    canvas.height = 2376;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textBaseline = 'middle';
    return ctx;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
    const lines: string[] = [];
    let line = '';
    for (const char of text) {
        if (line && ctx.measureText(line + char).width > width) {
            lines.push(line);
            line = '';
        }
        line += char;
    }
    lines.push(line);
    return lines;
}

function drawRow(ctx: CanvasRenderingContext2D, y: number, lines: string[][], header = false) {
    const height = Math.max(...lines.map((cell) => cell.length)) * lineHeight + 2 * padding;

    ctx.font = (header ? 'bold ' : '') + '15px Arial, sans-serif';
    let x = margin;
    columns.forEach(([, width], index) => {
        ctx.fillStyle = header ? '#eaf0ff' : 'white';
        ctx.fillRect(x, y, width, height);
        ctx.strokeStyle = '#a5b8dd';
        ctx.strokeRect(x, y, width, height);
        ctx.fillStyle = '#18243c';
        lines[index].forEach((line, i) => {
            ctx.fillText(
                line,
                x + padding,
                y + padding + (i + 0.5) * lineHeight,
                width - 2 * padding,
            );
        });
        x += width;
    });
    return y + height;
}

function* pages(records: Customer[]) {
    const headings = columns.map(([label]) => [label]);
    let ctx = newPage();
    let y = drawRow(ctx, margin, headings, true);
    const firstY = y;
    for (const record of records) {
        ctx.font = '15px Arial, sans-serif';
        const lines = columns.map(([, width, key]) => {
            const value = record[key] || '-';
            return wrap(
                ctx,
                key === 'dateTime' ? value.replace('T', ' ') : value,
                width - 2 * padding,
            );
        });
        const count = Math.max(...lines.map((cell) => cell.length));
        const capacity = () =>
            Math.floor((ctx.canvas.height - margin - y - 2 * padding) / lineHeight);
        if (count > capacity() && y > firstY) {
            yield ctx.canvas;
            ctx = newPage();
            y = drawRow(ctx, margin, headings, true);
        }
        for (let offset = 0; offset < count;) {
            if (capacity() < 1) {
                yield ctx.canvas;
                ctx = newPage();
                y = drawRow(ctx, margin, headings, true);
            }
            const end = Math.min(count, offset + capacity());
            y = drawRow(
                ctx,
                y,
                lines.map((cell) => cell.slice(offset, end)),
            );
            offset = end;
        }
    }
    yield ctx.canvas;
}

export async function exportCustomers(accountId: string) {
    const rows = await db.customers.orderBy('dateTime').reverse().toArray();
    await download(
        pages(rows),
        'VeparSutra-Customers-' + new Date().toISOString().slice(0, 10),
        async () => {
            const identity = await currentIdentity();
            return (
                identity?.id === accountId &&
                db.name ===
                    (identity.role === 'user'
                        ? 'rojmel-user-' + identity.id
                        : 'gujarat-digital-khata')
            );
        },
    );
}
