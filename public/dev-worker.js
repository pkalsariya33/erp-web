// Replace a production worker left on the same localhost port during development.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            await self.clients.claim();
            for (const name of await caches.keys()) {
                if (name.startsWith('khata-')) await caches.delete(name);
            }
            await self.registration.unregister();
        })(),
    );
});
