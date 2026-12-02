// Сгенерировано tools/build_sw.mjs — руками не править.
var VERSION = 'mdk-c2aa4098af';
var FILES = [
 "./",
 "app.js",
 "glossary.json",
 "glossmatch.js",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon.svg",
 "img/s-агглютинация.svg",
 "img/s-аппендицит.svg",
 "img/s-атеросклероз.svg",
 "img/s-геморрой.svg",
 "img/s-грыжа.svg",
 "img/s-желчнокаменная-болезнь.svg",
 "img/s-колоноскопия.svg",
 "img/s-колосовидная-повязка.svg",
 "img/s-косыночная-повязка.svg",
 "img/s-лапароскопия.svg",
 "img/s-небулайзер.svg",
 "img/s-ожог.svg",
 "img/s-парапроктит.svg",
 "img/s-пневмоторакс.svg",
 "img/s-повязка-дезо.svg",
 "img/s-правило-девяток.svg",
 "img/s-пращевидная-повязка.svg",
 "img/s-пролежень.svg",
 "img/s-спиральная-повязка.svg",
 "img/s-средостение.svg",
 "img/s-фгдс.svg",
 "img/s-цистоскопия.svg",
 "img/s-чепец.svg",
 "img/s-черепашья-повязка.svg",
 "img/s-шина-дитерихса.svg",
 "img/s-шина-крамера.svg",
 "img/аппарат-илизарова.webp",
 "img/варикозное-расширение-вен.webp",
 "img/восьмиобразная-повязка.webp",
 "img/вывих.webp",
 "img/гангрена.webp",
 "img/гемоторакс.webp",
 "img/гипсовая-повязка.webp",
 "img/жгут.webp",
 "img/инвагинация.webp",
 "img/карбункул.webp",
 "img/лимфангит.webp",
 "img/окклюзионная-повязка.webp",
 "img/опистотонус.webp",
 "img/панариций.webp",
 "img/рожа.webp",
 "img/фурункул.webp",
 "img/чаши-клойбера.webp",
 "img/шина-белера.webp",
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
