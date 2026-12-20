// Build-time assets only. API responses and book data must never enter Cache Storage.
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(cacheName)
            .then((cache) =>
                cache.addAll(assets.map((path) => new Request(path, { cache: 'reload' }))),
            ),
    );
});
self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            for (const name of await caches.keys()) {
                if (name.startsWith('khata-') && name !== cacheName) await caches.delete(name);
            }
            await self.clients.claim();
        })(),
    );
});
self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) return;

    const navigation =
        request.mode === 'navigate' &&
        /^\/(sales|purchases|expenses|loans|inventory|parties|banks|business|users|cash-book|ledger|accounts|reports|previous-records|backup|audit-history|settings|login|forgot-password|verify-otp)?\/?$/.test(
            url.pathname,
        );
    const path = navigation ? '/' : url.pathname;

    if (!assets.includes(path) || request.headers.has('rsc')) return;
    event.respondWith(
        caches.open(cacheName).then(async (cache) => (await cache.match(path)) ?? fetch(request)),
    );
});
