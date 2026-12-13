(function () {
  var grid = document.getElementById('grid');
  var empty = document.getElementById('empty');
  var countEl = document.getElementById('count');
  var noteEl = document.getElementById('searchNote');
  var search = document.getElementById('search');
  var chips = document.getElementById('chips');
  var catsEl = document.getElementById('cats');
  var footCats = document.getElementById('footCats');
  var notice = document.getElementById('sampleNotice');
  var updated = document.getElementById('updated');
  var state = { items: [], sample: true, updatedAt: null };
  var alts = null;
  var filter = 'all';
  var cat = 'all';
  var q = '';

  function stockText(m, st) {
    if (st === 'out') return 'خلص';
    if (st === 'low') return 'باقي ' + AGM.num(m.stock);
    return 'متوفر ' + AGM.num(m.stock);
  }

  function inCat(m) {
    return cat === 'all' || (m.form || '') === cat;
  }

  function inFilter(m) {
    return filter === 'all' || AGM.status(m) === filter;
  }

  function altLine(m) {
    if (!alts) return '';
    var a = alts.of(m);
    if (!a.total) return '';
    var st = AGM.status(m);
    if (st !== 'ok' && a.inStock > 0) {
      return '<span class="alt-hint on">' + AGM.arCount(a.inStock,
        'بديل واحد متوفر', 'بديلين متوفرين', 'بدائل متوفرة', 'بديل متوفر') + '</span>';
    }
    return '<span class="alt-hint">' + AGM.arCount(a.total,
      'بديل واحد', 'بديلين', 'بدائل', 'بديل') + '</span>';
  }

  function card(m) {
    var st = AGM.status(m);
    var priceNum = AGM.money(m.price).replace(' ج.م', '');
    var el = document.createElement('a');
    el.className = 'card';
    el.href = 'medicine.html?id=' + encodeURIComponent(m.id);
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
        altLine(m) +
      '</div>';
    return el;
  }

  function counts() {
    var c = { all: 0, ok: 0, low: 0, out: 0 };
    state.items.forEach(function (m) {
      if (!inCat(m)) return;
      c.all++;
      c[AGM.status(m)]++;
    });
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
    renderCatsCounts();
    render();
  }

  /* أعداد الشيبس بتتحسب على القسم الحالي */
  function renderCatsCounts() {
    var c = counts();
    document.getElementById('n-all').textContent = c.all;
    document.getElementById('n-ok').textContent = c.ok;
    document.getElementById('n-low').textContent = c.low;
    document.getElementById('n-out').textContent = c.out;
  }

  var lastFuzzy = false;

  function render() {
    renderCatsCounts();

    var res = q
      ? AGM.search(state.items.filter(inCat), q)
      : { list: state.items.filter(inCat).sort(function (a, b) {
          var order = { out: 0, low: 1, ok: 2 };
          var d = order[AGM.status(a)] - order[AGM.status(b)];
          return d !== 0 ? d : String(a.name).localeCompare(String(b.name), 'ar');
        }), fuzzy: false };

    lastFuzzy = res.fuzzy;
    var list = res.list.filter(inFilter);

    grid.textContent = '';
    list.forEach(function (m) { grid.appendChild(card(m)); });

    empty.hidden = list.length > 0;
    empty.textContent = q
      ? 'مفيش دواء بالاسم ده. جرّب اسم تاني أو امسح البحث.'
      : (cat !== 'all' ? 'مفيش أصناف في القسم ده.' : 'مفيش أصناف متاحة دلوقتي.');

    if (noteEl) {
      if (q && res.fuzzy) {
        noteEl.textContent = 'مفيش تطابق حرفي لـ«' + res.query + '»، دي أقرب نتائج.';
        noteEl.hidden = false;
      } else {
        noteEl.hidden = true;
      }
    }

    countEl.textContent = list.length + ' صنف';
  }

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

  search.addEventListener('input', function () {
    q = search.value.trim();
    render();
  });

  /* زرار مسح البحث لوحده، عشان على الموبايل الـx الأصلي مش بيبان في كل المتصفحات */
  search.addEventListener('search', function () { q = search.value.trim(); render(); });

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

  Promise.all([AGM.load(), AGM.loadDemo()]).then(function (all) {
    var s = all[0];
    state = s;
    alts = AGM.altTable(state.items);

    /* المتجر بيقرا قسم أو بحث من اللينك، عشان صفحات الأصناف تقدر تودّي عليه */
    try {
      var params = new URLSearchParams(location.search);
      var uq = params.get('q'), uc = params.get('cat');
      if (uq) { q = uq; search.value = uq; }
      if (uc && state.items.some(function (m) { return (m.form || '') === uc; })) cat = uc;
    } catch (e) {}

    notice.hidden = !state.sample;
    renderPharmacy(state.pharmacy);
    if (state.updatedAt) updated.textContent = 'آخر تحديث للبيانات: ' + AGM.dateAr(state.updatedAt);
    renderCats();
    render();
  });
})();
