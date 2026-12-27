const ts = require('typescript'),
    fs = require('fs'),
    assert = require('node:assert/strict'),
    { NextRequest } = require('next/server');
assert(['localhost', '127.0.0.1'].includes(new URL(process.env.DATABASE_URL).hostname));
const pool = new (require('pg').Pool)({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    options: '-c search_path=pg_temp',
});
const route = {},
    sms = {};
new Function(
    'exports',
    ts.transpile(fs.readFileSync('src/lib/verifySms.ts', 'utf8'), {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
    }),
)(sms);
const pending = new Set();
global.fetch = async (url, { body }) => {
    const to = body.get('To');
    if (url.endsWith('/Verifications')) pending.add(to);
    else assert(url.endsWith('/VerificationCheck'));
    const status = body.get('Code') === '123456' && pending.delete(to) ? 'approved' : 'pending';
    return Response.json({ to, status });
};
delete process.env.TWILIO_ACCOUNT_SID;
new Function(
    'exports',
    'require',
    ts.transpile(fs.readFileSync('src/app/api/auth/route.ts', 'utf8'), {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
    }),
)(route, (k) =>
    k === '@/lib/verifySms'
        ? sms
        : k === '@/lib/pool'
          ? { getPool: () => pool, selfManaged: () => true, databaseConfigured: () => true }
          : require(k),
);
const password = 'demoPass123',
    phone = '9123456789',
    login = 'test@example.com';
process.env.ERP_SETUP_KEY = 'temporary';
async function post(body, cookie = '') {
    return route.POST(
        new NextRequest('http://localhost/api/auth', {
            method: 'POST',
            headers: { 'x-erp': 'auth', cookie },
            body: JSON.stringify(body),
        }),
    );
}
async function check(body, expected) {
    const r = await post(body);
    assert.equal(r.status, 200);
    assert.equal(await r.json(), expected);
    return r.headers.get('set-cookie')?.match(/erp_login=[^;]+/)?.[0];
}
async function run() {
    await pool.query(
        'CREATE TEMP TABLE erp_accounts(id uuid PRIMARY KEY,login text UNIQUE NOT NULL,name text NOT NULL,role text NOT NULL,salt text NOT NULL,verifier text NOT NULL)',
    );
    await check(
        { action: 'setup', code: 'temporary', login: 'admin@example.com', password, users: [] },
        true,
    );
    const signup = { action: 'signup', login, password, phone };
    await check(signup, true);
    await check({ ...signup, login: 'another@example.com', phone: '+91' + phone }, false);
    assert.equal((await post({ ...signup, phone: '123' })).status, 400);
    for (const id of [login, phone, '+91' + phone, 'admin@example.com']) {
        const cookie = await check({ action: 'signin', login: id, password }, true);
        const account = await (await post({ action: 'identity' }, cookie)).json();
        assert.equal(account.role, id === 'admin@example.com' ? 'admin' : 'user');
        if (id === 'admin@example.com')
            assert.equal(
                await (
                    await post({ action: 'add', email: phone, name: 'Duplicate', password }, cookie)
                ).json(),
                'duplicate',
            );
    }
    await check({ action: 'signin', login: phone, password: 'incorrect' }, false);

    const code = '123456';
    const otp = { action: 'otpSignin', phone };
    assert.equal((await post(otp)).status, 422);
    const link = { action: 'linkPhone', phone, password, login };
    await check({ ...link, login: 'admin@example.com' }, false);
    assert.equal((await post(link)).status, 503);
    Object.assign(process.env, {
        TWILIO_ACCOUNT_SID: 'test',
        TWILIO_AUTH_TOKEN: 'test',
        TWILIO_VERIFY_SERVICE_SID: 'test',
    });
    await check(link, 'sent');
    assert.equal((await post(link)).status, 429);
    assert.equal((await post({ ...link, code: '123457' })).status, 401);
    await check({ ...link, code }, true);
    assert.equal((await post({ ...otp, code })).status, 401);
    const fresh = { action: 'otpSignup', phone: '9999999999', login: 'new@example.com' };
    const send = await post(fresh, 'erp_registered=previous');
    assert.equal(await send.json(), 'sent');
    const admin = await check({ action: 'signin', login: 'admin@example.com', password }, true);
    const pending = await (await post({ action: 'users' }, admin)).json();
    const request = pending.find((row) => row.phone === fresh.phone);
    assert.equal(request.id, null);
    assert(request.requestedAt);
    assert.equal(request.verifiedAt, null);
    assert(!('code' in request));
    const cookie = await check({ ...fresh, code }, true);
    assert.equal((await (await post({ action: 'identity' }, cookie)).json()).role, 'user');
    await pool.query('UPDATE pg_temp.erp_sms_limits SET expires=now()');
    await check(otp, 'sent');
    await check({ ...otp, code }, true);
    const newOtp = { ...otp, phone: fresh.phone };
    await check(newOtp, 'sent');
    await check({ ...newOtp, code, password }, true);
    await check({ action: 'signin', login: fresh.phone, password }, true);
    assert.equal(
        await (
            await post({ action: 'add', email: 'old-id', name: 'Existing', password }, admin)
        ).json(),
        'saved',
    );
    const legacy = { ...link, login: 'old-id', phone: '9888888888' };
    await check(legacy, 'sent');
    await check({ ...legacy, code }, true);
    const member = await check({ action: 'signin', login: legacy.phone, password }, true);
    assert.equal((await post({ action: 'users' }, member)).status, 403);
    const users = await (await post({ action: 'users' }, admin)).json();
    const verified = users.filter((row) => row.phone === fresh.phone);
    assert.equal(verified.length, 1);
    assert(verified[0].verifiedAt && verified[0].id);
    const user = users.find((row) => row.phone === legacy.phone);
    assert.equal(user.name, 'Existing');
    assert(!('verifier' in user));
    const change = { action: 'email', user, email: 'edited@example.com' };
    assert.equal((await post(change, member)).status, 403);
    assert.equal((await post({ ...change, email: 'invalid' }, admin)).status, 400);
    assert.equal(await (await post(change, admin)).json(), 'saved');
    assert.equal(await (await post({ action: 'identity' }, member)).json(), null);
    user.login = change.email;
    const reset = { action: 'password', user, password: 'newPassword123' };
    assert.equal((await post(reset, cookie)).status, 403);
    assert.equal(await (await post(reset, admin)).json(), 'saved');
    await check({ action: 'signin', login: user.login, password }, false);
    await check({ action: 'signin', login: user.login, password: reset.password }, true);
    console.log('auth integration passed');
}
run().finally(() => pool.end());
