/* 书架 PWA：离线缓存 + 版本更新（改 BUILD 号即发布新版本） */
var BUILD = 'v2026-12-07';
var CACHE = 'nr-' + BUILD;
var SHELL = ['./', './index.html'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var url;
  try { url = new URL(r.url); } catch (_) { return; }
  /* 只接管本站页面本身，AI 接口等外部请求一律放行不缓存 */
  if (url.origin !== location.origin) return;

  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then(function (res) {
        var cp = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, cp); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match(r, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(r).then(function (res) {
        var cp = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, cp); }).catch(function () {});
        return res;
      });
    }).catch(function () { return fetch(r); })
  );
});
