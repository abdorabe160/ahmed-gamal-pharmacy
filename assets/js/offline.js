/* صيدلية أحمد جمال — تشغيل الموقع من غير نت */
(function () {
  var BAR_TEXT = 'مفيش نت دلوقتي — بتشوف النسخة المحفوظة على الجهاز. الأسعار والمخزون زي آخر مرة اتحدّثوا.';

  function bar() {
    var el = document.getElementById('offlineBar');
    if (!el) {
      el = document.createElement('div');
      el.id = 'offlineBar';
      el.className = 'offline-bar';
      el.setAttribute('role', 'status');
      el.textContent = BAR_TEXT;
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }

  function paint() {
    if (!document.body) return;
    var off = navigator.onLine === false;
    bar().hidden = !off;
    document.body.classList.toggle('has-offline', off);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { /* فتح من ملف محلي أو متصفح قديم */ });
    });
  }

  window.addEventListener('online', paint);
  window.addEventListener('offline', paint);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', paint);
  } else {
    paint();
  }

  /* تحميل صور ومعلومات مسبقًا عشان الموقع يشتغل جوه الصيدلية من غير نت */
  function prefetch(urls, onProgress) {
    var done = 0, failed = 0, total = urls.length;
    var chain = Promise.resolve();
    urls.forEach(function (u) {
      chain = chain.then(function () {
        return fetch(u)
          .then(function (r) {
            if (!r.ok) { failed++; return null; }
            return r.arrayBuffer().catch(function () { return null; });
          })
          .catch(function () { failed++; })
          .then(function () {
            done++;
            if (onProgress) onProgress(done, total, failed);
          });
      });
    });
    return chain.then(function () { return { total: total, failed: failed }; });
  }

  window.AGMOFF = {
    supported: 'serviceWorker' in navigator,
    active: function () {
      return !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    },
    prefetch: prefetch,
    paint: paint
  };
})();
