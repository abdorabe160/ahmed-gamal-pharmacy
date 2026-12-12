(function () {
  var state = { items: [], sample: true, updatedAt: null };
  var view = 'all';
  var q = '';
  var editingId = null;
  var pendingImage = '';
  var imp = { rows: null, headers: null, map: null };

  function $(id) { return document.getElementById(id); }
  var listEl = $('list'), emptyEl = $('empty'), searchEl = $('search');

  function statusOrder(m) { return ({ out: 0, low: 1, ok: 2 })[AGM.status(m)]; }

  function inView(m) {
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
    var c = { all: state.items.length, ok: 0, low: 0, out: 0, need: 0 };
    state.items.forEach(function (m) {
      var st = AGM.status(m);
      c[st]++;
      if (st !== 'ok') c.need++;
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
        '<div class="row-top"><div><h3>' + AGM.esc(m.name) +
        (m.sample ? ' <span class="badge low" style="font-size:10.5px;vertical-align:middle">تجريبي</span>' : '') +
        '</h3><p class="meta">' + AGM.esc([m.form, m.company].filter(Boolean).join(' · ') || '—') + '</p></div>' +
        '<span class="badge ' + st + '">' + LAB[st] + '</span></div>' +
        '<div class="row-bottom"><div class="nums">' +
        '<span>السعر <b>' + AGM.money(m.price) + '</b></span>' +
        '<span>المخزون <b>' + AGM.num(m.stock) + '</b></span>' +
        '<span>حد الطلب <b>' + AGM.num(m.minStock) + '</b></span>' +
        (st !== 'ok' ? '<span class="need">اطلب ' + AGM.needQty(m) + '</span>' : '') +
        '</div><div class="row-actions">' +
        '<button class="mini" type="button" data-act="minus" data-id="' + m.id + '" aria-label="ناقص واحدة">−</button>' +
        '<button class="mini" type="button" data-act="plus" data-id="' + m.id + '" aria-label="زود واحدة">+</button>' +
        '<button class="mini" type="button" data-act="edit" data-id="' + m.id + '">تعديل</button>' +
        '<button class="mini danger" type="button" data-act="del" data-id="' + m.id + '" aria-label="حذف">حذف</button>' +
        '</div></div>' +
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
    if (!state.items.length) {
      emptyEl.textContent = 'مفيش أصناف لسه. اضغط «إضافة دواء» أو استورد قائمة من الكمبيوتر.';
    } else {
      emptyEl.textContent = 'مفيش أصناف في القسم ده.';
    }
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
      uses: $('f-uses').value.trim(),
      image: pendingImage || '',
      updatedAt: new Date().toISOString()
    };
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
    { key: 'barcode', label: 'الباركود', words: ['الباركود', 'باركود', 'barcode', 'ean'] }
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
    $('impSummary').textContent = 'الملف فيه ' + imp.rows.length + ' صف بعد العناوين. ' +
      (nameOk ? 'اختار الأعمدة الصح وبعدين اضغط استورد.' : 'لازم تحدد عمود اسم الصنف.');
  }

  $('importBtn').addEventListener('click', function () {
    imp = { rows: null, headers: null, map: null };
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
        AGM.toast('مش قادر أقرا الملف ده');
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
      incoming.push({
        id: AGM.uid(),
        name: nm,
        price: AGM.num(get('price')),
        stock: AGM.num(get('stock')),
        minStock: AGM.num(get('minStock')),
        uses: String(get('uses') || '').trim(),
        company: String(get('company') || '').trim(),
        form: String(get('form') || '').trim(),
        scientific: String(get('scientific') || '').trim(),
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
          if (n.barcode) hit.barcode = n.barcode;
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
    var payload = JSON.stringify({ updatedAt: when, items: state.items }, null, 2);
    var msg = 'القائمة كاملة اتنسخت، ابعتها لنا وإحنا ننشرها';
    if (payload.length > 400000) {
      payload = JSON.stringify({
        updatedAt: when,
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

  /* ---------- boot ---------- */
  try { localStorage.removeItem('agm_gh_v1'); } catch (e) {}
  fetch('data/medicines.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (p) { published = p; })
    .catch(function () {})
    .then(function () { return AGM.load(); })
    .then(function (s) {
      state = s;
      render();
      renderPublishState();
    });
})();
