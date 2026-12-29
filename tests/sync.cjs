// Local integration test. A random, isolated schema is used for each run.
const { chromium } = require('playwright-core');
const { Client } = require('pg');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const assert = require('node:assert/strict');
const url = new URL(process.env.DATABASE_URL);

if (url.hostname !== '127.0.0.1') throw Error('Use a local database.');

const schema = 'test_' + randomBytes(10).toString('hex');
const key = randomBytes(32).toString('hex');
const client = new Client({ connectionString: url.href });
const base = 'http://127.0.0.1:3282';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function test() {
    await client.connect();
    await client.query('CREATE SCHEMA ' + schema);
    url.searchParams.set('options', '-c search_path=' + schema);

    const server = spawn(
        process.execPath,
        ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3282'],
        {
            env: { ...process.env, DATABASE_URL: url.href, SYNC_KEY: key },
            stdio: 'inherit',
            windowsHide: true,
        },
    );
    let browser;

    try {
        for (let i = 0; i < 60; i++) {
            if (
                await fetch(base)
                    .then((r) => r.ok)
                    .catch(() => false)
            )
                break;
            await wait(400);
        }
        assert.equal(
            (await fetch(base + '/api/sync', { method: 'POST', headers: { 'X-Khata': 'sync' } }))
                .status,
            401,
        );
        browser = await chromium.launch({ channel: 'chrome', headless: true });

        // Exercise the sync client in separate IndexedDB profiles without the admin UI.
        const ts = require('typescript');
        const fs = require('node:fs');
        const compile = (file) =>
            ts.transpile(fs.readFileSync(file, 'utf8'), {
                module: ts.ModuleKind.CommonJS,
                target: ts.ScriptTarget.ES2022,
            });
        async function open() {
            const page = await browser.newPage();
            await page.goto(base + '/dev-worker.js');
            await page.addScriptTag({ path: require.resolve('dexie') });
            await page.addScriptTag({
                content:
                    'window.types={}; ((exports)=>{' +
                    compile('src/lib/sync/types.ts') +
                    '})(types);',
            });
            await page.evaluate(async () => {
                const db = new Dexie('sync-test');
                db.version(1).stores({
                    ...Object.fromEntries(types.stores.map((name) => [name, 'id'])),
                    ledgerTransactions: 'id',
                    syncInfo: 'id',
                    syncRows: 'key,state',
                });
                await db.open();
                const uid = () => crypto.randomUUID();
                async function markPending(store, id) {
                    const key = types.rowKey(store, id);
                    const old = await db.syncRows.get(key);
                    await db.syncRows.put({
                        key,
                        store,
                        id,
                        revision: old?.revision ?? 0,
                        state: 'pending',
                        token: uid(),
                    });
                }
                window.fixture = { db, uid, markPending };
            });
            await page.addScriptTag({
                content:
                    'window.syncClient={}; ((exports,require)=>{' +
                    compile('src/lib/sync/client.ts') +
                    "})(syncClient,k=>k==='./types'?types:fixture);",
            });
            await page.evaluate((k) => syncClient.connect(k), key);
            return page;
        }
        const a = await open(),
            b = await open();
        const sync = (page) => page.evaluate(() => syncClient.syncBook());
        const read = (page) =>
            page.evaluate(
                async () => (await fixture.db.cashBookTransactions.get('test'))?.description,
            );
        const write = (page, description) =>
            page.evaluate(async (description) => {
                const { db, markPending } = fixture;
                const store = 'cashBookTransactions',
                    id = 'test';
                await db.transaction('rw', db.tables, async () => {
                    if (description === null) await db.table(store).delete(id);
                    else
                        await db
                            .table(store)
                            .put({
                                id,
                                description,
                                amount: 1760,
                                type: 'receipt',
                                yearId: 'year',
                                date: '2026-12-01',
                                ref: '1',
                                accountId: 'account',
                                createdAt: '2026-12-01',
                                updatedAt: '2026-12-01',
                            });
                    await markPending(store, id);
                });
            }, description);
        await a.context().setOffline(true);
        await write(a, 'Offline receipt');
        await assert.rejects(sync(a));
        await a.context().setOffline(false);
        await sync(a);
        await sync(b);
        assert.equal(await read(b), 'Offline receipt');
        await write(a, 'From A');
        await write(b, 'From B');
        await sync(b);
        await sync(a);
        await a.evaluate(async () => {
            const row = await fixture.db.syncRows.where('state').equals('conflict').first();
            await syncClient.resolveConflict(row, false);
        });
        assert.equal(await read(a), 'From B');
        await a.context().setOffline(true);
        await write(a, null);
        await a.context().setOffline(false);
        await sync(a);
        await sync(b);
        assert.equal(await read(b), undefined);
        const result = await client.query(
            'SELECT value FROM ' + schema + ".khata_records WHERE store='cashBookTransactions'",
        );

        assert.equal(result.rows.length, 1);
        assert.equal(result.rows[0].value, null);
        console.log('offline delete and tombstone passed');
    } finally {
        if (browser) await browser.close();
        server.kill();
        await client.query('DROP SCHEMA ' + schema + ' CASCADE');
        await client.end();
    }
}

test().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
