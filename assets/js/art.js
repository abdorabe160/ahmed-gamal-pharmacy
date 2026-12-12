/* رسومات الأشكال الدوائية — SVG مرسوم هنا، مفيش صور من النت ولا صور شركات */
window.ART = (function () {
  var TINTS = {
    'أقراص': ['#e9f7f0', '#cfeadd'],
    'كبسولات': ['#fdf3e0', '#f7e3bd'],
    'شراب': ['#fdece6', '#f8d8cb'],
    'بخاخ':
      '<ellipse cx="60" cy="103" rx="26" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="53" y="14" width="18" height="30" rx="6" fill="#6f9dc4"/>' +
      '<rect x="55" y="9" width="14" height="7" rx="3" fill="#6fa8cf"/>' +
      '<rect x="46" y="42" width="32" height="52" rx="12" fill="#ffffff" stroke="#6f9dc4" stroke-width="3"/>' +
      '<rect x="24" y="74" width="26" height="17" rx="7" fill="#eef5fc" stroke="#6f9dc4" stroke-width="3"/>' +
      '<path d="M28 82h5" stroke="#6f9dc4" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="50" y="52" width="24" height="14" rx="4" fill="#f4f9fd" stroke="#c9dcee" stroke-width="2"/>' +
      '<circle cx="90" cy="32" r="3" fill="#6f9dc4"/><circle cx="97" cy="43" r="2.4" fill="#6f9dc4"/><circle cx="88" cy="47" r="2.2" fill="#6f9dc4"/>',
    'قطرة': ['#e4f5f4', '#ccebe9'],
    'لبوس': ['#edf1f7', '#dbe3ef'],
    'أخرى': ['#eef4f1', '#dde9e3']
  };

  var DRAW = {
    'أقراص':
      '<ellipse cx="60" cy="103" rx="34" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<circle cx="45" cy="66" r="30" fill="#d6f1e6" stroke="#4f9a80" stroke-width="3"/>' +
      '<path d="M31 66h28" stroke="#4f9a80" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M31 57a17 17 0 0 1 10-9" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".95"/>' +
      '<circle cx="85" cy="41" r="18" fill="#ffffff" stroke="#4f9a80" stroke-width="3"/>' +
      '<path d="M74 36a13 13 0 0 1 8-4" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>',
    'كبسولات':
      '<ellipse cx="60" cy="102" rx="30" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<g transform="rotate(-24 60 62)">' +
      '<rect x="22" y="45" width="76" height="34" rx="17" fill="#ffffff" stroke="#c08f3c" stroke-width="3"/>' +
      '<path d="M39 45h22v34H39a17 17 0 0 1 0-34z" fill="#f0bd5e"/>' +
      '<path d="M61 48v28" stroke="#c08f3c" stroke-width="2.6"/>' +
      '<path d="M33 55a12 12 0 0 1 7-6" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>' +
      '</g>',
    'شراب':
      '<ellipse cx="60" cy="103" rx="28" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="50" y="17" width="20" height="12" rx="4" fill="#dd7f5f"/>' +
      '<rect x="54" y="27" width="12" height="9" fill="#f6d8cd"/>' +
      '<rect x="40" y="34" width="40" height="65" rx="13" fill="#ffffff" stroke="#bf7f68" stroke-width="3"/>' +
      '<path d="M43 73h34v13a13 13 0 0 1-13 13H56a13 13 0 0 1-13-13V73z" fill="#f4a98c"/>' +
      '<rect x="47" y="50" width="26" height="19" rx="4" fill="#ffffff" stroke="#e6c8bb" stroke-width="2"/>' +
      '<path d="M52 58h16M52 63h10" stroke="#e2bfb1" stroke-width="2" stroke-linecap="round"/>',
    'بخاخ':
      '<ellipse cx="60" cy="103" rx="26" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="44" y="33" width="30" height="58" rx="14" fill="#ffffff" stroke="#6f9dc4" stroke-width="3"/>' +
      '<rect x="50" y="17" width="18" height="15" rx="5" fill="#6fa8cf"/>' +
      '<path d="M44 60H33a8 8 0 0 0-8 8v7a8 8 0 0 0 8 8h11" fill="#eaf3fc" stroke="#6f9dc4" stroke-width="3"/>' +
      '<rect x="49" y="42" width="20" height="16" rx="4" fill="#f4f9fd" stroke="#c9dcee" stroke-width="2"/>' +
      '<circle cx="88" cy="36" r="3" fill="#6f9dc4"/><circle cx="97" cy="46" r="2.4" fill="#6f9dc4"/><circle cx="86" cy="52" r="2.2" fill="#6f9dc4"/>',
    'مرهم':
      '<ellipse cx="60" cy="103" rx="26" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="47" y="13" width="26" height="15" rx="4" fill="#a98fd6"/>' +
      '<rect x="53" y="28" width="14" height="9" fill="#c3b1e6"/>' +
      '<path d="M50 36h20l3 50H47z" fill="#ffffff" stroke="#a48cc9" stroke-width="3"/>' +
      '<rect x="47" y="85" width="26" height="9" rx="2" fill="#f2edfb" stroke="#a48cc9" stroke-width="2.4"/>' +
      '<rect x="51" y="50" width="18" height="18" rx="3" fill="#f8f5fd" stroke="#ddd1f0" stroke-width="2"/>' +
      '<path d="M55 59h10M55 63h7" stroke="#e2d8f2" stroke-width="2" stroke-linecap="round"/>',
    'قطرة': ['#e4f5f4', '#ccebe9'],
    'لبوس': ['#edf1f7', '#dbe3ef'],
    'أخرى': ['#eef4f1', '#dde9e3']
  };

  var DRAW = {
    'أقراص':
      '<ellipse cx="60" cy="103" rx="34" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<circle cx="45" cy="66" r="30" fill="#d6f1e6" stroke="#4f9a80" stroke-width="3"/>' +
      '<path d="M31 66h28" stroke="#4f9a80" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M31 57a17 17 0 0 1 10-9" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".95"/>' +
      '<circle cx="85" cy="41" r="18" fill="#ffffff" stroke="#4f9a80" stroke-width="3"/>' +
      '<path d="M74 36a13 13 0 0 1 8-4" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>',
    'كبسولات':
      '<ellipse cx="60" cy="102" rx="30" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<g transform="rotate(-24 60 62)">' +
      '<rect x="22" y="45" width="76" height="34" rx="17" fill="#ffffff" stroke="#c08f3c" stroke-width="3"/>' +
      '<path d="M39 45h22v34H39a17 17 0 0 1 0-34z" fill="#f0bd5e"/>' +
      '<path d="M61 48v28" stroke="#c08f3c" stroke-width="2.6"/>' +
      '<path d="M33 55a12 12 0 0 1 7-6" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>' +
      '</g>',
    'شراب':
      '<ellipse cx="60" cy="103" rx="28" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="50" y="17" width="20" height="12" rx="4" fill="#dd7f5f"/>' +
      '<rect x="54" y="27" width="12" height="9" fill="#f6d8cd"/>' +
      '<rect x="40" y="34" width="40" height="65" rx="13" fill="#ffffff" stroke="#bf7f68" stroke-width="3"/>' +
      '<path d="M43 73h34v13a13 13 0 0 1-13 13H56a13 13 0 0 1-13-13V73z" fill="#f4a98c"/>' +
      '<rect x="47" y="50" width="26" height="19" rx="4" fill="#ffffff" stroke="#e6c8bb" stroke-width="2"/>' +
      '<path d="M52 58h16M52 63h10" stroke="#e2bfb1" stroke-width="2" stroke-linecap="round"/>',
    'بخاخ':
      '<ellipse cx="60" cy="103" rx="26" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="44" y="33" width="30" height="58" rx="14" fill="#ffffff" stroke="#6f9dc4" stroke-width="3"/>' +
      '<rect x="50" y="17" width="18" height="15" rx="5" fill="#6fa8cf"/>' +
      '<path d="M44 60H33a8 8 0 0 0-8 8v7a8 8 0 0 0 8 8h11" fill="#eaf3fc" stroke="#6f9dc4" stroke-width="3"/>' +
      '<rect x="49" y="42" width="20" height="16" rx="4" fill="#f4f9fd" stroke="#c9dcee" stroke-width="2"/>' +
      '<circle cx="88" cy="36" r="3" fill="#6f9dc4"/><circle cx="97" cy="46" r="2.4" fill="#6f9dc4"/><circle cx="86" cy="52" r="2.2" fill="#6f9dc4"/>',
    'مرهم':
      '<ellipse cx="60" cy="103" rx="28" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="49" y="15" width="26" height="13" rx="5" fill="#a98fd6"/>' +
      '<path d="M52 28h20l9 67H43z" fill="#ffffff" stroke="#a48cc9" stroke-width="3"/>' +
      '<rect x="49" y="47" width="24" height="20" rx="4" fill="#f8f5fd" stroke="#ddd1f0" stroke-width="2"/>' +
      '<path d="M52 57h18M52 62h11" stroke="#e2d8f2" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M45 88h32" stroke="#cfc0e8" stroke-width="4" stroke-linecap="round"/>',
    'قطرة':
      '<ellipse cx="60" cy="103" rx="24" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<circle cx="60" cy="21" r="9" fill="#6fc4b4"/>' +
      '<rect x="52" y="28" width="16" height="11" rx="3" fill="#7fd0c0"/>' +
      '<rect x="44" y="38" width="32" height="60" rx="13" fill="#ffffff" stroke="#5fb0a8" stroke-width="3"/>' +
      '<rect x="49" y="58" width="22" height="22" rx="4" fill="#f1fbf9" stroke="#cbe9e5" stroke-width="2"/>' +
      '<path d="M95 53c6 8 9 13 9 17a9 9 0 0 1-18 0c0-4 3-9 9-17z" fill="#6fc4b4"/>',
    'لبوس':
      '<ellipse cx="60" cy="103" rx="28" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="32" y="30" width="48" height="44" rx="9" fill="#f8fbfd" stroke="#93a9c0" stroke-width="3"/>' +
      '<path d="M32 45h48" stroke="#dde6f0" stroke-width="3"/>' +
      '<rect x="39" y="35" width="20" height="5" rx="2.5" fill="#cfdcea"/>' +
      '<path d="M64 63s-14 8-14 20a14 14 0 0 0 28 0c0-12-14-20-14-20z" fill="#ffffff" stroke="#93a9c0" stroke-width="3"/>' +
      '<path d="M57 81a7 7 0 0 0 4 6" stroke="#eaf0f7" stroke-width="2.6" stroke-linecap="round"/>',
    'أخرى':
      '<ellipse cx="60" cy="103" rx="28" ry="6" fill="#0f2b22" opacity=".08"/>' +
      '<rect x="35" y="32" width="50" height="58" rx="9" fill="#ffffff" stroke="#74a68e" stroke-width="3"/>' +
      '<path d="M35 49h50" stroke="#d9e9e1" stroke-width="3"/>' +
      '<rect x="55" y="57" width="10" height="26" rx="3" fill="#7fae97"/>' +
      '<rect x="47" y="65" width="26" height="10" rx="3" fill="#7fae97"/>'
  };

  function tint(form) { return TINTS[form] || TINTS['أخرى']; }

  function svg(form) {
    var body = DRAW[form] || DRAW['أخرى'];
    return '<svg viewBox="8 2 104 108" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<g transform="translate(-6,-6) scale(1.12)">' + body + '</g></svg>';
  }

  function inner(m) {
    var src = (window.AGM && AGM.photoSrc) ? AGM.photoSrc(m) : ((m && m.image) || '');
    if (src) {
      return '<img src="' + String(src).replace(/"/g, '&quot;') + '" alt="" loading="lazy">';
    }
    return svg(m ? m.form : '');
  }

  function style(form) {
    var t = tint(form);
    return '--t1:' + t[0] + ';--t2:' + t[1];
  }

  return { svg: svg, inner: inner, style: style, tint: tint };
})();
