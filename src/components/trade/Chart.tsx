import { useTranslation } from '../layout/language';
import { formatMoney as money } from '@/lib/utils/format';
import { transactions, type Books } from './Reports';
export function Chart({ books }: { books: Books }) {
    const t = useTranslation();
    const data = transactions(books);
    const year = Number(books.active?.start.slice(0, 4) ?? new Date().getFullYear());
    const months = Array.from({ length: 12 }, (_, i) => {
        const key =
            String(year + Number(i >= 9)) + '-' + String(((i + 3) % 12) + 1).padStart(2, '0');
        const rows = data.filter((r) => r.date.startsWith(key));
        return {
            key,
            income: rows.reduce((s, r) => s + Math.max(r.cash, 0), 0),
            out: rows.reduce((s, r) => s + Math.max(-r.cash, 0), 0),
        };
    });
    const peak = Math.max(1, ...months.flatMap((x) => [x.income, x.out]));
    return (
        <div className="panel">
            <div className="between">
                <h3>{t('Cash flow statement')}</h3>
                <div>
                    <span className="text-success">● {t('Receipts')}</span>　
                    <span className="text-danger">● {t('Payments')}</span>
                </div>
            </div>
            <div className="trade-chart">
                {months.map((m) => (
                    <div
                        key={m.key}
                        title={
                            m.key +
                            ' · ' +
                            t('Receipts') +
                            ' ' +
                            money(m.income) +
                            ' · ' +
                            t('Payments') +
                            ' ' +
                            money(m.out)
                        }
                    >
                        <div>
                            <i style={{ height: (m.income / peak) * 100 + '%' }} />
                            <i style={{ height: (m.out / peak) * 100 + '%' }} />
                        </div>
                        {m.key.slice(5)}
                    </div>
                ))}
            </div>
        </div>
    );
}
