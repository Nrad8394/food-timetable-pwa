// Offline cache for the app shell. Bump CACHE whenever any file changes,
// or phones keep running the old version.
const CACHE = 'ft-v3';
const FILES = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './fonts/bricolage-700.woff2',
  './src/app.js',
  './src/backup.js',
  './src/cats.js',
  './src/dates.js',
  './src/day.js',
  './src/foods.js',
  './src/plan.js',
  './src/plate.js',
  './src/qty.js',
  './src/state.js',
  './src/target.js',
  './src/ui/dom.js',
  './src/ui/entrySheet.js',
  './src/ui/bits.js',
  './src/ui/files.js',
  './src/ui/foods.js',
  './src/ui/icons.js',
  './src/ui/layers.js',
  './src/ui/newFood.js',
  './src/ui/plate.js',
  './src/ui/portion.js',
  './src/ui/settings.js',
  './src/ui/today.js',
  './src/ui/weekView.js',
  './src/ui/setup.js',
  './src/ui/tabbar.js',
  './src/week.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true })
      .then(hit => hit || fetch(event.request)),
  );
});
