// Keeps the page available offline. Serves files from the cache first and
// refreshes the cache in the background, so an update shows on the next load.

const CACHE = 'sidekeys-v5';
const FILES = [
  './',
  'index.html',
  'style.css',
  'js/app.js',
  'js/parser.js',
  'js/render.js',
  'js/store.js',
  'js/google.js',
  'js/config.js',
  'js/beat.js',
  'js/midi.js',
  'js/beatbar.js',
  'js/timeline.js',
  'sample/sample-doc.json',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  // reload: fetch from the server, not from the browser's HTTP cache.
  const requests = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      // no-cache: ask the server, so the browser's HTTP cache can't serve an old copy.
      const fresh = fetch(event.request.url, { cache: 'no-cache' })
        .then((res) => {
          if (res.ok) cache.put(event.request, res.clone());
          return res;
        })
        .catch(() => cached);
      event.waitUntil(fresh);
      return cached ?? fresh;
    }),
  );
});
