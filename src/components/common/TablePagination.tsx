import { SearchSelect } from '@/components/common/SearchSelect';
import { useTranslation } from '@/components/layout/language';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageSizes } from './tableSettings';

type PaginationProps = {
    current: number;
    pages: number;
    size: number;
    total: number;
    setPage: (page: number) => void;
    setSize: (size: number) => void;
};

export function TablePagination({
    current,
    pages,
    size,
    total,
    setPage,
    setSize,
}: PaginationProps) {
    const t = useTranslation();
    const firstPage = Math.max(1, Math.min(current - 1, pages - 2));

    const start = (current - 1) * size;

    return (
        <div className="table-pages d-flex flex-wrap align-items-center d-print-none">
            <label className="d-flex align-items-center me-auto">
                {t('પેજ દીઠ')}{' '}
                <SearchSelect
                    value={size}
                    onChange={(event) => {
                        setSize(Number(event.target.value));
                        setPage(1);
                    }}
                >
                    {pageSizes.map((n) => (
                        <option key={n}>{n}</option>
                    ))}
                </SearchSelect>
            </label>
            <span aria-live="polite">
                {start + 1}–{Math.min(start + size, total)} / {total}
            </span>
            {pages > 1 && (
                <nav className="table-pagination d-flex ms-auto" aria-label={t('પેજ પસંદ કરો')}>
                    <button
                        type="button"
                        aria-label={t('પાછલું પેજ')}
                        disabled={current === 1}
                        onClick={() => setPage(current - 1)}
                    >
                        <ChevronLeft size={14} aria-hidden="true" />
                    </button>
                    {Array.from({ length: Math.min(3, pages) }, (_, index) => {
                        const number = firstPage + index;

                        return (
                            <button
                                key={number}
                                type="button"
                                aria-current={number === current ? 'page' : undefined}
                                onClick={() => setPage(number)}
                            >
                                {number}
                            </button>
                        );
                    })}
                    <button
                        type="button"
                        aria-label={t('આગળનું પેજ')}
                        disabled={current === pages}
                        onClick={() => setPage(current + 1)}
                    >
                        <ChevronRight size={14} aria-hidden="true" />
                    </button>
                </nav>
            )}
        </div>
    );
}
