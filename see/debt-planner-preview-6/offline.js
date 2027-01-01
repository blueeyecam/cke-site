// Keeps a copy of the app's own files, so it opens without the internet. It never sees or stores anything the person typed.
// The build fills in the version and the list of files.
const VERSION = 'd74dd97ebd60';
const FILES = JSON.parse('["./","app.webmanifest","apple-touch-icon.png","hear.js","icon-192.png","icon-512.png","icon-maskable-512.png","icon.svg","index-DYAHvWtv.js","src-BsJjYJ4a.js","gabarito-ZpvQqcqY.woff2","index-BdtFXO9T.css","worker-CzUMoXX9.js"]');
const MINE = `planner ${self.registration.scope} `;
const NAME = MINE + VERSION;
// The bill reader is large and most people never need it: it is kept the first time it is used, and stays through new versions.
const READER = `${MINE}reader 1`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith(MINE) && k !== NAME && k !== READER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const home = new URL('./', self.registration.scope);
  if (url.pathname.startsWith(`${home.pathname}ocr/`)) {
    e.respondWith(caches.open(READER).then((c) => c.match(e.request).then((kept) => kept ?? fetch(e.request).then((got) => { if (got.ok) e.waitUntil(c.put(e.request, got.clone())); return got; }))));
    return;
  }
  const isHome = e.request.mode === 'navigate' && (url.pathname === home.pathname || url.pathname === `${home.pathname}index.html`);
  e.respondWith(caches.open(NAME).then((c) => c.match(isHome ? home.href : e.request)).then((kept) => kept ?? fetch(e.request)));
});
