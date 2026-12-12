/* صيدلية أحمد جمال — البيانات المشتركة بين المتجر ولوحة الصيدلية */
window.AGM = (function () {
  var KEY = 'agm_state_v1';

  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var s = String(v == null ? '' : v)
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/,/g, '')
      .replace(/[^\d.\-]/g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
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
    demoReq = fetch('data/demo-photos.json', { cache: 'no-store' })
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

  function load() {
    var local = loadLocal();
    if (local) return Promise.resolve(local);
    return fetch('data/medicines.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) { return normalizeState(s) || { items: [], sample: true, updatedAt: null }; })
      .catch(function () { return { items: [], sample: true, updatedAt: null }; });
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
    KEY: KEY, num: num, norm: norm, money: money, status: status, needQty: needQty,
    uid: uid, clean: clean, cleanPharmacy: cleanPharmacy, load: load, loadLocal: loadLocal, saveLocal: saveLocal,
    loadDemo: loadDemo, demoInfo: demoInfo, photoSrc: photoSrc, hasPhoto: hasPhoto, isDemo: isDemo,
    clearLocal: clearLocal, dateAr: dateAr, esc: esc, toast: toast
  };
})();
