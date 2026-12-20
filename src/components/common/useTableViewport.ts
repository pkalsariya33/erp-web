import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { visibleRows } from './tableSettings';

export function usePrintMode() {
    const [printing, setPrinting] = useState(false);

    useEffect(() => {
        const before = () => flushSync(() => setPrinting(true));
        const after = () => setPrinting(false);

        window.addEventListener('beforeprint', before);
        window.addEventListener('afterprint', after);

        return () => {
            window.removeEventListener('beforeprint', before);
            window.removeEventListener('afterprint', after);
        };
    }, []);

    return printing;
}

export function useTableViewport(displayed: readonly unknown[], printing: boolean) {
    const viewport = useRef<HTMLDivElement>(null);
    // Measure actual rows because descriptions and cash book actions wrap.
    useLayoutEffect(() => {
        const box = viewport.current;

        if (!box || printing || displayed.length <= visibleRows) return;

        const table = box.querySelector('table')!;
        const firstTen = Array.from(table.tBodies[0].rows).slice(0, visibleRows);
        const measure = () => {
            const height =
                firstTen[visibleRows - 1].getBoundingClientRect().bottom -
                table.getBoundingClientRect().top;

            box.style.maxHeight = Math.ceil(height + box.offsetHeight - box.clientHeight) + 'px';
        };
        const observer = new ResizeObserver(measure);

        observer.observe(table);
        firstTen.forEach((row) => observer.observe(row));
        measure();

        return () => {
            observer.disconnect();
            box.style.maxHeight = '';
        };
    }, [displayed]);

    return viewport;
}
