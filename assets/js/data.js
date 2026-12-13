/* صيدلية أحمد جمال — البيانات المشتركة بين المتجر ولوحة الصيدلية وصفحة الصنف */
window.AGM = (function () {
  var KEY = 'agm_state_v1';

  /* ---------- نصوص عربية: أرقام + إملاء ---------- */
  var AR_DIGITS = {
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'
  };

  function foldDigits(s) {
    return String(s == null ? '' : s).replace(/[٠-٩۰-۹]/g, function (d) { return AR_DIGITS[d] || d; });
  }

  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var s = foldDigits(v)
      .replace(/,/g, '')
      .replace(/[^\d.\-]/g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }

  /* توحيد الإملاء: همزات، ي/ى، ة/ه، تشكيل، تطويل، علامات، أرقام عربية */
  function norm(s) {
    return foldDigits(s).toLowerCase()
      .replace(/[\u064B-\u0652\u0640\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و')
      .replace(/ة/g, 'ه')
      .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* «الباراسيتامول» تلاقي «باراسيتامول» من غير ما الكلمة نفسها تتقص */
  function stripAl(w) {
    return (w.length > 3 && w.slice(0, 2) === 'ال') ? w.slice(2) : w;
  }

  function sameWord(a, b) {
    if (a === b) return true;
    if (a.length > 3 && a.slice(0, 2) === 'ال' && a.slice(2) === b) return true;
    if (b.length > 3 && b.slice(0, 2) === 'ال' && b.slice(2) === a) return true;
    return false;
  }

  function tokens(s) {
    var n = norm(s);
    if (!n) return [];
    return n.split(' ').filter(Boolean);
  }

  var STOP = { 'في': 1, 'من': 1, 'علي': 1, 'الي': 1, 'عن': 1, 'او': 1, 'و': 1, 'مع': 1, 'بعد': 1, 'قبل': 1 };

  /* كلمات «الفايدة» بعد شيل حروف الجر اللي بتبدأ بيها الكلمة، عشان نقارن استخدامين ببعض */
  function useTokens(s) {
    return tokens(s).map(function (w) {
      if (w.length > 3 && 'وفبل'.indexOf(w.charAt(0)) !== -1) return w.slice(1);
      return w;
    }).filter(function (w) { return w && !STOP[w]; });
  }

  function jaccard(a, b) {
    if (!a.length || !b.length) return 0;
    var shared = 0, i;
    for (i = 0; i < a.length; i++) if (b.indexOf(a[i]) !== -1) shared++;
    return shared / (a.length + b.length - shared);
  }

  function money(v) {
    var n = num(v);
    var s = (Math.round(n * 100) / 100).toString();
    return s + ' ج.م';
  }

  function status(m) {
    var s = num(m.stock), min = num(m.minStock);
    if (s <= 0) return 'out';
    if (s <= min) return 'low';
    return 'ok';
  }

  function needQty(m) {
    var s = num(m.stock), min = num(m.minStock) || 0;
    var target = min > 0 ? min * 2 : 10;
    return Math.max(Math.ceil(target - s), 0);
  }

  function uid() {
    return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function clean(items) {
    return (items || []).filter(function (m) { return m && String(m.name || '').trim(); }).map(function (m) {
      return {
        id: m.id || uid(),
        name: String(m.name).trim(),
        scientific: m.scientific || '',
        latin: m.latin || '',
        form: m.form || '',
        company: m.company || '',
        price: num(m.price),
        stock: num(m.stock),
        minStock: num(m.minStock),
        uses: m.uses || '',
        barcode: m.barcode || '',
        image: typeof m.image === 'string' ? m.image : '',
        demo: typeof m.demo === 'string' ? m.demo : '',
        hash: typeof m.hash === 'string' ? m.hash : '',
        hashc: typeof m.hashc === 'string' ? m.hashc : '',
        sig: typeof m.sig === 'string' ? m.sig : '',
        ph: typeof m.ph === 'string' ? m.ph : '',
        std: typeof m.std === 'number' ? m.std : 0,
        sample: m.sample === true,
        updatedAt: m.updatedAt || null
      };
    });
  }

  /* بيانات الصيدلية (اختياري): بتظهر في فوتر المتجر بس لو فيها حاجة حقيقية */
  function cleanPharmacy(p) {
    if (!p || typeof p !== 'object') return null;
    var out = {
      address: typeof p.address === 'string' ? p.address.trim() : '',
      hours: typeof p.hours === 'string' ? p.hours.trim() : '',
      phone: typeof p.phone === 'string' ? p.phone.trim() : '',
      licence: typeof p.licence === 'string' ? p.licence.trim() : ''
    };
    return (out.address || out.hours || out.phone || out.licence) ? out : null;
  }

  function normalizeState(s) {
    if (!s || typeof s !== 'object') return null;
    return {
      items: clean(s.items),
      sample: s.sample !== false,
      updatedAt: s.updatedAt || null,
      pharmacy: cleanPharmacy(s.pharmacy)
    };
  }

  function loadLocal() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      return normalizeState(JSON.parse(raw));
    } catch (e) { return null; }
  }

  function saveLocal(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { return false; }
  }

  function clearLocal() { try { localStorage.removeItem(KEY); } catch (e) {} }

  /* ---------- الصور التوضيحية (assets/img/demo + data/demo-photos.json) ---------- */
  var demoMap = null, demoReq = null;

  function loadDemo() {
    if (demoReq) return demoReq;
    demoReq = fetch('data/demo-photos.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (doc) { demoMap = (doc && doc.photos) || {}; return demoMap; })
      .catch(function () { demoMap = {}; return demoMap; });
    return demoReq;
  }

  function demoInfo(m) {
    if (!m || !m.demo || !demoMap) return null;
    return demoMap[m.demo] || null;
  }

  /* صورة صاحب الصيدلية بتغلب الصورة التوضيحية */
  function photoSrc(m) {
    if (!m) return '';
    if (m.image) return m.image;
    var info = demoInfo(m);
    return info ? (info.thumb || info.file || '') : '';
  }

  function hasPhoto(m) { return !!photoSrc(m); }
  function isDemo(m) { return !!(m && !m.image && demoInfo(m)); }

  /* ---------- المادة الفعالة: تفكيك الاسم العلمي ---------- */
  var UNITS = ['ميكروجرام', 'ميكروجم', 'ملجم', 'مجم', 'مل', 'جم', '%', 'وحدة دولية', 'وحدة', 'جرعة'];
  /* أملاح/أشكال كيميائية بتتشال من مفتاح المقارنة بس، والاسم العلمي الكامل بيفضل معروض */
  var SALTS = ['ثنايي', 'ثنائي', 'هيدروكلوريد', 'بيسيلات', 'فاليرات', 'فومارات', 'جلوكونات',
    'سترات', 'مالات', 'سكسينات', 'ميسيلات', 'صوديوم', 'بوتاسيوم'];
  /* أسماء مختلفة لنفس المادة */
  var CANON = {
    'اسبرين': 'اسيتيل ساليسيليك',
    'اسيتامينوفين': 'باراسيتامول',
    'زيت سمك': 'اوميجا 3',
    'زيت سمك اوميجا 3': 'اوميجا 3'
  };

  function parsePart(raw) {
    var p = foldDigits(raw)
      .replace(/\/\s*\d+(\.\d+)?\s*مل/g, ' ')   /* 100 مجم/5 مل */
      .replace(/%/g, ' % ')
      .replace(/[،,]/g, ' ')
      .trim();
    var toks = p.split(/\s+/).filter(Boolean);
    var nums = [], units = [], guard = 0;
    while (toks.length > 1 && guard++ < 5) {
      var last = toks[toks.length - 1];
      if (UNITS.indexOf(last) !== -1) { units.unshift(last); toks.pop(); continue; }
      if (/^\d+(\.\d+)?$/.test(last) &&
          (units.length > nums.length || (!units.length && last.length >= 2))) {
        nums.unshift(last); toks.pop(); continue;
      }
      break;
    }
    var name = toks.join(' ').trim();
    var strength = nums.map(function (n, i) {
      return n + (units[i] ? ' ' + units[i] : '');
    }).join(' + ');
    return { name: name, strength: strength };
  }

  /* بيرجّع { key, label, strength, parts } — key هو مفتاح المقارنة بين صنفين */
  function parseSci(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return { key: '', label: '', strength: '', parts: [] };
    var parts = s.split(/[+＋]/).map(parsePart).filter(function (p) { return p.name; });
    if (!parts.length) return { key: '', label: '', strength: '', parts: [] };
    var keyParts = parts.map(function (p) {
      var t = tokens(p.name);
      var w = t.filter(function (x) {
        return !SALTS.some(function (s) { return sameWord(x, s); });
      });
      return (w.length ? w : t).join(' ');
    });
    var key = keyParts.join(' + ');
    if (CANON[key]) key = CANON[key];
    return {
      key: key,
      label: parts.map(function (p) { return p.name; }).join(' + '),
      strength: parts.map(function (p) { return p.strength; }).filter(Boolean).join(' + '),
      parts: parts
    };
  }

  /* ---------- البدائل ---------- */
  /* نفس المادة ونفس التركيز، نفس المادة بتركيز تاني، ونفس الاستخدام بمادة مختلفة */
  function altTable(items) {
    var byKey = {}, byId = {}, meta = {}, useSet = {}, inv = {}, invKey = {}, keyTok = {}, table = {};

    items.forEach(function (m) {
      var p = parseSci(m.scientific);
      meta[m.id] = p;
      byId[m.id] = m;
      if (p.key) {
        (byKey[p.key] = byKey[p.key] || []).push(m);
        if (p.key.split(' + ').length === 1) {
          keyTok[m.id] = p.key.split(' ');
          keyTok[m.id].forEach(function (t) { (invKey[t] = invKey[t] || []).push(m.id); });
        }
      }
      useSet[m.id] = useTokens(m.uses);
      useSet[m.id].forEach(function (t) { (inv[t] = inv[t] || []).push(m.id); });
    });

    function single(key) { return key && key.split(' + ').length === 1; }

    function useMatches(m) {
      var mine = useSet[m.id] || [];
      if (mine.length < 2) return [];
      var count = {};
      mine.forEach(function (t) {
        (inv[t] || []).forEach(function (id) {
          if (id !== m.id) count[id] = (count[id] || 0) + 1;
        });
      });
      var out = [];
      Object.keys(count).forEach(function (id) {
        if (count[id] < 2) return;
        var other = byId[id];
        if (!other) return;
        if (jaccard(mine, useSet[id]) < 0.4) return;
        out.push(other);
      });
      return out;
    }

    function rank(list, self) {
      var order = { ok: 0, low: 1, out: 2 };
      return list
        .filter(function (m) { return m.id !== self.id; })
        .sort(function (a, b) {
          var d = order[status(a)] - order[status(b)];
          if (d !== 0) return d;
          return num(a.price) - num(b.price) || String(a.name).localeCompare(String(b.name), 'ar');
        });
    }

    items.forEach(function (m) {
      var p = meta[m.id];
      var same = [], other = [], use = [];
      var seen = {};
      seen[m.id] = 1;

      if (p.key) {
        (byKey[p.key] || []).forEach(function (o) {
          if (seen[o.id]) return;
          var op = meta[o.id];
          if (p.strength && op.strength && p.strength === op.strength) same.push(o);
          else other.push(o);
          seen[o.id] = 1;
        });
        /* نفس المادة مكتوبة بصيغة تانية (فيتامين ب المركب / مجموعة فيتامين ب) */
        if (keyTok[m.id]) {
          var mineK = keyTok[m.id], cand = {};
          mineK.forEach(function (t) {
            (invKey[t] || []).forEach(function (id) { if (id !== m.id) cand[id] = 1; });
          });
          Object.keys(cand).forEach(function (id) {
            if (seen[id]) return;
            var o = byId[id];
            if (!o || !keyTok[id]) return;
            if (jaccard(mineK, keyTok[id]) < 0.5) return;
            other.push(o);
            seen[id] = 1;
          });
        }
      }

      useMatches(m).forEach(function (o) {
        if (seen[o.id]) return;
        var op = meta[o.id];
        if (p.key && op.key === p.key) return;
        use.push(o);
        seen[o.id] = 1;
      });

      var all = same.concat(other, use);
      table[m.id] = {
        same: rank(same, m),
        other: rank(other, m),
        use: rank(use, m).slice(0, 6),
        all: rank(all, m),
        inStock: all.filter(function (o) { return status(o) === 'ok'; }).length,
        total: all.length,
        parsed: p
      };
    });

    return {
      of: function (m) { return table[m && m.id] || { same: [], other: [], use: [], all: [], inStock: 0, total: 0, parsed: parseSci(m && m.scientific) }; },
      parsed: function (m) { return meta[m && m.id] || parseSci(m && m.scientific); }
    };
  }

  /* ---------- البحث ---------- */
  function editDistance(a, b, max) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      var rowMin = cur[0];
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      prev = cur.slice();
    }
    return prev[b.length];
  }

  function tokHit(tok, list, weight, weightPrefix) {
    if (!list || !list.length) return 0;
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (sameWord(w, tok)) return weight;
      if (tok.length >= 4 && (w.indexOf(tok) === 0 || (tok.indexOf(w) === 0 && w.length >= 4))) return weightPrefix;
      if (tok.length >= 3 && w.indexOf(tok) !== -1) return weightPrefix - 1;
    }
    return 0;
  }

  function tokFuzzy(tok, list) {
    if (!list || tok.length < 4) return 0;
    var max = tok.length >= 7 ? 2 : 1;
    for (var i = 0; i < list.length; i++) {
      if (Math.abs(list[i].length - tok.length) > max) continue;
      if (editDistance(tok, list[i], max) <= max) return 2;
    }
    return 0;
  }

  function indexOne(m) {
    var f = {
      name: tokens(m.name),
      sci: tokens(m.scientific),
      latin: tokens(m.latin || ''),
      uses: tokens(m.uses),
      company: tokens(m.company),
      form: tokens(m.form),
      barcode: foldDigits(m.barcode || '').replace(/\D/g, '')
    };
    f.all = f.name.concat(f.sci, f.latin, f.uses, f.company, f.form);
    return { m: m, f: f };
  }

  function scoreEntry(e, qTokens, qDigits, fuzzy) {
    var total = 0;
    for (var i = 0; i < qTokens.length; i++) {
      var t = qTokens[i];
      var s = 0;
      s = Math.max(s, tokHit(t, e.f.name, 14, 11));
      s = Math.max(s, tokHit(t, e.f.sci, 10, 9));
      s = Math.max(s, tokHit(t, e.f.latin, 9, 8));
      s = Math.max(s, tokHit(t, e.f.uses, 6, 5));
      s = Math.max(s, tokHit(t, e.f.company, 4, 3));
      s = Math.max(s, tokHit(t, e.f.form, 3, 2));
      if (!s && qDigits && e.f.barcode && e.f.barcode.indexOf(qDigits) !== -1) s = 12;
      if (!s && fuzzy) s = tokFuzzy(t, e.f.all);
      if (!s) return 0;
      total += s;
    }
    if (!qTokens.length) return 1;
    /* الاسم اللي بيبدأ بالكلمة اللي اتكتبت يطلع الأول */
    var raw = qTokens.join(' ');
    if (e.f.name.join(' ').indexOf(raw) === 0) total += 20;
    if (e.f.sci.join(' ').indexOf(raw) === 0) total += 8;
    return total;
  }

  function search(items, query) {
    var qTokens = tokens(query);
    var qDigits = foldDigits(query || '').replace(/\D/g, '');
    if (!qTokens.length && !qDigits) return { list: items.slice(), fuzzy: false, query: '' };
    var idx = items.map(indexOne);
    var hits = [];
    idx.forEach(function (e) {
      var s = scoreEntry(e, qTokens, qDigits, false);
      if (s > 0) hits.push({ m: e.m, s: s });
    });
    var fuzzy = false;
    if (!hits.length && qTokens.length) {
      idx.forEach(function (e) {
        var s = scoreEntry(e, qTokens, qDigits, true);
        if (s > 0) hits.push({ m: e.m, s: s });
      });
      fuzzy = hits.length > 0;
    }
    var order = { ok: 0, low: 1, out: 2 };
    hits.sort(function (a, b) {
      if (b.s !== a.s) return b.s - a.s;
      var d = order[status(a.m)] - order[status(b.m)];
      if (d !== 0) return d;
      return String(a.m.name).localeCompare(String(b.m.name), 'ar');
    });
    return { list: hits.map(function (h) { return h.m; }), fuzzy: fuzzy, query: String(query || '').trim() };
  }

  /* ---------- أسماء المواد الفعالة باللاتيني (data/ingredients.json) ---------- */
  var ingReq = null, ingMap = null;

  function loadIngredients() {
    if (ingReq) return ingReq;
    ingReq = fetch('data/ingredients.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (doc) {
        var map = {}, raw = (doc && doc.map) || {};
        Object.keys(raw).forEach(function (k) {
          var nk = parseSci(k).key || norm(k);
          if (nk && raw[k]) map[nk] = raw[k];
        });
        ingMap = map;
        return map;
      })
      .catch(function () { ingMap = {}; return ingMap; });
    return ingReq;
  }

  /* لو الصنف مش مكتوب فيه اسم لاتيني، بناخده من المادة الفعالة، والبحث باللاتيني يشتغل */
  function applyLatin(items, dict) {
    if (!dict) return items;
    (items || []).forEach(function (m) {
      if (m.latin) return;
      var k = parseSci(m.scientific).key;
      if (k && dict[k]) m.latin = dict[k];
    });
    return items;
  }

  function load() {
    var local = loadLocal();
    var base = local ? Promise.resolve(local) : fetch('data/medicines.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) { return normalizeState(s) || { items: [], sample: true, updatedAt: null }; })
      .catch(function () { return { items: [], sample: true, updatedAt: null }; });
    return Promise.all([base, loadIngredients()]).then(function (res) {
      var st = res[0];
      applyLatin(st.items, res[1]);
      return st;
    });
  }

  function dateAr(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) +
        ' - ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* أرقام عربية للعرض في الجمل، عشان السطر يبقى مقروء */
  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); });
  }

  /* صيغة العدد بالعربي: واحد / اتنين / ٣-١٠ / أكتر من كده */
  function arCount(n, one, two, few, many) {
    n = Math.abs(num(n));
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return String(n) + ' ' + few;
    return String(n) + ' ' + many;
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2600);
  }

  return {
    KEY: KEY, num: num, norm: norm, tokens: tokens, foldDigits: foldDigits, stripAl: stripAl,
    money: money, status: status, needQty: needQty, arNum: arNum, arCount: arCount,
    uid: uid, clean: clean, cleanPharmacy: cleanPharmacy, load: load, loadLocal: loadLocal, saveLocal: saveLocal,
    loadDemo: loadDemo, demoInfo: demoInfo, photoSrc: photoSrc, hasPhoto: hasPhoto, isDemo: isDemo,
    parseSci: parseSci, altTable: altTable, search: search, editDistance: editDistance,
    useTokens: useTokens, jaccard: jaccard, loadIngredients: loadIngredients, applyLatin: applyLatin,
    clearLocal: clearLocal, dateAr: dateAr, esc: esc, toast: toast
  };
})();
