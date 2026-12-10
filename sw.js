/* Pliego Captura: service worker para trabajar sin conexión.
   - La app y sus archivos se guardan en caché al instalar.
   - La página principal se pide primero a la red (para recibir actualizaciones) y, sin conexión, sale de la caché.
   - Los demás archivos propios salen de la caché.
   - Las consultas a GBIF nunca se guardan: van siempre a la red. */
const VERSION = 'pliego-v4';
const APP = ['./', './index.html', './jszip.min.js', './manifest.webmanifest', './icono.svg', './icono-192.png', './icono-512.png',
  './fuentes/plex.woff', './fuentes/plex-i.woff', './fuentes/serif.woff', './fuentes/serif-i.woff'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('pliego-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // GBIF y otros: sin caché
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); }
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
