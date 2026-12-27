import { verifySms } from '@/lib/verifySms';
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
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS phone text;
CREATE UNIQUE INDEX IF NOT EXISTS erp_account_phone ON erp_accounts(phone) WHERE phone IS NOT NULL;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS password_enabled boolean NOT NULL DEFAULT true;
CREATE TABLE IF NOT EXISTS erp_sms_activity(phone text PRIMARY KEY,requested_at timestamptz NOT NULL,verified_at timestamptz);
CREATE TABLE IF NOT EXISTS erp_sms_limits(bucket text PRIMARY KEY,expires timestamptz NOT NULL,hits int NOT NULL);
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
const mobile = (value: string) => value.replace(/^\+91(?=[0-9]{10}$)/, '');
const phone = z
    .string()
    .trim()
    .transform(mobile)
    .pipe(z.string().regex(/^[0-9]{10}$/));
const userId = login.regex(/^\S+$/);
const encoded = z.string().regex(/^[A-Za-z0-9+/]{43}=$/);
const name = z.string().trim().min(1).max(200);
const user = z.object({ id: z.uuid(), login });
const code = z
    .string()
    .regex(/^\d{4,10}$/)
    .optional();
const schema = z.discriminatedUnion('action', [
    z.object({ action: z.literal('status') }),
    z.object({ action: z.literal('registration') }),
    z.object({ action: z.literal('identity') }),
    z.object({ action: z.literal('logout') }),
    z.object({ action: z.literal('users') }),
    z.object({ action: z.literal('tracking') }),
    z.object({
        action: z.literal('setup'),
        login: z.union([email, userId.max(80)]),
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
    z.object({
        action: z.literal('otpSignup'),
        login: email,
        phone,
        password: password.optional(),
        code,
    }),
    z.object({ action: z.literal('otpSignin'), phone, code, password: password.optional() }),
    z.object({
        action: z.literal('linkPhone'),
        phone,
        login,
        password: z.string().min(1).max(128),
        code,
    }),
    z.object({ action: z.literal('signup'), login: email, phone, password }),
    z.object({ action: z.literal('add'), email: userId, name, password }),
    z.object({ action: z.literal('password'), user, password }),
    z.object({ action: z.literal('email'), user, email }),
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
    if (
        b.action === 'signin' ||
        b.action === 'signup' ||
        b.action === 'otpSignin' ||
        b.action === 'otpSignup' ||
        b.action === 'linkPhone'
    ) {
        const signup = b.action === 'signup' || b.action === 'otpSignup';
        if (Date.now() > until) {
            attempts.clear();
            until = Date.now() + 60000;
        }
        const bucket = signup
            ? 'signup'
            : 'signin:' + (b.action === 'otpSignin' ? b.phone : b.login);
        const count = attempts.get(bucket) ?? 0;
        if (count >= 10 || attempts.size >= 1000) return fail(429);
        attempts.set(bucket, count + 1);
        async function sms(number: string, code?: string) {
            const status = await verifySms(pool, number, code);
            if (status !== 200) return fail(status);
            if (!code) {
                await pool.query(
                    `INSERT INTO erp_sms_activity(phone,requested_at) VALUES ($1,now())
                    ON CONFLICT(phone) DO UPDATE SET requested_at=now(),verified_at=NULL`,
                    [number],
                );
                return reply('sent');
            }
            await pool.query('UPDATE erp_sms_activity SET verified_at=now() WHERE phone=$1', [
                number,
            ]);
        }
        type Account = {
            id: string;
            login: string;
            role: string;
            verifier: string;
            salt: string;
            phone: string | null;
            password_enabled: boolean;
        };
        let a: Account | undefined;
        if (signup) {
            if (
                req.cookies.has(cookie) &&
                (
                    await pool.query('SELECT 1 FROM erp_sessions WHERE digest=$1 AND ended>now()', [
                        digest,
                    ])
                ).rowCount
            )
                return fail(409);
            if (!(await configured())) return fail(403);
            if (b.action === 'otpSignup') {
                if (
                    (
                        await pool.query(
                            "SELECT 1 FROM erp_accounts WHERE login IN ($1,$2,'+91'||$2::text) OR phone=$2",
                            [b.login, b.phone],
                        )
                    ).rowCount
                )
                    return reply(false);
                const response = await sms(b.phone, b.code);
                if (response) return response;
            }
            const salt = random();
            const verifier = (await key(b.password ?? random(), salt)).toString('base64');
            const db = await pool.connect();
            try {
                await db.query('BEGIN');
                // Serialize phone claims with legacy ID creation and renaming.
                await db.query('SELECT pg_advisory_xact_lock(718321)');
                const created = await db.query(
                    `INSERT INTO erp_accounts(id,login,name,role,salt,verifier,phone,phone_verified,password_enabled)
                     SELECT $1,$2,$2,'user',$3,$4,$5,$6,$7
                     WHERE NOT EXISTS (SELECT 1 FROM erp_accounts WHERE login IN ($5, '+91' || $5::text))
                     ON CONFLICT DO NOTHING RETURNING *`,
                    [
                        randomUUID(),
                        b.login,
                        salt,
                        verifier,
                        b.phone,
                        b.action === 'otpSignup',
                        !!b.password,
                    ],
                );
                await db.query('COMMIT');
                a = created.rows[0];
                if (!a) return reply(false);
                if (b.action === 'signup') {
                    const response = reply(true);
                    rememberUser(response, b.login);
                    return response;
                }
            } catch (e) {
                await db.query('ROLLBACK');
                throw e;
            } finally {
                db.release();
            }
        } else if (b.action === 'otpSignin') {
            a = (
                await pool.query(
                    "SELECT * FROM erp_accounts WHERE phone=$1 AND phone_verified AND role='user'",
                    [b.phone],
                )
            ).rows[0];
            if (!a) return fail(422);
            const response = await sms(b.phone, b.code);
            if (response) return response;
            if (!a.password_enabled && b.password) {
                const salt = random();
                const verifier = (await key(b.password, salt)).toString('base64');
                a = (
                    await pool.query(
                        "UPDATE erp_accounts SET salt=$1,verifier=$2,password_enabled=true WHERE id=$3 AND verifier=$4 AND NOT password_enabled AND role='user' RETURNING *",
                        [salt, verifier, a.id, a.verifier],
                    )
                ).rows[0];
            }
        } else {
            a = (
                await pool.query(
                    "SELECT * FROM erp_accounts WHERE login=$1 OR (role='user' AND phone=$2) ORDER BY (login=$1) DESC LIMIT 1",
                    [b.login, mobile(b.login)],
                )
            ).rows[0];
            // A legacy admin with a non-email ID can use a server-configured email alias.
            if (
                !a &&
                b.action === 'signin' &&
                email.safeParse(b.login).success &&
                b.login === process.env.ERP_ADMIN_EMAIL?.trim().toLowerCase()
            ) {
                const legacy = (await pool.query("SELECT * FROM erp_accounts WHERE role='admin'"))
                    .rows[0];
                if (legacy && !email.safeParse(legacy.login).success) a = legacy;
            }
            const check = await key(b.password, a?.salt ?? random());
            if (
                !a ||
                !a.password_enabled ||
                !timingSafeEqual(check, Buffer.from(a.verifier, 'base64'))
            )
                return reply(false);
            if (b.action === 'linkPhone') {
                if (a.role !== 'user' || (a.phone && a.phone !== b.phone)) return reply(false);
                const response = await sms(b.phone, b.code);
                if (response) return response;
                const db = await pool.connect();
                try {
                    await db.query('BEGIN');
                    await db.query('SELECT pg_advisory_xact_lock(718321)');
                    a = (
                        await db.query(
                            `UPDATE erp_accounts SET phone=$1,phone_verified=true
                        WHERE id=$2 AND verifier=$3 AND login=$4 AND role='user' AND (phone IS NULL OR phone=$1)
                        AND NOT EXISTS (SELECT 1 FROM erp_accounts WHERE id<>$2 AND (phone=$1 OR login IN ($1,'+91'||$1::text))) RETURNING *`,
                            [b.phone, a.id, a.verifier, a.login],
                        )
                    ).rows[0];
                    await db.query('COMMIT');
                } catch (e) {
                    await db.query('ROLLBACK');
                    throw e;
                } finally {
                    db.release();
                }
            }
        }
        if (!a) return reply(false);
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
            process.env.ERP_SETUP_KEY ||
            (await readFile('.local/admin-setup.key', 'utf8').catch(() => '')).trim();
        if (!secret || b.code !== secret) return fail(403);
    } else if (identity?.role !== 'admin') return fail(403);
    if (b.action === 'users') {
        const directory = await pool.query(`
            SELECT a.id,a.name,a.login,a.role,coalesce(a.phone,s.phone) AS phone,
                   s.requested_at AS "requestedAt",s.verified_at AS "verifiedAt"
            FROM (SELECT * FROM erp_accounts WHERE role='user') a
            FULL JOIN erp_sms_activity s ON s.phone=a.phone
            ORDER BY s.requested_at DESC NULLS LAST,a.name,a.id`);
        return reply(directory.rows);
    }
    if (b.action === 'tracking') {
        const users = (
            await pool.query(
                "SELECT id,name,login,role,phone FROM erp_accounts WHERE role='user' ORDER BY name",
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
        if (b.action !== 'password') {
            await db.query('SELECT pg_advisory_xact_lock(718321)');
            const identifier = b.action === 'setup' ? b.login : b.email;
            if (
                (await db.query('SELECT 1 FROM erp_accounts WHERE phone=$1', [mobile(identifier)]))
                    .rowCount
            ) {
                await db.query('ROLLBACK');
                return reply(b.action === 'setup' ? false : 'duplicate');
            }
        }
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
                          "UPDATE erp_accounts SET salt=$3,verifier=$4,password_enabled=true WHERE id=$1 AND login=$2 AND role='user'",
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
