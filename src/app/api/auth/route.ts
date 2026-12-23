import { NextRequest, NextResponse } from 'next/server';
import { pbkdf2, randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { databaseConfigured, getPool, selfManaged } from '@/lib/pool';

let ready: Promise<unknown> | undefined;
// Netlify Database gets its tables from netlify/database/migrations at deploy time.
async function initialize() {
    if (!selfManaged()) return;
    await (ready ??= getPool()
        .query(
            `
 CREATE TABLE IF NOT EXISTS erp_accounts(id uuid PRIMARY KEY,login text UNIQUE NOT NULL,name text NOT NULL,role text NOT NULL,salt text NOT NULL,verifier text NOT NULL);
 CREATE UNIQUE INDEX IF NOT EXISTS erp_single_admin ON erp_accounts(role) WHERE role='admin';
 CREATE TABLE IF NOT EXISTS erp_sessions(id uuid PRIMARY KEY,account uuid REFERENCES erp_accounts NOT NULL, digest text UNIQUE NOT NULL, started timestamptz DEFAULT now(), ended timestamptz DEFAULT now()+interval '8 hours', reason text DEFAULT 'expired');
 CREATE INDEX IF NOT EXISTS erp_session_account ON erp_sessions(account);
 `,
        )
        .catch((e) => {
            ready = undefined;
            throw e;
        }));
}
const random = () => randomBytes(32).toString('base64');
const derive = promisify(pbkdf2);
const key = (password: string, salt: string) => derive(password, salt, 600000, 32, 'sha256');
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const cookie = 'erp_login';
const registrationCookie = 'erp_registered';
const login = z.string().trim().min(1).max(254).toLowerCase();
const password = z.string().min(8).max(128);
const email = login.regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
const userId = login.regex(/^\S+$/);
const encoded = z.string().regex(/^[A-Za-z0-9+/]{43}=$/);
const name = z.string().trim().min(1).max(200);
const user = z.object({ id: z.uuid(), login });
const schema = z.discriminatedUnion('action', [
    z.object({ action: z.literal('status') }),
    z.object({ action: z.literal('registration') }),
    z.object({ action: z.literal('identity') }),
    z.object({ action: z.literal('logout') }),
    z.object({ action: z.literal('tracking') }),
    z.object({
        action: z.literal('setup'),
        login: login.max(80),
        password,
        code: z.string(),
        users: z
            .array(z.object({ id: z.uuid(), login: email, name, salt: encoded, verifier: encoded }))
            .max(1000),
    }),
    z.object({
        action: z.literal('signin'),
        login,
        password: z.string().max(128),
    }),
    z.object({ action: z.literal('signup'), login: userId, password }),
    z.object({ action: z.literal('add'), email: userId, name, password }),
    z.object({ action: z.literal('password'), user, password }),
    z.object({ action: z.literal('email'), user, email: userId }),
]);
const attempts = new Map<string, number>();
let until = 0;
export async function POST(req: NextRequest) {
    const fail = (status: number) => new Response(null, { status });
    const reply = (data: unknown) =>
        NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
    if (
        req.headers.get('x-erp') !== 'auth' ||
        !['same-origin', null].includes(req.headers.get('sec-fetch-site')) ||
        Number(req.headers.get('content-length')) > 600000
    )
        return fail(403);
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400);
    const b = parsed.data;
    if (!databaseConfigured()) return fail(503);
    await initialize();
    const pool = getPool();
    const configured = async () =>
        !!(await pool.query("SELECT 1 FROM erp_accounts WHERE role='admin'")).rowCount;
    if (b.action === 'status') return reply(await configured());
    const registered = req.cookies.get(registrationCookie)?.value;
    if (b.action === 'registration') return reply(registered || null);
    const digest = hash(req.cookies.get(cookie)?.value ?? '');
    const secure =
        req.nextUrl.protocol === 'https:' ||
        req.headers.get('x-forwarded-proto') === 'https' ||
        req.headers.get('origin')?.startsWith('https://') === true;
    function rememberUser(response: NextResponse, login: string) {
        response.cookies.set(registrationCookie, login, {
            httpOnly: true,
            secure,
            sameSite: 'lax',
            path: '/',
            maxAge: 34560000,
        });
    }
    if (b.action === 'logout') {
        await pool.query(
            "UPDATE erp_sessions SET ended=now(),reason='logout' WHERE digest=$1 AND ended>now()",
            [digest],
        );
        const r = reply(true);
        r.cookies.delete(cookie);
        return r;
    }
    if (b.action === 'signin' || b.action === 'signup') {
        if (Date.now() > until) {
            attempts.clear();
            until = Date.now() + 60000;
        }
        const bucket = b.action === 'signup' ? 'signup' : 'signin:' + b.login;
        const count = attempts.get(bucket) ?? 0;
        if (count >= 10 || attempts.size >= 1000) return fail(429);
        attempts.set(bucket, count + 1);
        if (b.action === 'signup') {
            if (
                registered ||
                (req.cookies.has(cookie) &&
                    (
                        await pool.query(
                            'SELECT 1 FROM erp_sessions WHERE digest=$1 AND ended>now()',
                            [digest],
                        )
                    ).rowCount)
            )
                return fail(409);
            if (!(await configured())) return fail(403);
            const salt = random();
            const verifier = (await key(b.password, salt)).toString('base64');
            const created = await pool.query(
                `INSERT INTO erp_accounts(id,login,name,role,salt,verifier)
                 VALUES($1,$2,$2,'user',$3,$4) ON CONFLICT (login) DO NOTHING`,
                [randomUUID(), b.login, salt, verifier],
            );
            const response = reply(created.rowCount === 1);
            if (created.rowCount) rememberUser(response, b.login);
            return response;
        }
        const a = (await pool.query('SELECT * FROM erp_accounts WHERE login=$1', [b.login]))
            .rows[0];
        const check = await key(b.password, a?.salt ?? random());
        if (!a || !timingSafeEqual(check, Buffer.from(a.verifier, 'base64'))) return reply(false);
        const token = random();
        const inserted = await pool.query(
            'INSERT INTO erp_sessions(id,account,digest) SELECT $1,id,$2 FROM erp_accounts WHERE id=$3 AND login=$4 AND verifier=$5 FOR UPDATE',
            [randomUUID(), hash(token), a.id, a.login, a.verifier],
        );
        if (!inserted.rowCount) return reply(false);
        attempts.delete(bucket);
        const r = reply(true);
        if (a.role === 'user') rememberUser(r, a.login);
        r.cookies.set(cookie, token, {
            httpOnly: true,
            secure,
            sameSite: 'strict',
            path: '/',
            maxAge: 28800,
        });
        return r;
    }
    const identity = (
        await pool.query(
            'SELECT a.id,a.login,a.name,a.role FROM erp_accounts a JOIN erp_sessions s ON s.account=a.id WHERE s.digest=$1 AND s.ended>now()',
            [digest],
        )
    ).rows[0];
    if (b.action === 'identity') return reply(identity ?? null);
    if (b.action === 'setup') {
        if (await configured()) return reply(false);
        const secret =
            process.env.ERP_SETUP_KEY || (await readFile('.local/admin-setup.key', 'utf8')).trim();
        if (!secret || b.code !== secret) return fail(403);
    } else if (identity?.role !== 'admin') return fail(403);
    if (b.action === 'tracking') {
        const users = (
            await pool.query(
                "SELECT id,name,login,role FROM erp_accounts WHERE role='user' ORDER BY name",
            )
        ).rows;
        const sessions = (
            await pool.query(
                `SELECT s.id,account AS "userId",started,ended,reason FROM erp_sessions s JOIN erp_accounts a ON a.id=s.account WHERE a.role='user' ORDER BY started DESC`,
            )
        ).rows.map((s) => ({ ...s, started: +s.started, ended: +s.ended }));
        return reply({ users, sessions });
    }
    const salt = random();
    const verifier = b.action === 'email' ? null : (await key(b.password, salt)).toString('base64');
    const db = await pool.connect();
    try {
        await db.query('BEGIN');
        const insert = (
            id: string,
            login: string,
            name: string,
            role: string,
            salt: string,
            v: string,
        ) =>
            db.query(
                'INSERT INTO erp_accounts(id,login,name,role,salt,verifier) VALUES($1,$2,$3,$4,$5,$6)',
                [id, login, name, role, salt, v],
            );
        if (b.action === 'setup') {
            await insert(randomUUID(), b.login, 'Admin', 'admin', salt, verifier!);
            for (const u of b.users)
                await insert(u.id, u.login, u.name, 'user', u.salt, u.verifier);
        } else if (b.action === 'add')
            await insert(randomUUID(), b.email, b.name, 'user', salt, verifier!);
        else {
            const args = [b.user.id, b.user.login];
            const changed =
                b.action === 'email'
                    ? await db.query(
                          "UPDATE erp_accounts SET login=$3,name=CASE WHEN name=login THEN $3 ELSE name END WHERE id=$1 AND login=$2 AND role='user' AND login<>$3",
                          [...args, b.email],
                      )
                    : await db.query(
                          "UPDATE erp_accounts SET salt=$3,verifier=$4 WHERE id=$1 AND login=$2 AND role='user'",
                          [...args, salt, verifier],
                      );
            if (!changed.rowCount) {
                await db.query('ROLLBACK');
                return reply(b.action === 'email' && b.email === b.user.login ? 'same' : 'stale');
            }
            await db.query(
                "UPDATE erp_sessions SET ended=now(),reason='reset' WHERE account=$1 AND ended>now()",
                [b.user.id],
            );
        }
        await db.query('COMMIT');
        return reply(b.action === 'setup' ? true : 'saved');
    } catch (e) {
        await db.query('ROLLBACK');
        if ((e as { code?: string }).code === '23505')
            return reply(b.action === 'setup' ? false : 'duplicate');
        throw e;
    } finally {
        db.release();
    }
}
