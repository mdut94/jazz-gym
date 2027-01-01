// Keeps the app working offline. Change VERSION when you add or rename a file.
const VERSION = 'v2', CACHE = 'jazz-gym-' + VERSION;
const FILES = ['./', 'index.html', 'css/styles.css', 'js/app.js', 'js/theory.js', 'js/gym.js', 'js/band.js', 'js/midi.js', 'js/store.js', 'js/licks.js', 'js/lickpage.js', 'js/workshop.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/gabarito-latin-700-normal.woff2', 'fonts/figtree-latin-400-normal.woff2', 'fonts/figtree-latin-600-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('jazz-gym-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
