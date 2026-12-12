/* رسومات الأشكال الدوائية — SVG مرسوم هنا، مفيش صور من النت ولا صور شركات */
window.ART = (function () {
  var TINTS = {
    'أقراص': ['#eaf7f1', '#d3efe3'],
    'كبسولات': ['#fdf4e3', '#f8e6c4'],
    'شراب': ['#fdeee9', '#f9dcd1'],
    'بخاخ': ['#e9f2fb', '#d5e6f7'],
    'مرهم': ['#f2eefb', '#e5ddf6'],
    'قطرة': ['#e6f6f5', '#d2eeec'],
    'لبوس': ['#eef2f7', '#dfe6ef'],
    'أخرى': ['#f0f4f1', '#e2ebe4']
  };

  var DRAW = {
    'أقراص':
      '<ellipse cx="60" cy="102" rx="30" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<circle cx="47" cy="69" r="26" fill="#ffffff" stroke="#c2e0d3" stroke-width="2"/>' +
      '<path d="M35 69h24" stroke="#c2e0d3" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M33 60a15 15 0 0 1 9-8" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".95"/>' +
      '<circle cx="80" cy="49" r="17" fill="#eef9f3" stroke="#b6dbcd" stroke-width="2"/>' +
      '<path d="M70 44a12 12 0 0 1 7-4" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".9"/>',
    'كبسولات':
      '<ellipse cx="60" cy="100" rx="28" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<g transform="rotate(-26 60 62)">' +
      '<rect x="27" y="48" width="66" height="28" rx="14" fill="#ffffff" stroke="#e6d2a6" stroke-width="2"/>' +
      '<path d="M41 48h18v28H41a14 14 0 0 1 0-28z" fill="#f3c877"/>' +
      '<path d="M59 50v24" stroke="#e6d2a6" stroke-width="2"/>' +
      '<path d="M36 55a10 10 0 0 1 6-5" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".85"/>' +
      '</g>',
    'شراب':
      '<ellipse cx="60" cy="100" rx="26" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<rect x="52" y="19" width="16" height="10" rx="3" fill="#e2896b"/>' +
      '<rect x="55" y="29" width="10" height="10" fill="#f6ded3"/>' +
      '<rect x="42" y="37" width="36" height="59" rx="11" fill="#ffffff" stroke="#e2bcae" stroke-width="2"/>' +
      '<path d="M44 73h32v12a11 11 0 0 1-11 11H55a11 11 0 0 1-11-11V73z" fill="#f7bda7"/>' +
      '<rect x="48" y="52" width="24" height="17" rx="4" fill="#ffffff" stroke="#ecd8cf" stroke-width="1.5"/>' +
      '<path d="M52 60h16M52 64h10" stroke="#e6cfc5" stroke-width="1.6" stroke-linecap="round"/>',
    'بخاخ':
      '<ellipse cx="60" cy="100" rx="26" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<rect x="46" y="35" width="28" height="52" rx="12" fill="#ffffff" stroke="#c2d8ea" stroke-width="2"/>' +
      '<rect x="52" y="22" width="16" height="13" rx="4" fill="#7fb3d5"/>' +
      '<path d="M46 60H36a7 7 0 0 0-7 7v6a7 7 0 0 0 7 7h10" fill="#eef5fc" stroke="#c2d8ea" stroke-width="2"/>' +
      '<rect x="50" y="44" width="20" height="14" rx="3" fill="#f2f8fd"/>' +
      '<circle cx="88" cy="40" r="2.6" fill="#a8cae4"/><circle cx="96" cy="49" r="2" fill="#a8cae4"/><circle cx="86" cy="53" r="1.8" fill="#a8cae4"/>',
    'مرهم':
      '<ellipse cx="60" cy="100" rx="26" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<rect x="48" y="18" width="24" height="12" rx="4" fill="#b39ddb"/>' +
      '<path d="M51 30h18l8 62H43z" fill="#ffffff" stroke="#d8cdea" stroke-width="2"/>' +
      '<path d="M46 76h28" stroke="#d8cdea" stroke-width="2"/>' +
      '<rect x="50" y="46" width="20" height="18" rx="3" fill="#f7f4fd" stroke="#e2d9f2" stroke-width="1.5"/>' +
      '<path d="M45 88h30" stroke="#e7dff5" stroke-width="3" stroke-linecap="round"/>',
    'قطرة':
      '<ellipse cx="60" cy="100" rx="24" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<circle cx="60" cy="26" r="7" fill="#a9ded4"/>' +
      '<rect x="54" y="31" width="12" height="14" rx="3" fill="#8fd0c2"/>' +
      '<rect x="46" y="44" width="28" height="51" rx="11" fill="#ffffff" stroke="#b7dcd8" stroke-width="2"/>' +
      '<rect x="50" y="60" width="20" height="20" rx="3" fill="#f1fbf9" stroke="#cde9e5" stroke-width="1.5"/>' +
      '<path d="M94 56c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15z" fill="#7cc9bd"/>',
    'لبوس':
      '<ellipse cx="60" cy="100" rx="26" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<rect x="38" y="36" width="44" height="40" rx="7" fill="#f8fbfd" stroke="#c9d5e3" stroke-width="2"/>' +
      '<path d="M38 50h44" stroke="#e4eaf2" stroke-width="2"/>' +
      '<rect x="44" y="42" width="18" height="4" rx="2" fill="#dbe5f0"/>' +
      '<path d="M64 66s-12 7-12 17a12 12 0 0 0 24 0c0-10-12-17-12-17z" fill="#ffffff" stroke="#c9d5e3" stroke-width="2"/>' +
      '<path d="M58 82a6 6 0 0 0 3 5" stroke="#eef2f8" stroke-width="2" stroke-linecap="round"/>',
    'أخرى':
      '<ellipse cx="60" cy="100" rx="26" ry="5" fill="#0f2b22" opacity=".07"/>' +
      '<rect x="39" y="36" width="42" height="48" rx="7" fill="#ffffff" stroke="#cfe0d7" stroke-width="2"/>' +
      '<path d="M39 52h42" stroke="#e8f0eb" stroke-width="2"/>' +
      '<rect x="56" y="60" width="8" height="20" rx="2" fill="#9ec5b4"/>' +
      '<rect x="50" y="66" width="20" height="8" rx="2" fill="#9ec5b4"/>'
  };

  function tint(form) { return TINTS[form] || TINTS['أخرى']; }

  function svg(form) {
    var body = DRAW[form] || DRAW['أخرى'];
    return '<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + body + '</svg>';
  }

  function inner(m) {
    if (m && m.image) {
      return '<img src="' + String(m.image).replace(/"/g, '&quot;') + '" alt="">';
    }
    return svg(m ? m.form : '');
  }

  function style(form) {
    var t = tint(form);
    return '--t1:' + t[0] + ';--t2:' + t[1];
  }

  return { svg: svg, inner: inner, style: style, tint: tint };
})();
