// Сгенерировано tools/build_sw.mjs — руками не править.
var VERSION = 'mdk-fd27252bee';
var FILES = [
 "./",
 "app.js",
 "glossary.json",
 "glossmatch.js",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon.svg",
 "index.html",
 "manifest.webmanifest",
 "questions.json",
 "style.css"
];

self.addEventListener('install', function (e) {
  // cache: 'reload' — мимо HTTP-кэша браузера (GitHub Pages отдаёт max-age=600), иначе в новую версию попадут старые файлы
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(e.request).catch(function () {
      if (e.request.mode === 'navigate') return caches.match('index.html');
    });
  }));
});
