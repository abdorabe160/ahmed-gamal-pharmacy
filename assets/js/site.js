(function () {
  var grid = document.getElementById('grid');
  var empty = document.getElementById('empty');
  var countEl = document.getElementById('count');
  var search = document.getElementById('search');
  var chips = document.getElementById('chips');
  var modal = document.getElementById('modal');
  var notice = document.getElementById('sampleNotice');
  var updated = document.getElementById('updated');
  var LABELS = { ok: 'متوفر', low: 'قارب على الخلاص', out: 'غير متوفر' };
  var state = { items: [], sample: true, updatedAt: null };
  var filter = 'all';
  var q = '';

  function stockText(m, st) {
    if (st === 'out') return 'خلص من المخزن';
    if (st === 'low') return 'باقي ' + AGM.num(m.stock) + ' علبة';
    return 'متوفر ' + AGM.num(m.stock) + ' علبة';
  }

  function matches(m) {
    if (filter === 'photo') { if (!AGM.hasPhoto(m)) return false; }
    else if (filter !== 'all' && AGM.status(m) !== filter) return false;
    if (!q) return true;
    var hay = AGM.norm([m.name, m.scientific, m.uses, m.company, m.form].join(' '));
    if (hay.indexOf(q) === -1 && String(m.barcode || '').indexOf(q.replace(/\s/g, '')) !== -1 && q.replace(/\s/g, '')) return true;
    return q.split(' ').every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function card(m) {
    var st = AGM.status(m);
    var priceNum = AGM.money(m.price).replace(' ج.م', '');
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'card';
    el.innerHTML =
      '<div class="thumb" style="' + ART.style(m.form) + '">' + ART.inner(m) +
        '<span class="badge ' + st + '">' + LABELS[st] + '</span>' +
        (m.sample ? '<span class="tag">تجريبي</span>' : '') +
        (AGM.isDemo(m) ? '<span class="tag demo">صورة توضيحية</span>' : '') +
      '</div>' +
      '<div class="body">' +
        '<h3>' + AGM.esc(m.name) + '</h3>' +
        '<p class="meta">' + AGM.esc([m.form, m.company].filter(Boolean).join(' · ')) + '</p>' +
        '<p class="uses">' + AGM.esc(m.uses || '') + '</p>' +
        '<div class="foot">' +
          '<span class="price">' + AGM.esc(priceNum) + ' <small>ج.م</small></span>' +
          '<span class="stockline"><i class="dot ' + st + '"></i>' + AGM.esc(stockText(m, st)) + '</span>' +
        '</div>' +
      '</div>';
    el.addEventListener('click', function () { openModal(m); });
    return el;
  }

  function counts() {
    var c = { all: state.items.length, ok: 0, low: 0, out: 0, photo: 0 };
    state.items.forEach(function (m) {
      c[AGM.status(m)]++;
      if (AGM.hasPhoto(m)) c.photo++;
    });
    return c;
  }

  function render() {
    var c = counts();
    document.getElementById('n-all').textContent = c.all;
    document.getElementById('n-ok').textContent = c.ok;
    document.getElementById('n-low').textContent = c.low;
    document.getElementById('n-out').textContent = c.out;
    document.getElementById('n-photo').textContent = c.photo;

    var list = state.items.filter(matches).sort(function (a, b) {
      var order = { out: 0, low: 1, ok: 2 };
      var d = order[AGM.status(a)] - order[AGM.status(b)];
      return d !== 0 ? d : String(a.name).localeCompare(String(b.name), 'ar');
    });

    grid.textContent = '';
    list.forEach(function (m) { grid.appendChild(card(m)); });
    empty.hidden = list.length > 0;
    empty.textContent = filter === 'photo'
      ? 'مفيش أصناف عليها صور لسه. الأصناف اللي من غير صورة بتظهر برسمة الشكل.'
      : 'مفيش دواء بالاسم ده. جرّب اسم تاني أو امسح البحث.';
    countEl.textContent = list.length + ' صنف' + (list.length !== state.items.length ? ' من ' + state.items.length : '');
  }

  function openModal(m) {
    var st = AGM.status(m);
    var imgEl = document.getElementById('m-img');
    if (imgEl) {
      imgEl.setAttribute('style', ART.style(m.form));
      imgEl.innerHTML = ART.inner(m);
    }
    var credit = document.getElementById('m-credit');
    if (credit) {
      var info = AGM.demoInfo(m);
      if (AGM.isDemo(m) && info) {
        credit.textContent = 'الصورة دي توضيحية للشكل، مش علبة الصنف. ' +
          (info.title || '') + ' — ' + (info.author || '') + ' · ' + (info.licence || '');
        credit.hidden = false;
      } else {
        credit.textContent = '';
        credit.hidden = true;
      }
    }
    document.getElementById('m-title').textContent = m.name;
    document.getElementById('m-sub').textContent = [m.scientific, m.form, m.company].filter(Boolean).join(' · ');
    document.getElementById('m-badges').innerHTML =
      '<span class="badge ' + st + '">' + LABELS[st] + '</span>' +
      '<span class="price" style="font-size:17px">' + AGM.money(m.price) + '</span>';
    document.getElementById('m-uses').textContent = m.uses ? 'الفايدة: ' + m.uses : 'الفايدة: مش متسجلة';
    var rows = [
      ['المخزون', AGM.num(m.stock) + ' علبة'],
      ['حد إعادة الطلب', AGM.num(m.minStock) ? AGM.num(m.minStock) + ' علبة' : '—'],
      ['الشكل', m.form || '—'],
      ['الشركة', m.company || '—'],
      ['الباركود', m.barcode || '—']
    ];
    document.getElementById('m-kv').innerHTML = rows.map(function (r) {
      return '<dt>' + AGM.esc(r[0]) + '</dt><dd>' + AGM.esc(r[1]) + '</dd>';
    }).join('');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  document.getElementById('m-close').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  search.addEventListener('input', function () {
    q = AGM.norm(search.value);
    render();
  });

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    filter = b.dataset.f;
    Array.prototype.forEach.call(chips.querySelectorAll('.chip'), function (c) {
      c.setAttribute('aria-pressed', String(c === b));
    });
    render();
  });


  /* ---------- البحث بصورة الدواء (باركود + مطابقة شكل) ---------- */
  var scanModal = document.getElementById('scanModal');
  var scVideo = document.getElementById('sc-video');
  var scWrap = document.getElementById('sc-camwrap');
  var scResults = document.getElementById('sc-results');
  var scHint = document.getElementById('sc-hint');
  var scTimer = null, scStream = null;
  var SC_HINT = 'قرّب الكاميرا على الباركود وهو بيدوّر لوحده. لو مش عارف تقرا الباركود، تقدر تصوّر العلبة — بس المطابقة بالشكل مش مضمونة. الصورة بتتحلل على الموبايل ومش بتتبعت لأي مكان.';

  function scOpen() {
    scResults.textContent = '';
    scHint.textContent = SC_HINT;
    scanModal.hidden = false;
    document.body.style.overflow = 'hidden';
    startCam();
  }
  function scClose() {
    stopCam();
    scanModal.hidden = true;
    document.body.style.overflow = '';
    scResults.textContent = '';
    scHint.textContent = SC_HINT;
  }
  function stopCam() {
    if (scTimer) { clearInterval(scTimer); scTimer = null; }
    if (scStream) {
      scStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      scStream = null;
    }
    if (scVideo) scVideo.srcObject = null;
    if (scWrap) scWrap.hidden = true;
  }
  function startCam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      scHint.textContent = 'المتصفح ده مش بيفتح الكاميرا من هنا. ارفع صورة من الجهاز وهنقراها.';
      return;
    }
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    }).then(function (st) {
      scStream = st;
      scVideo.srcObject = st;
      scWrap.hidden = false;
      return scVideo.play();
    }).then(function () {
      scTimer = setInterval(function () {
        var c = frame();
        if (!c) return;
        SCAN.decodeBarcode(c).then(function (res) {
          if (!res) return;
          var m = byCode(res.code);
          if (m) { stopCam(); hitBarcode(m, res.code); }
          else if (scHint) scHint.textContent = 'الباركود ' + res.code + ' مش موجود في قائمة الصيدلية.';
        }).catch(function () {});
      }, 900);
    }).catch(function () {
      scWrap.hidden = true;
      scHint.textContent = 'مش قادر أفتح الكاميرا من هنا. ارفع صورة من الجهاز وهنقراها.';
    });
  }
  function frame() {
    var w = scVideo.videoWidth, h = scVideo.videoHeight;
    if (!w || !h) return null;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(scVideo, 0, 0, w, h);
    return c;
  }
  function byCode(code) {
    var digits = String(code || '').replace(/\D/g, '');
    if (!digits) return null;
    for (var i = 0; i < state.items.length; i++) {
      var b = String(state.items[i].barcode || '').replace(/\D/g, '');
      if (b && b === digits) return state.items[i];
    }
    return null;
  }
  function scRow(m, why) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'sc-row';
    el.innerHTML =
      '<div class="rthumb" style="' + ART.style(m.form) + '">' + ART.inner(m) + '</div>' +
      '<div class="sc-main"><h3>' + AGM.esc(m.name) + '</h3>' +
      '<p class="meta">' + AGM.esc([m.form, m.company].filter(Boolean).join(' · ') || '—') + '</p>' +
      '<p class="sc-why">' + AGM.esc(why) + '</p></div>' +
      '<span class="price" style="font-size:14px">' + AGM.esc(AGM.money(m.price)) + '</span>';
    el.addEventListener('click', function () { scClose(); openModal(m); });
    return el;
  }
  function scShow(rows, note) {
    scResults.textContent = '';
    var p = document.createElement('p');
    p.className = 'hint';
    p.style.margin = '10px 0 8px';
    p.textContent = note;
    scResults.appendChild(p);
    rows.forEach(function (r) { scResults.appendChild(r); });
  }
  function hitBarcode(m, code) {
    scShow([scRow(m, 'الباركود طابق: ' + code)], 'لقيناه بالباركود بالظبط. دوس على الصنف تشوف تفاصيله.');
  }
  function rankByShape(source) {
    return SCAN.fingerprint(source).then(function (fp) {
      if ((fp.std || 0) < 12) return [];
      var scored = [];
      state.items.forEach(function (m) {
        if (!m.ph) return;
        var d = SCAN.phashDistance(m.ph, fp.ph);
        var col = m.sig ? SCAN.sigSim(m.sig, fp.sig) : 0;
        scored.push({ m: m, d: d, col: col });
      });
      scored.sort(function (a, b) { return a.d - b.d; });
      var out = [];
      for (var i = 0; i < scored.length && out.length < 2; i++) {
        var x = scored[i];
        if (x.d > 18) break;
        if (x.col < 0.6) continue;
        var strong = x.d <= 10 && x.col >= 0.75;
        var next = scored[i + 1];
        if (strong && (!next || next.d > x.d + 6)) { out.push({ m: x.m, strong: true }); break; }
        out.push({ m: x.m, strong: false });
      }
      return out;
    });
  }
  function searchSource(source) {
    scHint.textContent = 'بندوّر…';
    scResults.textContent = '';
    SCAN.decodeBarcode(source).then(function (res) {
      if (res) {
        var m = byCode(res.code);
        if (m) { scHint.textContent = SC_HINT; hitBarcode(m, res.code); return; }
      }
      return rankByShape(source).then(function (list) {
        scHint.textContent = SC_HINT;
        if (!list.length) {
          var noPhoto = state.items.filter(function (m) { return !!m.ph; }).length;
          scShow([], noPhoto
            ? 'مفيش تطابق واثق. جرّب الباركود، أو اكتب الاسم في البحث.'
            : 'مفيش أصناف عندها صور لسه، فمش ممكن نطابق الشكل. امسح الباركود أو اكتب الاسم.');
          return;
        }
        var rows = list.map(function (x) {
          return scRow(x.m, x.strong ? 'شكل العلبة مطابق للصورة المحفوظة' : 'الشكل قريب — مش أكيد');
        });
        var note;
        if (list.length === 1 && list[0].strong) note = 'شكل العلبة مطابق للصورة اللي عندنا. راجع الاسم برضه قبل ما تعتمد.';
        else if (list.length === 1) note = 'في شكل قريب، بس مش أكيد. راجع الاسم بنفسك قبل ما تعتمد.';
        else note = 'في أكتر من شكل قريب. راجع الاسم بنفسك قبل ما تعتمد.';
        scShow(rows, note);
      });
    }).catch(function () {
      scHint.textContent = 'مش قادر أقرا الصورة دي. جرّب صورة أوضح.';
    });
  }

  document.getElementById('scanBtn').addEventListener('click', scOpen);
  document.getElementById('sc-close').addEventListener('click', scClose);
  document.getElementById('sc-stop').addEventListener('click', function () { stopCam(); scHint.textContent = 'الكاميرا اتقفلت. تقدر ترفع صورة من الجهاز.'; });
  scanModal.addEventListener('click', function (e) { if (e.target === scanModal) scClose(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !scanModal.hidden) scClose(); });
  document.getElementById('sc-shot').addEventListener('click', function () {
    var c = frame();
    if (!c) { scHint.textContent = 'الكاميرا مش شغالة. ارفع صورة من الجهاز.'; return; }
    stopCam();
    searchSource(c);
  });
  document.getElementById('sc-file').addEventListener('click', function () { document.getElementById('sc-fileinput').click(); });
  document.getElementById('sc-fileinput').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    stopCam();
    SCAN.compress(f, 900, 0.85).then(function (dataUrl) {
      var img = document.createElement('img');
      img.className = 'sc-preview';
      img.src = dataUrl;
      img.alt = 'الصورة اللي بتدور بيها';
      scResults.textContent = '';
      scResults.appendChild(img);
      searchSource(dataUrl);
    }).catch(function () { scHint.textContent = 'الملف ده مش صورة.'; });
  });

  Promise.all([AGM.load(), AGM.loadDemo()]).then(function (all) {
    var s = all[0];
    state = s;
    notice.hidden = !state.sample;
    if (state.updatedAt) updated.textContent = 'آخر تحديث للبيانات: ' + AGM.dateAr(state.updatedAt);
    render();
  });
})();
