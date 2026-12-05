/* sw.js — generado por tools/build-sw.js; NO editar a mano.
 * Precache del «app shell» y caché primero. Cada versión tiene su caché (hash del contenido);
 * al activarse borra las cachés antiguas. El progreso vive en IndexedDB: este worker nunca lo toca. */
'use strict';
const CACHE = '__CACHE__';
const ASSETS = __ASSETS__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('dg2-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html', { cacheName: CACHE }).then(hit => hit || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
    return res;
  })));
});
