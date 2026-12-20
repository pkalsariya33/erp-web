export const roles = ['Admin', 'Accountant', 'Viewer'] as const;
export type Role = (typeof roles)[number];
export type User = { name: string; email: string; role: Role };
export function allowed(role: Role, path: string) {
    if (role === 'Admin') return true;
    if (['/users', '/settings', '/backup'].includes(path)) return false;
    return role !== 'Viewer' || !['/cash-book', '/accounts'].includes(path);
}
