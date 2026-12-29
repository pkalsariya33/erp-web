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
const plans = {};
new Function(
    'exports',
    'require',
    ts.transpile(fs.readFileSync('src/lib/plans.ts', 'utf8'), {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
    }),
)(plans, require);
const route = {},
    sms = {};
new Function(
    'exports',
    ts.transpile(fs.readFileSync('src/lib/verifySms.ts', 'utf8'), {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
    }),
)(sms);
const sentCodes = new Set();
global.fetch = async (url, { body }) => {
    const to = body.get('To');
    if (url.endsWith('/Verifications')) sentCodes.add(to);
    else assert(url.endsWith('/VerificationCheck'));
    const status = body.get('Code') === '123456' && sentCodes.delete(to) ? 'approved' : 'pending';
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
    k === '@/lib/plans'
        ? plans
        : k === '@/lib/verifySms'
          ? sms
          : k === '@/lib/pool'
            ? { getPool: () => pool, selfManaged: () => true, databaseConfigured: () => true }
            : require(k),
);
const password = 'demoPass123',
    phone = '9123456789',
    login = 'test@mail.example.in';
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
    const send = (destination, cookie = '', customer = false, code) =>
        post({ action: 'contactOtp', destination, customer, code }, cookie);
    assert.equal((await send('test@example.com')).status, 400);
    assert.equal((await send('9999999999')).status, 400);
    assert.equal((await send(login)).status, 503);
    Object.assign(process.env, {
        TWILIO_ACCOUNT_SID: 'mock',
        TWILIO_AUTH_TOKEN: 'mock',
        TWILIO_VERIFY_SERVICE_SID: 'login',
        TWILIO_RESET_SERVICE_SID: 'reset',
        TWILIO_CONTACT_SERVICE_SID: 'contacts',
        TWILIO_CUSTOMER_SERVICE_SID: 'customer',
    });
    async function proof(destination, cookie = '', customer = false) {
        assert.equal(await (await send(destination, cookie, customer)).json(), 'sent');
        assert.equal((await send(destination, cookie, customer, '789012')).status, 401);
        const res = await send(destination, cookie, customer, '123456');
        assert.equal(res.status, 200);
        return res.json();
    }
    async function verify(email, phone, cookie = '') {
        return { emailProof: await proof(email, cookie), phoneProof: await proof(phone, cookie) };
    }
    const adminEmail = 'admin@mail.example.in',
        adminPhone = '9823712345';
    await check(
        {
            action: 'setup',
            phone: adminPhone,
            ...(await verify(adminEmail, adminPhone)),
            code: 'temporary',
            login: 'admin@mail.example.in',
            password,
            users: [],
        },
        true,
    );
    const signup = { action: 'signup', name: 'Test User', login, password, phone };
    assert.equal((await post({ ...signup, login: '', phone: '' })).status, 400);

    const signedUp = await check(signup, true);
    const accountState = async () => (await post({ action: 'identity' }, signedUp)).json();
    assert.equal((await accountState()).locked, true);
    assert.equal((await post({ action: 'trialDays', days: 0 }, signedUp)).status, 403);
    await checkTrial();
    assert.equal((await accountState()).phoneVerified, false);
    assert.equal((await accountState()).emailVerified, false);
    // The remaining recovery cases exercise a previously verified account.
    await pool.query(
        'UPDATE erp_accounts SET email_verified=true,phone_verified=true WHERE login=$1',
        [login],
    );
    async function checkTrial() {
        const result = await post({ action: 'trial' }, signedUp);
        assert.equal(result.status, 200);
        assert.equal((await accountState()).locked, false);
        assert.equal((await accountState()).trialActive, true);
        assert.equal(
            (await pool.query('SELECT plan_tier FROM erp_accounts WHERE login=$1', [login])).rows[0]
                .plan_tier,
            0,
        );
        assert.equal((await post({ action: 'trial' }, signedUp)).status, 409);
    }
    await check({ ...signup, login: 'another@mail.example.in', phone: '+91' + phone }, false);
    assert.equal((await post({ ...signup, phone: '123' })).status, 400);
    for (const id of [login, phone, '+91' + phone, 'admin@mail.example.in']) {
        const cookie = await check({ action: 'signin', login: id, password }, true);
        const account = await (await post({ action: 'identity' }, cookie)).json();
        assert.equal(account.role, id === 'admin@mail.example.in' ? 'admin' : 'user');
        if (id === adminEmail)
            assert.equal(
                (await post({ action: 'add', email: phone, name: 'Duplicate', password }, cookie))
                    .status,
                400,
            );
    }
    await check({ action: 'signin', login: phone, password: 'incorrect' }, false);

    const code = '123456';
    const otp = { action: 'otpSignin', phone };
    const link = { action: 'linkPhone', phone, password, login };
    await check({ ...link, login: adminEmail }, false);
    assert.equal((await send(login, '', true)).status, 403);
    const contact = 'customer@mail.example.in';
    assert.equal(await proof(contact, signedUp, true), 'verified');
    assert.equal(await (await send(contact, signedUp, true)).json(), 'verified');
    assert.equal(await (await send(login, signedUp, true)).json(), 'verified');
    const fresh = {
        action: 'otpSignup',
        name: 'New User',
        phone: '9873214560',
        login: 'new@mail.example.in',
    };
    await pool.query(
        "UPDATE erp_accounts SET phone=null, phone_verified=false, email_verified=false WHERE role='admin'",
    );
    const admin = await check({ action: 'signin', login: adminEmail, password }, true);
    assert.equal((await post({ ...fresh, code })).status, 400);
    const cookie = await check({ ...fresh, ...(await verify(fresh.login, fresh.phone)) }, true);
    assert.equal((await (await post({ action: 'identity' }, cookie)).json()).role, 'user');
    await pool.query('UPDATE pg_temp.erp_sms_limits SET expires=now()');
    await check(otp, 'sent');
    await check({ ...otp, code }, true);
    const newOtp = { ...otp, phone: fresh.phone };
    await check(newOtp, 'sent');
    await check({ ...newOtp, code, password }, true);
    await check({ action: 'signin', login: fresh.phone, password }, true);
    await pool.query(
        "INSERT INTO erp_accounts(id,login,name,role,salt,verifier) SELECT gen_random_uuid(),'old-id','Existing','user',salt,verifier FROM erp_accounts WHERE login=$1",
        [login],
    );
    const legacy = { ...link, login: 'old-id', phone: '9888888888' };
    await check(legacy, 'sent');
    await check({ ...legacy, code }, true);
    const member = await check({ action: 'signin', login: legacy.phone, password }, true);
    assert.equal((await post({ action: 'users' }, member)).status, 403);
    assert.equal((await post({ action: 'plans' }, member)).status, 200);
    assert.equal((await (await post({ action: 'identity' }, member)).json()).login, 'old-id');
    const users = await (await post({ action: 'users' }, admin)).json();
    const verified = users.filter((row) => row.phone === fresh.phone);
    assert.equal(verified.length, 1);
    assert(verified[0].verifiedAt && verified[0].id);
    const user = users.find((row) => row.phone === legacy.phone);
    assert.equal(user.name, 'Existing');
    assert(!('verifier' in user));
    const change = { action: 'email', user, email: 'edited@mail.example.in' };
    change.emailProof = await proof(change.email, admin);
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
    assert.equal(verified[0].name, 'New User');
    let previous = password;
    for (const destination of [login, phone]) {
        const active = await check({ action: 'signin', login, password: previous }, true);
        const request = { action: 'recover', destination };
        await check(request, 'sent');
        const next = previous + 'x';
        const finish = { ...request, reset: { code, password: next } };
        assert.equal(
            (await post({ ...request, reset: { code: '999999', password: next } })).status,
            401,
        );
        await check(finish, true);
        assert.equal((await post(finish)).status, 401);
        assert.equal(await (await post({ action: 'identity' }, active)).json(), null);
        await check({ action: 'signin', login, password: previous }, false);
        await check({ action: 'signin', login, password: next }, true);
        previous = next;
    }
    const add = {
        action: 'add',
        name: 'Added User',
        email: 'added@mail.example.in',
        phone: '+919000000000',
        password,
    };
    const regular = await check({ action: 'signin', login, password: previous }, true);
    Object.assign(add, await verify(add.email, add.phone, admin));
    assert.equal((await post(add, regular)).status, 403);
    const manage = async (body) => (await post(body, admin)).json();
    assert.equal(await manage(add), 'saved');
    await pool.query('UPDATE pg_temp.erp_sms_limits SET expires=now()');
    assert.equal(
        await manage({
            ...add,
            email: 'duplicate@mail.example.in',
            ...(await verify('duplicate@mail.example.in', add.phone, admin)),
        }),
        'duplicate',
    );
    const added = (await manage({ action: 'users' })).find((row) => row.login === add.email);
    assert.equal(added.phone, '9000000000');
    const session = await check({ action: 'signin', login: add.email, password }, true);
    const assign = { action: 'assignPlan', user: added, tier: 2 };
    assert.equal((await post(assign, regular)).status, 403);
    assert.equal((await post({ action: 'dashboard' }, regular)).status, 403);
    assert.equal(await manage(assign), 'saved');
    const counts = async () =>
        (await manage({ action: 'dashboard' })).find((row) => row.tier === 2);
    assert.deepEqual(await counts(), { tier: 2, total: 1, active: 1, deleted: 0 });
    const remove = { action: 'delete', user: added };
    assert.equal((await post(remove, regular)).status, 403);
    assert.equal(await manage({ ...remove, user: await manage({ action: 'identity' }) }), 'stale');
    assert.equal(
        await manage({ ...remove, user: { ...added, login: 'other@mail.example.in' } }),
        'stale',
    );
    assert.equal(await manage(remove), 'saved');
    assert.equal(await manage(remove), 'stale');
    assert.deepEqual(await counts(), { tier: 2, total: 0, active: 0, deleted: 1 });
    assert.equal(await (await post({ action: 'identity' }, session)).json(), null);
    await check({ action: 'signin', login: add.email, password }, false);
    assert(!(await manage({ action: 'users' })).some((row) => row.phone === added.phone));
    const readPlans = { action: 'plans' };
    assert.equal((await post(readPlans)).status, 403);
    const catalog = await manage(readPlans);
    assert.deepEqual(
        catalog.map((p) => p.monthly),
        [49, 99, 149],
    );
    const update = {
        action: 'savePlan',
        plan: { ...catalog[0], monthly: 59, features: ['customers'] },
    };
    assert.equal((await post(update, regular)).status, 403);
    assert.equal(
        (await post({ ...update, plan: { ...update.plan, monthly: 0 } }, admin)).status,
        400,
    );
    const saved = await manage(update);
    assert.equal(saved.revision, 1);
    assert.equal((await post(update, admin)).status, 409);
    assert.deepEqual((await (await post(readPlans, regular)).json())[0], saved);
    assert.equal((await manage({ ...update, plan: saved })).revision, 2);
    const offer = { action: 'requestPlan', tier: 1, price: 99 };
    const toggle = { action: 'togglePlan', tier: 1, removed: true };
    assert.equal((await post(toggle, regular)).status, 403);
    await manage(toggle);
    assert.equal((await post(offer, regular)).status, 403);
    const buyer = await (await post({ action: 'identity' }, regular)).json();
    const activate = { action: 'assignPlan', tier: 1, user: buyer };
    assert.equal(await manage(activate), 'stale');
    await manage({ ...toggle, removed: false });
    assert.equal((await post(offer, regular)).status, 403);
    assert.equal((await post(activate, regular)).status, 403);
    assert.equal(await manage(activate), 'saved');
    assert.equal(await manage(activate), 'stale');
    assert.equal((await (await post({ action: 'identity' }, regular)).json()).paidActive, true);
    await manage({ action: 'trialDays', days: 0 });
    assert.equal((await manage({ action: 'offers' })).days, 0);
    process.env.ERP_CONTACT_MODE = 'manual';
    delete process.env.TWILIO_ACCOUNT_SID;
    const ticket = require('node:crypto').randomUUID();
    const manual = {
        action: 'manualContacts',
        email: 'manual@mail.example.in',
        phone: '9823738912',
        ticket,
        customer: false,
        poll: false,
    };
    const pending = await (await post({ ...manual, confirm: true })).json();
    assert.equal(pending.status, 'pending');
    assert.equal((await post({ action: 'pendingContacts' }, regular)).status, 403);
    const queue = await manage({ action: 'pendingContacts' });
    assert.equal(queue.length, 1);
    assert.equal(queue[0].reference, pending.reference);
    assert(!('ticket' in queue[0]));
    const accept = { action: 'reviewContacts', reference: pending.reference, approve: true };
    assert.equal((await post(accept, regular)).status, 403);
    assert.equal(await manage(accept), true);
    const poll = { ...manual, poll: true };
    assert.equal((await post({ ...poll, phone: '9876327891' })).status, 410);
    const confirmation = await (await post(poll)).json();
    assert.equal(confirmation.status, 'verified');
    assert.equal((await post(poll)).status, 410);
    const registration = { ...signup, login: manual.email, phone: '' };
    await check({ ...signup, login: '', phone: '1234567890' }, true);
    const newAccount = await check(registration, true);
    assert.equal((await (await post({ action: 'identity' }, newAccount)).json()).role, 'user');
    const contactRequest = {
        ...manual,
        ticket: require('node:crypto').randomUUID(),
        customer: true,
    };
    const customerReview = await (await post(contactRequest, regular)).json();
    assert.equal(customerReview.status, 'pending');
    await manage({ ...accept, reference: customerReview.reference, approve: false });
    assert.equal(
        (await (await post({ ...contactRequest, poll: true }, regular)).json()).status,
        'declined',
    );
    assert.equal((await manage(manual)).status, 'confirm');
    assert.equal((await manage({ ...manual, confirm: true })).status, 'verified');
    console.log('auth integration passed');
}
run().finally(() => pool.end());
