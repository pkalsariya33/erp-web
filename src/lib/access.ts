export const roles = ['Admin', 'Accountant', 'Viewer'] as const;
export type Role = (typeof roles)[number];
export type User = { name: string; email: string; role: Role };
export function allowed(role: Role, path: string) {
    return role === 'Admin' || !/^\/(?:admin\/)?users\/?$/.test(path.split(/[?#]/)[0]);
}
