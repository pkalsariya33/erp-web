import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdir, readFile, readdir, writeFile, unlink } from 'node:fs/promises';
import * as path from 'node:path';
import type { NextRequest } from 'next/server';
import type { User } from './access';

const directory = process.env.KHATA_ACCESS_DIR || path.resolve('.local', 'access');
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const derive = promisify(scrypt);
export const cookie = 'khata_user';
const account = (email: string) => path.join(directory, 'user-' + hash(email));
const session = (token: string) => path.join(directory, 'session-' + hash(token));
async function read(file: string) {
    try {
        return JSON.parse(await readFile(file, 'utf8'));
    } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw e;
    }
}
export async function enabled() {
    return Boolean(await read(path.join(directory, 'admin')));
}
export async function users(): Promise<User[]> {
    const files = (await readdir(directory)).filter((f) => f.startsWith('user-'));
    return Promise.all(files.map(async (file) => (await read(path.join(directory, file))).user));
}
export async function addUser(user: User, password: string, first: boolean) {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const salt = randomBytes(16).toString('hex');
    const key = (await derive(password, salt, 64)) as Buffer;
    const marker = path.join(directory, 'admin');
    if (first) await writeFile(marker, JSON.stringify(user.email), { flag: 'wx', mode: 0o600 });
    try {
        await writeFile(
            account(user.email),
            JSON.stringify({ user, salt, key: key.toString('hex') }),
            { flag: 'wx', mode: 0o600 },
        );
    } catch (error) {
        if (first) await unlink(marker);
        throw error;
    }
}
export async function login(email: string, password: string) {
    const row = await read(account(email));
    const key = (await derive(password, row?.salt ?? 'missing-account', 64)) as Buffer;
    if (!row || !timingSafeEqual(key, Buffer.from(row.key, 'hex'))) return null;
    const token = randomBytes(32).toString('hex');
    await writeFile(session(token), JSON.stringify({ email, expires: Date.now() + 28800000 }), {
        flag: 'wx',
        mode: 0o600,
    });
    return token;
}
export async function current(req: NextRequest): Promise<User | null> {
    const token = req.cookies.get(cookie)?.value;
    if (!token) return null;
    const data = await read(session(token));
    if (!data || data.expires <= Date.now()) return null;
    return (await read(account(data.email)))?.user ?? null;
}
export async function logout(req: NextRequest) {
    const token = req.cookies.get(cookie)?.value;
    if (token)
        await unlink(session(token)).catch((error) => {
            if (error.code !== 'ENOENT') throw error;
        });
}
