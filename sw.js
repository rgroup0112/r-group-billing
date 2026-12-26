const CACHE_NAME = 'rgroup-live-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // HTML और JS/CSS के लिए हमेशा Network-First (ताकि GitHub push तुरंत दिखे)
  event.respondWith((async () => {
    try {
      const fresh = await fetch(new Request(event.request, { cache: 'no-store' }));
      return fresh;
    } catch (err) {
      const cached = await caches.match(event.request);
      return cached || Response.error();
    }
  })());
});
