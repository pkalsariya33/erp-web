const fs = require('node:fs');
const files = fs
    .readdirSync('.next/static', { recursive: true })
    .filter((name) => /\.(js|css|woff2?|png|svg)$/.test(name))
    .map((name) => '/_next/static/' + name.replaceAll('\\', '/'));
const assets = [
    '/admin',
    '/manifest.webmanifest',
    '/veparsutra.svg',
    '/favicon.ico',
    '/icon-192.png',
    '/icon-512.png',
    ...files,
];
const build = fs.readFileSync('.next/BUILD_ID', 'utf8').trim();
const worker = fs.readFileSync('scripts/worker.js', 'utf8');

fs.writeFileSync(
    'public/sw.js',
    'const cacheName=' +
        JSON.stringify('khata-' + build) +
        ';\nconst assets=' +
        JSON.stringify(assets) +
        ';\n' +
        worker,
);
