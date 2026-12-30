// Keeps a copy of the app's own files, so it opens without the internet. It never sees or stores anything the person typed.
// The build fills in the version and the list of files.
const VERSION = 'f7ece86b580e';
const FILES = JSON.parse('["./","app.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-512.png","icon.svg","index-CML7qBBr.js","gabarito-ZpvQqcqY.woff2","index-CICF5GW4.css","app.html","opening-f090501e.css","opening-754b441e.js","picture-e16d6149.jpg"]');
const MINE = `planner ${self.registration.scope} `;
const NAME = MINE + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith(MINE) && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const home = new URL('./', self.registration.scope);
  const isHome = e.request.mode === 'navigate' && (url.pathname === home.pathname || url.pathname === `${home.pathname}index.html`);
  e.respondWith(caches.open(NAME).then((c) => c.match(isHome ? home.href : e.request)).then((kept) => kept ?? fetch(e.request)));
});
