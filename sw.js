/* BOSAI STOCK V1.0.1 */

const CACHE = 'bosai-stock-v101-shell';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192-1.png',
  './icon-512-1.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key =>
          key.startsWith('bosai-stock-')
          && key !== CACHE
        ).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  if (
    req.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !url.href.startsWith(self.registration.scope)
  ) return;

  if (req.mode === 'navigate' && [
    new URL('./', self.registration.scope).pathname,
    new URL('./index.html', self.registration.scope).pathname
  ].includes(url.pathname)) {
    event.respondWith(
      fetch(req).then(async response => {
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(
            new URL('./index.html', self.registration.scope),
            response.clone()
          );
        }
        return response;
      }).catch(async () => {
        const cache = await caches.open(CACHE);
        return await cache.match(
          new URL('./index.html', self.registration.scope)
        ) || new Response(
          '初回起動時は通信が必要です。',
          { status: 503 }
        );
      })
    );
  } else {
    event.respondWith(
      fetch(req).catch(async () =>
        await caches.match(req) ||
        new Response('', { status: 503 })
      )
    );
  }
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(clients => {
      const active = clients.find(c =>
        c.url.startsWith(self.registration.scope)
      );

      return active
        ? active.focus()
        : self.clients.openWindow(
            self.registration.scope
          );
    })
  );
});
