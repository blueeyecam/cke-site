// Keeps a copy of the app's own files, so it opens without the internet. It never sees or stores anything the person typed.
// The build fills in the version and the list of files.
const VERSION = 'f3244070c001';
const FILES = JSON.parse('["./","app.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-512.png","icon.svg","index-BaEd8dSl.js","gabarito-ZpvQqcqY.woff2","index-BOoARjNS.css","app.html","opening-1882c947.css","opening-d1e5b088.js","picture-e328571a.jpg"]');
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
