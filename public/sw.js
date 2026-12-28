/* Student OS service worker: pages network-first, static assets cache-first. */
const CACHE = 'student-os-v1';
const PAGES = ['/', '/basics', '/academics', '/fitness', '/growth', '/settings'];
const ASSETS = ['/manifest.json', '/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

const isStatic = (pathname) =>
  pathname.startsWith('/_next/static/') || pathname.startsWith('/icons/') || pathname === '/manifest.json';

/** Stores a page together with the scripts, styles and fonts it links to, so it opens offline. */
async function cachePage(cache, path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(path, response);
  const linked = new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) || []);
  await Promise.allSettled(
    [...linked].map(async (url) => {
      if (!(await cache.match(url))) await cache.add(url);
    }),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.allSettled([...ASSETS.map((a) => cache.add(a)), ...PAGES.map((p) => cachePage(cache, p))]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('student-os-') && n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const response = await fetch(request);
          if (response.ok) event.waitUntil(cache.put(url.pathname, response.clone()));
          return response;
        } catch (error) {
          const cached = (await cache.match(url.pathname)) || (await cache.match('/'));
          if (cached) return cached;
          throw error;
        }
      })(),
    );
    return;
  }

  if (isStatic(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) event.waitUntil(cache.put(request, response.clone()));
        return response;
      })(),
    );
  }
  // Everything else (such as Next's in-app navigation data) goes to the network. When that fails
  // offline, Next falls back to a full navigation, which the branch above serves from the cache.
});
