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

        async function open() {
            const page = await browser.newPage();

            page.setDefaultTimeout(22000);
            page.on('pageerror', (e) => console.log('page error', e.message));
            page.on('response', (r) => {
                if (r.status() >= 400) console.log(r.status(), r.url());
            });
            page.on('dialog', (d) => d.accept());
            await page.goto(base + '/settings', { waitUntil: 'domcontentloaded' });
            await page.locator('[name=key]').fill(key);
            await page.locator('.sync-settings form button').first().click();
            await page.getByText('સિંક થયું', { exact: true }).waitFor();
            await page.waitForFunction(() => !!navigator.serviceWorker.controller);

            return page;
        }

        const a = await open();

        console.log('paired');

        const go = (page, path) => page.locator('a[href="/' + path + '"]').click();

        await go(a, 'accounts');
        await a.fill('[name=code]', '1');
        await a.fill('[name=name]', 'Sample');
        await a.locator('.content form button').click();
        await a
            .locator('td')
            .getByText('Sample', { exact: true })
            .or(a.locator('td').filter({ hasText: 'Sample' }))
            .first()
            .waitFor();
        await go(a, 'cash-book');
        await a.context().setOffline(true);
        await a.reload({ waitUntil: 'domcontentloaded' });
        await a.selectOption('[name=account]', { index: 1 });
        await a.fill('[name=amount]', '17.60');
        await a.fill('input[name=description]', 'Offline receipt');
        await a.locator('.content form button').first().click();

        const cell = (page, label) => page.locator('.cash-page td').filter({ hasText: label });

        await cell(a, 'Offline receipt').waitFor();
        await a.reload({ waitUntil: 'domcontentloaded' });
        await cell(a, 'Offline receipt').waitFor();
        console.log('offline reload and save passed');
        await a.context().setOffline(false);
        await a.getByText('સિંક થયું', { exact: true }).waitFor();

        const b = await open();

        await go(b, 'cash-book');
        await cell(b, 'Offline receipt').waitFor();
        console.log('upload and pull passed');

        async function edit(page, label) {
            await page.locator('.cash-page button.text-action').first().click();
            assert.ok(
                await page.inputValue('[name=account]'),
                'Editing should keep the account selected',
            );
            await page.fill('input[name=description]', label);
            await page.locator('.content form button').first().click();
            await cell(page, label).waitFor();
        }

        await a.context().setOffline(true);
        await edit(a, 'From A');
        await edit(b, 'From B');
        await wait(1200);
        await a.context().setOffline(false);
        await go(a, 'settings');
        await a.locator('.sync-settings summary').first().click();
        await a.locator('.sync-settings details button.secondary').click();
        await go(a, 'cash-book');
        await cell(a, 'From B').waitFor();
        console.log('conflict and reverse sync passed');
        await a.context().setOffline(true);
        await a.locator('.cash-page .danger-text').first().click();
        await cell(a, 'From B').waitFor({ state: 'detached' });
        await a.context().setOffline(false);
        await cell(b, 'From B').waitFor({ state: 'detached' });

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
