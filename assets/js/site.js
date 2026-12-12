(function () {
  var grid = document.getElementById('grid');
  var empty = document.getElementById('empty');
  var countEl = document.getElementById('count');
  var search = document.getElementById('search');
  var chips = document.getElementById('chips');
  var catsEl = document.getElementById('cats');
  var footCats = document.getElementById('footCats');
  var modal = document.getElementById('modal');
  var notice = document.getElementById('sampleNotice');
  var updated = document.getElementById('updated');
  var LABELS = { ok: 'متوفر', low: 'قارب على الخلاص', out: 'غير متوفر' };
  var state = { items: [], sample: true, updatedAt: null };
  var filter = 'all';
  var cat = 'all';
  var q = '';

  function stockText(m, st) {
    if (st === 'out') return 'خلص';
    if (st === 'low') return 'باقي ' + AGM.num(m.stock);
    return 'متوفر ' + AGM.num(m.stock);
  }

  function matches(m) {
    if (cat !== 'all' && (m.form || '') !== cat) return false;
    if (filter !== 'all' && AGM.status(m) !== filter) return false;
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
        (m.sample ? '<span class="tag tag-demo">تجريبي</span>' : '') +
        (AGM.isDemo(m) ? '<span class="tag tag-photo">صورة توضيحية</span>' : '') +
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
    var c = { all: state.items.length, ok: 0, low: 0, out: 0 };
    state.items.forEach(function (m) { c[AGM.status(m)]++; });
    return c;
  }

  function catList() {
    var seen = {}, list = [];
    state.items.forEach(function (m) {
      var f = (m.form || '').trim();
      if (!f) return;
      if (!seen[f]) { seen[f] = 0; list.push(f); }
      seen[f]++;
    });
    list.sort(function (a, b) { return seen[b] - seen[a] || a.localeCompare(b, 'ar'); });
    return list.map(function (f) { return { name: f, n: seen[f] }; });
  }

  function renderCats() {
    var list = catList();
    catsEl.textContent = '';
    footCats.textContent = '';

    var all = document.createElement('button');
    all.type = 'button';
    all.className = 'cat';
    all.dataset.cat = 'all';
    all.textContent = 'كل الأصناف';
    all.setAttribute('aria-pressed', String(cat === 'all'));
    catsEl.appendChild(all);

    list.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat';
      b.dataset.cat = c.name;
      b.textContent = c.name + ' ' + c.n;
      b.setAttribute('aria-pressed', String(cat === c.name));
      catsEl.appendChild(b);

      var li = document.createElement('li');
      var fb = document.createElement('button');
      fb.type = 'button';
      fb.dataset.cat = c.name;
      fb.textContent = c.name + ' (' + c.n + ')';
      li.appendChild(fb);
      footCats.appendChild(li);
    });
  }

  function setCat(name) {
    cat = name;
    Array.prototype.forEach.call(document.querySelectorAll('.cat'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.cat === cat));
    });
    render();
  }

  function render() {
    var c = counts();
    document.getElementById('n-all').textContent = c.all;
    document.getElementById('n-ok').textContent = c.ok;
    document.getElementById('n-low').textContent = c.low;
    document.getElementById('n-out').textContent = c.out;

    var list = state.items.filter(matches).sort(function (a, b) {
      var order = { out: 0, low: 1, ok: 2 };
      var d = order[AGM.status(a)] - order[AGM.status(b)];
      return d !== 0 ? d : String(a.name).localeCompare(String(b.name), 'ar');
    });

    grid.textContent = '';
    list.forEach(function (m) { grid.appendChild(card(m)); });
    empty.hidden = list.length > 0;
    empty.textContent = (cat !== 'all' && !q)
      ? 'مفيش أصناف في القسم ده.'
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

  catsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.cat');
    if (!b) return;
    setCat(b.dataset.cat);
  });

  footCats.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    setCat(b.dataset.cat);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function renderPharmacy(p) {
    var box = document.getElementById('footPharm');
    var list = document.getElementById('footPharmList');
    if (!box || !list) return;
    if (!p) { box.hidden = true; return; }
    var rows = [];
    if (p.address) rows.push(['العنوان', AGM.esc(p.address)]);
    if (p.hours) rows.push(['ساعات العمل', AGM.esc(p.hours)]);
    if (p.phone) {
      var tel = String(p.phone).replace(/[^0-9+]/g, '');
      rows.push(['تليفون', '<a href="tel:' + AGM.esc(tel) + '">' + AGM.esc(p.phone) + '</a>']);
    }
    if (p.licence) rows.push(['رقم الترخيص', AGM.esc(p.licence)]);
    list.innerHTML = rows.map(function (r) {
      return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>';
    }).join('');
    box.hidden = rows.length === 0;
  }

  Promise.all([AGM.load(), AGM.loadDemo()]).then(function (all) {
    var s = all[0];
    state = s;
    notice.hidden = !state.sample;
    renderPharmacy(state.pharmacy);
    if (state.updatedAt) updated.textContent = 'آخر تحديث للبيانات: ' + AGM.dateAr(state.updatedAt);
    renderCats();
    render();
  });
})();
