import { currentIdentity, listUsers } from '@/lib/localAuth';
import { download, loadLogo, startPage } from '../common/printDocument';

export async function adminPdf(adminId: string) {
    const [directory, logo] = await Promise.all([listUsers(), loadLogo()]);
    const users = directory.filter((row) => row.id !== null && row.role === 'user');
    const date = new Date();
    function* pages() {
        const size = 25;
        const count = Math.max(1, Math.ceil(users.length / size));
        for (let page = 0; page < count; page++) {
            const canvas = document.createElement('canvas');
            const { box, text, blue } = startPage(
                canvas,
                logo,
                'Users',
                date.toLocaleDateString('en-IN'),
                page + 1 + ' / ' + count,
            );
            function row(cells: string[], index: number) {
                let x = 30;
                const y = 110 + index * 40;
                cells.forEach((value, i) => {
                    const width = [240, 160, 380][i];
                    box(x, y, width, 40, index ? 'white' : blue);
                    text(value, x + 10, y + 25, width - 20, 15, index === 0);
                    x += width;
                });
            }
            row(['Full name', 'Mobile number', 'Email / ID'], 0);
            users
                .slice(page * size, (page + 1) * size)
                .forEach((user, i) =>
                    row([user.name || '-', user.phone || '-', user.login || '-'], i + 1),
                );
            yield canvas;
        }
    }
    await download(pages(), 'VeparSutra-Users-' + date.toISOString().slice(0, 10), async () => {
        const identity = await currentIdentity();
        return identity?.role === 'admin' && identity.id === adminId;
    });
}
