import { defaultPlans, planSchema } from '@/lib/plans';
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
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS erp_contact_requests(
 reference text PRIMARY KEY, ticket text UNIQUE NOT NULL, email text NOT NULL, phone text,
 customer boolean NOT NULL, approved boolean, expires timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS erp_contact_requests_expiry ON erp_contact_requests(expires);
CREATE TABLE IF NOT EXISTS erp_contact_checks (digest text PRIMARY KEY, expires timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS erp_contact_expiry ON erp_contact_checks(expires);
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS password_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS plan_tier smallint CHECK(plan_tier BETWEEN 0 AND 2);
CREATE TABLE IF NOT EXISTS erp_deleted_counts(tier smallint PRIMARY KEY, total integer NOT NULL);
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS managed_plan boolean NOT NULL DEFAULT false;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS trial_until timestamptz;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS paid_until timestamptz;
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS requested_tier smallint CHECK (requested_tier BETWEEN 0 AND 2);
ALTER TABLE erp_accounts ADD COLUMN IF NOT EXISTS requested_price integer;
CREATE TABLE IF NOT EXISTS erp_offers(id integer PRIMARY KEY CHECK(id=1),days integer NOT NULL DEFAULT 7 CHECK(days BETWEEN 0 AND 365),removed integer[] NOT NULL DEFAULT '{}');
INSERT INTO erp_offers(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS erp_plans (tier smallint PRIMARY KEY CHECK (tier BETWEEN 0 AND 2), monthly integer NOT NULL CHECK (monthly > 0), features text[] NOT NULL, revision integer NOT NULL);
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
const realEmail = email
    .pipe(z.email())
    .refine(
        (v) => !/(?:@|\.)(?:example\.(?:com|net|org)|invalid|test|localhost|example)$/i.test(v),
    );
const realPhone = phone.pipe(
    z
        .string()
        .regex(/^[6-9]\d{9}$/)
        .refine((v) => !/^(\d)\1{9}$/.test(v)),
);
const proof = z.string().length(44);
const proofs = { emailProof: proof, phoneProof: proof };
const encoded = z.string().regex(/^[A-Za-z0-9+/]{43}=$/);
const name = z.string().trim().min(1).max(200);
const user = z.object({ id: z.uuid(), login });
const code = z
    .string()
    .regex(/^\d{4,10}$/)
    .optional();
const schema = z.discriminatedUnion('action', [
    z.object({ action: z.literal('contactMode') }),
    z.object({
        action: z.literal('manualContacts'),
        email: realEmail,
        phone: realPhone.optional(),
        customer: z.boolean(),
        ticket: z.uuid(),
        poll: z.boolean(),
        confirm: z.boolean().optional(),
        setup: z.boolean().optional(),
    }),
    z.object({ action: z.literal('pendingContacts') }),
    z.object({
        action: z.literal('reviewContacts'),
        reference: z.string().regex(/^[A-F0-9]{12}$/),
        approve: z.boolean(),
    }),
    z.object({
        action: z.literal('contactOtp'),
        destination: z.union([realEmail, realPhone]),
        customer: z.boolean(),
        code,
        lookup: z.boolean().optional(),
    }),
    z.object({
        action: z.literal('recover'),
        destination: z.union([email, phone]),
        reset: z.object({ code: code.unwrap(), password }).optional(),
    }),
    z.object({ action: z.literal('status') }),
    z.object({ action: z.literal('registration') }),
    z.object({ action: z.literal('identity') }),
    z.object({ action: z.literal('logout') }),
    z.object({ action: z.literal('dashboard') }),
    z.object({
        action: z.literal('assignPlan'),
        user,
        tier: z.number().int().min(0).max(2).nullable(),
    }),
    z.object({ action: z.literal('offers') }),
    z.object({ action: z.literal('trial') }),
    z.object({ action: z.literal('trialDays'), days: z.number().int().min(0).max(365) }),
    z.object({
        action: z.literal('togglePlan'),
        tier: planSchema.shape.tier,
        removed: z.boolean(),
    }),
    z.object({
        action: z.literal('requestPlan'),
        tier: planSchema.shape.tier,
        price: planSchema.shape.monthly,
    }),
    z.object({
        action: z.literal('reviewPlan'),
        user,
        tier: planSchema.shape.tier,
        price: planSchema.shape.monthly,
        approve: z.boolean(),
    }),
    z.object({ action: z.literal('plans') }),
    z.object({ action: z.literal('savePlan'), plan: planSchema }),
    z.object({ action: z.literal('users') }),
    z.object({ action: z.literal('tracking') }),
    z.object({
        action: z.literal('setup'),
        login: realEmail,
        phone: realPhone,
        ...proofs,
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
        name,
        login: realEmail,
        phone: realPhone,
        ...proofs,
        password: password.optional(),
    }),
    z.object({ action: z.literal('otpSignin'), phone, code, password: password.optional() }),
    z.object({
        action: z.literal('linkPhone'),
        phone: realPhone,
        login,
        password: z.string().min(1).max(128),
        code,
    }),
    z.object({
        action: z.literal('signup'),
        name,
        login: email.or(z.literal('')).default(''),
        phone: phone.or(z.literal('')).default(''),
        password,
    }),
    z.object({
        action: z.literal('add'),
        email: realEmail,
        name,
        password,
        phone: realPhone,
        ...proofs,
    }),
    z.object({ action: z.literal('delete'), user }),
    z.object({ action: z.literal('password'), user, password }),
    z.object({ action: z.literal('email'), user, email: realEmail, emailProof: proof }),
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
    const manual =
        process.env.ERP_CONTACT_MODE === 'manual' ||
        (!process.env.TWILIO_CONTACT_SERVICE_SID && process.env.ERP_CONTACT_MODE !== 'otp');
    const customerManual = manual || !process.env.TWILIO_CUSTOMER_SERVICE_SID;
    const provider = !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
    const smsAvailable = provider && !!process.env.TWILIO_VERIFY_SERVICE_SID;
    if (b.action === 'contactMode')
        return reply({
            manual,
            customerManual,
            sms: smsAvailable,
            reset: provider && !!process.env.TWILIO_RESET_SERVICE_SID,
        });
    if (b.action === 'otpSignup' && !smsAvailable && !b.password) return fail(400);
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
    const contactKey = (destination: string, token: string, setup = false) =>
        hash(JSON.stringify([digest, destination, token, setup]));
    async function consume(
        email: string,
        emailProof: string,
        phone?: string,
        phoneProof?: string,
        setup = false,
    ) {
        const keys = [contactKey(email, emailProof, setup)];
        if (phone && phoneProof) keys.push(contactKey(phone, phoneProof, setup));
        const result = await pool.query(
            'DELETE FROM erp_contact_checks WHERE digest=ANY($1::text[]) AND expires>now()',
            [keys],
        );
        return result.rowCount === keys.length;
    }
    if (b.action === 'recover') {
        const emailChannel = b.destination.includes('@');
        const account = (
            await pool.query(
                emailChannel
                    ? "SELECT id,verifier FROM erp_accounts WHERE login=$1 AND email_verified AND role='user'"
                    : "SELECT id,verifier FROM erp_accounts WHERE phone=$1 AND phone_verified AND role='user'",
                [b.destination],
            )
        ).rows[0];
        if (!account) return b.reset ? fail(401) : reply('sent');
        const status = await verifySms(
            pool,
            b.destination,
            b.reset?.code,
            emailChannel ? 'email' : 'sms',
            'reset',
        );
        if (status !== 200) return fail(status);
        if (!b.reset) return reply('sent');
        const salt = random();
        const verifier = (await key(b.reset.password, salt)).toString('base64');
        const db = await pool.connect();
        try {
            await db.query('BEGIN');
            const changed = await db.query(
                "UPDATE erp_accounts SET salt=$1, verifier=$2, password_enabled=true WHERE id=$3 AND verifier=$4 AND role='user' AND (login=$5 OR (phone=$5 AND phone_verified))",
                [salt, verifier, account.id, account.verifier, b.destination],
            );
            if (!changed.rowCount) {
                await db.query('ROLLBACK');
                return fail(401);
            }
            await db.query(
                "UPDATE erp_sessions SET ended=now(),reason='reset' WHERE account=$1 AND ended>now()",
                [account.id],
            );
            await db.query('COMMIT');
            return reply(true);
        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        } finally {
            db.release();
        }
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
            const signupLogin = b.login || b.phone;
            if (!signupLogin) return fail(400);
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
            {
                if (
                    (
                        await pool.query(
                            "SELECT 1 FROM erp_accounts WHERE login IN ($1,$2,'+91'||$2::text) OR phone=$2",
                            [signupLogin, b.phone || null],
                        )
                    ).rowCount
                )
                    return reply(false);
                if (
                    b.action === 'otpSignup' &&
                    !(await consume(b.login, b.emailProof, b.phone, b.phoneProof))
                )
                    return fail(401);
            }
            const salt = random();
            const verifier = (await key(b.password ?? random(), salt)).toString('base64');
            const db = await pool.connect();
            try {
                await db.query('BEGIN');
                // Serialize phone claims with legacy ID creation and renaming.
                await db.query('SELECT pg_advisory_xact_lock(718321)');
                const created = await db.query(
                    `INSERT INTO erp_accounts(id,login,name,role,salt,verifier,phone,phone_verified,password_enabled,managed_plan,email_verified)
                     SELECT $1,$2,$8,'user',$3,$4,$5,$6,$7,true,$6
                     WHERE NOT EXISTS (SELECT 1 FROM erp_accounts WHERE login IN ($5, '+91' || $5::text))
                     ON CONFLICT DO NOTHING RETURNING *`,
                    [
                        randomUUID(),
                        signupLogin,
                        salt,
                        verifier,
                        b.phone || null,
                        b.action === 'otpSignup',
                        !!b.password,
                        b.name,
                    ],
                );
                await db.query('COMMIT');
                a = created.rows[0];
                if (!a) return reply(false);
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
            `SELECT a.plan_tier AS tier, (SELECT features FROM erp_plans WHERE tier=coalesce(a.plan_tier,0)) AS features,a.id,a.login,a.name,a.role,a.phone,a.phone_verified AS "phoneVerified",a.email_verified AS "emailVerified",a.managed_plan AS managed,a.trial_until AS "trialUntil",a.paid_until AS "paidUntil",a.requested_tier AS "requestedTier",a.requested_price AS "requestedPrice",
             (a.managed_plan AND NOT coalesce(greatest(a.trial_until,a.paid_until)>now(),false)) AS locked,
             coalesce(a.trial_until>now(),false) AS "trialActive",coalesce(a.paid_until>now(),false) AS "paidActive"
             FROM erp_accounts a JOIN erp_sessions s ON s.account=a.id WHERE s.digest=$1 AND s.ended>now()`,
            [digest],
        )
    ).rows[0];
    const ownVerifiedContact = (value: string) =>
        (identity?.emailVerified && value === identity.login) ||
        (identity?.phoneVerified && value === identity.phone);
    if (b.action === 'identity') {
        if (identity?.role === 'user')
            identity.features = identity.locked
                ? []
                : (identity.features ?? defaultPlans[identity.tier ?? 0].features);
        return reply(identity ?? null);
    }
    if (b.action === 'pendingContacts' || b.action === 'reviewContacts') {
        if (identity?.role !== 'admin') return fail(403);
        if (b.action === 'pendingContacts')
            return reply(
                (
                    await pool.query(
                        'SELECT reference,email,phone,customer FROM erp_contact_requests WHERE approved IS NULL AND expires>now() ORDER BY expires',
                    )
                ).rows,
            );
        const result = await pool.query(
            'UPDATE erp_contact_requests SET approved=$2 WHERE reference=$1 AND approved IS NULL AND expires>now()',
            [b.reference, b.approve],
        );
        return result.rowCount ? reply(true) : fail(409);
    }
    if (b.action === 'manualContacts') {
        if (!(b.customer ? customerManual : manual)) return fail(403);
        if (b.customer && (!identity || identity.locked)) return fail(403);
        const bootstrap = b.setup && !identity && !(await configured());
        if (b.setup && !bootstrap) return fail(403);
        const direct = identity?.role === 'admin' || bootstrap;
        const targets = [b.email, ...(b.phone ? [b.phone] : [])];
        const customerKeys = targets.map((destination) =>
            hash(JSON.stringify(['customer', identity?.id, destination])),
        );
        if (b.customer) {
            const known = await pool.query(
                'SELECT digest FROM erp_contact_checks WHERE digest=ANY($1::text[]) AND expires>now()',
                [customerKeys],
            );
            if (
                targets.every(
                    (v, i) =>
                        ownVerifiedContact(v) ||
                        known.rows.some((r) => r.digest === customerKeys[i]),
                )
            )
                return reply({ status: 'verified' });
        }
        const ticket = hash(
            JSON.stringify([digest, b.ticket, b.email, b.phone, b.customer, !!b.setup]),
        );
        if (direct) {
            if (!b.confirm) return reply({ status: 'confirm' });
        } else {
            if (!identity && !b.phone) return fail(400);
            if (!(await configured())) return fail(409);
            if (
                !identity &&
                !b.customer &&
                (
                    await pool.query(
                        "SELECT 1 FROM erp_accounts WHERE login IN ($1,$2,'+91'||$2::text) OR phone=$2",
                        [b.email, b.phone],
                    )
                ).rowCount
            )
                return fail(409);
            if (!b.poll) {
                await pool.query('DELETE FROM erp_contact_requests WHERE expires<=now()');
                await pool.query(
                    `INSERT INTO erp_contact_requests(reference,ticket,email,phone,customer,expires)
                SELECT $1,$2,$3,$4,$5,now()+interval '24 hours'
                WHERE (SELECT count(*) FROM erp_contact_requests WHERE approved IS NULL)<500
                AND (SELECT count(*) FROM erp_contact_requests WHERE approved IS NULL AND (email=$3 OR phone=$4))<5
                ON CONFLICT(ticket) DO NOTHING`,
                    [
                        randomBytes(6).toString('hex').toUpperCase(),
                        ticket,
                        b.email,
                        b.phone,
                        b.customer,
                    ],
                );
            }
            const row = (
                await pool.query(
                    'SELECT approved,reference FROM erp_contact_requests WHERE ticket=$1 AND expires>now()',
                    [ticket],
                )
            ).rows[0];
            if (!row) return fail(b.poll ? 410 : 429);
            if (row.approved === null)
                return reply({ status: 'pending', reference: row.reference });
            const taken = await pool.query(
                'DELETE FROM erp_contact_requests WHERE ticket=$1 AND approved IS NOT NULL AND expires>now()',
                [ticket],
            );
            if (!taken.rowCount) return fail(410);
            if (!row.approved) return reply({ status: 'declined' });
        }
        const emailProof = random(),
            phoneProof = random();
        const keys = b.customer
            ? customerKeys
            : targets.map((v, i) => contactKey(v, i ? phoneProof : emailProof, !!bootstrap));
        await pool.query('DELETE FROM erp_contact_checks WHERE expires<=now()');
        await pool.query(
            `INSERT INTO erp_contact_checks(digest,expires)
        SELECT k,now()+$2::int*interval '1 minute' FROM unnest($1::text[]) AS k
        ON CONFLICT(digest) DO UPDATE SET expires=excluded.expires`,
            [keys, b.customer ? 43200 : 10],
        );
        return reply(
            b.customer ? { status: 'verified' } : { status: 'verified', emailProof, phoneProof },
        );
    }
    if (b.action === 'contactOtp') {
        if (b.customer && (!identity || identity.locked)) return fail(403);
        if (b.customer && ownVerifiedContact(b.destination)) return reply('verified');
        const known = b.customer
            ? hash(JSON.stringify(['customer', identity.id, b.destination]))
            : null;
        if (
            known &&
            !b.code &&
            (
                await pool.query(
                    'SELECT 1 FROM erp_contact_checks WHERE digest=$1 AND expires>now()',
                    [known],
                )
            ).rowCount
        )
            return reply('verified');
        if (b.lookup) return reply('needed');
        const status = await verifySms(
            pool,
            b.destination,
            b.code,
            b.destination.includes('@') ? 'email' : 'sms',
            b.customer ? 'customer' : 'contacts',
        );
        if (status !== 200) return fail(status);
        if (!b.code) return reply('sent');
        const token = random();
        await pool.query('DELETE FROM erp_contact_checks WHERE expires<=now()');
        await pool.query(
            "INSERT INTO erp_contact_checks(digest,expires) VALUES($1,now()+$2::int*interval '1 minute') ON CONFLICT(digest) DO UPDATE SET expires=excluded.expires",
            [known ?? contactKey(b.destination, token), known ? 43200 : 10],
        );
        return reply(known ? 'verified' : token);
    }
    if (b.action === 'offers') {
        if (!identity) return fail(403);
        return reply((await pool.query('SELECT days,removed FROM erp_offers WHERE id=1')).rows[0]);
    }
    if (b.action === 'trial') {
        if (identity?.role !== 'user') return fail(403);
        const started = await pool.query(
            `UPDATE erp_accounts a SET plan_tier=0,trial_until=now()+o.days*interval '24 hours'
        FROM erp_offers o WHERE a.id=$1 AND a.managed_plan AND a.trial_until IS NULL AND a.paid_until IS NULL AND o.days>0 AND NOT (0=ANY(o.removed)) RETURNING a.id`,
            [identity.id],
        );
        return started.rowCount ? reply(true) : fail(409);
    }
    if (b.action === 'requestPlan') return fail(403);
    if (b.action === 'plans') {
        if (!identity) return fail(403);
        const { rows } = await pool.query('SELECT tier,monthly,features,revision FROM erp_plans');
        return reply(
            defaultPlans.map((plan) => rows.find((row) => row.tier === plan.tier) ?? plan),
        );
    }
    if (b.action === 'setup') {
        if (await configured()) return reply(false);
        const secret =
            process.env.ERP_SETUP_KEY ||
            (await readFile('.local/admin-setup.key', 'utf8').catch(() => '')).trim();
        if (!secret || b.code !== secret) return fail(403);
    } else if (identity?.role !== 'admin') return fail(403);
    if (b.action === 'setup' || b.action === 'add') {
        if (
            !(await consume(
                b.action === 'setup' ? b.login : b.email,
                b.emailProof,
                b.phone,
                b.phoneProof,
                b.action === 'setup' && manual,
            ))
        )
            return fail(401);
    }
    if (b.action === 'email' && !(await consume(b.email, b.emailProof))) return fail(401);
    if (b.action === 'trialDays') {
        await pool.query('UPDATE erp_offers SET days=$1 WHERE id=1', [b.days]);
        return reply(true);
    }
    if (b.action === 'togglePlan') {
        await pool.query(
            'UPDATE erp_offers SET removed=CASE WHEN $2 THEN array_append(array_remove(removed,$1),$1) ELSE array_remove(removed,$1) END WHERE id=1',
            [b.tier, b.removed],
        );
        return reply(true);
    }
    if (b.action === 'reviewPlan') {
        const reviewed = await pool.query(
            `UPDATE erp_accounts SET requested_tier=NULL, requested_price=NULL,
        plan_tier=CASE WHEN $5 THEN requested_tier ELSE plan_tier END,
        paid_until=CASE WHEN $5 THEN greatest(now(),trial_until)+interval '1 month' ELSE paid_until END
        WHERE id=$1 AND login=$2 AND role='user' AND requested_tier=$3 AND requested_price=$4`,
            [b.user.id, b.user.login, b.tier, b.price, b.approve],
        );
        return reviewed.rowCount ? reply('saved') : reply('stale');
    }
    if (b.action === 'savePlan') {
        const { tier, monthly, features, revision } = b.plan;
        const result = await pool.query(
            revision === 0
                ? 'INSERT INTO erp_plans(tier,monthly,features,revision) VALUES($1,$2,$3,1) ON CONFLICT DO NOTHING RETURNING *'
                : 'UPDATE erp_plans SET monthly=$2,features=$3,revision=revision+1 WHERE tier=$1 AND revision=$4 RETURNING *',
            revision === 0 ? [tier, monthly, features] : [tier, monthly, features, revision],
        );
        return result.rowCount ? reply(result.rows[0]) : fail(409);
    }
    if (b.action === 'dashboard') {
        const result = await pool.query(`
        WITH counts AS (
          SELECT CASE WHEN a.managed_plan AND greatest(a.trial_until,a.paid_until)<=now() THEN -1 ELSE coalesce(a.plan_tier,-1) END tier,count(*)::int AS total,
          count(*) FILTER (WHERE EXISTS(SELECT 1 FROM erp_sessions s WHERE s.account=a.id AND s.ended>now()))::int AS active
          FROM erp_accounts a WHERE a.role='user' GROUP BY 1
        )
        SELECT t.tier,coalesce(c.total,0) AS total,coalesce(c.active,0) AS active,coalesce(d.total,0) AS deleted
        FROM generate_series(-1,2) t(tier) LEFT JOIN counts c USING(tier) LEFT JOIN erp_deleted_counts d USING(tier) ORDER BY t.tier`);
        return reply(result.rows);
    }
    if (b.action === 'assignPlan') {
        const result = await pool.query(
            `UPDATE erp_accounts SET plan_tier=$1,
paid_until=CASE WHEN managed_plan THEN greatest(now(),trial_until)+interval '1 month' ELSE paid_until END,
requested_tier=NULL,requested_price=NULL
WHERE id=$2 AND login=$3 AND role='user' AND (NOT managed_plan OR ($1::smallint IS NOT NULL AND NOT coalesce(paid_until>now(),false) AND NOT EXISTS(SELECT 1 FROM erp_offers WHERE $1=ANY(removed))))`,
            [b.tier, b.user.id, b.user.login],
        );
        return reply(result.rowCount ? 'saved' : 'stale');
    }
    if (b.action === 'users') {
        const directory = await pool.query(`
            SELECT a.id,a.name,a.login,a.role,a.plan_tier AS tier,a.managed_plan AS managed,a.requested_tier AS "requestedTier",a.requested_price AS "requestedPrice",a.trial_until AS "trialUntil",a.paid_until AS "paidUntil",coalesce(a.paid_until>now(),false) AS "paidActive",coalesce(a.trial_until>now(),false) AS "trialActive",coalesce(a.phone,s.phone) AS phone,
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
    const verifier =
        b.action === 'email' || b.action === 'delete'
            ? null
            : (await key(b.password, salt)).toString('base64');
    const db = await pool.connect();
    try {
        await db.query('BEGIN');
        if (b.action === 'delete') {
            const target = (
                await db.query(
                    "SELECT phone,plan_tier FROM erp_accounts WHERE id=$1 AND login=$2 AND role='user' FOR UPDATE",
                    [b.user.id, b.user.login],
                )
            ).rows[0];
            if (!target) {
                await db.query('ROLLBACK');
                return reply('stale');
            }
            await db.query(
                'INSERT INTO erp_deleted_counts(tier,total) VALUES($1,1) ON CONFLICT(tier) DO UPDATE SET total=erp_deleted_counts.total+1',
                [target.plan_tier ?? -1],
            );
            await db.query('DELETE FROM erp_sessions WHERE account=$1', [b.user.id]);
            await db.query('DELETE FROM erp_sms_activity WHERE phone=$1', [target.phone]);
            await db.query("DELETE FROM erp_accounts WHERE id=$1 AND role='user'", [b.user.id]);
            await db.query('COMMIT');
            return reply('saved');
        }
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
            await db.query(
                "INSERT INTO erp_accounts(id,login,name,role,salt,verifier,phone,phone_verified,email_verified) VALUES($1,$2,'Admin','admin',$3,$4,$5,true,true)",
                [randomUUID(), b.login, salt, verifier, b.phone],
            );
            for (const u of b.users)
                await insert(u.id, u.login, u.name, 'user', u.salt, u.verifier);
        } else if (b.action === 'add') {
            if (
                b.phone &&
                (
                    await db.query(
                        "SELECT 1 FROM erp_accounts WHERE login IN ($1,'+91'||$1::text)",
                        [b.phone],
                    )
                ).rowCount
            ) {
                await db.query('ROLLBACK');
                return reply('duplicate');
            }
            await db.query(
                "INSERT INTO erp_accounts(id,login,name,role,salt,verifier,phone,phone_verified,email_verified) VALUES($1,$2,$3,'user',$4,$5,$6,true,true)",
                [randomUUID(), b.email, b.name, salt, verifier, b.phone ?? null],
            );
        } else {
            const args = [b.user.id, b.user.login];
            const changed =
                b.action === 'email'
                    ? await db.query(
                          "UPDATE erp_accounts SET login=$3,email_verified=true,name=CASE WHEN name=login THEN $3 ELSE name END WHERE id=$1 AND login=$2 AND role='user' AND login<>$3",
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
