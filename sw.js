const CACHE_NAME = 'concrete-pwa-v16'; // 同 app.js 嘅 APP_VERSION 一致
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './jsqr.js',
  './zxing-reader.js',
  './zxing_reader.wasm',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // OCR 引擎檔案第一次用先下載，之後存入 cache 離線用
        if (response.ok && /tesseract|worker.min.js|traineddata/.test(event.request.url)) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
