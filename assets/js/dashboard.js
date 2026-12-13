(function () {
  var state = { items: [], sample: true, updatedAt: null };
  var view = 'all';
  var q = '';
  var editingId = null;
  var pendingImage = '';
  var imp = { rows: null, headers: null, map: null, images: {} };
  var bulk = { rows: [] };

  function $(id) { return document.getElementById(id); }
  var listEl = $('list'), emptyEl = $('empty'), searchEl = $('search');

  function statusOrder(m) { return ({ out: 0, low: 1, ok: 2 })[AGM.status(m)]; }

  function inView(m) {
    if (view === 'photo') return AGM.hasPhoto(m);
    if (view === 'nophoto') return !AGM.hasPhoto(m);
    var st = AGM.status(m);
    if (view === 'all') return true;
    if (view === 'need') return st !== 'ok';
    return st === view;
  }

  function matches(m) {
    if (!inView(m)) return false;
    if (!q) return true;
    var hay = AGM.norm([m.name, m.scientific, m.uses, m.company, m.form, m.barcode].join(' '));
    return q.split(' ').every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function counts() {
    var c = { all: state.items.length, ok: 0, low: 0, out: 0, need: 0, photo: 0, nophoto: 0 };
    state.items.forEach(function (m) {
      var st = AGM.status(m);
      c[st]++;
      if (st !== 'ok') c.need++;
      if (AGM.hasPhoto(m)) c.photo++; else c.nophoto++;
    });
    return c;
  }

  function save() {
    state.updatedAt = new Date().toISOString();
    state.sample = state.items.some(function (m) { return !!m.sample; });
    var ok = AGM.saveLocal(state);
    if (!ok) AGM.toast('مش قادر أحفظ على الجهاز ده');
    render();
    renderPublishState();
  }

  function row(m) {
    var st = AGM.status(m);
    var LAB = { ok: 'متوفر', low: 'قارب على الخلاص', out: 'ناقص' };
    var el = document.createElement('div');
    el.className = 'row';
    el.innerHTML =
      '<div class="rthumb" style="' + ART.style(m.form) + '">' + ART.inner(m) + '</div>' +
      '<div class="rmain">' +
        '<div class="rtitle"><h3>' + AGM.esc(m.name) + '</h3>' +
        '<span class="badge ' + st + '">' + LAB[st] + '</span></div>' +
        '<p class="meta">' + AGM.esc([m.form, m.company].filter(Boolean).join(' · ') || '—') + '</p>' +
        ((m.sample || !AGM.hasPhoto(m))
          ? '<div class="row-tags">' +
            (m.sample ? '<span class="badge low">تجريبي</span>' : '') +
            (AGM.hasPhoto(m) ? '' : '<span class="badge nophoto">محتاج صورة</span>') +
            '</div>'
          : '') +
      '</div>' +
      '<div class="rmetrics">' +
        '<span class="m"><span class="k">السعر</span><b>' + AGM.money(m.price) + '</b></span>' +
        '<span class="m"><span class="k">المخزون</span><b>' + AGM.num(m.stock) + '</b></span>' +
        '<span class="m"><span class="k">حد الطلب</span><b>' + AGM.num(m.minStock) + '</b></span>' +
        (st !== 'ok' ? '<span class="need">اطلب ' + AGM.needQty(m) + '</span>' : '') +
      '</div>' +
      '<div class="row-actions">' +
        '<button class="mini" type="button" data-act="minus" data-id="' + m.id + '" aria-label="ناقص واحدة">−</button>' +
        '<button class="mini" type="button" data-act="plus" data-id="' + m.id + '" aria-label="زود واحدة">+</button>' +
        '<a class="mini" href="medicine.html?id=' + encodeURIComponent(m.id) + '" target="_blank" rel="noopener">الصفحة</a>' +
        '<button class="mini" type="button" data-act="edit" data-id="' + m.id + '">تعديل</button>' +
        '<button class="mini danger" type="button" data-act="del" data-id="' + m.id + '" aria-label="حذف">حذف</button>' +
      '</div>';
    return el;
  }

  function render() {
    var c = counts();
    $('k-all').textContent = c.all;
    $('k-low').textContent = c.low;
    $('k-out').textContent = c.out;
    $('k-need').textContent = c.need;

    $('sampleNotice').hidden = !state.items.some(function (m) { return !!m.sample; });
    $('updated').textContent = state.updatedAt ? 'آخر تحديث: ' + AGM.dateAr(state.updatedAt) : 'إدارة المخزون والأسعار';

    Array.prototype.forEach.call(document.querySelectorAll('.kpi'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.view === view));
    });

    var rows = state.items.filter(matches).sort(function (a, b) {
      var d = statusOrder(a) - statusOrder(b);
      return d !== 0 ? d : String(a.name).localeCompare(String(b.name), 'ar');
    });

    listEl.textContent = '';
    rows.forEach(function (m) { listEl.appendChild(row(m)); });
    emptyEl.hidden = rows.length > 0;
    renderMissing();
    if (!state.items.length) {
      emptyEl.textContent = 'مفيش أصناف لسه. اضغط «إضافة دواء» أو استورد قائمة من الكمبيوتر.';
    } else {
      emptyEl.textContent = 'مفيش أصناف في القسم ده.';
    }
  }

  /* ---------- أصناف لسه من غير صورة ---------- */
  function renderMissing() {
    var box = $('missList'), sum = $('missSummary');
    if (!box) return;
    var miss = state.items.filter(function (m) { return !AGM.hasPhoto(m); });
    box.textContent = '';
    if (!state.items.length) { sum.textContent = 'مفيش أصناف لسه.'; return; }
    if (!miss.length) {
      sum.textContent = 'كل الأصناف عندها صورة (' + state.items.length + ' صنف).';
      return;
    }
    sum.textContent = miss.length + ' صنف من ' + state.items.length + ' لسه من غير صورة. اضغط «زوّد صورة» وتختار الصورة من جهازك.';
    miss.forEach(function (m) {
      var el = document.createElement('div');
      el.className = 'miss-row';
      el.innerHTML =
        '<div class="rthumb" style="' + ART.style(m.form) + '">' + ART.inner(m) + '</div>' +
        '<div class="rmain"><h3>' + AGM.esc(m.name) + '</h3>' +
        '<p class="meta">' + AGM.esc([m.form, m.company].filter(Boolean).join(' · ') || '—') + '</p></div>' +
        '<button class="mini" type="button" data-miss="' + m.id + '">زوّد صورة</button>';
      box.appendChild(el);
    });
  }

  function byId(id) {
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i];
    return null;
  }

  listEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var m = byId(b.dataset.id);
    if (!m) return;
    var act = b.dataset.act;
    if (act === 'plus') { m.stock = AGM.num(m.stock) + 1; m.updatedAt = new Date().toISOString(); save(); }
    else if (act === 'minus') { m.stock = Math.max(AGM.num(m.stock) - 1, 0); m.updatedAt = new Date().toISOString(); save(); }
    else if (act === 'edit') { openForm(m); }
    else if (act === 'del') {
      if (confirm('تحذف «' + m.name + '» من القائمة؟')) {
        state.items = state.items.filter(function (x) { return x.id !== m.id; });
        save();
        AGM.toast('اتحذف');
      }
    }
  });

  document.querySelectorAll('.kpi').forEach(function (b) {
    b.addEventListener('click', function () { view = b.dataset.view; render(); });
  });

  var missBox = $('missList');
  if (missBox) {
    missBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-miss]');
      if (!b) return;
      var m = byId(b.dataset.miss);
      if (m) openForm(m);
    });
  }

  searchEl.addEventListener('input', function () { q = AGM.norm(searchEl.value); render(); });

  /* ---------- form ---------- */
  var formModal = $('formModal');

  function renderImagePreview() {
    var box = $('f-imgprev');
    if (!box) return;
    var form = $('f-form').value;
    box.setAttribute('style', ART.style(form));
    box.innerHTML = pendingImage ? '<img src="' + pendingImage + '" alt="">' : ART.svg(form);
  }

  function compressImage(file, cb) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var max = 720;
      var scale = Math.min(1, max / Math.max(img.width, img.height));
      var c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      try { cb(c.toDataURL('image/jpeg', 0.82)); }
      catch (e) { AGM.toast('مش قادر أجهز الصورة دي'); }
    };
    img.onerror = function () { URL.revokeObjectURL(url); AGM.toast('الملف ده مش صورة'); };
    img.src = url;
  }

  $('f-imgpick').addEventListener('click', function () { $('f-imgfile').click(); });
  $('f-imgclear').addEventListener('click', function () {
    pendingImage = '';
    renderImagePreview();
    AGM.toast('اتشالت الصورة، هيرجع الرسم');
  });
  $('f-imgfile').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    compressImage(f, function (data) {
      pendingImage = data;
      renderImagePreview();
      AGM.toast('الصورة جاهزة');
    });
    this.value = '';
  });
  $('f-form').addEventListener('change', renderImagePreview);

  function openForm(m) {
    editingId = m ? m.id : null;
    $('fm-title').textContent = m ? 'تعديل دواء' : 'إضافة دواء';
    $('f-name').value = m ? m.name : '';
    $('f-price').value = m ? m.price : '';
    $('f-stock').value = m ? m.stock : '';
    $('f-min').value = m ? m.minStock : '';
    $('f-form').value = m && m.form ? m.form : '';
    $('f-company').value = m ? m.company : '';
    $('f-barcode').value = m ? m.barcode : '';
    $('f-scientific').value = m ? m.scientific : '';
    $('f-latin').value = m ? (m.latin || '') : '';
    $('f-uses').value = m ? m.uses : '';
    pendingImage = m && m.image ? m.image : '';
    renderImagePreview();
    formModal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('f-name').focus(); }, 60);
  }
  function closeForm() {
    formModal.hidden = true;
    document.body.style.overflow = '';
    editingId = null;
    pendingImage = '';
  }
  $('addBtn').addEventListener('click', function () { openForm(null); });
  $('fm-close').addEventListener('click', closeForm);
  $('fm-cancel').addEventListener('click', closeForm);
  formModal.addEventListener('click', function (e) { if (e.target === formModal) closeForm(); });

  $('medForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('f-name').value.trim();
    if (!name) { AGM.toast('اكتب اسم الصنف'); return; }
    var data = {
      name: name,
      price: AGM.num($('f-price').value),
      stock: AGM.num($('f-stock').value),
      minStock: AGM.num($('f-min').value),
      form: $('f-form').value,
      company: $('f-company').value.trim(),
      barcode: $('f-barcode').value.trim(),
      scientific: $('f-scientific').value.trim(),
      latin: $('f-latin').value.trim(),
      uses: $('f-uses').value.trim(),
      image: pendingImage || '',
      updatedAt: new Date().toISOString()
    };
    var finish = function () {
      if (editingId) {
        var m = byId(editingId);
        if (m) { for (var k in data) m[k] = data[k]; }
        AGM.toast('اتحفظ التعديل');
      } else {
        data.id = AGM.uid();
        state.items.push(data);
        AGM.toast('الدواء اتضاف');
      }
      closeForm();
      save();
    };
    if (!pendingImage || /^https?:/i.test(pendingImage)) {
      data.hash = ''; data.hashc = ''; data.sig = '';
      finish();
    } else {
      SCAN.fingerprint(pendingImage).then(function (fp) {
        data.hash = fp.hash; data.hashc = fp.hashc; data.sig = fp.sig; data.ph = fp.ph; data.std = fp.std; finish();
      }).catch(function () { data.hash = ''; data.hashc = ''; data.sig = ''; data.ph = ''; data.std = 0; finish(); });
    }
  });

  /* ---------- helpers للصور ---------- */
  function baseName(fn) {
    return String(fn == null ? '' : fn).replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '').trim();
  }

  function guessItem(fileName) {
    var b = AGM.norm(baseName(fileName));
    var digits = baseName(fileName).replace(/\D/g, '');
    var best = null, bestScore = 0;
    state.items.forEach(function (m) {
      var score = 0;
      var n = AGM.norm(m.name);
      var bc = String(m.barcode || '').replace(/\D/g, '');
      if (digits.length > 7 && bc && bc === digits) score = 100;
      if (n && b === n) score = Math.max(score, 90);
      else if (n && b && Math.min(b.length, n.length) >= 4 && (b.indexOf(n) !== -1 || n.indexOf(b) !== -1)) score = Math.max(score, 70);
      else if (n) {
        var bt = b.split(' '), nt = n.split(' '), hit = 0;
        nt.forEach(function (t) { if (t.length > 2 && bt.indexOf(t) !== -1) hit++; });
        if (nt.length && hit / nt.length >= 0.6) score = Math.max(score, 50 + Math.round(20 * hit / nt.length));
      }
      var sn = AGM.norm(m.scientific || '');
      if (sn && b === sn) score = Math.max(score, 85);
      if (score > bestScore) { bestScore = score; best = m; }
    });
    return bestScore >= 50 ? best : null;
  }

  function imageStats() {
    var out = { total: 0, matched: 0, missing: 0, urls: 0 };
    var i = imp.map.image;
    if (i == null || !imp.rows) return out;
    imp.rows.forEach(function (r) {
      var v = String(r[i] == null ? '' : r[i]).trim();
      if (!v) return;
      out.total++;
      if (/^https?:\/\//i.test(v)) { out.urls++; return; }
      if (imp.images[AGM.norm(baseName(v))]) out.matched++;
      else out.missing++;
    });
    return out;
  }

  /* ---------- رفع صور كتير مرة واحدة ---------- */
  function bulkRender() {
    var box = $('bulkList');
    box.textContent = '';
    var matched = 0, unknown = 0;
    bulk.rows.forEach(function (row, idx) {
      if (row.itemId) matched++; else unknown++;
      var el = document.createElement('div');
      el.className = 'bulk-item' + (row.itemId ? ' ok' : '');
      var opts = ['<option value="">— سيبها من غير صورة —</option>'].concat(
        state.items.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); })
          .map(function (m) {
            return '<option value="' + AGM.esc(m.id) + '"' + (m.id === row.itemId ? ' selected' : '') + '>' + AGM.esc(m.name) + '</option>';
          })
      ).join('');
      el.innerHTML =
        '<div class="bthumb"><img src="' + row.dataUrl + '" alt=""></div>' +
        '<div style="flex:1;min-width:0">' +
          '<div class="bfile">' + AGM.esc(row.fileName) + (row.guess ? ' · اتطابقت من الاسم' : '') + '</div>' +
          '<select data-i="' + idx + '">' + opts + '</select>' +
        '</div>';
      box.appendChild(el);
    });
    box.querySelectorAll('select').forEach(function (sel) {
      sel.addEventListener('change', function () {
        bulk.rows[parseInt(sel.dataset.i, 10)].itemId = sel.value;
        bulkRender();
      });
    });
    $('bulkSummary').textContent = bulk.rows.length + ' صورة: ' + matched + ' متطابقة مع صنف' +
      (unknown ? '، ' + unknown + ' محتاجة تختار لها الصنف' : '') + '. راجع وبعدين اضغط طبّق.';
    $('bulkReview').hidden = false;
  }

  function bulkAdd(files) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    var pending = list.length;
    list.forEach(function (f) {
      SCAN.compress(f, 720, 0.82).then(function (dataUrl) {
        return SCAN.fingerprint(dataUrl).then(function (fp) {
          var g = guessItem(f.name);
          bulk.rows.push({
            fileName: f.name, dataUrl: dataUrl, hash: fp.hash, hashc: fp.hashc, sig: fp.sig, ph: fp.ph, std: fp.std,
            itemId: g ? g.id : '', guess: !!g
          });
        });
      }).catch(function () {}).then(function () {
        pending--;
        if (pending === 0) {
          if (!bulk.rows.length) { AGM.toast('مفيش صور اتقرت'); return; }
          bulkRender();
        }
      });
    });
  }

  $('bulkBtn').addEventListener('click', function () {
    bulk = { rows: [] };
    $('bulkReview').hidden = true;
    $('bulkFiles').value = '';
    $('bulkFiles').click();
  });
  $('bulkFiles').addEventListener('change', function () {
    bulkAdd(this.files);
    this.value = '';
  });
  $('bulkCancel').addEventListener('click', function () {
    bulk = { rows: [] };
    $('bulkReview').hidden = true;
  });
  $('bulkApply').addEventListener('click', function () {
    var n = 0;
    bulk.rows.forEach(function (row) {
      if (!row.itemId) return;
      var m = byId(row.itemId);
      if (!m) return;
      m.image = row.dataUrl;
      m.hash = row.hash;
      m.hashc = row.hashc;
      m.sig = row.sig || '';
      m.ph = row.ph || '';
      m.std = row.std || 0;
      m.updatedAt = new Date().toISOString();
      n++;
    });
    bulk = { rows: [] };
    $('bulkReview').hidden = true;
    if (!n) { AGM.toast('مفيش صورة متطابقة عشان تتحفظ'); return; }
    save();
    AGM.toast('اتحفظت صور ' + n + ' صنف');
  });

  /* ---------- import ---------- */
  var impModal = $('impModal');

  function decodeBytes(buf) {
    var t = new TextDecoder('utf-8').decode(buf);
    if (t.indexOf('\uFFFD') !== -1) {
      try { t = new TextDecoder('windows-1256').decode(buf); } catch (e) {}
    }
    return t.replace(/^\uFEFF/, '');
  }

  function detectDelim(line) {
    var cands = [',', ';', '\t', '|'], best = ',', bn = 0;
    cands.forEach(function (d) {
      var n = line.split(d).length - 1;
      if (n > bn) { bn = n; best = d; }
    });
    return bn > 0 ? best : ',';
  }

  function parseDelimited(text) {
    text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var firstLine = text.split('\n')[0] || '';
    var d = detectDelim(firstLine);
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; } else { inQ = false; }
        } else { cur += ch; }
      } else if (ch === '"') { inQ = true; }
      else if (ch === d) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
      else { cur += ch; }
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  var FIELDS = [
    { key: 'name', label: 'اسم الصنف *', words: ['اسم الصنف', 'اسم الدواء', 'الصنف', 'الدواء', 'الاسم', 'المنتج', 'name', 'item', 'product'] },
    { key: 'price', label: 'السعر', words: ['سعر الجمهور', 'سعر البيع', 'السعر', 'سعر', 'price', 'retail'] },
    { key: 'stock', label: 'المخزون', words: ['الكمية', 'الرصيد', 'المخزون', 'العدد', 'qty', 'quantity', 'stock', 'balance'] },
    { key: 'minStock', label: 'حد الطلب', words: ['حد الطلب', 'الحد الادني', 'اقل كمية', 'min', 'minimum', 'reorder'] },
    { key: 'uses', label: 'الفايدة', words: ['الفايدة', 'الاستخدام', 'الاستعمال', 'الغرض', 'الوصف', 'uses', 'indication'] },
    { key: 'company', label: 'الشركة', words: ['الشركة', 'المصنع', 'company', 'brand', 'manufacturer'] },
    { key: 'form', label: 'الشكل', words: ['الشكل', 'شكل الدواء', 'form', 'type'] },
    { key: 'scientific', label: 'الاسم العلمي', words: ['الاسم العلمي', 'المادة الفعالة', 'scientific', 'generic'] },
    { key: 'latin', label: 'الاسم بالإنجليزي', words: ['الاسم الانجليزي', 'الاسم بالإنجليزي', 'اسم انجليزي', 'english', 'latin', 'name en'] },
    { key: 'barcode', label: 'الباركود', words: ['الباركود', 'باركود', 'barcode', 'ean'] },
    { key: 'image', label: 'الصورة (اسم ملف أو لينك)', words: ['صورة', 'صور', 'image', 'photo', 'picture', 'img'] }
  ];

  function guessMap(headers) {
    var map = {};
    var normed = headers.map(function (h) { return AGM.norm(h); });
    FIELDS.forEach(function (f) {
      for (var i = 0; i < normed.length; i++) {
        if (map.__used && map.__used.indexOf(i) !== -1) continue;
        var hit = f.words.some(function (w) { return normed[i].indexOf(AGM.norm(w)) !== -1; });
        if (hit && normed[i]) {
          map[f.key] = i;
          (map.__used = map.__used || []).push(i);
          return;
        }
      }
    });
    delete map.__used;
    return map;
  }

  function renderMapUI() {
    var box = $('impFields');
    box.textContent = '';
    FIELDS.forEach(function (f) {
      var wrap = document.createElement('div');
      wrap.className = 'field';
      var lab = document.createElement('label');
      lab.textContent = f.label;
      var sel = document.createElement('select');
      sel.dataset.key = f.key;
      var none = document.createElement('option');
      none.value = '';
      none.textContent = '— مش موجود —';
      sel.appendChild(none);
      imp.headers.forEach(function (h, i) {
        var o = document.createElement('option');
        o.value = String(i);
        o.textContent = h || ('عمود ' + (i + 1));
        sel.appendChild(o);
      });
      sel.value = imp.map[f.key] == null ? '' : String(imp.map[f.key]);
      sel.addEventListener('change', function () {
        if (sel.value === '') delete imp.map[f.key];
        else imp.map[f.key] = parseInt(sel.value, 10);
        renderPreview();
      });
      wrap.appendChild(lab);
      wrap.appendChild(sel);
      box.appendChild(wrap);
    });
    renderPreview();
  }

  function renderPreview() {
    var t = $('impPreview');
    t.textContent = '';
    var head = document.createElement('tr');
    FIELDS.forEach(function (f) {
      if (imp.map[f.key] == null) return;
      var th = document.createElement('th');
      th.textContent = f.label;
      head.appendChild(th);
    });
    t.appendChild(head);
    imp.rows.slice(0, 4).forEach(function (r) {
      var tr = document.createElement('tr');
      FIELDS.forEach(function (f) {
        if (imp.map[f.key] == null) return;
        var td = document.createElement('td');
        td.textContent = String(r[imp.map[f.key]] == null ? '' : r[imp.map[f.key]]).slice(0, 40);
        tr.appendChild(td);
      });
      t.appendChild(tr);
    });
    var nameOk = imp.map.name != null;
    var msg = 'الملف فيه ' + imp.rows.length + ' صف بعد العناوين. ' +
      (nameOk ? 'اختار الأعمدة الصح وبعدين اضغط استورد.' : 'لازم تحدد عمود اسم الصنف.');
    var imgStats = imageStats();
    if (imgStats.total) {
      msg += ' عمود الصورة: ' + imgStats.total + ' صف — ' + imgStats.matched + ' صورة اتطابقت' +
        (imgStats.urls ? '، ' + imgStats.urls + ' لينك' : '') +
        (imgStats.missing ? '، ' + imgStats.missing + ' مش لاقيين ملفها' : '') + '.';
    }
    $('impSummary').textContent = msg;
  }

  $('impImages').addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    this.value = '';
    if (!files.length) return;
    var pending = files.length;
    files.forEach(function (f) {
      SCAN.compress(f, 720, 0.82).then(function (dataUrl) {
        return SCAN.fingerprint(dataUrl).then(function (fp) {
          imp.images[AGM.norm(baseName(f.name))] = { dataUrl: dataUrl, hash: fp.hash, hashc: fp.hashc, sig: fp.sig, ph: fp.ph, std: fp.std };
        });
      }).catch(function () {}).then(function () {
        pending--;
        if (pending === 0) { renderPreview(); AGM.toast('الصور جاهزة للمطابقة'); }
      });
    });
  });

  $('importBtn').addEventListener('click', function () {
    imp = { rows: null, headers: null, map: null, images: {} };
    $('impFile').value = '';
    $('impMap').hidden = true;
    impModal.hidden = false;
    document.body.style.overflow = 'hidden';
  });
  function closeImp() { impModal.hidden = true; document.body.style.overflow = ''; }
  $('im-close').addEventListener('click', closeImp);
  $('impCancel').addEventListener('click', closeImp);
  impModal.addEventListener('click', function (e) { if (e.target === impModal) closeImp(); });

  function handleRows(rows) {
    if (!rows.length) { AGM.toast('الملف فاضي'); return; }
    imp.rows = rows.slice(1);
    imp.headers = rows[0].map(function (h) { return String(h == null ? '' : h).trim(); });
    if (imp.rows.length && imp.rows[0].length > imp.headers.length) {
      imp.headers = imp.rows[0].map(function (h) { return String(h == null ? '' : h).trim(); });
      imp.rows = imp.rows.slice(1);
    }
    imp.map = guessMap(imp.headers);
    $('impMap').hidden = false;
    renderMapUI();
  }

  $('impFile').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    if (/\.(xlsx|xls)$/i.test(f.name)) {
      AGM.toast('الملف Excel. افتحه في إكسل واحفظه CSV UTF-8 وجرّب تاني.');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        handleRows(parseDelimited(decodeBytes(reader.result)));
      } catch (e) {
        AGM.toast('مش قادر أقرأ الملف ده');
      }
    };
    reader.readAsArrayBuffer(f);
  });

  $('impGo').addEventListener('click', function () {
    if (imp.map.name == null) { AGM.toast('حدد عمود اسم الصنف'); return; }
    var mode = $('impMode').value;
    var incoming = [];
    imp.rows.forEach(function (r) {
      var nm = String(r[imp.map.name] == null ? '' : r[imp.map.name]).trim();
      if (!nm) return;
      var get = function (k) {
        var i = imp.map[k];
        if (i == null) return '';
        var v = r[i];
        return v == null ? '' : v;
      };
      var iv = String(get('image') || '').trim();
      var pic = null;
      if (/^https?:\/\//i.test(iv)) pic = { image: iv, hash: '', hashc: '', sig: '', ph: '', std: 0 };
      else if (iv) pic = imp.images[AGM.norm(baseName(iv))] || null;
      incoming.push({
        id: AGM.uid(),
        image: pic ? (pic.image || pic.dataUrl || '') : '',
        hash: pic ? (pic.hash || '') : '',
        hashc: pic ? (pic.hashc || '') : '',
        sig: pic ? (pic.sig || '') : '',
        ph: pic ? (pic.ph || '') : '',
        std: pic && pic.std ? pic.std : 0,
        name: nm,
        price: AGM.num(get('price')),
        stock: AGM.num(get('stock')),
        minStock: AGM.num(get('minStock')),
        uses: String(get('uses') || '').trim(),
        company: String(get('company') || '').trim(),
        form: String(get('form') || '').trim(),
        scientific: String(get('scientific') || '').trim(),
        latin: String(get('latin') || '').trim(),
        barcode: String(get('barcode') || '').trim(),
        updatedAt: new Date().toISOString()
      });
    });
    if (!incoming.length) { AGM.toast('مفيش صفوف فيها اسم صنف'); return; }

    if (mode === 'replace') {
      state.items = incoming;
    } else {
      var index = {};
      state.items.forEach(function (m) { index[AGM.norm(m.name)] = m; });
      incoming.forEach(function (n) {
        var hit = index[AGM.norm(n.name)];
        if (hit) {
          hit.price = n.price || hit.price;
          hit.stock = n.stock;
          hit.minStock = n.minStock || hit.minStock;
          if (n.uses) hit.uses = n.uses;
          if (n.company) hit.company = n.company;
          if (n.form) hit.form = n.form;
          if (n.scientific) hit.scientific = n.scientific;
          if (n.latin) hit.latin = n.latin;
          if (n.barcode) hit.barcode = n.barcode;
          if (n.image) { hit.image = n.image; hit.hash = n.hash || ''; hit.hashc = n.hashc || ''; hit.sig = n.sig || ''; hit.ph = n.ph || ''; hit.std = n.std || 0; }
          hit.updatedAt = n.updatedAt;
          delete hit.sample;
        } else {
          state.items.push(n);
        }
      });
    }
    closeImp();
    save();
    AGM.toast('اتستورد ' + incoming.length + ' صنف');
  });

  /* ---------- export / backup / order ---------- */
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  $('exportBtn').addEventListener('click', function () {
    var head = ['اسم الصنف', 'الاسم العلمي', 'الشكل', 'الشركة', 'السعر', 'المخزون', 'حد الطلب', 'الفايدة', 'الباركود'];
    var lines = [head.join(',')];
    state.items.forEach(function (m) {
      lines.push([m.name, m.scientific, m.form, m.company, m.price, m.stock, m.minStock, m.uses, m.barcode].map(csvCell).join(','));
    });
    download('medicines.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
    AGM.toast('اتصدّر ملف CSV');
  });

  $('backupBtn').addEventListener('click', function () {
    download('pharmacy-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(state, null, 2), 'application/json');
    AGM.toast('اتعملت نسخة احتياطية');
  });

  function orderLines() {
    var items = state.items.filter(function (m) { return AGM.status(m) !== 'ok'; });
    if (!items.length) return '';
    var out = ['طلب أصناف — صيدلية أحمد جمال', ''];
    items.forEach(function (m) {
      out.push('• ' + m.name + ' — ' + AGM.needQty(m) + ' علبة');
    });
    return out.join('\n');
  }

  $('orderBtn').addEventListener('click', function () {
    var txt = orderLines();
    if (!txt) { AGM.toast('مفيش حاجة محتاجة طلب دلوقتي'); return; }
    copyText(txt, 'قائمة الطلب اتنسخت');
  });

  function copyText(txt, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { AGM.toast(okMsg); },
        function () { fallbackCopy(txt, okMsg); });
    } else { fallbackCopy(txt, okMsg); }
  }

  function fallbackCopy(txt, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); AGM.toast(okMsg); }
    catch (e) { AGM.toast('مش قادر أنسخ، اختار النص يدوي'); }
    ta.remove();
  }

  $('clearSamplesBtn').addEventListener('click', function () {
    var n = state.items.filter(function (m) { return m.sample; }).length;
    if (!n) { AGM.toast('مفيش أصناف تجريبية'); return; }
    if (!confirm('تمسح ' + n + ' صنف تجريبي وتسيب أصنافك الحقيقية؟')) return;
    state.items = state.items.filter(function (m) { return !m.sample; });
    save();
    AGM.toast('اتمسحت الأصناف التجريبية');
  });

  /* ---------- publish state + copy the full list ---------- */
  var published = null;

  function renderPublishState() {
    var el = $('publishState');
    if (!el) return;
    var local = AGM.loadLocal();
    var pubWhen = published && published.updatedAt ? AGM.dateAr(published.updatedAt) : '';
    if (local) {
      el.textContent = 'في تعديلات محفوظة على الجهاز ده ولسه مش منشورة على الموقع' +
        (pubWhen ? ' (آخر نسخة منشورة: ' + pubWhen + ')' : '') +
        '. زوار الموقع بيشوفوا آخر نسخة منشورة لحد ما ننشر تعديلاتك.';
    } else {
      el.textContent = 'مفيش تعديلات محلية. اللي بيظهر على الموقع هو آخر نسخة منشورة' +
        (pubWhen ? ': ' + pubWhen : '') + '.';
    }
  }

  $('copyAllBtn').addEventListener('click', function () {
    var when = new Date().toISOString();
    var ph = state.pharmacy || null;
    var payload = JSON.stringify(ph ? { updatedAt: when, pharmacy: ph, items: state.items }
                                   : { updatedAt: when, items: state.items }, null, 2);
    var msg = 'القائمة كاملة اتنسخت، ابعتها لنا وإحنا ننشرها';
    if (payload.length > 400000) {
      payload = JSON.stringify({
        updatedAt: when,
        pharmacy: ph || undefined,
        items: state.items.map(function (m) {
          var o = {};
          for (var k in m) o[k] = m[k];
          o.image = '';
          return o;
        })
      }, null, 2);
      msg = 'القائمة اتنسخت من غير الصور (الملف كبير) — الصور في النسخة الاحتياطية';
    }
    copyText(payload, msg);
  });

  /* ---------- بيانات الصيدلية ---------- */
  function renderPharmacyForm() {
    var ph = state.pharmacy || {};
    ['address', 'hours', 'phone', 'licence'].forEach(function (k) {
      var el = $('ph-' + k);
      if (el) el.value = ph[k] || '';
    });
  }

  $('phSave').addEventListener('click', function () {
    var raw = {
      address: $('ph-address').value,
      hours: $('ph-hours').value,
      phone: $('ph-phone').value,
      licence: $('ph-licence').value
    };
    state.pharmacy = AGM.cleanPharmacy(raw);
    save();
    renderPharmacyForm();
    AGM.toast(state.pharmacy ? 'بيانات الصيدلية اتحفظت' : 'كل الخانات فاضية، البلوك مش هيظهر');
  });

  /* ---------- تشغيل الموقع من غير نت ---------- */
  var offBtn = $('offPrep'), offState = $('offState');
  var OFF_FILES = [
    'index.html', 'medicine.html', 'dashboard.html',
    'assets/css/style.css',
    'assets/js/data.js', 'assets/js/art.js', 'assets/js/site.js', 'assets/js/medicine.js',
    'assets/js/dashboard.js', 'assets/js/scan.js', 'assets/js/offline.js',
    'assets/logo/bowl-of-hygieia.svg', 'assets/icons/icon-180.png',
    'data/medicines.json', 'data/demo-photos.json', 'data/ingredients.json'
  ];

  function offSay(msg, ok) {
    if (!offState) return;
    offState.textContent = msg;
    offState.className = 'off-state' + (ok ? ' ok' : '');
  }

  function offInit() {
    if (!offBtn) return;
    if (!window.AGMOFF || !window.AGMOFF.supported) {
      offSay('المتصفح ده مش بيدعم تشغيل الموقع من غير نت. لو الموقع مفتوح من ملف على الجهاز، افتحه من لينك الموقع.');
      offBtn.disabled = true;
      return;
    }
    offSay(window.AGMOFF.active()
      ? 'الموقع محفوظ على الجهاز ده. الصور بتتحمّل من الزرار فوق.'
      : 'الموقع لسه بيتجهّز. اقفل الصفحة وافتحها تاني، وبعدها اضغط الزرار.');
  }

  if (offBtn) {
    offBtn.addEventListener('click', function () {
      if (!window.AGMOFF || !window.AGMOFF.supported) return;
      offBtn.disabled = true;
      offSay('بيجهّز الملفات…');
      AGM.loadDemo().then(function (map) {
        var urls = OFF_FILES.slice();
        Object.keys(map || {}).forEach(function (k) {
          var p = map[k];
          if (!p) return;
          var src = p.thumb || p.file;
          if (src && urls.indexOf(src) === -1) urls.push(src);
        });
        return window.AGMOFF.prefetch(urls, function (done, total) {
          offSay('بيحمّل ' + done + ' من ' + total + ' ملف…');
        });
      }).then(function (r) {
        offSay(r.failed
          ? 'خلص ' + (r.total - r.failed) + ' ملف، و' + r.failed + ' مش قادر أجيبهم. جرّب الزرار تاني لما النت يبقى أحسن.'
          : 'خلص. الموقع وصوره محفوظين على الجهاز ده (' + r.total + ' ملف) وبيفتح من غير نت.', !r.failed);
        AGM.toast('الموقع جاهز للأوفلاين');
      }).catch(function () {
        offSay('وقف التحميل في النص. جرّب تاني.');
      }).then(function () { offBtn.disabled = false; });
    });
    if (window.AGMOFF) offInit();
    else window.addEventListener('load', offInit);
  }

  /* ---------- boot ---------- */
  try { localStorage.removeItem('agm_gh_v1'); } catch (e) {}
  fetch('data/medicines.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (p) { published = p; })
    .catch(function () {})
    .then(function () { return AGM.loadDemo(); })
    .then(function () { return AGM.load(); })
    .then(function (s) {
      state = s;
      render();
      renderPharmacyForm();
      renderPublishState();
    });
})();
