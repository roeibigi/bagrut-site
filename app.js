(function () {
  var S = window.SITE;

  var ICONS = {
    curve: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M6 6v36h36" stroke="#666" stroke-width="2"/><path d="M8 38c6 0 8-10 14-20s10-10 18-10" stroke="#57a2d5" stroke-width="3.5" stroke-linecap="round"/></svg>',
    box: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M4 36h40" stroke="#123d5c" stroke-width="2.5"/><rect x="8" y="20" width="14" height="14" fill="#123d5c"/><path d="M24 27h16m-5-5 5 5-5 5" stroke="#123d5c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  // big illustrations for the topic pages
  var ART = {
    charges: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M20 100h50M270 100h50M48 60l30 25M48 140l30-25M292 60l-30 25M292 140l-30-25" stroke="#57a2d5" stroke-width="2" stroke-dasharray="5 5"/>' +
      '<path d="M110 100h120M110 92C150 30 190 30 230 92M110 108c40 62 80 62 120 0M110 96c40-38 80-38 120 0M110 104c40 38 80 38 120 0" stroke="#57a2d5" stroke-width="2.5"/>' +
      '<path d="M165 20l8 5-8 5M165 46l8 5-8 5M165 95l8 5-8 5M165 144l8 5-8 5M165 170l8 5-8 5" stroke="#1b3a52" stroke-width="2.5"/>' +
      '<circle cx="100" cy="100" r="26" fill="#57a2d5" stroke="#1b3a52" stroke-width="3"/><path d="M100 86v28M86 100h28" stroke="#fff" stroke-width="4"/>' +
      '<circle cx="240" cy="100" r="26" fill="#1b3a52"/><path d="M226 100h28" stroke="#fff" stroke-width="4"/>' +
      '<text x="100" y="158" text-anchor="middle" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">q+</text>' +
      '<text x="240" y="158" text-anchor="middle" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">q−</text>' +
      '<text x="170" y="210" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="18" fill="#1b3a52">E</text></svg>',
    circuit: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true">' +
      '<path d="M60 40h90M190 40h90v140H60V40" stroke="#1b3a52" stroke-width="3"/>' +
      '<path d="M150 40l6-12 8 24 8-24 8 24 6-12h4" stroke="#57a2d5" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="44" y="92" width="32" height="36" fill="#fff"/><path d="M44 100h32M52 120h16" stroke="#1b3a52" stroke-width="4"/>' +
      '<circle cx="280" cy="110" r="20" fill="#fff" stroke="#57a2d5" stroke-width="3"/><text x="280" y="117" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="18" fill="#1b3a52">A</text>' +
      '<path d="M120 180l20-8v16zM220 32l-20 8 20 8" fill="#57a2d5"/>' +
      '<text x="170" y="22" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">R</text>' +
      '<text x="96" y="114" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">ε</text></svg>',
    motion: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true">' +
      '<path d="M30 180h280" stroke="#1b3a52" stroke-width="3"/><path d="M30 180L250 70" stroke="#1b3a52" stroke-width="2" stroke-dasharray="6 6"/>' +
      '<rect x="120" y="96" width="56" height="44" fill="#57a2d5" stroke="#1b3a52" stroke-width="3" transform="rotate(-26.5 148 118)"/>' +
      '<path d="M148 118v62M148 118l-36 18M148 118l60-30" stroke="#1b3a52" stroke-width="3"/>' +
      '<path d="M148 180l-6-12h12zM112 136l7 11 4-12zM208 88l-13 0 7 10z" fill="#1b3a52"/>' +
      '<text x="160" y="200" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">mg</text>' +
      '<text x="212" y="80" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">F</text>' +
      '<text x="88" y="150" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">N</text></svg>',
    curve: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true">' +
      '<path d="M40 190h270M60 20v190" stroke="#1b3a52" stroke-width="2.5"/>' +
      '<path d="M66 180c40 0 50-130 100-130s60 110 130 110" stroke="#57a2d5" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M116 50h100" stroke="#1b3a52" stroke-width="2" stroke-dasharray="6 6"/>' +
      '<circle cx="166" cy="50" r="7" fill="#1b3a52"/>' +
      '<text x="300" y="210" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">x</text>' +
      '<text x="68" y="30" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">y</text>' +
      '<text x="178" y="40" font-family="Rubik,Arial" font-weight="700" font-size="16" fill="#1b3a52">f′(x)=0</text></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function hasContent(it) { return !!(it.slides || it.video || it.pdf); }
  function driveUrl(id) { return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview'; }
  function slidesUrl(u) { return String(u).replace('/pub?', '/embed?').replace(/\/pub$/, '/embed'); }
  function topicLink(id) { return 'topic.html?t=' + encodeURIComponent(id); }
  function qLink(id, i) { return 'question.html?t=' + encodeURIComponent(id) + '&i=' + i; }

  // ---------- shared ----------
  document.querySelectorAll('[data-teacher]').forEach(function (el) { el.textContent = S.teacherName; });
  document.querySelectorAll('[data-role]').forEach(function (el) { el.textContent = S.teacherRole; });
  document.querySelectorAll('[data-phone]').forEach(function (el) {
    el.textContent = S.phone; el.href = 'tel:' + S.phone.replace(/[^0-9+]/g, '');
  });
  document.querySelectorAll('[data-whatsapp]').forEach(function (el) {
    el.href = 'https://wa.me/' + S.whatsapp; el.target = '_blank'; el.rel = 'noopener';
  });
  document.querySelectorAll('[data-lessons]').forEach(function (el) { el.href = S.lessonsPage; });
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // ---------- home ----------
  var subjEl = document.getElementById('subjects');
  if (subjEl) {
    subjEl.innerHTML = S.subjects.map(function (s) {
      return '<div class="subj"><div class="subj-head"><div><h3>' + esc(s.name) + '</h3><span class="chip">' + esc(s.level) + '</span></div>' +
        '<div class="icon-tile">' + (ICONS[s.icon] || '') + '</div></div>' +
        '<div class="rows">' + s.links.map(function (id) {
          var t = S.topics[id]; if (!t) return '';
          var n = t.items.filter(hasContent).length;
          return '<a class="row" href="' + topicLink(id) + '"><span class="l">' + esc(t.title) + '</span>' +
            '<span class="count">' + (n ? n + (n === 1 ? ' שאלה' : ' שאלות') : 'בקרוב') + '</span></a>';
        }).join('') + '</div></div>';
    }).join('');
  }

  var recentEl = document.getElementById('recent');
  if (recentEl) {
    var all = [];
    Object.keys(S.topics).forEach(function (id) {
      S.topics[id].items.forEach(function (it, i) { if (hasContent(it)) all.push({ id: id, t: S.topics[id], it: it, i: i }); });
    });
    all = all.slice(0, 4);
    recentEl.innerHTML = all.map(function (x) {
      return '<a class="row" href="' + qLink(x.id, x.i) + '"><span class="l"><span>' + esc(x.it.title) +
        '<br><small>' + esc(x.t.subject) + ' · ' + esc(x.t.title) + '</small></span></span><span class="go">לשאלה ←</span></a>';
    }).join('');
  }

  // ---------- topic page ----------
  var topicEl = document.getElementById('topic');
  if (topicEl) {
    var p = new URLSearchParams(location.search);
    var tid = p.get('t') || 'electrostatics';
    var t = S.topics[tid];
    if (!t) { document.getElementById('t-title').textContent = 'העמוד לא נמצא'; return; }
    document.title = t.title + ': שאלות בגרות ב' + t.subject + ' ' + t.level + ' | ' + S.teacherName;
    document.getElementById('crumb').textContent = t.subject + ' · ' + t.title;
    document.getElementById('t-title').textContent = t.title;
    document.getElementById('t-intro').textContent = t.intro || '';
    document.getElementById('t-art').innerHTML = ART[t.art] || ART.curve;
    document.getElementById('list-title').textContent = 'שאלות בגרות ב' + t.title;
    var nums = document.getElementById('nums');
    if (!t.items.length) {
      nums.outerHTML = '<div class="empty-list">השאלות בנושא הזה יעלו בקרוב.</div>';
    } else {
      nums.innerHTML = t.items.map(function (it, i) {
        var ok = hasContent(it);
        var inner = '<span class="n">' + two(i + 1) + '</span><span class="t">' + esc(it.title) + '</span>' +
          '<span class="go">' + (ok ? 'לשאלה ←' : 'בקרוב') + '</span>';
        return ok ? '<a class="num-row" href="' + qLink(tid, i) + '">' + inner + '</a>'
                  : '<div class="num-row soon">' + inner + '</div>';
      }).join('');
    }
  }

  // ---------- question page ----------
  var qEl = document.getElementById('question');
  if (qEl) {
    var qp = new URLSearchParams(location.search);
    var qtid = qp.get('t'); var qt = S.topics[qtid];
    var idx = parseInt(qp.get('i') || '0', 10);
    var it = qt && qt.items[idx];
    if (!it) { document.getElementById('q-title').textContent = 'השאלה לא נמצאה'; return; }
    document.title = it.title + ' – ' + qt.title + ' | ' + S.teacherName;
    var back = document.getElementById('crumb-topic');
    back.textContent = qt.title; back.href = topicLink(qtid);
    document.getElementById('q-eyebrow').textContent = qt.subject + ' · ' + qt.title + ' · שאלה ' + two(idx + 1);
    document.getElementById('q-title').textContent = it.title;

    var html = '';
    if (it.slides) {
      html += '<div class="panel"><span class="label">השאלה והפתרון</span><div class="frame s">' +
        '<iframe src="' + esc(slidesUrl(it.slides)) + '" title="מצגת: ' + esc(it.title) + '" allowfullscreen loading="lazy"></iframe></div>' +
        '<a class="open-new" href="' + esc(it.slides) + '" target="_blank" rel="noopener">לפתוח את המצגת במסך מלא ←</a></div>';
    }
    if (it.video) {
      html += '<div class="panel"><span class="label">הפתרון בווידאו</span><div class="frame v">' +
        '<iframe src="' + driveUrl(it.video) + '" title="סרטון: ' + esc(it.title) + '" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div></div>';
    }
    if (it.pdf) {
      html += '<div class="panel"><span class="label">דף השאלה</span><div class="frame p">' +
        '<iframe src="' + driveUrl(it.pdf) + '" title="דף השאלה: ' + esc(it.title) + '" loading="lazy"></iframe></div></div>';
    }
    if (it.tip) html += '<div class="tip"><b>טיפ מהמורה</b>' + esc(it.tip) + '</div>';
    document.getElementById('q-body').innerHTML = html;

    // previous / next question with content
    function find(step) {
      for (var j = idx + step; j >= 0 && j < qt.items.length; j += step) if (hasContent(qt.items[j])) return j;
      return -1;
    }
    var prev = find(-1), next = find(1);
    document.getElementById('q-nav').innerHTML =
      (prev > -1 ? '<a class="btn btn-line" href="' + qLink(qtid, prev) + '">→ לשאלה הקודמת</a>' : '<span></span>') +
      (next > -1 ? '<a class="btn btn-blue" href="' + qLink(qtid, next) + '">לשאלה הבאה ←</a>'
                 : '<a class="btn btn-blue" href="' + topicLink(qtid) + '">לכל השאלות ב' + esc(qt.title) + ' ←</a>');
  }
})();
