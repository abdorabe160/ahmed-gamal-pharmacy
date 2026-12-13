(function () {
  var LABELS = { ok: 'متوفر', low: 'قارب على الخلاص', out: 'غير متوفر' };
  var params = new URLSearchParams(location.search);
  var id = params.get('id') || '';
  var med = document.getElementById('med');
  var notFound = document.getElementById('notFound');

  function $(x) { return document.getElementById(x); }

  function stockText(m, st) {
    if (st === 'out') return 'خلص من المخزن';
    if (st === 'low') return 'باقي ' + AGM.num(m.stock) + ' علبة';
    return 'متوفر ' + AGM.num(m.stock) + ' علبة';
  }

  function thumb(m, cls) {
    return '<span class="' + cls + '" style="' + ART.style(m.form) + '">' + ART.inner(m) + '</span>';
  }

  function altRow(m) {
    var st = AGM.status(m);
    return '<li class="alt-row">' +
      '<a href="medicine.html?id=' + encodeURIComponent(m.id) + '">' +
        thumb(m, 'alt-thumb') +
        '<span class="alt-main">' +
          '<span class="alt-name">' + AGM.esc(m.name) + '</span>' +
          '<span class="alt-sci">' + AGM.esc([m.scientific, m.form].filter(Boolean).join(' · ') || '—') + '</span>' +
        '</span>' +
        '<span class="alt-end">' +
          '<span class="alt-price">' + AGM.esc(AGM.money(m.price).replace(' ج.م', '')) + ' <small>ج.م</small></span>' +
          '<span class="badge ' + st + '">' + LABELS[st] + '</span>' +
        '</span>' +
      '</a></li>';
  }

  function group(title, note, list) {
    if (!list.length) return '';
    return '<div class="alt-group">' +
      '<h3>' + title + ' <span class="alt-count">' + list.length + '</span></h3>' +
      (note ? '<p class="alt-note">' + note + '</p>' : '') +
      '<ul class="alt-list">' + list.map(altRow).join('') + '</ul>' +
    '</div>';
  }

  function render(m, alts, state) {
    document.title = m.name + ' | صيدلية أحمد جمال';
    $('crumbName').textContent = m.name;
    $('sampleNotice').hidden = !state.sample;

    var st = AGM.status(m);
    var img = $('medImg');
    img.setAttribute('style', ART.style(m.form));
    img.innerHTML = ART.inner(m);

    var credit = $('medCredit');
    var info = AGM.demoInfo(m);
    if (AGM.isDemo(m) && info) {
      credit.textContent = 'الصورة دي توضيحية للشكل، مش علبة الصنف. ' +
        (info.title || '') + ' — ' + (info.author || '') + ' · ' + (info.licence || '');
      credit.hidden = false;
    }

    $('medName').textContent = m.name;
    $('medSub').textContent = [m.scientific, m.form, m.company].filter(Boolean).join(' · ');
    $('medBadges').innerHTML =
      '<span class="badge ' + st + '">' + LABELS[st] + '</span>' +
      '<span class="med-price">' + AGM.esc(AGM.money(m.price)) + '</span>' +
      (m.sample ? '<span class="badge low">تجريبي</span>' : '');

    $('medUses').innerHTML = m.uses
      ? '<b>الفايدة:</b> ' + AGM.esc(m.uses)
      : '<b>الفايدة:</b> مش متسجلة';

    var rows = [
      ['المخزون', stockText(m, st)],
      ['حد إعادة الطلب', AGM.num(m.minStock) ? AGM.num(m.minStock) + ' علبة' : '—'],
      ['الشكل', m.form || '—'],
      ['الشركة', m.company || '—'],
      ['المادة الفعالة', alts.parsed(m).label || m.scientific || '—'],
      ['التركيز', alts.parsed(m).strength || '—'],
      ['الباركود', m.barcode || '—']
    ];
    $('medKv').innerHTML = rows.map(function (r) {
      return '<dt>' + AGM.esc(r[0]) + '</dt><dd>' + AGM.esc(r[1]) + '</dd>';
    }).join('');

    if (state.updatedAt) $('updated').textContent = 'آخر تحديث للبيانات: ' + AGM.dateAr(state.updatedAt);

    /* ---------- البدائل ---------- */
    var a = alts.of(m);
    var intro = [];
    if (st !== 'ok' && a.inStock) {
      intro.push('<b class="callout-line">الصنف ده ' + (st === 'out' ? 'خلص' : 'قرب يخلص') + '، وفيه ' +
        AGM.arCount(a.inStock, 'بديل واحد متوفر', 'بديلين متوفرين', 'بدائل متوفرة', 'بديل متوفر') +
        ' دلوقتي.</b>');
    } else if (a.total) {
      intro.push('عندنا ' + AGM.arCount(a.total, 'صنف واحد تاني', 'صنفين تانيين', 'أصناف تانية', 'صنف تاني') +
        ' ممكن يتحسب بديل للصنف ده من بيانات المخزن.');
    } else if (st !== 'ok') {
      intro.push('الصنف ده ' + (st === 'out' ? 'خلص' : 'قرب يخلص') + '، ومفيش بديل مسجل ليه في المخزن.');
    }
    $('altIntro').innerHTML = intro.join(' ');

    var html = '';
    html += group('نفس المادة الفعالة ونفس التركيز',
      'نفس المادة ونفس الجرعة، وغالبًا أقرب بديل مطابق.', a.same);
    html += group('نفس المادة الفعالة بتركيز مختلف',
      'نفس المادة بجرعة مختلفة. راجع التركيز قبل ما تصرفه.', a.other);
    html += group('بدائل بنفس الاستخدام بمادة مختلفة',
      'مش نفس المادة الفعالة، بس بتتستخدم في نفس الحالة.', a.use);

    if (!a.total) {
      var catLink = m.form
        ? '<a class="btn btn-ghost small" href="index.html?cat=' + encodeURIComponent(m.form) + '">شوف كل ' + AGM.esc(m.form) + '</a>'
        : '<a class="btn btn-ghost small" href="index.html">ارجع للمتجر</a>';
      html = '<div class="alt-empty">' +
        '<p>مفيش بدائل مسجلة للصنف ده لحد الآن.</p>' +
        '<p class="alt-empty-hint">البدائل بتتحسب من خانة «الاسم العلمي» و«الفايدة» في بيانات الصنف. لو الصنف جديد، اكتب فيهم المادة الفعالة وهتلاقي بدائله لوحدها.</p>' +
        '<p>' + catLink + '</p>' +
        '</div>';
    }
    $('altGroups').innerHTML = html;

    med.hidden = false;
  }

  function fail(msg) {
    notFound.hidden = false;
    if (msg) $('notFoundMsg').textContent = msg;
  }

  if (!id) {
    fail('مفيش صنف محدد في اللينك. افتح الصنف من المتجر.');
    return;
  }

  Promise.all([AGM.load(), AGM.loadDemo()]).then(function (all) {
    var state = all[0];
    var m = null;
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === id) { m = state.items[i]; break; }
    }
    if (!m) {
      fail('الصنف ده مش موجود في القائمة المنشورة. يمكن اتشال أو اللينك قديم.');
      return;
    }
    render(m, AGM.altTable(state.items), state);
  }).catch(function () {
    fail('مش قادر أقرا بيانات الأصناف دلوقتي.');
  });
})();
