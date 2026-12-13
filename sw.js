/* صيدلية أحمد جمال — عامل الخدمة: بيخلي الموقع يفتح ويشتغل من غير نت
   الملفات بتتخزن على الجهاز أول زيارة، والكتالوج بيتحدّث في الخلفية لما النت يرجع. */
var VERSION = '2026-12-13-c1';
var SHELL = 'agm-shell-' + VERSION;
var MEDIA = 'agm-media-' + VERSION;

var SHELL_FILES = [
  './',
  'index.html',
  'medicine.html',
  'dashboard.html',
  'manifest.webmanifest',
  'assets/css/style.css',
  'assets/js/data.js',
  'assets/js/art.js',
  'assets/js/site.js',
  'assets/js/medicine.js',
  'assets/js/dashboard.js',
  'assets/js/scan.js',
  'assets/js/offline.js',
  'assets/logo/bowl-of-hygieia.svg',
  'assets/icons/icon-180.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'data/medicines.json',
  'data/demo-photos.json',
  'data/ingredients.json'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (cache) {
      return Promise.all(SHELL_FILES.map(function (f) {
        return cache.add(new Request(f, { cache: 'reload' })).catch(function () { /* ملف مش موجود ميكسرش التثبيت */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf('agm-') === 0 && k !== SHELL && k !== MEDIA) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function put(bucket, req, res) {
  if (!res || !res.ok) return res;
  var copy = res.clone();
  caches.open(bucket).then(function (c) { c.put(req, copy); }).catch(function () {});
  return res;
}

function isMedia(url) {
  return /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(url.pathname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;   /* خط جوجل بره النطاق */

  /* الصفحات: من الكاش فورًا لو موجود، والتحديث بييجي في الخلفية */
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req).then(function (res) { return put(SHELL, req, res); })
          .catch(function () { return hit || caches.match('index.html'); });
        return hit || net;
      })
    );
    return;
  }

  /* باقي الملفات: الكاش الأول، والتحديث في الخلفية
     ignoreSearch عشان الملفات المتخزنة قبل التحديث (?v=) تخدم الطلب الجديد من نفس النسخة */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req)
        .then(function (res) { return put(isMedia(url) ? MEDIA : SHELL, req, res); })
        .catch(function () { return hit; });
      return hit || net;
    })
  );
});
