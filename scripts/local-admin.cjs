const fs = require('node:fs');
const { randomBytes, randomUUID, pbkdf2Sync, timingSafeEqual } = require('node:crypto');
const { Client } = require('pg');

async function updateAdmin() {
    const url = new URL(process.env.DATABASE_URL);
    if (url.host !== '127.0.0.1:55432' || url.search) {
        throw Error('This command only supports the local ERP database.');
    }
    const config = JSON.parse(fs.readFileSync('.local/admin-login.json', 'utf8'));
    const login = config.id.trim().toLowerCase();
    const password = config.password;
    if (!/^[a-z][a-z0-9._-]{2,63}$/.test(login)) {
        throw Error(
            'Use an ID of 3–64 characters starting with a letter. Allowed symbols are . _ -',
        );
    }
    if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
        throw Error('Use a password of 12–128 characters.');
    }
    const derive = (salt) => pbkdf2Sync(password, salt, 600000, 32, 'sha256');
    const db = new Client({ connectionString: url.href });
    await db.connect();
    try {
        await db.query('BEGIN');
        await db.query('SELECT pg_advisory_xact_lock(718321)');
        const {
            rows: [admin],
        } = await db.query(
            "SELECT id,login,salt,verifier,password_enabled FROM public.erp_accounts WHERE role='admin' FOR UPDATE",
        );
        if (
            admin?.login === login &&
            admin.password_enabled &&
            timingSafeEqual(derive(admin.salt), Buffer.from(admin.verifier, 'base64'))
        ) {
            await db.query('COMMIT');
            console.log('Admin login is already up to date.');
            return;
        }
        const salt = randomBytes(32).toString('base64');
        const args = [login, salt, derive(salt).toString('base64'), admin?.id ?? randomUUID()];
        if (admin) {
            await db.query(
                "UPDATE public.erp_accounts SET login=$1,salt=$2,verifier=$3,password_enabled=true,email_verified=false WHERE id=$4 AND role='admin'",
                args,
            );
            await db.query('DELETE FROM public.erp_sessions WHERE account=$1', [admin.id]);
        } else {
            await db.query(
                "INSERT INTO public.erp_accounts(login,salt,verifier,id,name,role) VALUES($1,$2,$3,$4,'Admin','admin')",
                args,
            );
        }
        await db.query('COMMIT');
        console.log('Local admin login saved.');
    } catch (error) {
        await db.query('ROLLBACK');
        throw error;
    } finally {
        await db.end();
    }
}

updateAdmin().catch((error) => {
    console.error(error.code === '23505' ? 'That ID is already in use.' : error.message);
    process.exitCode = 1;
});
