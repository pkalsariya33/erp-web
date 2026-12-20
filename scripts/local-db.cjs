// Development only: one isolated PostgreSQL cluster on Windows.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const root = path.resolve('.local');
const bin = path.join(root, 'node_modules/@embedded-postgres/windows-x64/native/bin');
const data = path.join(root, 'data');
const run = (exe, args) =>
    execFileSync(path.join(bin, exe + '.exe'), args, { windowsHide: true, stdio: 'inherit' });
const secret = () => randomBytes(32).toString('hex');

if (!fs.existsSync(path.join(data, 'PG_VERSION'))) {
    if (fs.existsSync('.env.local'))
        throw Error('Existing .env.local found. Set up PostgreSQL manually.');

    const pass = secret();
    const passwordFile = path.join(root, 'init.pass');

    fs.writeFileSync(passwordFile, pass, { flag: 'wx' });
    try {
        run('initdb', [
            '-D',
            data,
            '-U',
            'postgres',
            '--encoding=UTF8',
            '--locale=C',
            '--auth=scram-sha-256',
            '--pwfile=' + passwordFile,
        ]);
    } finally {
        fs.unlinkSync(passwordFile);
    }
    fs.writeFileSync(
        '.env.local',
        'DATABASE_URL=postgresql://postgres:' +
            pass +
            '@127.0.0.1:55432/postgres\nSYNC_KEY=' +
            secret() +
            '\n',
        { flag: 'wx' },
    );
}
if (process.argv[2] === 'stop') run('pg_ctl', ['-D', data, '-m', 'fast', 'stop']);
else if (!fs.existsSync(path.join(data, 'postmaster.pid')))
    run('pg_ctl', [
        '-D',
        data,
        '-o',
        '-h 127.0.0.1 -p 55432',
        '-l',
        path.join(root, 'postgres.log'),
        '-w',
        'start',
    ]);
