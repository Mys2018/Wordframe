const CACHE_NAME = 'wordframe-v2';
const BOOTSTRAP_URL = '/api/content/bootstrap';
const MAX_ASSET_ENTRIES = 60;

async function trimCache(cache, maxEntries) {
  const keys = await cache.keys();
  const assetKeys = keys.filter((req) => new URL(req.url).pathname.startsWith('/assets/'));
  if (assetKeys.length <= maxEntries) return;
  const excess = assetKeys.slice(0, assetKeys.length - maxEntries);
  await Promise.all(excess.map((req) => cache.delete(req)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/icon-192.png'])
      )
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache sensitive auth, progress, settings, or AI API endpoints
  if (url.pathname.startsWith('/api/') && url.pathname !== BOOTSTRAP_URL) {
    return;
  }

  // Static content bootstrap: Stale-While-Revalidate for full offline learning
  if (url.pathname === BOOTSTRAP_URL) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // Hashed Vite assets: Cache-First with bounded LRU-ish trimming
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((res) => {
              if (res.ok) {
                const copy = res.clone();
                caches.open(CACHE_NAME).then(async (cache) => {
                  await cache.put(request, copy);
                  await trimCache(cache, MAX_ASSET_ENTRIES);
                });
              }
              return res;
            })
            .catch(() => Response.error())
      )
    );
    return;
  }

  // Navigation requests: Network-First with offline fallback to index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
  }
});
