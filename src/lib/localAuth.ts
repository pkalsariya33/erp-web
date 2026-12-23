export type Role = 'admin' | 'user';
export type Identity = { role: Role; login: string; name: string; id: string };
export type UserSession = {
    id: string;
    userId: string;
    started: number;
    ended: number;
    reason: 'logout' | 'replaced' | 'reset' | 'expired';
};
export type UserChange =
    | { action: 'add'; name: string; email: string; password: string }
    | { action: 'email'; user: Identity; email: string }
    | { action: 'password'; user: Identity; password: string };

async function request<T>(body: object): Promise<T> {
    const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-erp': 'auth' },
        body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
}
export const hasAdmin = () => request<boolean>({ action: 'status' });
export const registeredLogin = () => request<string | null>({ action: 'registration' });
export const currentIdentity = () => request<Identity | null>({ action: 'identity' });
export const signIn = (login: string, password: string) =>
    request<boolean>({ action: 'signin', login, password });
export const signUp = (login: string, password: string) =>
    request<boolean>({ action: 'signup', login, password });
export const saveUser = (change: UserChange) => request<string>(change);
export const trackingData = () =>
    request<{ users: Identity[]; sessions: UserSession[] }>({ action: 'tracking' });
export function setupAdmin(login: string, password: string, code: string, includeUsers: boolean) {
    const users = includeUsers
        ? Object.keys(localStorage)
              .filter((k) => k.startsWith('rojmel.auth.v1.user.'))
              .map((k) => JSON.parse(localStorage.getItem(k)!))
        : [];
    return request<boolean>({ action: 'setup', login, password, code, users });
}
export async function signOut(_identity: Identity) {
    try {
        await request({ action: 'logout' });
        location.replace('/login');
    } catch {
        alert('Sign out failed. Check the connection and retry.');
    }
}
