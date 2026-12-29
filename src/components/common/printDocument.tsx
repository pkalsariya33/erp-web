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
    frame?: { x: number; y: number; width: number; height: number; marginPx: number },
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
    if (frame) {
        // Convert CSS pixels to the drawing coordinates of an A4 sheet.
        const mm = (frame.marginPx * 25.4) / 96;
        const x = (840 * mm) / 210;
        const y = (1188 * mm) / 297;
        c.translate(x, y);
        c.scale((840 - 2 * x) / frame.width, (1188 - 2 * y) / frame.height);
        c.translate(-frame.x, -frame.y);
    }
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
