export type Role = 'admin' | 'user';
export type Identity = { role: Role; login: string; name: string; id: string };
type Account = Identity & { salt: string; verifier: string };
const prefix = 'rojmel.auth.v1.';
const adminKey = prefix + 'admin';
const sessionKey = prefix + 'session';
const historyKey = prefix + 'history.';
const sessionLifetime = 8 * 3600000;
type ActiveSession = { hash: string; expires: number; started?: number; trackingId?: string };
export type UserSession = {
    id: string;
    userId: string;
    started: number;
    ended: number;
    reason: 'logout' | 'replaced' | 'reset' | 'expired';
};
function sessionFor(id: string): ActiveSession | null {
    return JSON.parse(localStorage.getItem(sessionKey + '.' + id) ?? 'null');
}
function tracked(id: string): UserSession | null {
    const active = sessionFor(id);
    if (!active?.trackingId || active.started === undefined) return null;
    return {
        id: active.trackingId,
        userId: id,
        started: active.started,
        ended: active.expires,
        reason: 'expired',
    };
}
// The live session already has an expiry. Archive it only when it is removed or replaced.
function archive(id: string, reason: UserSession['reason'], now = Date.now()) {
    const row = tracked(id);
    if (!row) return;
    if (now < row.ended) {
        row.ended = Math.max(row.started, now);
        row.reason = reason;
    }
    localStorage.setItem(historyKey + row.id, JSON.stringify(row));
}
export async function trackingData() {
    const users = await listUsers();
    const sessions = new Map<string, UserSession>();
    for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(historyKey)) continue;
        const row: UserSession = JSON.parse(localStorage.getItem(key)!);
        if (row) sessions.set(row.id, row);
    }
    for (const user of users) {
        const row = tracked(user.id);
        if (row) sessions.set(row.id, row);
    }
    return { users, sessions: [...sessions.values()].sort((a, b) => b.started - a.started) };
}
const userKey = (login: string) => prefix + 'user.' + login;
const normalize = (login: string) => login.trim().toLowerCase();
const encode = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)).buffer);
const utf8 = new TextEncoder();
const digest = async (token: string) =>
    encode(await crypto.subtle.digest('SHA-256', utf8.encode(token)));

async function derive(password: string, salt: string) {
    const key = await crypto.subtle.importKey('raw', utf8.encode(password), 'PBKDF2', false, [
        'deriveBits',
    ]);
    return encode(
        await crypto.subtle.deriveBits(
            { name: 'PBKDF2', salt: utf8.encode(salt), iterations: 600000, hash: 'SHA-256' },
            key,
            256,
        ),
    );
}
export function hasAdmin() {
    return localStorage.getItem(adminKey) !== null;
}
function read(key: string): Account | null {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
}

export async function setupAdmin(raw: string, password: string) {
    const login = normalize(raw);
    if (!login || password.length < 8) return false;
    const salt = random();
    const account: Account = {
        role: 'admin',
        login,
        name: 'Admin',
        id: crypto.randomUUID(),
        salt,
        verifier: await derive(password, salt),
    };
    // Recheck under a cross-tab lock so two setup screens cannot replace the first admin.
    return navigator.locks.request(prefix + 'setup', () => {
        if (hasAdmin() || read(userKey(login))) return false;
        localStorage.setItem(adminKey, JSON.stringify(account));
        return true;
    });
}
export async function signIn(role: Role, raw: string, password: string) {
    const login = normalize(raw);
    const key = role === 'admin' ? adminKey : userKey(login);
    const account = read(key);
    if (
        !account ||
        account.role !== role ||
        account.login !== login ||
        (await derive(password, account.salt)) !== account.verifier
    )
        return false;
    const token = random();
    const hash = await digest(token);
    return navigator.locks.request(prefix + 'accounts', () => {
        // A reset may have completed while the password was being verified.
        const latest = read(key);
        if (latest?.id !== account.id || latest.verifier !== account.verifier) return false;
        const started = Date.now();
        const next: ActiveSession = { hash, expires: started + sessionLifetime };
        if (role === 'user') {
            archive(account.id, 'replaced', started);
            next.started = started;
            next.trackingId = crypto.randomUUID();
        }
        localStorage.setItem(sessionKey + '.' + account.id, JSON.stringify(next));
        sessionStorage.setItem(sessionKey, JSON.stringify({ key, token }));
        return true;
    });
}

async function requireAdmin() {
    const admin = await currentIdentity();
    if (admin?.role !== 'admin') throw new Error('Admin session required');
    return admin;
}
export async function listUsers(): Promise<Identity[]> {
    await requireAdmin();
    const users: Identity[] = [];
    for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(userKey(''))) continue;
        const user = read(key);
        if (user?.role === 'user' && key === userKey(user.login)) {
            const { name, id, role, login } = user;
            users.push({ name, id, role, login });
        }
    }
    return users.sort((a, b) => a.name.localeCompare(b.name));
}
export type UserChange =
    | { action: 'add'; name: string; email: string; password: string }
    | { action: 'email'; user: Identity; email: string }
    | { action: 'password'; user: Identity; password: string };

export async function saveUser(change: UserChange) {
    await requireAdmin();
    const login = normalize(change.action === 'password' ? change.user.login : change.email);
    if (
        change.action !== 'password' &&
        (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(login) || login.length > 254)
    )
        return 'email';
    if (change.action === 'add' && !change.name.trim()) return 'name';
    if (change.action !== 'email' && (change.password.length < 8 || change.password.length > 128))
        return 'password';
    const salt = random();
    const verifier = change.action === 'email' ? null : await derive(change.password, salt);
    return navigator.locks.request(prefix + 'accounts', async () => {
        const admin = await requireAdmin();
        const old = change.action === 'add' ? null : read(userKey(change.user.login));
        if (change.action !== 'add' && (old?.role !== 'user' || old.id !== change.user.id))
            return 'stale';
        if (login === admin.login || ((!old || old.login !== login) && read(userKey(login))))
            return 'duplicate';
        if (change.action === 'email' && old?.login === login) return 'same';
        const next: Account = {
            role: 'user',
            login,
            id: old?.id ?? crypto.randomUUID(),
            name: change.action === 'add' ? change.name.trim() : old!.name,
            salt: verifier ? salt : old!.salt,
            verifier: verifier ?? old!.verifier,
        };
        if (old) archive(old.id, 'reset');
        localStorage.setItem(userKey(login), JSON.stringify(next));
        if (old) {
            if (old.login !== login) localStorage.removeItem(userKey(old.login));
            localStorage.removeItem(sessionKey + '.' + old.id);
        }
        return 'saved';
    });
}
export async function currentIdentity(): Promise<Identity | null> {
    const session = sessionStorage.getItem(sessionKey);
    if (!session) return null;
    const { key, token } = JSON.parse(session);
    const account = read(key);
    if (!account) return null;
    const { role, login, id, name } = account;
    if (key !== (role === 'admin' ? adminKey : userKey(login))) return null;
    const active = sessionFor(id);
    if (!active || !(active.expires > Date.now()) || active.hash !== (await digest(token)))
        return null;
    return { role, login, id, name };
}
export async function signOut(identity: Identity) {
    const now = Date.now();
    try {
        await navigator.locks.request(prefix + 'accounts', async () => {
            if ((await currentIdentity())?.id !== identity.id) return;
            try {
                if (identity.role === 'user') archive(identity.id, 'logout', now);
            } finally {
                localStorage.removeItem(sessionKey + '.' + identity.id);
            }
        });
    } finally {
        sessionStorage.removeItem(sessionKey);
        location.replace('/login');
    }
}
