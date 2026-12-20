import type { Account, Entry } from '@/types/records';

export async function exportReport(
    result: Entry[],
    accounts: Account[],
    t: (label: string) => string,
) {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(
        result.map((e) => ({
            [t('તારીખ')]: e.date,
            [t('પ્રકાર')]: e.type === 'receipt' ? t('આવક') : t('જાવક'),
            [t('ખાતું')]: accounts.find((a) => a.id === e.accountId)?.name,
            [t('વિગત')]: e.description,
            [t('નંબર')]: e.ref,
            [t('રકમ')]: e.amount / 100,
        })),
    );
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, t('રોજમેળ'));
    XLSX.writeFile(wb, 'rojmel-report.xlsx');
}
