import type { Account, Entry } from '@/types/records';

export async function exportReport(result: Entry[], accounts: Account[]) {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(
        result.map((e) => ({
            તારીખ: e.date,
            પ્રકાર: e.type === 'receipt' ? 'આવક' : 'જાવક',
            ખાતું: accounts.find((a) => a.id === e.accountId)?.name,
            વિગત: e.description,
            નંબર: e.ref,
            રકમ: e.amount / 100,
        })),
    );
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, 'રોજમેળ');
    XLSX.writeFile(wb, 'rojmel-report.xlsx');
}
