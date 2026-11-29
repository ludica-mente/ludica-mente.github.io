// VERSION and FILES are injected by build-pwa.mjs after Vite finishes.
const root = new URL(self.registration.scope);
const prefix = `ludicamente-pwa:${root.pathname}:`;
const cacheName = prefix + VERSION;
const shell = new URL('index.html', root).href;
const allowed = new Set(FILES.map(file => new URL(file, root).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...allowed].map(url => new Request(url, { cache: 'reload', credentials: 'omit' })));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== root.origin || url.search || request.headers.has('authorization') || request.headers.has('range')) return;
  if (request.mode === 'navigate' && (url.pathname === root.pathname || url.href === shell)) {
    event.respondWith((async () => (await caches.open(cacheName)).match(shell).then(response => response || fetch(request)))());
    return;
  }
  if (!allowed.has(url.href)) return;
  event.respondWith((async () => (await caches.open(cacheName)).match(request).then(response => response || fetch(request)))());
});

// Activation is requested explicitly by the user; the entire core is already cached.
self.addEventListener('message', event => {if(event.data?.type==='LUDI_ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());});
