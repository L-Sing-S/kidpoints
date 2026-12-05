/* 離線快取。每次更新程式檔後，把 VERSION 數字加 1，手機才會抓新版。 */
const VERSION = 'kidpoints-v5';
const FILES = [
  './', './index.html', './app.js', './sync.js', './cloud-config.js', './manifest.json',
  './games/memory.js', './games/mole.js', './games/fire-ring.js', './games/seal-catch.js',
  './games/sky-shooter.js', './games/dino-data.js', './games/dino.js',
  './games/dino-img/brachio.webp', './games/dino-img/brachio-s.webp',
  './games/dino-img/ptera.webp', './games/dino-img/ptera-s.webp',
  './games/dino-img/quetzal.webp', './games/dino-img/quetzal-s.webp',
  './games/dino-img/archelon.webp', './games/dino-img/archelon-s.webp',
  './games/dino-img/elasmo.webp', './games/dino-img/elasmo-s.webp',
  './games/dino-img/mosa.webp', './games/dino-img/mosa-s.webp',
  './games/dino-img/trike.webp', './games/dino-img/trike-s.webp',
  './games/dino-img/ankylo.webp', './games/dino-img/ankylo-s.webp',
  './games/dino-img/trex.webp', './games/dino-img/trex-s.webp',
  './games/dino-img/stego.webp', './games/dino-img/stego-s.webp',
  './icons/icon-192.png', './icons/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // 只快取 App 自己的檔案和 Firebase 程式庫；Firebase 的資料連線不經過快取
  if (u.origin !== self.location.origin && u.hostname !== 'www.gstatic.com') return;
  // 先用網路抓最新版，沒網路時用快取
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
