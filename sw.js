/* Offline support. Change VERSION each time you upload a new index.html. */
const VERSION = 'niva-v31';
const SHELL = ['./', './index.html', './manifest.json', './icon192.png', './icon512.png', './maskable512.png'];
/* Only program files are cached from other sites; database and sync requests are never touched. */
const LIB_HOSTS = ['www.gstatic.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('niva-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === self.location.origin && url.pathname.startsWith(new URL('./', self.location).pathname);
  const lib = LIB_HOSTS.includes(url.hostname) && req.destination === 'script';
  if (!own && !lib) return;

  const save = res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(req, copy))); }
    return res;
  };
  if (own) {
    /* Online: newest file. Offline: saved copy. */
    e.respondWith(fetch(req).then(save).catch(() =>
      caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(save)));
  }
});
