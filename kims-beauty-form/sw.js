/* Kim's Beauty Form · 김병아 미용실 — Service Worker
 * 오프라인 기본 열람용 캐시 + 새 버전 배포 시 "새 버전이 있어요 · 새로고침" 안내 지원.
 * 파일을 수정해 새로 배포할 때는 아래 CACHE_VERSION 을 올려 주세요 (예: kbf-v2).
 */
var CACHE_VERSION = "kbf-v1";
var PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./qrcode.min.js",
  "./assets/hero-salon.jpg",
  "./assets/owner-byungah-v2.jpg",
  "./assets/watercolor-cuts.jpg",
  "./assets/watercolor-perms.jpg",
  "./assets/watercolor-color.jpg",
  "./assets/watercolor-salon.jpg",
  "./assets/watercolor-floral-divider.jpg",
  "./assets/service-cut.jpg",
  "./assets/service-perm.jpg",
  "./assets/service-care.jpg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/favicon-64.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return Promise.all(
        PRECACHE.map(function (url) {
          return cache.add(new Request(url, { cache: "reload" })).catch(function () { return null; });
        })
      );
    })
  );
  /* 새 워커는 대기 상태로 둡니다. 페이지에서 '새로고침'을 누르면 SKIP_WAITING 메시지로 활성화됩니다. */
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) { return k === CACHE_VERSION ? null : caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  /* 페이지 이동: 네트워크 우선, 실패하면 캐시된 index.html */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put("./index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("./index.html").then(function (r) { return r || caches.match("./"); });
      })
    );
    return;
  }

  /* 정적 자원: 캐시 우선, 없으면 네트워크 후 캐시 저장 */
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true });
      });
    })
  );
});
