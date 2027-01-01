(function () {
  // ------------------------------------------------------------
  // התוכן (נושאים, שאלות, פרטי קשר) נקרא ישירות מגיטהאב,
  // כך שכל שמירה במסך הניהול מופיעה באתר תוך כמה דקות, בלי לבנות את האתר מחדש.
  // אם גיטהאב לא זמין, נטען העותק שנמצא באתר עצמו.
  // ------------------------------------------------------------
  var REPO = 'roeibigi/bagrut-site';
  var BRANCH = 'main';
  var RAW = 'https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/';
  var EDITOR_KEY = 'bagrut-editor';      // set by /edit/ after the teacher logs in
  var LOCAL_MEDIA = {};                  // images uploaded in this session (shown before GitHub serves them)
  var editing = false;

  var ICONS = {
    curve: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M6 6v36h36" stroke="#666" stroke-width="2"/><path d="M8 38c6 0 8-10 14-20s10-10 18-10" stroke="#57a2d5" stroke-width="3.5" stroke-linecap="round"/></svg>',
    box: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M4 36h40" stroke="#123d5c" stroke-width="2.5"/><rect x="8" y="20" width="14" height="14" fill="#123d5c"/><path d="M24 27h16m-5-5 5 5-5 5" stroke="#123d5c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  // a small picture of a slide: the question on the right, the video on the left
  var DECK = '<svg viewBox="0 0 240 135" fill="none" aria-hidden="true"><rect width="240" height="135" rx="6" fill="#fff"/>' +
    '<path d="M86 17h68" stroke="#1b3a52" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M126 40h94M142 52h78M134 64h86M166 76h54" stroke="#c9d6e0" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M150 88v32h66" stroke="#1b3a52" stroke-width="2.5"/><path d="M153 117c14 0 18-20 32-22s18 6 28 2" stroke="#57a2d5" stroke-width="3" stroke-linecap="round"/>' +
    '<rect x="20" y="36" width="84" height="84" rx="4" fill="#dbe9f4"/><circle cx="62" cy="78" r="20" fill="#1d5b86"/><path d="M56 67.5v21L73 78z" fill="#fff"/></svg>';

  var ART = {
    charges: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M20 100h50M270 100h50M48 60l30 25M48 140l30-25M292 60l-30 25M292 140l-30-25" stroke="#57a2d5" stroke-width="2" stroke-dasharray="5 5"/>' +
      '<path d="M110 100h120M110 92C150 30 190 30 230 92M110 108c40 62 80 62 120 0M110 96c40-38 80-38 120 0M110 104c40 38 80 38 120 0" stroke="#57a2d5" stroke-width="2.5"/>' +
      '<path d="M166 40.5l8 5-8 5M166 62.5l8 5-8 5M166 95l8 5-8 5M166 127.5l8 5-8 5M166 149.5l8 5-8 5" stroke="#1b3a52" stroke-width="2.5"/>' +
      '<circle cx="100" cy="100" r="26" fill="#57a2d5" stroke="#1b3a52" stroke-width="3"/><path d="M100 86v28M86 100h28" stroke="#fff" stroke-width="4"/>' +
      '<circle cx="240" cy="100" r="26" fill="#1b3a52"/><path d="M226 100h28" stroke="#fff" stroke-width="4"/>' +
      '<text x="100" y="158" text-anchor="middle" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">+q</text>' +
      '<text x="240" y="158" text-anchor="middle" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">−q</text>' +
      '<text x="170" y="186" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="18" fill="#1b3a52">E</text></svg>',
    circuit: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M60 100V40h90M190 40h90v140H60v-60" stroke="#1b3a52" stroke-width="3"/>' +
      '<path d="M150 40l6-12 8 24 8-24 8 24 6-12h4" stroke="#57a2d5" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M44 100h32M52 120h16" stroke="#1b3a52" stroke-width="4"/>' +
      '<circle cx="280" cy="110" r="20" fill="#fff" stroke="#57a2d5" stroke-width="3"/><text x="280" y="116" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="18" fill="#1b3a52">A</text>' +
      '<path d="M118 180l20-8v16zM232 40l-20-8v16z" fill="#57a2d5"/>' +
      '<text x="170" y="22" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">R</text>' +
      '<text x="88" y="116" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">ε</text></svg>',
    motion: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M40 186H300V56z" fill="#57a2d5" fill-opacity=".15" stroke="#1b3a52" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="118.9" y="82.6" width="56" height="44" fill="#57a2d5" stroke="#1b3a52" stroke-width="3" transform="rotate(-26.57 146.9 104.6)"/>' +
      '<path d="M146.9 104.6L146.9 154.6" stroke="#1b3a52" stroke-width="3"/><path d="M146.9 166.6L140.9 154.6L152.9 154.6z" fill="#1b3a52"/>' +
      '<path d="M146.9 104.6L127.5 65.7" stroke="#1b3a52" stroke-width="3"/><path d="M122.1 55L132.8 63.1L122.1 68.4z" fill="#1b3a52"/>' +
      '<path d="M146.9 104.6L195.2 80.5" stroke="#1b3a52" stroke-width="3"/><path d="M205.9 75.1L197.9 85.8L192.5 75.1z" fill="#1b3a52"/>' +
      '<text x="156.9" y="166.6" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">mg</text>' +
      '<text x="100.1" y="63" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">N</text>' +
      '<text x="211.9" y="77.1" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">F</text></svg>',
    circle: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M104 18h90" stroke="#1b3a52" stroke-width="3"/><path d="M108 17l9-9M122 17l9-9M136 17l9-9M150 17l9-9M164 17l9-9M178 17l9-9" stroke="#1b3a52" stroke-width="2"/>' +
      '<ellipse cx="149" cy="146" rx="104" ry="26.9" fill="#57a2d5" fill-opacity=".15"/>' +
      '<path d="M45 146A104 26.9 0 0 1 253 146" stroke="#57a2d5" stroke-width="2.5" stroke-dasharray="6 5"/><path d="M45 146A104 26.9 0 0 0 253 146" stroke="#57a2d5" stroke-width="2.5"/>' +
      '<path d="M149 18V146" stroke="#1b3a52" stroke-width="2" stroke-dasharray="5 5"/>' +
      '<path d="M149 18L228.7 163.3M149 146L228.7 163.3M149 50A32 32 0 0 0 164.4 46.1" stroke="#1b3a52" stroke-width="2"/><circle cx="149" cy="146" r="3.5" fill="#1b3a52"/>' +
      '<path d="M228.7 163.3L266.1 151.8" stroke="#57a2d5" stroke-width="3.5"/><path d="M277.5 148.2L267.8 157.5L264.3 146z" fill="#57a2d5"/>' +
      '<path d="M228.7 163.3L206.8 123.4" stroke="#1b3a52" stroke-width="4"/><path d="M201 112.9L212 120.5L201.5 126.3z" fill="#1b3a52"/>' +
      '<path d="M228.7 163.3L228.7 195.7" stroke="#1b3a52" stroke-width="4"/><path d="M228.7 207.7L222.7 195.7L234.7 195.7z" fill="#1b3a52"/>' +
      '<circle cx="228.7" cy="163.3" r="12" fill="#57a2d5" stroke="#1b3a52" stroke-width="3"/>' +
      '<text x="161" y="68" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="16" fill="#1b3a52">θ</text>' +
      '<text x="185" y="146" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">r</text>' +
      '<text x="210" y="116.9" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">T</text>' +
      '<text x="238.7" y="209.7" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">mg</text>' +
      '<text x="283.5" y="152.2" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">v</text></svg>',
    energy: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M22 62h82C150 62 156 186 208 186h110v20H22z" fill="#57a2d5" fill-opacity=".15"/><path d="M22 62h82C150 62 156 186 208 186h110" stroke="#1b3a52" stroke-width="3"/>' +
      '<path d="M22 186h186" stroke="#1b3a52" stroke-width="2" stroke-dasharray="5 5"/>' +
      '<path d="M36 72V177" stroke="#1b3a52" stroke-width="2.5"/><path d="M36 64l5 10H31zM36 185l5-10H31z" fill="#1b3a52"/>' +
      '<rect x="50" y="35" width="30" height="24" fill="#57a2d5" stroke="#1b3a52" stroke-width="3"/><rect x="226" y="159" width="30" height="24" fill="#57a2d5" stroke="#1b3a52" stroke-width="3"/>' +
      '<rect x="152.5" y="105.9" width="30" height="24" stroke="#1b3a52" stroke-width="2" stroke-dasharray="4 4" transform="rotate(66.1 167.5 117.9)"/>' +
      '<path d="M260 171L296 171" stroke="#57a2d5" stroke-width="3.5"/><path d="M308 171L296 177L296 165z" fill="#57a2d5"/>' +
      '<text x="46" y="130" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">h</text>' +
      '<text x="90" y="52" font-family="Rubik,Arial" font-weight="700" font-size="15" fill="#1b3a52">v<tspan dy="4" font-size="11">0</tspan><tspan dy="-4"> = 0</tspan></text>' +
      '<text x="282" y="161" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">v</text>' +
      '<text x="246" y="84" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">W = mgh = ½mv²</text></svg>',
    projectile: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M22 54H92V178H318V206H22z" fill="#57a2d5" fill-opacity=".15"/><path d="M22 54H92V178H318" stroke="#1b3a52" stroke-width="3"/>' +
      '<path d="M155.3 56.3Q218.7 83.8 282 166.5" stroke="#57a2d5" stroke-width="2.5" stroke-dasharray="6 5"/>' +
      '<path d="M46 64V169" stroke="#1b3a52" stroke-width="2.5"/><path d="M46 56l5 10H41zM46 177l5-10H41z" fill="#1b3a52"/>' +
      '<path d="M102 192H177M197 192H272" stroke="#1b3a52" stroke-width="2.5"/><path d="M93 192l10-5v10zM281 192l-10-5v10z" fill="#1b3a52"/>' +
      '<circle cx="155.3" cy="56.3" r="10" fill="#fff" stroke="#1b3a52" stroke-width="2" stroke-dasharray="4 4"/><circle cx="218.7" cy="97.6" r="10" fill="#fff" stroke="#1b3a52" stroke-width="2" stroke-dasharray="4 4"/>' +
      '<path d="M92 42.5L130 42.5" stroke="#57a2d5" stroke-width="3.5"/><path d="M142 42.5L130 48.5L130 36.5z" fill="#57a2d5"/>' +
      '<path d="M218.7 97.6L218.7 127.6" stroke="#1b3a52" stroke-width="3"/><path d="M218.7 139.6L212.7 127.6L224.7 127.6z" fill="#1b3a52"/>' +
      '<circle cx="92" cy="42.5" r="10" fill="#57a2d5" stroke="#1b3a52" stroke-width="3"/><circle cx="282" cy="166.5" r="10" fill="#57a2d5" stroke="#1b3a52" stroke-width="3"/>' +
      '<text x="56" y="122" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">h</text>' +
      '<text x="187" y="197.5" text-anchor="middle" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">x</text>' +
      '<text x="113" y="30" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">v<tspan dy="4" font-size="11">0</tspan></text>' +
      '<text x="184.7" y="139.6" font-family="Rubik,Arial" font-weight="700" font-size="17" fill="#1b3a52">mg</text></svg>',
    curve: '<svg viewBox="0 0 340 220" fill="none" aria-hidden="true" style="direction:ltr">' +
      '<path d="M40 190h270M60 20v190" stroke="#1b3a52" stroke-width="2.5"/>' +
      '<path d="M66 180c40 0 50-130 100-130s60 110 130 110" stroke="#57a2d5" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M116 50h100" stroke="#1b3a52" stroke-width="2" stroke-dasharray="6 6"/>' +
      '<circle cx="166" cy="50" r="7" fill="#1b3a52"/>' +
      '<text x="300" y="210" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">x</text>' +
      '<text x="68" y="30" font-family="Rubik,Arial" font-style="italic" font-weight="700" font-size="17" fill="#1b3a52">y</text>' +
      '<text x="178" y="40" font-family="Rubik,Arial" font-weight="700" font-size="16" fill="#1b3a52">f′(x)=0</text></svg>'
  };

  // these topics get a drawing and a description by their name, until the teacher writes or chooses his own.
  // Removed by him: art 'none', intro ' ' (a space).
  var BY_NAME = [
    { name: /מעגל(ית)? אופקי/, art: 'circle',
      intro: 'כאן ריכזתי שאלות בגרות בתנועה במעגל אופקי: תרשימי כוחות, מתיחות בחוט, חיכוך, כוח צנטריפטלי ותדירות הסיבוב, כדי שתוכלו לתרגל בצורה ממוקדת לפני המבחן.' },
    { name: /עבודה ואנרגיה/, art: 'energy',
      intro: 'כאן ריכזתי שאלות בגרות בעבודה ואנרגיה: עבודה של כוח, עבודת החיכוך, אנרגיה קינטית, אנרגיה פוטנציאלית ושימור אנרגיה, כדי שתוכלו לתרגל בצורה ממוקדת לפני המבחן.' },
    { name: /זריקה אופקית/, art: 'projectile',
      intro: 'שאלות בגרות בזריקה אופקית: תנועה בציר האופקי ובציר האנכי, זמן הנפילה, המרחק האופקי וגודל המהירות וכיוונה, לתרגול ממוקד לפני המבחן.' }
  ];
  function byName(t) { return BY_NAME.filter(function (x) { return x.name.test(t.title); })[0] || {}; }
  function artOf(t) { return t.art || byName(t).art || ''; }
  function introOf(t) { return clean(t.intro) || (t.intro ? '' : byName(t).intro || ''); }

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function pick(o, path) {
    return path.split('.').reduce(function (x, k) { return x == null ? undefined : x[k]; }, o);
  }
  function clean(s) { return String(s || '').trim(); }
  function hasContent(q) {
    return !!(clean(q.video) || clean(q.slides) || clean(q.pdf) || (q.images && q.images.length));
  }
  // a presentation and nothing else: in the lists, a click on the question opens the presentation itself
  function deckOnly(q) {
    return !!clean(q.slides) && !clean(q.video) && !clean(q.pdf) && !(q.images && q.images.length);
  }
  function topicLink(t) { return 'topic.html?t=' + encodeURIComponent(t.title); }
  // the title is part of the link, so a link that was already sent keeps opening the same question after the order changes
  function qLink(t, i, exam) {
    return 'question.html?t=' + encodeURIComponent(t.title) + '&q=' + encodeURIComponent(t.questions[i].title || '') + '&i=' + i +
      (exam ? '&e=' + encodeURIComponent(exam) : '');
  }
  // exams: a question may have an "exam" (e.g. "קיץ 2026"); questions with the same exam are shown together.
  // Every section is an exam paper of its own: a group of topics ("חשמל", "מכניקה"), or a topic without a group ("שאלון 581").
  function sectionOf(t) { return clean(t.group) || t.title; }
  function examLink(subject, section, exam) {
    return 'topic.html?s=' + encodeURIComponent(subject) + '&g=' + encodeURIComponent(section) + '&e=' + encodeURIComponent(exam);
  }
  // the home page, opened at the list the visitor came from ("לכל הנושאים", "לכל השנים")
  function homeLink(subject, view, group) {
    return 'index.html?s=' + encodeURIComponent(subject) + '&v=' + view + (group ? '&g=' + encodeURIComponent(group) : '');
  }
  function yearOf(name) { var m = String(name).match(/\d{4}/); return m ? +m[0] : 0; }
  function examsOf(topics) {   // [{name, n}] newest year first
    var m = {}, out = [];
    topics.forEach(function (t) { t.questions.forEach(function (q) {
      var e = clean(q.exam);
      if (e && (hasContent(q) || editing)) { if (!m[e]) { m[e] = { name: e, n: 0 }; out.push(m[e]); } m[e].n++; }
    }); });
    return out.sort(function (a, b) { return yearOf(b.name) - yearOf(a.name) || a.name.localeCompare(b.name, 'he'); });
  }
  function examQuestions(T, subject, section, exam) {   // [{t, q, i}] by question number (שאלה 1, 2, … 10); no section = the whole subject
    var out = [];
    T.forEach(function (t) { if (t.subject === subject && (!section || sectionOf(t) === section)) t.questions.forEach(function (q, i) {
      if (clean(q.exam) === exam && (hasContent(q) || editing)) out.push({ t: t, q: q, i: i });
    }); });
    function num(q) { var m = String(q.title).match(/שאלה\s*(\d+)/); return m ? +m[1] : 1e9; }
    return out.sort(function (a, b) { return num(a.q) - num(b.q) || String(a.q.title).localeCompare(String(b.q.title), 'he', { numeric: true }); });
  }
  function viewOf(subject) { try { return sessionStorage.getItem('bagrut-view:' + subject) || 'topics'; } catch (e) { return 'topics'; } }

  // uploaded files live in the repo under /images – read them from GitHub too
  function media(path) {
    path = clean(path);
    if (!path) return '';
    if (LOCAL_MEDIA[path]) return LOCAL_MEDIA[path];
    if (/^https?:\/\//.test(path)) return path;
    return RAW + path.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  }
  // the id of a Google Drive file, from any kind of Drive link (or a bare id)
  // an <img> that falls back to the copy on this site if GitHub can't be reached
  function img(path, alt, extra) {
    var local = clean(path).replace(/^\/+/, '');
    return '<img src="' + esc(media(path)) + '" alt="' + esc(alt || '') + '"' + (extra || '') +
      (/^https?:/.test(local) ? '' : ' onerror="this.onerror=null;this.src=\'' + esc(local) + '\'"') + '>';
  }
  function driveId(u) {
    u = clean(u);
    var m = u.match(/\/d\/([\w-]{20,})/) || u.match(/[?&]id=([\w-]{20,})/) || u.match(/^([\w-]{20,})$/);
    return m ? m[1] : '';
  }
  function videoEmbed(u) {
    u = clean(u);
    var yt = u.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
    if (yt) return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + yt[1] };
    var id = driveId(u);
    if (id) return { kind: 'iframe', src: 'https://drive.google.com/file/d/' + id + '/preview' };
    if (/\.(mp4|webm|mov)(\?|$)/i.test(u)) return { kind: 'video', src: media(u) };
    return null;
  }
  // a presentation opens in a window of its own: inside the page it was slow and jumpy.
  // On a touch screen the "embed" address is used, because only there Google always shows the arrows between the slides.
  function slidesLink(u) {
    var m = clean(u).match(/\/presentation\/d\/(e\/)?([\w-]+)/);
    if (!m) return '';
    var arrows = !m[1] || (window.matchMedia && matchMedia('(hover: none)').matches);
    return 'https://docs.google.com/presentation/d/' + (m[1] || '') + m[2] +
      (arrows ? '/embed?start=false&loop=false' : '/pub?start=false&loop=false&delayms=3000');
  }
  function deckLink(q) { return slidesLink(q.slides) || clean(q.slides); }   // a link we don't know is used as it is
  // On an Android phone, a tap on a link to Google is handed to Google's own app, and the app asks which Google account to use.
  // Chrome keeps a form in the browser ("isDirectFormSubmit" in its source), so there the same address opens as a form: a new window, and nothing to choose.
  // rel="opener" is needed: without it Chrome treats the form's new window as an ordinary link.
  function stayInBrowser(e) {
    var a = e.target.closest && e.target.closest('a[target="_blank"]');
    if (!a || !/^(docs|drive)\.google\.com$/.test(a.hostname) || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    var f = document.createElement('form');
    f.action = a.origin + a.pathname; f.target = '_blank'; f.setAttribute('rel', 'opener'); f.hidden = true;
    new URLSearchParams(a.search).forEach(function (v, k) {
      var x = document.createElement('input');
      x.type = 'hidden'; x.name = k; x.value = v; f.appendChild(x);
    });
    document.body.appendChild(f); f.submit(); f.remove();
  }
  // the second test is for a browser that was asked to show the "desktop site"
  if (/Android/i.test(navigator.userAgent) || /^Linux (arm|aarch)/i.test(navigator.platform || '')) document.addEventListener('click', stayInBrowser);
  function pdfEmbed(u) {
    u = clean(u);
    var id = driveId(u);
    if (id) return 'https://drive.google.com/file/d/' + id + '/preview';
    if (/\.pdf(\?|$)/i.test(u)) return media(u);
    return '';
  }

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  function load(path) {
    return getJSON(RAW + path).catch(function () { return getJSON(path); });
  }

  // ---------- start ----------
  function defaultLoad() {
    return Promise.all([load('content/settings.json'), load('content/topics.json')]).then(function (res) {
      return { S: res[0] || {}, T: (res[1] && res[1].topics) || [] };
    });
  }
  function render(S, T) {
    T.forEach(function (t) { t.questions = t.questions || []; });
    fillShared(S);
    if ($('subjects')) home(S, T);
    if ($('topic')) topicPage(S, T);
    if ($('question')) questionPage(S, T);
  }
  function boot(loader) {
    return loader().then(function (d) { render(d.S, d.T); return d; }).catch(function (e) {
      var main = document.querySelector('main') || document.body;
      main.insertAdjacentHTML('afterbegin', '<div class="loading">לא הצלחנו לטעון את התוכן. נסו לרענן את הדף.</div>');
      throw e;
    });
  }

  // what the editor (edit.js) uses
  window.Bagrut = {
    boot: boot, render: render, defaultLoad: defaultLoad,
    setEditing: function (v) { editing = !!v; },
    localMedia: LOCAL_MEDIA,
    h: { esc: esc, clean: clean, pick: pick, two: two, hasContent: hasContent, deckOnly: deckOnly, topicLink: topicLink, qLink: qLink,
         media: media, img: img, videoEmbed: videoEmbed, slidesLink: slidesLink, pdfEmbed: pdfEmbed, findTopic: findTopic, findQuestion: findQuestion,
         ART: ART, artOf: artOf, byName: byName, ICONS: ICONS, REPO: REPO, BRANCH: BRANCH, EDITOR_KEY: EDITOR_KEY }
  };

  // only the teacher (after logging in at /edit/) loads the editor; students never do
  var hasEditor = false;
  try { hasEditor = !!localStorage.getItem(EDITOR_KEY); } catch (e) {}
  if (hasEditor) {
    var s = document.createElement('script');
    s.src = 'edit.js?v=1';
    s.onerror = function () { boot(defaultLoad); };
    document.head.appendChild(s);
  } else {
    boot(defaultLoad);
  }

  function fillShared(S) {
    document.querySelectorAll('[data-phone]').forEach(function (el) {
      el.textContent = S.phone || '';
      el.href = 'tel:' + String(S.phone || '').replace(/[^0-9+]/g, '');
    });
    var wa = String(S.whatsapp || S.phone || '').replace(/[^0-9]/g, '');
    if (wa.charAt(0) === '0') wa = '972' + wa.slice(1);
    document.querySelectorAll('[data-whatsapp]').forEach(function (el) {
      el.hidden = !wa;
      if (wa) { el.href = 'https://wa.me/' + wa; el.target = '_blank'; el.rel = 'noopener'; }
    });
    document.querySelectorAll('[data-lessons]').forEach(function (el) {
      el.hidden = !S.lessonsPage;
      if (S.lessonsPage) el.href = S.lessonsPage;
    });
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    // lists: data-list="home.contactPoints" – every item is itself an editable text
    document.querySelectorAll('[data-list]').forEach(function (el) {
      var key = el.getAttribute('data-list');
      var v = pick(S, key);
      if (!Array.isArray(v)) return;
      var num = el.hasAttribute('data-numbered');
      el.innerHTML = v.map(function (x, i) {
        return '<li>' + (num ? '<b>' + (i + 1) + '</b>' : '') + '<span data-text="' + key + '.' + i + '"></span></li>';
      }).join('');
      el.hidden = !v.length;
    });
    // texts: data-text="home.stepsTitle" etc. An empty value hides the element.
    document.querySelectorAll('[data-text]').forEach(function (el) {
      var v = pick(S, el.getAttribute('data-text'));
      if (v === undefined || v === null) return;
      if (typeof v === 'object') v = v.text || '';
      el.textContent = v;
      el.hidden = !clean(v);
    });
  }

  // ---------- home ----------
  function home(S, T) {
    var H = S.home || {};
    if (Array.isArray(H.steps)) {
      $('steps').innerHTML = H.steps.map(function (s, i) {
        if (!s || (!editing && !clean(s.title))) return '';
        return '<div class="step"><b>שלב ' + (i + 1) + '</b><h3 data-text="home.steps.' + i + '.title">' + esc(s.title) + '</h3>' +
          '<p data-text="home.steps.' + i + '.text"' + (clean(s.text) ? '' : ' hidden') + '>' + esc(s.text) + '</p></div>';
      }).join('');
    }

    // subjects from the settings, plus any subject a topic uses that isn't listed there
    var subjects = (S.subjects || []).map(function (s, i) { return { s: s, i: i }; });
    T.forEach(function (t) {
      if (t.subject && !subjects.some(function (x) { return x.s.name === t.subject; })) subjects.push({ s: { name: t.subject }, i: -1 });
    });
    $('hero-ticks').innerHTML = subjects.map(function (x) {
      return '<li>' + esc(x.s.name) + (x.s.level ? ' ' + esc(x.s.level) : '') + '</li>';
    }).join('') + (clean(H.extraTick) || editing ? '<li><span data-text="home.extraTick">' + esc(H.extraTick || '') + '</span></li>' : '');

    $('subjects').innerHTML = subjects.map(function (x) {
      var s = x.s, i = x.i;
      var list = T.filter(function (t) { return t.subject === s.name; });
      if (!list.length && !editing) return '';
      return '<div class="subj" data-subject="' + esc(s.name) + '" data-index="' + i + '"><div class="subj-head"><div>' +
        '<h3' + (i > -1 ? ' data-text="subjects.' + i + '.name"' : '') + '>' + esc(s.name) + '</h3>' +
        (s.level || (editing && i > -1) ? '<span class="chip"' + (i > -1 ? ' data-text="subjects.' + i + '.level"' : '') + '>' + esc(s.level || '') + '</span>' : '') + '</div>' +
        (ICONS[s.icon] ? '<div class="icon-tile">' + ICONS[s.icon] + '</div>' : '') + '</div>' +
        tabs(s.name, list) +
        '<div class="pane" data-pane="topics"' + (paneHidden(s.name, list, 'topics') ? ' hidden' : '') + '>' +
        '<div class="rows">' + groupTopics(list).map(function (it) {
          if (!it.group) return topicRow(it.topics[0]);
          // a group ("חשמל"): one row that opens to show its topics
          var n = 0;
          it.topics.forEach(function (t) { n += t.questions.filter(hasContent).length; });
          return openRow(s.name, it.group, it.topics.length + (it.topics.length === 1 ? ' נושא' : ' נושאים') +
            (n ? ' · ' + n + (n === 1 ? ' שאלה' : ' שאלות') : ''), it.topics.map(topicRow).join(''));
        }).join('') + '</div></div>' + examPane(s.name, list) + '</div>';
    }).join('');
    arrive();
  }
  // arriving from another page: at the list the visitor came from (see homeLink), or at "נושאים" (#subjects-sec).
  // The texts and the lists are drawn only now, after the browser has already scrolled, so it has to go there again.
  var arrived = false;
  function arrive() {
    if (arrived) return;
    arrived = true;
    var p = new URLSearchParams(location.search), to = p.get('s') ? openList(p) : $(location.hash.slice(1));
    if (!to) return;
    history.replaceState(null, '', location.pathname);   // a refresh doesn't jump back here
    function go() { to.scrollIntoView({ behavior: 'instant', block: 'start' }); }
    setTimeout(go, 0);     // after the editor has added its buttons
    setTimeout(go, 120);   // once more, in case the browser was still in the middle of its own smooth scrolling
  }
  function openList(p) {
    function find(root, sel, attr, name) {
      return Array.prototype.filter.call(root.querySelectorAll(sel), function (x) { return x.getAttribute(attr) === name; })[0];
    }
    var card = find($('subjects'), '.subj', 'data-subject', p.get('s'));
    if (!card) return null;
    var pane = find(card, '.pane', 'data-pane', p.get('v')) || card.querySelector('.pane');
    showView(card, pane.getAttribute('data-pane'));
    var g = find(pane, '.group', 'data-group', p.get('g'));
    if (g) openGroup(g, true);
    return card;
  }
  // a row that opens on click to show the rows inside it (always open while editing)
  function openRow(subject, name, count, inner) {
    return '<div class="group' + (editing ? ' open' : '') + '" data-group="' + esc(name) + '" data-subject="' + esc(subject) + '">' +
      '<div class="row group-row" role="button" tabindex="0" aria-expanded="' + editing + '">' +
        '<span class="l"><span class="g-name">' + esc(name) + '</span></span>' +
        '<span class="count">' + count + '<span class="chev" aria-hidden="true"></span></span></div>' +
      '<div class="sub-rows">' + inner + '</div></div>';
  }

  // "לפי נושאים" / "לפי מבחנים" – shown when the subject has exams (and always while editing)
  function hasTabs(list) { return editing || examsOf(list).length > 0; }
  function paneHidden(subject, list, pane) { return hasTabs(list) && viewOf(subject) !== pane; }
  function tabs(subject, list) {
    if (!hasTabs(list)) return '';
    var v = viewOf(subject);
    return '<div class="view-tabs" role="group" aria-label="איך להציג את השאלות">' +
      '<button type="button" data-view="topics" aria-pressed="' + (v !== 'exams') + '">לפי נושאים</button>' +
      '<button type="button" data-view="exams" aria-pressed="' + (v === 'exams') + '">לפי מבחנים</button></div>';
  }
  function examPane(subject, list) {
    if (!hasTabs(list)) return '';
    var rows = groupTopics(list).map(function (it) {
      var section = sectionOf(it.topics[0]), ex = examsOf(it.topics);
      return ex.length ? openRow(subject, section, ex.length + (ex.length === 1 ? ' מבחן' : ' מבחנים'), ex.map(function (x) {
        return '<a class="row" href="' + examLink(subject, section, x.name) + '"><span class="l">' + esc(x.name) + '</span>' +
          '<span class="count">' + x.n + (x.n === 1 ? ' שאלה' : ' שאלות') + '</span></a>';
      }).join('')) : '';
    }).join('');
    return '<div class="pane" data-pane="exams"' + (paneHidden(subject, list, 'exams') ? ' hidden' : '') + '><div class="rows">' +
      (rows || '<p class="pane-empty">עוד לא סומנו מבחנים. בעמוד של כל שאלה כותבים בשדה "מבחן" את המועד, למשל: קיץ 2026, וכל השאלות של אותו מבחן יופיעו כאן יחד.</p>') +
      '</div></div>';
  }
  function switchView(e) {
    var b = e.target.closest && e.target.closest('.view-tabs button[data-view]');
    if (b) showView(b.closest('.subj'), b.getAttribute('data-view'));
  }
  function showView(card, v) {
    card.querySelectorAll('.view-tabs button').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-view') === v); });
    card.querySelectorAll('.pane').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== v; });
    try { sessionStorage.setItem('bagrut-view:' + card.getAttribute('data-subject'), v); } catch (x) {}
  }
  document.addEventListener('click', switchView);

  function topicRow(t) {
    var n = t.questions.filter(hasContent).length;
    return '<a class="row" href="' + topicLink(t) + '"><span class="l">' + esc(t.title) + '</span>' +
      '<span class="count">' + (n ? n + (n === 1 ? ' שאלה' : ' שאלות') : 'בקרוב') + '</span></a>';
  }
  // topics in their order; topics with the same "group" sit together where the first of them is
  function groupTopics(list) {
    var out = [], seen = {};
    list.forEach(function (t) {
      var g = clean(t.group);
      if (!g) { out.push({ topics: [t] }); return; }
      if (!seen[g]) { seen[g] = { group: g, topics: [] }; out.push(seen[g]); }
      seen[g].topics.push(t);
    });
    return out;
  }
  function toggleGroup(e) {
    var row = e.target.closest && e.target.closest('.group-row');
    if (!row || editing) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    openGroup(row.parentNode, !row.parentNode.classList.contains('open'));
  }
  function openGroup(g, open) {
    g.classList.toggle('open', open);
    g.querySelector('.group-row').setAttribute('aria-expanded', open);
  }
  document.addEventListener('click', toggleGroup);
  document.addEventListener('keydown', toggleGroup);

  function findTopic(T) {
    var name = new URLSearchParams(location.search).get('t');
    for (var i = 0; i < T.length; i++) if (T[i].title === name) return T[i];
    return null;
  }

  // by its title; by its place only when the link has no title, or the title was changed since
  function findQuestion(t) {
    var p = new URLSearchParams(location.search), i = parseInt(p.get('i') || '0', 10), name = p.get('q'), qs = t ? t.questions : [];
    if (name && !(qs[i] && qs[i].title === name)) {
      for (var k = 0; k < qs.length; k++) if (qs[k].title === name) return k;
    }
    return i;
  }

  // ---------- topic page ----------
  function topicPage(S, T) {
    var t = findTopic(T);
    var art = $('t-art'), nums = $('nums'), empty = $('nums-empty');
    if (!empty) {
      nums.insertAdjacentHTML('afterend', '<div class="empty-list" id="nums-empty" hidden>השאלות בנושא הזה יעלו בקרוב.</div>');
      empty = $('nums-empty');
    }
    var qp = new URLSearchParams(location.search);
    if (qp.get('e') && qp.get('s')) { examPage(S, T, qp.get('s'), qp.get('g'), qp.get('e'), art, nums, empty); return; }
    if (!t) {
      $('t-title').textContent = 'העמוד לא נמצא';
      $('t-intro').innerHTML = '<a href="index.html">חזרה לדף הבית</a>';
      art.hidden = true;
      $('list-title').hidden = true;
      nums.hidden = true;
      return;
    }
    document.title = t.title + ': שאלות בגרות ב' + (t.subject || '') + ' ' + (t.level || '') + ' | ' + (S.teacherName || '');
    $('crumb').textContent = [t.subject, clean(t.group), t.title].filter(Boolean).join(' · ');
    $('t-title').textContent = t.title;
    $('t-intro').textContent = introOf(t);
    $('t-intro').hidden = !introOf(t) && !editing;
    art.classList.remove('photo');
    art.hidden = false;
    if (clean(t.image)) {
      art.classList.add('photo');
      art.innerHTML = img(t.image, '');
    } else if (ART[artOf(t)]) {
      art.innerHTML = ART[artOf(t)];
    } else {
      art.innerHTML = '';
      art.hidden = !editing;
    }
    $('list-title').textContent = 'שאלות בגרות ב' + t.title;
    backButton('לכל הנושאים', homeLink(t.subject, 'topics', clean(t.group)));
    nums.hidden = !t.questions.length;
    empty.hidden = !!t.questions.length;
    $('list-note').hidden = editing || !t.questions.some(deckOnly);
    nums.innerHTML = t.questions.map(function (q, i) { return questionRow(t, i, i); }).join('');
  }

  // A question in a list. Under its title: the teacher's tip ("שאלה בנושא שדה חשמלי"), because most questions skip the question page.
  // While editing, a click always leads to the question page, where the question is edited.
  function questionRow(t, i, k, exam, topicName) {
    var q = t.questions[i], ok = hasContent(q), deck = !editing && deckOnly(q);
    var inner = '<span class="n">' + two(k + 1) + '</span><span class="t">' + esc(q.title) +
      (topicName ? ' <small class="topic-of">· ' + esc(topicName) + '</small>' : '') +
      (ok && clean(q.tip) ? '<small class="about">' + esc(clean(q.tip)) + '</small>' : '') + '</span>' +
      '<span class="go">' + (!ok ? 'בקרוב' : deck ? 'למצגת ←' : 'לשאלה ←') + '</span>';
    if (!ok) return '<div class="num-row soon">' + inner + '</div>';
    return '<a class="num-row" href="' + (deck ? esc(deckLink(q)) + '" target="_blank" rel="noopener' : qLink(t, i, exam)) + '">' + inner + '</a>';
  }

  function backButton(label, href) {
    var b = $('back-all');
    b.textContent = '→ ' + label; b.href = href; b.hidden = false;
  }

  // ---------- exam page: topic.html?s=פיזיקה&g=חשמל&e=קיץ 2026 ----------
  function examPage(S, T, subject, section, exam, art, nums, empty) {
    var items = examQuestions(T, subject, section, exam), name = section ? section + ' ' + exam : exam;
    art.hidden = true; art.innerHTML = '';
    if (!items.length) {
      $('t-title').textContent = 'העמוד לא נמצא';
      $('t-intro').innerHTML = '<a href="index.html">חזרה לדף הבית</a>';
      $('list-title').hidden = true;
      nums.hidden = true;
      return;
    }
    document.title = 'בגרות ב' + subject + ', ' + name + ' | ' + (S.teacherName || '');
    $('crumb').textContent = [subject, section, 'לפי מבחנים'].filter(Boolean).join(' · ');
    $('t-title').textContent = name;
    $('t-intro').textContent = 'השאלות מהבגרות ב' + subject + ', ' + name + '.';
    $('t-intro').hidden = false;
    $('list-title').textContent = 'השאלות במבחן';
    backButton('לכל השנים', homeLink(subject, 'exams', section));
    nums.hidden = false; empty.hidden = true;
    $('list-note').hidden = editing || !items.some(function (x) { return deckOnly(x.q); });
    nums.innerHTML = items.map(function (x, k) { return questionRow(x.t, x.i, k, exam, x.t.title === section ? '' : x.t.title); }).join('');
  }

  // ---------- question page ----------
  function questionPage(S, T) {
    var t = findTopic(T);
    var idx = findQuestion(t);
    var q = t && t.questions[idx];
    if (!q) {
      $('q-title').textContent = 'השאלה לא נמצאה';
      $('q-body').innerHTML = '<p><a href="index.html">חזרה לדף הבית</a></p>';
      return;
    }
    document.title = q.title + ' – ' + t.title + ' | ' + (S.teacherName || '');
    // opened from an exam page? then "back", previous and next follow that exam
    var exam = new URLSearchParams(location.search).get('e');
    if (exam && clean(q.exam) !== exam) exam = null;
    var section = sectionOf(t), all = exam ? examLink(t.subject, section, exam) : topicLink(t);
    var back = $('crumb-topic');
    back.textContent = exam ? section + ' ' + exam : t.title; back.href = all;
    $('q-eyebrow').textContent = (exam ? [t.subject, section + ' ' + exam, t.title === section ? '' : t.title]
                                       : [t.subject, t.title, 'שאלה ' + two(idx + 1)]).filter(Boolean).join(' · ');
    $('q-title').textContent = q.title;

    var html = '';
    var imgs = (q.images || []).map(function (x) { return typeof x === 'string' ? x : (x && x.image); }).filter(Boolean);
    if (imgs.length) {
      html += '<div class="panel"><span class="label">השאלה</span><div class="q-images">' +
        imgs.map(function (src, k) { return img(src, q.title + ' – עמוד ' + (k + 1), ' loading="lazy"'); }).join('') +
        '</div></div>';
    }
    var sl = deckLink(q);
    if (sl) {
      html += '<a class="deck" href="' + esc(sl) + '" target="_blank" rel="noopener">' + DECK +
        '<span class="deck-text"><b>המצגת של השאלה</b><span>נפתחת במסך מלא, בחלון חדש. כשמסיימים סוגרים אותו וחוזרים לכאן.</span>' +
        '<span class="deck-turn">בטלפון כדאי לסובב את המסך לרוחב.</span></span>' +
        '<span class="btn btn-line">לפתיחת המצגת ←</span></a>';
    }
    var v = videoEmbed(q.video);
    if (v) {
      html += '<div class="panel"><span class="label">הפתרון בווידאו</span><div class="frame v">' +
        (v.kind === 'video'
          ? '<video src="' + esc(v.src) + '" controls preload="metadata" style="position:absolute;inset:0;width:100%;height:100%"></video>'
          : '<iframe src="' + esc(v.src) + '" title="סרטון: ' + esc(q.title) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>') +
        '</div></div>';
    } else if (clean(q.video)) {
      html += '<div class="panel"><a class="btn btn-line" href="' + esc(clean(q.video)) + '" target="_blank" rel="noopener">לצפייה בסרטון ←</a></div>';
    }
    var pdf = pdfEmbed(q.pdf);
    if (pdf) {
      html += '<div class="panel"><span class="label">דף השאלה</span><div class="frame p">' +
        '<iframe src="' + esc(pdf) + '" title="דף השאלה: ' + esc(q.title) + '" loading="lazy"></iframe></div></div>';
    }
    if (clean(q.tip)) html += '<div class="tip"><b>טיפ מהמורה</b>' + esc(q.tip) + '</div>';
    $('q-body').innerHTML = html || '<p>התוכן של השאלה הזו יעלה בקרוב.</p>';

    // previous and next (in the exam, or in the topic), with "all the questions" between them
    var list = (exam ? examQuestions(T, t.subject, section, exam) : t.questions.map(function (x, i) { return { t: t, q: x, i: i }; }));
    var pos = -1;
    list.forEach(function (x, k) { if (x.t === t && x.i === idx) pos = k; });
    function step(d) {   // the nearest question that has content
      for (var k = pos + d; k >= 0 && k < list.length; k += d) if (hasContent(list[k].q)) return qLink(list[k].t, list[k].i, exam);
      return '';
    }
    var prev = step(-1), next = step(1);
    $('q-nav').innerHTML =
      (prev ? '<a class="btn btn-line" href="' + prev + '"><span>→ <span class="wide">לשאלה </span>הקודמת</span></a>' : '<span></span>') +
      '<a class="btn btn-line" href="' + all + '">לכל השאלות</a>' +
      (next ? '<a class="btn btn-blue" href="' + next + '"><span><span class="wide">לשאלה </span>הבאה ←</span></a>' : '<span></span>');
  }
})();
