/* صيدلية أحمد جمال — أدوات الصور: تصغير الصورة، بصمة الشكل (dHash)، وقراءة الباركود من الصورة.
   كل حاجة بتشتغل على الجهاز نفسه: مفيش رفع لصور ولا خدمة مدفوعة. */
window.SCAN = (function () {
  /* ---------- تصغير الصورة ---------- */
  function compress(file, max, quality) {
    max = max || 720; quality = quality || 0.82;
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        try { resolve(c.toDataURL('image/jpeg', quality)); }
        catch (e) { reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('not-image')); };
      img.src = url;
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('not-image')); };
      img.src = src;
    });
  }

  /* ---------- بصمة الشكل ---------- */
  function grayOf(canvas) {
    var w = canvas.width, h = canvas.height;
    var d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    var out = new Float32Array(w * h);
    for (var i = 0, p = 0; i < d.length; i += 4, p++) {
      out[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }
    return out;
  }

  function dhashCanvas(canvas) {
    var c = document.createElement('canvas');
    c.width = 9; c.height = 8;
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.drawImage(canvas, 0, 0, 9, 8);
    var g = x.getImageData(0, 0, 9, 8).data;
    var bits = '';
    for (var y = 0; y < 8; y++) {
      for (var x2 = 0; x2 < 8; x2++) {
        var a = g[(y * 9 + x2) * 4], b = g[(y * 9 + x2 + 1) * 4];
        bits += (a > b ? '1' : '0');
      }
    }
    var hex = '';
    for (var i = 0; i < 64; i += 4) hex += parseInt(bits.substr(i, 4), 2).toString(16);
    return hex;
  }

  function centerCrop(canvas, ratio) {
    var w = canvas.width, h = canvas.height;
    var s = Math.min(w, h) * (ratio || 0.66);
    var c = document.createElement('canvas');
    c.width = Math.round(s); c.height = Math.round(s);
    c.getContext('2d').drawImage(canvas, (w - s) / 2, (h - s) / 2, s, s, 0, 0, c.width, c.height);
    return c;
  }

  function toCanvas(source) {
    if (source && source.getContext) return Promise.resolve(source);
    if (typeof source === 'string') {
      return loadImage(source).then(function (img) {
        var c = document.createElement('canvas');
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        return c;
      });
    }
    if (source && (source.naturalWidth || source.width)) {
      var c2 = document.createElement('canvas');
      c2.width = source.naturalWidth || source.width;
      c2.height = source.naturalHeight || source.height;
      c2.getContext('2d').drawImage(source, 0, 0);
      return Promise.resolve(c2);
    }
    return Promise.reject(new Error('bad-source'));
  }

  /* بيرجع {hash, hashc} — بصمة الصورة كاملة وبصمة النص في النص */
  function fingerprint(source) {
    return toCanvas(source).then(function (c) {
      return {
        hash: dhashCanvas(c),
        hashc: dhashCanvas(centerCrop(c, 0.66)),
        sig: signatureOf(c),
        ph: phashOf(c),
        std: Math.round(contrastOf(c))
      };
    });
  }

  /* ---------- بصمة الألوان (شبكة 8×8) — بتفرّق بين علبة وعلبة ---------- */
  function signatureOf(canvas) {
    var c = document.createElement('canvas');
    c.width = 8; c.height = 8;
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.drawImage(canvas, 0, 0, 8, 8);
    var d = x.getImageData(0, 0, 8, 8).data;
    var out = '';
    for (var i = 0; i < d.length; i += 4) {
      out += ((d[i] >> 4) & 15).toString(16) + ((d[i + 1] >> 4) & 15).toString(16) + ((d[i + 2] >> 4) & 15).toString(16);
    }
    return out;
  }

  function sigSim(a, b) {
    if (!a || !b || a.length !== b.length || a.length !== 192) return 0;
    var sum = 0, n = 0;
    for (var i = 0; i < a.length; i++) {
      sum += Math.abs(parseInt(a[i], 16) * 17 - parseInt(b[i], 16) * 17);
      n++;
    }
    return 1 - (sum / n) / 255;
  }

  /* ---------- بصمة الشكل عالية الدقة (33×32) ---------- */
  function phashOf(canvas) {
    var gw = 33, gh = 32;
    var c = document.createElement('canvas');
    c.width = gw; c.height = gh;
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.drawImage(canvas, 0, 0, gw, gh);
    var d = x.getImageData(0, 0, gw, gh).data;
    var g = [];
    for (var i = 0; i < d.length; i += 4) g.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    var hex = '', acc = 0, n = 0;
    for (var y = 0; y < gh; y++) {
      for (var x2 = 0; x2 < gw - 1; x2++) {
        acc = (acc << 1) | (g[y * gw + x2] > g[y * gw + x2 + 1] ? 1 : 0);
        n++;
        if (n === 4) { hex += acc.toString(16); acc = 0; n = 0; }
      }
    }
    return hex;
  }

  function phashDistance(a, b) {
    if (!a || !b || a.length !== b.length) return 100;
    var d = 0;
    for (var i = 0; i < a.length; i++) {
      d += popcount(parseInt(a[i], 16) ^ parseInt(b[i], 16));
    }
    return d / (a.length * 4) * 100;
  }

  /* تباين الصورة — صورة سادة (حيطة/ورقة) مش صورة علبة */
  function contrastOf(canvas) {
    var c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    var x = c.getContext('2d');
    x.drawImage(canvas, 0, 0, 32, 32);
    var d = x.getImageData(0, 0, 32, 32).data;
    var n = 0, mean = 0, vals = [];
    for (var i = 0; i < d.length; i += 4) {
      var v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      vals.push(v); mean += v; n++;
    }
    mean /= n;
    var vr = 0;
    for (var k = 0; k < vals.length; k++) vr += (vals[k] - mean) * (vals[k] - mean);
    return Math.sqrt(vr / n);
  }

  function popcount(n) {
    var c = 0;
    while (n) { n &= n - 1; c++; }
    return c;
  }

  function distance(a, b) {
    if (!a || !b || a.length !== b.length) return 64;
    var d = 0;
    for (var i = 0; i < a.length; i++) {
      d += popcount(parseInt(a[i], 16) ^ parseInt(b[i], 16));
    }
    return d;
  }

  /* أقرب مسافة بين بصمتين لصنف وبصمة صورة (بيجرب الصورة كاملة والنص في النص) */
  function itemDistance(item, fp) {
    var best = 64;
    var pairs = [[item.hash, fp.hash], [item.hashc, fp.hashc], [item.hash, fp.hashc], [item.hashc, fp.hash]];
    pairs.forEach(function (p) { if (p[0] && p[1]) best = Math.min(best, distance(p[0], p[1])); });
    return best;
  }

  /* ---------- قراءة الباركود (EAN-13 / UPC-A / EAN-8) ---------- */
  var L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  var G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  var R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
  var PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

  function digitFrom(pattern, table) {
    for (var i = 0; i < 10; i++) if (table[i] === pattern) return i;
    return -1;
  }

  function check13(d) {
    var s = 0;
    for (var i = 0; i < 12; i++) s += d[i] * ((i % 2 === 0) ? 1 : 3);
    return (10 - (s % 10)) % 10 === d[12];
  }

  function check8(d) {
    var s = 0;
    for (var i = 0; i < 7; i++) s += d[i] * ((i % 2 === 0) ? 3 : 1);
    return (10 - (s % 10)) % 10 === d[7];
  }

  function bitsAt(gray, w, x0, module, count) {
    var bits = [];
    for (var i = 0; i < count; i++) {
      var x = Math.round(x0 + (i + 0.5) * module);
      if (x < 0 || x >= w) return null;
      bits.push(gray[x] === 1 ? '1' : '0');
    }
    return bits.join('');
  }

  function tryDecode(gray, w, modules) {
    var first = -1, last = -1;
    for (var i = 0; i < w; i++) if (gray[i] === 1) { first = i; break; }
    for (var j = w - 1; j >= 0; j--) if (gray[j] === 1) { last = j; break; }
    if (first < 0 || last <= first) return null;
    var span = last - first + 1;
    var module = span / modules;
    if (module < 0.9) return null;
    var bits = bitsAt(gray, w, first, module, modules);
    if (!bits) return null;

    if (modules === 95) {
      if (bits.slice(0, 3) !== '101' || bits.slice(45, 50) !== '01010' || bits.slice(92, 95) !== '101') return null;
      var parity = '', digits = [];
      for (var d = 0; d < 6; d++) {
        var pat = bits.substr(3 + d * 7, 7);
        var asL = digitFrom(pat, L), asG = digitFrom(pat, G);
        if (asL >= 0) { digits.push(asL); parity += 'L'; }
        else if (asG >= 0) { digits.push(asG); parity += 'G'; }
        else return null;
      }
      var lead = PARITY.indexOf(parity);
      if (lead < 0) return null;
      digits.unshift(lead);
      for (var r = 0; r < 6; r++) {
        var dv = digitFrom(bits.substr(50 + r * 7, 7), R);
        if (dv < 0) return null;
        digits.push(dv);
      }
      if (!check13(digits)) return null;
      return { code: digits.join(''), format: digits[0] === '0' ? 'UPC-A' : 'EAN-13' };
    }
    if (modules === 67) {
      if (bits.slice(0, 3) !== '101' || bits.slice(31, 36) !== '01010' || bits.slice(64, 67) !== '101') return null;
      var d8 = [];
      for (var k = 0; k < 4; k++) {
        var v = digitFrom(bits.substr(3 + k * 7, 7), L);
        if (v < 0) return null;
        d8.push(v);
      }
      for (var m = 0; m < 4; m++) {
        var v2 = digitFrom(bits.substr(36 + m * 7, 7), R);
        if (v2 < 0) return null;
        d8.push(v2);
      }
      if (!check8(d8)) return null;
      return { code: d8.join(''), format: 'EAN-8' };
    }
    return null;
  }

  /* بيقرا صف بيكسل رمادي (مصفوفة) ويرجع الباركود لو موجود */
  function decodeGrayRow(row) {
    var w = row.length, mn = 255, mx = 0;
    for (var i = 0; i < w; i++) { if (row[i] < mn) mn = row[i]; if (row[i] > mx) mx = row[i]; }
    if (mx - mn < 35) return null;
    var thr = (mn + mx) / 2;
    var bits = new Uint8Array(w);
    for (var k = 0; k < w; k++) bits[k] = row[k] < thr ? 1 : 0;
    return tryDecode(bits, w, 95) || tryDecode(bits, w, 67);
  }

  function rowFrom(canvas, y) {
    var w = canvas.width;
    var d = canvas.getContext('2d').getImageData(0, y, w, 1).data;
    var row = new Float32Array(w);
    for (var i = 0, p = 0; i < d.length; i += 4, p++) row[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return row;
  }

  /* بيدوّر على باركود في الصورة: بيقرا كذا سطر في نص الصورة وبياخد الأغلبية */
  function decodeBarcode(source) {
    return toCanvas(source).then(function (c) {
      var votes = {}, best = null;
      var lines = 24;
      var h = c.height;
      for (var n = 0; n < lines; n++) {
        var y = Math.round(h * (0.22 + 0.56 * (n / (lines - 1))));
        var res = decodeGrayRow(rowFrom(c, y));
        if (res) {
          votes[res.code] = (votes[res.code] || 0) + 1;
          if (!best) best = res;
        }
      }
      var topCode = null, topN = 0;
      for (var code in votes) if (votes[code] > topN) { topN = votes[code]; topCode = code; }
      if (!topCode) return null;
      var fmt = best && best.code === topCode ? best.format : 'EAN-13';
      return { code: topCode, format: fmt, votes: topN };
    });
  }

  return {
    compress: compress, loadImage: loadImage, toCanvas: toCanvas,
    fingerprint: fingerprint, distance: distance, itemDistance: itemDistance,
    decodeBarcode: decodeBarcode, decodeGrayRow: decodeGrayRow,
    signatureOf: signatureOf, sigSim: sigSim,
    phashOf: phashOf, phashDistance: phashDistance, contrastOf: contrastOf,
    grayOf: grayOf, dhashCanvas: dhashCanvas
  };
})();
