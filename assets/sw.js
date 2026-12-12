
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();

    // Remove all old cached application files.
    const cacheNames = await caches.keys();

    await Promise.all(
      cacheNames.map(cacheName => caches.delete(cacheName))
    );

    // Retire this service worker permanently.
    await self.registration.unregister();

    // Reload open app pages so they request fresh files.
    const clients = await self.clients.matchAll({
      type: 'window'
    });

    await Promise.all(
      clients.map(client => client.navigate(client.url))
    );
  })());
});
