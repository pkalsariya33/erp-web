'use client';

import { useLayoutEffect, useState, type ReactNode } from 'react';
import { TablePagination } from './TablePagination';
import { defaultPageSize, visibleRows } from './tableSettings';
import { usePrintMode, useTableViewport } from './useTableViewport';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

import { useLanguage } from '@/components/layout/language';

type Column<T> = {
    header: string;
    sortable?: boolean;
    amount?: boolean;
    sortValue?: (row: T) => string | number;
    render: (row: T) => ReactNode;
};

export function DataTable<T extends { id: string }>({
    rows,
    columns,
    emptyMessage,
    filters,
}: {
    rows: readonly T[];
    columns: Column<T>[];
    emptyMessage: string;
    filters?: ReactNode;
}) {
    const language = useLanguage();
    const collator = new Intl.Collator(language + '-IN', { numeric: true });
    const [sort, setSort] = useState<{ header: string; descending: boolean }>();
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(defaultPageSize);
    const printing = usePrintMode();
    const pages = Math.max(1, Math.ceil(rows.length / size));
    const current = Math.min(page, pages);
    const start = (current - 1) * size;
    const column = columns.find((c) => c.header === sort?.header);
    const sorted = column
        ? rows
              .map((row) => ({ row, value: (column.sortValue ?? column.render)(row) }))
              .sort(({ value: a }, { value: b }) => {
                  const comparison =
                      typeof a === 'number' && typeof b === 'number'
                          ? a - b
                          : collator.compare(String(a), String(b));

                  return sort?.descending ? -comparison : comparison;
              })
              .map((item) => item.row)
        : rows;
    const displayed = printing ? sorted : sorted.slice(start, start + size);

    const viewport = useTableViewport(displayed, printing);

    useLayoutEffect(() => {
        if (viewport.current) viewport.current.scrollTop = 0;
        if (page > pages) setPage(pages);
    }, [page, pages, size, sort]);

    function toggleSort(header: string) {
        setPage(1);
        if (sort?.header !== header) setSort({ header, descending: false });
        else if (!sort.descending) setSort({ header, descending: true });
        else setSort(undefined);
    }

    return (
        <>
            <div ref={viewport} className="table-responsive tbl-info">
                <table className="table align-middle m-0">
                    <thead>
                        {filters && (
                            <tr className="table-filters d-print-none">
                                <th colSpan={columns.length}>{filters}</th>
                            </tr>
                        )}
                        <tr>
                            {columns.map(({ header, amount, sortable = true }) => {
                                if (!sortable)
                                    return (
                                        <th key={header} scope="col">
                                            {header}
                                        </th>
                                    );

                                const active = sort?.header === header;
                                const Icon = active
                                    ? sort.descending
                                        ? ArrowDown
                                        : ArrowUp
                                    : ArrowUpDown;

                                return (
                                    <th
                                        key={header}
                                        scope="col"
                                        className={amount ? 'amt' : undefined}
                                        aria-sort={
                                            active
                                                ? sort.descending
                                                    ? 'descending'
                                                    : 'ascending'
                                                : undefined
                                        }
                                    >
                                        <button
                                            type="button"
                                            className="table-sort"
                                            onClick={() => toggleSort(header)}
                                        >
                                            {header}{' '}
                                            <Icon
                                                size={13}
                                                aria-hidden="true"
                                                className="d-print-none"
                                            />
                                        </button>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {displayed.map((row) => (
                            <tr key={row.id}>
                                {columns.map(({ header, amount, render }) => (
                                    <td
                                        key={header}
                                        data-label={header}
                                        className={amount ? 'amt' : undefined}
                                    >
                                        {render(row)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {rows.length > visibleRows && (
                <TablePagination
                    current={current}
                    pages={pages}
                    size={size}
                    total={rows.length}
                    setPage={setPage}
                    setSize={setSize}
                />
            )}
            {!rows.length && <div className="empty">{emptyMessage}</div>}
        </>
    );
}
