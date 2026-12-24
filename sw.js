// Online: opens the newest version and stores a copy. Offline: opens the stored copy.
// Progress is kept in the browser's localStorage, so updates here never touch it.
const CACHE = 'english-speaking-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('english-speaking-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const fresh = fetch(e.request.mode === 'navigate' ? new Request(url.href, { cache: 'no-cache' }) : e.request).then(async r => {
    if (r.ok) { const c = await caches.open(CACHE); await c.put(key, r.clone()); }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  // A slow connection should not hold the app up: after 3 seconds use the stored copy.
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(() => caches.match(key, { cacheName: CACHE }));
  e.respondWith(Promise.race([fresh, slow.then(r => r || fresh)]).then(r => r.ok ? r : caches.match(key, { cacheName: CACHE }).then(c => c || r))
    .catch(() => caches.match(key, { cacheName: CACHE }).then(c => c || Response.error())));
});
