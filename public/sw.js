const CACHE_NAME = 'math-park-static-v4';
const PRECACHE_URLS = [
  './',
  './manifest.webmanifest',
  './icons/icon.svg',
  './vendor/three-r128.min.js',
  './vendor/BufferGeometryUtils-r128.js',
  './shared/park-profile.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNavigation =
    req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');

  const isImmutableMediaOrVendor =
    url.pathname.includes('/vendor/') ||
    /\.(?:webp|png|jpg|jpeg|svg|gif|ico|woff2?)$/i.test(url.pathname);

  if (isImmutableMediaOrVendor && !isNavigation) {
    // Cache-first only for static vendor libraries and media artwork
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const fetched = fetch(req)
            .then((res) => {
              if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
              return res;
            })
            .catch(() => cached);
          return cached || fetched;
        })
      )
    );
    return;
  }

  // Network-first with offline cache fallback for HTML, JS, CSS, JSON & Webmanifest
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.open(CACHE_NAME).then((cache) =>
          cache.match(req).then((hit) => hit || (isNavigation ? cache.match('./') : undefined))
        )
      )
  );
});
