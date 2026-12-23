// Service worker для ASCA Help: офлайн-доступ к страницам (особенно «Памятке безопасности»)
// и установка сайта на домашний экран. При изменении версии ассетов поднимите CACHE_NAME
// и список PRECACHE (вместе с ?v= в HTML).
const CACHE_NAME = "asca-cache-v3";
const PRECACHE = [
  "/",
  "/index.html",
  "/manifest/",
  "/manifest/index.html",
  "/faq/",
  "/faq/index.html",
  "/memo/",
  "/memo/index.html",
  "/style.css?v=5",
  "/script.js?v=5",
  "/site.webmanifest",
  "/favicon.ico",
  "/favicon-192.png",
  "/favicon-512.png",
  "/apple-touch-icon.png",
  "/assets/banner-hero.webp",
  "/assets/banner-hero-640.webp",
  "/assets/banner-hero-800.webp",
  "/assets/banner-mid.webp",
  "/assets/banner-mid-640.webp",
  "/assets/banner-mid-880.webp",
  "/assets/banner-cta.webp",
  "/assets/banner-cta-640.webp",
  "/assets/banner-cta-960.webp"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        // cache: "reload" обходит HTTP-кэш браузера, чтобы в офлайн-копию
        // не попала устаревшая (до 10 минут) версия страниц GitHub Pages.
        return Promise.all(PRECACHE.map(function (url) {
          return fetch(new Request(url, { cache: "reload" })).then(function (res) {
            if (!res || res.status !== 200) throw new Error("precache failed: " + url);
            return cache.put(url, res);
          });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Навигация: сначала сеть, при отсутствии связи — кэш.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
          return res;
        })
        .catch(function () {
          return caches.match(req).then(function (hit) {
            return hit || caches.match("/index.html");
          });
        })
    );
    return;
  }

  // Статика: сначала кэш, иначе сеть с сохранением в кэш.
  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
