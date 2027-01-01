/* ------------------------------------------------------------------
   מצב עריכה: המורה עורך את האתר ישירות על הדפים עצמם.
   נטען רק אחרי כניסה ב־/edit/ (תלמידים אף פעם לא טוענים את הקובץ הזה).
   השינויים נשמרים בטיוטה בדפדפן, ו"שמירה ופרסום" שולח אותם לגיטהאב
   בקומיט אחד. האתר קורא את התוכן מגיטהאב, כך שאין צורך לבנות מחדש בנטליפיי.
   ------------------------------------------------------------------ */
(function () {
  var B = window.Bagrut, h = B.h;
  var API = 'https://api.github.com/repos/' + h.REPO;
  var DRAFT_KEY = 'bagrut-draft';
  var FILES = { settings: 'content/settings.json', topics: 'content/topics.json' };
  var ARTS = [['none', 'בלי ציור'], ['charges', 'מטענים ושדה חשמלי'], ['circuit', 'מעגל חשמלי'], ['motion', 'כוחות ותנועה'],
    ['circle', 'תנועה במעגל אופקי'], ['energy', 'עבודה ואנרגיה'], ['projectile', 'זריקה אופקית'], ['curve', 'גרף פונקציה']];
  var PH = {   // what an empty text shows while editing
    teacherName: 'שם המורה', teacherRole: 'תיאור קצר (למשל: מורה פרטי למתמטיקה ופיזיקה)', brandTagline: 'שורה מתחת לשם',
    'home.heroEyebrow': 'שורה קטנה מעל הכותרת', 'home.heroTitle': 'כותרת', 'home.heroHighlight': 'מילים מודגשות',
    'home.heroTitleEnd': 'סוף הכותרת', 'home.heroText': 'טקסט מתחת לכותרת', 'home.stepsEyebrow': 'שורה קטנה',
    'home.stepsTitle': 'כותרת', 'home.subjectsTitle': 'כותרת', 'home.contactTitle': 'כותרת',
    'home.contactText': 'טקסט', 'pages.topicCall': 'משפט הנחיה לתלמידים', 'pages.questionLead': 'משפט הנחיה לתלמידים',
    'pages.howTitle': 'כותרת', 'pages.talkTitle': 'כותרת', 't.title': 'שם הנושא', 't.intro': 'טקסט פתיחה לנושא (לא חובה)',
    'q.title': 'כותרת השאלה'
  };

  var auth = null;
  try { auth = JSON.parse(localStorage.getItem(h.EDITOR_KEY) || 'null'); } catch (e) {}
  var S, T, orig = {}, base = {}, dirty = false, preview = false, busy = false;
  var page = document.getElementById('subjects') ? 'home' : document.getElementById('topic') ? 'topic' : document.getElementById('question') ? 'question' : '';

  // ---------- GitHub ----------
  // two ways in: the teacher's password (through the site's small server function, /api/editor),
  // or a GitHub login (the site owner). Both end up with the same GitHub requests.
  function gh(path, opts) {
    opts = opts || {};
    var raw = opts.accept === 'raw';
    var req = auth.session
      ? fetch('/api/editor', { method: 'POST', cache: 'no-store',
          headers: { Authorization: 'Bearer ' + auth.session, 'Content-Type': 'application/json' },
          body: JSON.stringify({ method: opts.method || 'GET', path: path, data: opts.body, raw: raw }) })
      : fetch(API + path, { method: opts.method || 'GET', cache: 'no-store',
          headers: Object.assign({ Authorization: 'token ' + auth.token, Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json' },
            opts.body ? { 'Content-Type': 'application/json' } : {}),
          body: opts.body ? JSON.stringify(opts.body) : undefined });
    return req.then(function (r) {
      if (r.status === 401) { loggedOut(); throw new Error('401'); }
      if (!r.ok) return r.text().then(function (t) { var e = new Error(r.status + ' ' + t); e.status = r.status; throw e; });
      return raw ? r.text() : r.json();
    });
  }
  function listShas(ref) {
    return gh('/contents/content?ref=' + ref).then(function (list) {
      var m = {}; list.forEach(function (f) { m[f.path] = f.sha; }); return m;
    });
  }
  function loadFresh() {
    return listShas(h.BRANCH).then(function (shas) {
      base = shas;
      return Promise.all([
        gh('/contents/' + FILES.settings + '?ref=' + h.BRANCH, { accept: 'raw' }),
        gh('/contents/' + FILES.topics + '?ref=' + h.BRANCH, { accept: 'raw' })
      ]);
    }).then(function (txt) {
      orig.settings = txt[0]; orig.topics = txt[1];
      return { S: JSON.parse(txt[0]), T: JSON.parse(txt[1]).topics || [] };
    });
  }
  function fileText(which) {
    return JSON.stringify(which === 'settings' ? S : { topics: T }, null, 2) + '\n';
  }

  // ---------- draft (so changes survive moving between pages) ----------
  function saveDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ S: S, T: T, orig: orig, base: base, media: B.localMedia })); }
    catch (e) { try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ S: S, T: T, orig: orig, base: base })); } catch (e2) {} }
  }
  function changed() { dirty = true; saveDraft(); status(); }

  // ---------- start ----------
  // edit mode opens only after the server confirms this browser's saved login.
  // A login that is no longer valid (e.g. the password was changed) is erased and the normal site is shown.
  function studentSite() { B.setEditing(false); B.boot(B.defaultLoad); }
  if (!auth || !(auth.token || auth.session)) { localStorage.removeItem(h.EDITOR_KEY); studentSite(); return; }
  function verify() {
    var req = auth.session
      ? fetch('/api/editor', { method: 'POST', cache: 'no-store',
          headers: { Authorization: 'Bearer ' + auth.session, 'Content-Type': 'application/json' },
          body: JSON.stringify({ method: 'GET', path: '/contents/content?ref=' + h.BRANCH }) })
          .then(function (r) { return r.ok; })
      : fetch('https://api.github.com/repos/' + h.REPO, { cache: 'no-store', headers: { Authorization: 'token ' + auth.token } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (repo) { return !!(repo && repo.permissions && repo.permissions.push); });
    return req.catch(function () { return null; });   // null = could not check (no internet)
  }
  verify().then(function (ok) {
    if (ok === false) { localStorage.removeItem(h.EDITOR_KEY); localStorage.removeItem(DRAFT_KEY); }
    if (!ok) { studentSite(); return; }
    start();
  });

  function start() {
  B.setEditing(true);
  addCss();
  toolbar();
  var draft = null;
  try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) {}
  var loader = draft && draft.S ? function () {
    S = draft.S; T = draft.T; orig = draft.orig || {}; base = draft.base || {}; dirty = true;
    if (draft.media) Object.keys(draft.media).forEach(function (k) { B.localMedia[k] = draft.media[k]; });
    return Promise.resolve({ S: S, T: T });
  } : function () {
    return loadFresh().then(function (d) { S = d.S; T = d.T; return d; });
  };
  B.boot(function () {
    return loader().catch(function (e) {
      if (String(e.message) === '401') throw e;
      toast('לא הצלחנו לטעון מגיטהאב, מוצג התוכן של האתר', true);
      return B.defaultLoad().then(function (d) { S = d.S; T = d.T; return d; });
    });
  }).then(function () { setupPage(); decorate(); status(); }).catch(function () {});
  }

  function rerender() { B.render(S, T); decorate(); }

  // ---------- toolbar ----------
  function toolbar() {
    var bar = document.createElement('div');
    bar.className = 'ed-bar';
    bar.innerHTML =
      '<div class="ed-bar-in">' +
        '<div class="ed-bar-txt"><b>✏️ מצב עריכה</b><span id="ed-status">לחצו על כל טקסט באתר כדי לשנות אותו</span></div>' +
        '<div class="ed-bar-btns">' +
          '<button type="button" class="ed-b ed-b-line" id="ed-preview">👁 תצוגת תלמיד</button>' +
          '<button type="button" class="ed-b ed-b-line" id="ed-details">☎ טלפון</button>' +
          '<button type="button" class="ed-b ed-b-line" id="ed-discard" hidden>ביטול השינויים</button>' +
          '<button type="button" class="ed-b ed-b-green" id="ed-save" disabled>שמירה ופרסום</button>' +
          '<button type="button" class="ed-b ed-b-ghost" id="ed-exit">יציאה</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bar);
    document.body.classList.add('ed-has-bar');
    $('ed-save').onclick = publish;
    $('ed-preview').onclick = function () {
      preview = !preview;
      this.textContent = preview ? '✏️ חזרה לעריכה' : '👁 תצוגת תלמיד';
      B.setEditing(!preview);
      rerender();
    };
    $('ed-details').onclick = detailsDialog;
    $('ed-discard').onclick = function () {
      if (!confirm('למחוק את כל השינויים שעוד לא פורסמו?')) return;
      localStorage.removeItem(DRAFT_KEY); location.reload();
    };
    $('ed-exit').onclick = function () {
      if (dirty && !confirm('יש שינויים שעוד לא פורסמו. לצאת בכל זאת? השינויים יימחקו.')) return;
      localStorage.removeItem(DRAFT_KEY); localStorage.removeItem(h.EDITOR_KEY); location.reload();
    };
  }
  function status(msg) {
    var st = $('ed-status'); if (!st) return;
    st.textContent = msg || (dirty ? 'יש שינויים שעוד לא פורסמו' : 'לחצו על כל טקסט באתר כדי לשנות אותו');
    st.className = dirty && !msg ? 'ed-warn' : '';
    $('ed-save').disabled = !dirty || busy;
    $('ed-discard').hidden = !dirty || busy;
  }
  function toast(msg, bad) {
    var d = document.createElement('div');
    d.className = 'ed-toast' + (bad ? ' bad' : '');
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, bad ? 7000 : 4500);
  }
  function loggedOut() {
    localStorage.removeItem(h.EDITOR_KEY);
    toast('צריך להיכנס שוב (השינויים שלכם שמורים).', true);
    setTimeout(function () { location.href = 'edit/'; }, 2500);
  }

  // ---------- publish (one commit with every changed file) ----------
  function publish() {
    if (busy) return;
    var files = ['settings', 'topics'].filter(function (k) { return fileText(k) !== orig[k]; });
    if (!files.length) { dirty = false; localStorage.removeItem(DRAFT_KEY); status(); toast('אין שינויים לפרסם'); return; }
    busy = true; status('שומר ומפרסם…');
    var head, treeSha;
    gh('/git/ref/heads/' + h.BRANCH).then(function (ref) {
      head = ref.object.sha;
      return gh('/git/commits/' + head);
    }).then(function (c) {
      treeSha = c.tree.sha;
      return listShas(head);
    }).then(function (now) {
      var clash = files.some(function (k) { return base[FILES[k]] && now[FILES[k]] !== base[FILES[k]]; });
      if (clash && !confirm('מישהו שינה את התוכן ממקום אחר מאז שהתחלתם לערוך (למשל ממסך הניהול). לשמור את הגרסה שלכם במקומו?')) {
        throw new Error('cancel');
      }
      return gh('/git/trees', { method: 'POST', body: { base_tree: treeSha, tree: files.map(function (k) {
        return { path: FILES[k], mode: '100644', type: 'blob', content: fileText(k) };
      }) } });
    }).then(function (tree) {
      return gh('/git/commits', { method: 'POST', body: { message: 'עדכון תוכן מהאתר', tree: tree.sha, parents: [head] } });
    }).then(function (commit) {
      return gh('/git/refs/heads/' + h.BRANCH, { method: 'PATCH', body: { sha: commit.sha } }).then(function () { return listShas(commit.sha); });
    }).then(function (shas) {
      base = shas;
      files.forEach(function (k) { orig[k] = fileText(k); });
      dirty = false; busy = false;
      localStorage.removeItem(DRAFT_KEY);
      status('✓ פורסם! התלמידים יראו את השינוי תוך כ־5 דקות');
      toast('✓ פורסם! התלמידים יראו את השינוי תוך כ־5 דקות');
    }).catch(function (e) {
      busy = false; status();
      if (e.message === 'cancel' || e.message === '401') return;
      if (e.status === 422) { toast('מישהו שמר בדיוק באותו רגע. נסו ללחוץ שוב על "שמירה ופרסום".', true); return; }
      if (e.status === 403 || e.status === 404) { toast('לחשבון הזה אין הרשאה לשמור באתר. צריך לבקש מבעל האתר להוסיף אתכם.', true); return; }
      if (e.status === 502 || e.status === 500) { toast('יש בעיה בהגדרות השרת של האתר. צריך לפנות לבעל האתר.', true); return; }
      toast('השמירה לא הצליחה (' + (e.status || 'אין חיבור') + '). השינויים שלכם שמורים, נסו שוב.', true);
    });
  }

  // ---------- images ----------
  function pickImages(multiple, done) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = !!multiple;
    inp.onchange = function () {
      var list = Array.prototype.slice.call(inp.files);
      if (!list.length) return;
      busy = true; status('מעלה ' + (list.length > 1 ? list.length + ' תמונות' : 'תמונה') + '…');
      var out = [];
      list.reduce(function (p, f) { return p.then(function () { return upload(f).then(function (path) { out.push(path); }); }); }, Promise.resolve())
        .then(function () { busy = false; done(out); changed(); toast('✓ התמונה עלתה. לא לשכוח ללחוץ "שמירה ופרסום"'); })
        .catch(function (e) { busy = false; status(); if (out.length) { done(out); changed(); } if (e.message === 'format') toast('את סוג הקובץ הזה אי אפשר להציג באתר. שמרו את התמונה כ־JPG או PNG (או צלמו מסך) ונסו שוב.', true);
          else if (e.message !== '401') toast('העלאת התמונה לא הצליחה. נסו שוב.', true); });
    };
    inp.click();
  }
  function shrink(file) {   // big phone photos → max 1800px, so the site stays fast
    return new Promise(function (res) {
      var r = new FileReader();
      r.onload = function () {
        var url = r.result;
        var ext = ((file.name.match(/\.(\w+)$/) || [, ''])[1] || '').toLowerCase();
        var webOk = /^(png|jpe?g|gif|webp|svg)$/.test(ext) && /^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(file.type);
        if (webOk && (file.size < 900 * 1024 || /^(gif|svg)$/.test(ext))) return res({ data: url, ext: ext });
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, 1800 / Math.max(im.width, im.height));
          var c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
          x.drawImage(im, 0, 0, c.width, c.height);
          res({ data: c.toDataURL('image/jpeg', 0.86), ext: 'jpg' });
        };
        im.onerror = function () { res({ error: 'format' }); };   // e.g. an iPhone HEIC photo the browser can't open
        im.src = url;
      };
      r.readAsDataURL(file);
    });
  }
  function upload(file) {
    return shrink(file).then(function (o) {
      if (o.error) { var e = new Error('format'); throw e; }
      var stem = (file.name.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image').slice(0, 40);
      var name = 'images/' + Date.now() + '-' + stem + '.' + o.ext;
      return gh('/contents/' + name, { method: 'PUT', body: { message: 'העלאת תמונה ' + name, content: o.data.split(',')[1], branch: h.BRANCH } })
        .then(function () { B.localMedia['/' + name] = o.data; return '/' + name; });
    });
  }

  // ---------- making texts editable ----------
  function setPath(obj, path, val) {
    var ks = path.split('.'), o = obj;
    for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = val;
  }
  var CUR = null;   // the topic/question of this page, kept even while its title is being changed
  function ctx() {
    if (!CUR) {
      var t = h.findTopic(T);
      var i = h.findQuestion(t);
      CUR = { t: t, q: t && t.questions[i], i: i };
    }
    return CUR;
  }
  function resolve(path) {   // "t.title" → current topic, "q.title" → current question, others → settings
    var c = ctx();
    if (/^t\./.test(path)) return { obj: c.t, key: path.slice(2) };
    if (/^q\./.test(path)) return { obj: c.q, key: path.slice(2) };
    return { obj: S, key: path };
  }
  function editable(el, path, multi) {
    if (!el) return;
    el.hidden = false;
    if (el.getAttribute('data-ed') === path) return;
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('data-ed', path);
    el.setAttribute('data-ph', PH[path] || PH[path.replace(/\.\d+.*/, '')] || 'כתבו כאן');
    el.setAttribute('spellcheck', 'false');
    if (!multi) el.classList.add('ed-line');
  }
  function onInput(e) {
    var el = e.target.closest && e.target.closest('[data-ed]');
    if (!el || preview) return;
    var path = el.getAttribute('data-ed');
    var val = el.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    if (!val) el.innerHTML = '';   // so the placeholder shows
    if (path === 'group') {
      var gEl = el.closest('.group'), subj = gEl.getAttribute('data-subject'), oldG = el.getAttribute('data-old');
      if (!val) return;   // a group needs a name; the old one stays until something is typed
      T.forEach(function (t) { if (t.subject === subj && h.clean(t.group) === oldG) t.group = val; });
      el.setAttribute('data-old', val); gEl.setAttribute('data-group', val);
      var ab = gEl.querySelector('.ed-add'); if (ab) ab.textContent = '+ נושא חדש ב' + val;
      changed();
      return;
    }
    var r = resolve(path);
    if (!r.obj) return;
    var old = h.pick(r.obj, r.key);
    if (typeof old === 'object' && old) old = old.text;
    if (path === 't.title') {   // a drawing and a description that came by the old name stay when the name changes
      var d = h.byName(r.obj);
      if (d.art && !r.obj.art) r.obj.art = d.art;
      if (d.intro && !r.obj.intro) r.obj.intro = d.intro;
    }
    if (path === 't.intro' && !val && h.byName(r.obj).intro) val = ' ';   // he erased the description: it doesn't come back by the name
    setPath(r.obj, r.key, val);
    // the same text appears in other places too (e.g. the teacher's name)
    document.querySelectorAll('[data-ed="' + path + '"]').forEach(function (o) { if (o !== el) o.textContent = val; });
    if (/^subjects\.\d+\.name$/.test(path)) T.forEach(function (t) { if (t.subject === old) t.subject = val; });
    if (path === 't.title') {
      var t = r.obj;
      history.replaceState(null, '', h.topicLink(t));
      var cr = $('crumb'); if (cr) cr.textContent = [t.subject, h.clean(t.group), t.title].filter(Boolean).join(' · ');
      var lt = $('list-title'); if (lt) lt.textContent = 'שאלות בגרות ב' + t.title;
    }
    if (path === 'q.title') history.replaceState(null, '', h.qLink(ctx().t, ctx().i, new URLSearchParams(location.search).get('e')));
    changed();
  }
  document.addEventListener('input', onInput, true);
  document.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('.ed-line[data-ed]');
    if (el && e.key === 'Enter') { e.preventDefault(); el.blur(); }
  }, true);
  document.addEventListener('paste', function (e) {
    var el = e.target.closest && e.target.closest('[data-ed]');
    if (!el) return;
    e.preventDefault();
    var txt = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, el.classList.contains('ed-line') ? txt.replace(/\s*\n\s*/g, ' ') : txt);
  }, true);
  document.addEventListener('click', function (e) {   // clicking a text inside a link edits it instead of leaving the page
    if (preview || !e.target.closest) return;
    var el = e.target.closest('[data-ed]');
    if (el && el.closest('a')) e.preventDefault();
    // the phone number, WhatsApp and lessons buttons open the details window
    if (!el && e.target.closest('[data-phone],[data-whatsapp],[data-lessons]')) { e.preventDefault(); detailsDialog(); }
  }, true);
  document.addEventListener('focusout', function (e) {
    var el = e.target.closest && e.target.closest('[data-ed="t.title"]');
    if (!el) return;
    var c = ctx();
    if (c.t && !h.clean(c.t.title)) { c.t.title = 'נושא חדש'; el.textContent = c.t.title; history.replaceState(null, '', h.topicLink(c.t)); changed(); }
    if (c.t && T.filter(function (x) { return x.title === c.t.title; }).length > 1) {
      c.t.title += ' 2'; el.textContent = c.t.title; history.replaceState(null, '', h.topicLink(c.t)); changed();
      toast('כבר יש נושא בשם הזה, לכן נוסף לשם המספר 2');
    }
  });

  // ---------- decorating the page after every render ----------
  function decorate() {
    document.body.classList.toggle('ed-on', !preview);
    document.querySelectorAll('.ed-x').forEach(function (n) { n.remove(); });   // controls from the previous render
    if (preview) {
      document.querySelectorAll('[contenteditable]').forEach(function (n) { n.removeAttribute('contenteditable'); n.removeAttribute('data-ed'); });
      return;
    }
    document.querySelectorAll('[data-text]').forEach(function (el) {
      editable(el, el.getAttribute('data-text'), /^(P|DIV)$/.test(el.tagName));
    });
    // lists ("נקודות", "שלבים"): add and remove items
    document.querySelectorAll('[data-list]').forEach(function (ul) {
      var key = ul.getAttribute('data-list');
      var arr = h.pick(S, key);
      if (!Array.isArray(arr)) { arr = []; setPath(S, key, arr); }
      ul.hidden = false;
      Array.prototype.forEach.call(ul.children, function (li, i) {
        li.appendChild(xbtn('✕', 'למחוק', function () { arr.splice(i, 1); changed(); rerender(); }));
      });
      ul.insertAdjacentElement('afterend', addBtn('+ הוספת שורה', function () { arr.push(''); changed(); rerender(); focusLast('[data-ed^="' + key + '."]'); }));
    });
    if (page === 'home') decorateHome();
    if (page === 'topic') decorateTopic();
    if (page === 'question') decorateQuestion();
  }
  function xbtn(label, title, fn, cls) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ed-x ed-mini ' + (cls || ''); b.textContent = label; b.title = title;
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); fn(); };
    return b;
  }
  function addBtn(label, fn) { var b = xbtn(label, label, fn, 'ed-add'); return b; }
  function focusLast(sel) {
    var all = document.querySelectorAll(sel); var el = all[all.length - 1];
    if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
  }
  function note(html, cls) { var d = document.createElement('div'); d.className = 'ed-x ed-note ' + (cls || ''); d.innerHTML = html; return d; }

  document.addEventListener('click', function (e) {   // a group that was renamed in one view shows its new name in the other
    if (S && e.target.closest && e.target.closest('.view-tabs button')) rerender();
  });
  function decorateHome() {
    var steps = S.home && S.home.steps;
    if (Array.isArray(steps)) {
      Array.prototype.forEach.call(document.querySelectorAll('#steps .step'), function (el, i) {
        el.appendChild(xbtn('✕ מחיקת השלב', 'למחוק', function () { steps.splice(i, 1); changed(); rerender(); }, 'ed-corner'));
      });
      $('steps').insertAdjacentElement('afterend', addBtn('+ הוספת שלב', function () { steps.push({ title: 'שלב חדש', text: '' }); changed(); rerender(); }));
    }
    document.querySelectorAll('#subjects .subj').forEach(function (card) {
      var name = card.getAttribute('data-subject'), i = +card.getAttribute('data-index');
      var rows = card.querySelector('.rows');
      if (!rows.children.length) rows.appendChild(note('עוד אין נושאים במקצוע הזה'));
      card.querySelectorAll('[data-pane="topics"] .group').forEach(function (g) {
        var nm = g.querySelector('.g-name'), gname = g.getAttribute('data-group');
        nm.setAttribute('contenteditable', 'true'); nm.setAttribute('data-ed', 'group'); nm.setAttribute('data-old', gname);
        nm.setAttribute('data-ph', 'שם הקבוצה'); nm.setAttribute('spellcheck', 'false'); nm.classList.add('ed-line');
        g.querySelector('.sub-rows').appendChild(addBtn('+ נושא חדש ב' + gname, function () { newTopic(name, g.getAttribute('data-group')); }));
      });
      rows.insertAdjacentElement('afterend', addBtn('+ נושא חדש ב' + name, function () { newTopic(name); }));
      var hasTopics = T.some(function (t) { return t.subject === name; });
      if (i > -1 && !hasTopics) card.appendChild(xbtn('✕ מחיקת המקצוע', 'למחוק', function () {
        if (!confirm('למחוק את המקצוע "' + name + '"?')) return;
        S.subjects.splice(i, 1); changed(); rerender();
      }, 'ed-corner'));
      if (i > -1) {
        var sel = document.createElement('select');
        sel.className = 'ed-x ed-select';
        [['', 'בלי סמל'], ['box', 'סמל: קופסה וחץ'], ['curve', 'סמל: גרף']].forEach(function (o) {
          var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1];
          if ((S.subjects[i].icon || '') === o[0]) op.selected = true; sel.appendChild(op);
        });
        sel.onchange = function () { S.subjects[i].icon = sel.value; changed(); rerender(); };
        card.querySelector('.subj-head').appendChild(sel);
      }
    });
    $('subjects').insertAdjacentElement('afterend', addBtn('+ מקצוע חדש', function () {
      var n = h.clean(prompt('שם המקצוע החדש (למשל: כימיה):') || '');
      if (!n) return;
      S.subjects = S.subjects || [];
      S.subjects.push({ name: n, level: '', icon: '' }); changed(); rerender();
    }));
  }
  function newTopic(subject, group) {
    var n = h.clean(prompt('שם הנושא החדש (למשל: מכניקה, שאלון 582):') || '');
    if (!n) return;
    if (T.some(function (t) { return t.title === n; })) { alert('כבר יש נושא בשם הזה.'); return; }
    var lvl = (S.subjects || []).filter(function (s) { return s.name === subject; })[0];
    var t = { title: n, subject: subject, level: (lvl && lvl.level) || '', intro: '', art: '', questions: [] };
    if (group) t.group = group;
    T.push(t); changed();
    location.href = h.topicLink(t);
  }

  // topic page: settings panel + editable list of questions
  function setupPage() {
    var c = ctx();
    if (page === 'topic' && c.t) {
      var p = panel('הגדרות הנושא',
        row('מקצוע', '<select id="ed-subject"></select>') +
        row('קבוצה', '<input id="ed-group" list="ed-groups" placeholder="לא חובה. למשל: חשמל"><datalist id="ed-groups"></datalist>' +
          '<div class="ed-hint">נושאים עם אותה קבוצה מופיעים בדף הבית יחד, בשורה אחת שנפתחת בלחיצה, גם ב"לפי נושאים" וגם ב"לפי מבחנים". ריק = שורה נפרדת.</div>') +
        row('רמה', '<input id="ed-level" placeholder="למשל: 5 יח״ל">') +
        row('תמונה בראש העמוד', '<div class="ed-inline"><button type="button" class="ed-b ed-b-line" id="ed-topic-img">העלאת תמונה</button>' +
          '<button type="button" class="ed-b ed-b-ghost" id="ed-topic-img-x">הסרת התמונה</button></div>') +
        row('או ציור מוכן', '<select id="ed-art"></select>') +
        '<div class="ed-danger"><button type="button" class="ed-b ed-b-red" id="ed-del-topic">מחיקת הנושא כולו</button></div>');
      document.querySelector('.t-hero').insertAdjacentElement('afterend', p);
      var subj = $('ed-subject');
      var names = (S.subjects || []).map(function (s) { return s.name; });
      if (c.t.subject && names.indexOf(c.t.subject) < 0) names.push(c.t.subject);
      names.forEach(function (n) { var o = document.createElement('option'); o.value = o.textContent = n; if (n === c.t.subject) o.selected = true; subj.appendChild(o); });
      subj.onchange = function () { ctx().t.subject = subj.value; changed(); rerender(); };
      var groups = {};
      T.forEach(function (t) { if (t.subject === c.t.subject && h.clean(t.group)) groups[h.clean(t.group)] = 1; });
      $('ed-groups').innerHTML = Object.keys(groups).map(function (g) { return '<option value="' + h.esc(g) + '">'; }).join('');
      $('ed-group').value = c.t.group || '';
      $('ed-group').oninput = function () {
        var t = ctx().t, v = this.value.trim();
        if (v) t.group = v; else delete t.group;
        changed();
        var cr = $('crumb'); if (cr) cr.textContent = [t.subject, v, t.title].filter(Boolean).join(' · ');
      };
      $('ed-level').value = c.t.level || '';
      $('ed-level').oninput = function () { ctx().t.level = this.value; changed(); };
      var art = $('ed-art');
      ARTS.forEach(function (a) { var o = document.createElement('option'); o.value = a[0]; o.textContent = a[1]; art.appendChild(o); });
      art.onchange = function () { var t = ctx().t; t.art = art.value; t.image = ''; changed(); rerender(); };
      $('ed-topic-img').onclick = function () { pickImages(false, function (paths) { ctx().t.image = paths[0]; rerender(); }); };
      $('ed-topic-img-x').onclick = function () {   // removes what is shown now: the image, or the drawing
        var t = ctx().t;
        if (t.image) t.image = ''; else t.art = 'none';
        changed(); rerender();
      };
      $('ed-del-topic').onclick = function () {
        var t = ctx().t;
        if (!confirm('למחוק את הנושא "' + t.title + '" ואת כל ' + t.questions.length + ' השאלות שבו?')) return;
        T.splice(T.indexOf(t), 1); changed(); location.href = 'index.html';
      };
    }
    if (page === 'question' && c.q) {
      var q = c.q;
      var p2 = panel('מה יש בשאלה',
        row('מבחן', '<input id="ed-exam" list="ed-exams" placeholder="לא חובה. למשל: קיץ 2026"><datalist id="ed-exams"></datalist>' +
          '<div class="ed-hint">שאלות עם אותו מבחן מופיעות יחד בדף הבית, בכפתור "לפי מבחנים", בתוך הקבוצה של הנושא (למשל חשמל או מכניקה). כותבים בדיוק אותו דבר בכל השאלות של אותו מבחן.</div>') +
        row('קישור לסרטון', '<input id="ed-video" dir="ltr" placeholder="מדביקים כאן קישור מגוגל דרייב או מיוטיוב">' +
          '<div class="ed-hint">בדרייב: קליק ימני על הסרטון ← שיתוף ← "כל מי שיש לו את הקישור" ← העתקת קישור</div><div class="ed-check" id="ed-video-ok"></div>') +
        row('קישור למצגת', '<input id="ed-slides" dir="ltr" placeholder="קישור למצגת Google Slides (לא חובה)">' +
          '<div class="ed-hint">במצגת: קובץ ← שיתוף ← פרסום באינטרנט ← פרסום ← העתקת הקישור</div><div class="ed-check" id="ed-slides-ok"></div>') +
        row('קישור לקובץ PDF', '<input id="ed-pdf" dir="ltr" placeholder="קישור ל-PDF בגוגל דרייב (לא חובה)"><div class="ed-check" id="ed-pdf-ok"></div>') +
        row('תמונות של השאלה', '<div id="ed-imgs" class="ed-imgs"></div><button type="button" class="ed-b ed-b-line" id="ed-add-img">+ הוספת תמונה</button>') +
        row('טיפ לתלמידים', '<textarea id="ed-tip" rows="3" placeholder="לא חובה"></textarea><div class="ed-hint">מופיע גם ברשימת השאלות, מתחת לשם השאלה.</div>') +
        '<div class="ed-danger"><button type="button" class="ed-b ed-b-red" id="ed-del-q">מחיקת השאלה</button></div>');
      document.getElementById('q-body').insertAdjacentElement('beforebegin', p2);
      var timer;
      [['video', 'ed-video'], ['slides', 'ed-slides'], ['pdf', 'ed-pdf']].forEach(function (f) {
        var inp = $(f[1]); inp.value = q[f[0]] || '';
        inp.oninput = function () {
          ctx().q[f[0]] = inp.value.trim(); changed(); checkLinks();
          clearTimeout(timer); timer = setTimeout(rerender, 700);
        };
      });
      var exams = {};
      T.forEach(function (t) { if (t.subject === c.t.subject) t.questions.forEach(function (x) { if (h.clean(x.exam)) exams[h.clean(x.exam)] = 1; }); });
      $('ed-exams').innerHTML = Object.keys(exams).map(function (e) { return '<option value="' + h.esc(e) + '">'; }).join('');
      $('ed-exam').value = q.exam || '';
      $('ed-exam').oninput = function () { var v = this.value.trim(), x = ctx().q; if (v) x.exam = v; else delete x.exam; changed(); };
      $('ed-tip').value = q.tip || '';
      $('ed-tip').oninput = function () { ctx().q.tip = this.value; changed(); clearTimeout(timer); timer = setTimeout(rerender, 500); };
      $('ed-add-img').onclick = function () {
        pickImages(true, function (paths) { var q = ctx().q; q.images = (q.images || []).concat(paths); rerender(); });
      };
      $('ed-del-q').onclick = function () {
        var c = ctx();
        if (!confirm('למחוק את השאלה "' + c.q.title + '"?')) return;
        c.t.questions.splice(c.i, 1); changed(); location.href = h.topicLink(c.t);
      };
      checkLinks();
    }
  }
  function panel(title, inner) {
    var d = document.createElement('section');
    d.className = 'ed-panel ed-only';
    d.innerHTML = '<div class="wrap"><div class="ed-panel-in"><h2>' + title + '</h2>' + inner + '</div></div>';
    return d;
  }
  function row(label, inner) { return '<div class="ed-row"><label>' + label + '</label><div>' + inner + '</div></div>'; }
  function checkLinks() {
    var q = ctx().q; if (!q) return;
    var v = h.clean(q.video), s = h.clean(q.slides), p = h.clean(q.pdf);
    setCheck('ed-video-ok', v, h.videoEmbed(v) ? '✓ הסרטון זוהה ויופיע בדף' : '⚠ הקישור לא מוכר. צריך קישור מגוגל דרייב או מיוטיוב');
    setCheck('ed-slides-ok', s, h.slidesLink(s) ? '✓ המצגת זוהתה ותיפתח במסך מלא' : '⚠ הקישור לא מוכר. כדאי ללחוץ על הכפתור שבדף ולבדוק שהמצגת נפתחת');
    setCheck('ed-pdf-ok', p, h.pdfEmbed(p) ? '✓ הקובץ זוהה ויופיע בדף' : '⚠ הקישור לא מוכר. צריך קישור לקובץ בגוגל דרייב');
  }
  function setCheck(id, val, msg) {
    var el = $(id); if (!el) return;
    el.textContent = val ? msg : '';
    el.className = 'ed-check ' + (msg.charAt(0) === '✓' ? 'ok' : 'bad');
  }

  function decorateTopic() {
    var c = ctx(); if (!c.t) return;
    editable($('t-title'), 't.title');
    editable($('t-intro'), 't.intro', true);
    var art = $('t-art');
    $('ed-art').value = h.artOf(c.t) || 'none';   // the list always shows the drawing that is on the page
    if (!art.innerHTML) art.appendChild(note('אין תמונה. אפשר להעלות תמונה או לבחור ציור ב"הגדרות הנושא" למטה.'));
    // the list of questions: rename, reorder, delete, add
    var nums = $('nums'), qs = c.t.questions;
    $('nums-empty').hidden = true;
    nums.hidden = false;
    nums.innerHTML = qs.map(function (q, i) {
      var ok = h.hasContent(q);
      return '<div class="num-row ed-qrow"><select class="n ed-pos" data-i="' + i + '" aria-label="המקום של השאלה ברשימה" title="לאיזה מקום להעביר את השאלה">' +
          qs.map(function (x, k) { return '<option value="' + k + '"' + (k === i ? ' selected' : '') + '>' + h.two(k + 1) + '</option>'; }).join('') + '</select>' +
        '<span class="ed-texts"><span class="t ed-line" data-ed="t.questions.' + i + '.title" contenteditable="true" spellcheck="false" data-ph="כותרת השאלה">' + h.esc(q.title) + '</span>' +
        '<span class="about ed-line" data-ed="t.questions.' + i + '.tip" contenteditable="true" spellcheck="false" data-ph="טיפ לתלמידים (לא חובה)">' + h.esc(h.clean(q.tip)) + '</span></span>' +
        '<span class="ed-x ed-state ' + (ok ? 'ok' : '') + '">' + (ok ? 'מוכנה' : 'עוד אין תוכן – התלמידים יראו "בקרוב"') + (h.clean(q.exam) ? ' · ' + h.esc(h.clean(q.exam)) : '') + '</span>' +
        '<span class="ed-x ed-tools">' +
          '<a class="ed-b ed-b-blue" href="' + h.qLink(c.t, i) + '">עריכת השאלה ←</a>' +
          '<button type="button" class="ed-mini" data-act="up" data-i="' + i + '" title="למעלה"' + (i ? '' : ' disabled') + '>▲</button>' +
          '<button type="button" class="ed-mini" data-act="down" data-i="' + i + '" title="למטה"' + (i < qs.length - 1 ? '' : ' disabled') + '>▼</button>' +
          '<button type="button" class="ed-mini" data-act="del" data-i="' + i + '" title="למחוק">✕</button>' +
        '</span></div>';
    }).join('');
    if (qs.length > 1) nums.insertAdjacentElement('beforebegin', note('לשינוי הסדר: לוחצים על המספר ובוחרים לאיזה מקום להעביר את השאלה, או מזיזים צעד אחד עם ▲▼. הקישורים, המבחן והטיפ עוברים יחד עם השאלה.'));
    function move(from, to) {
      qs.splice(to, 0, qs.splice(from, 1)[0]);
      changed(); rerender();
      nums.children[to].classList.add('ed-moved');   // a short highlight, so it is clear where the question went
    }
    nums.onchange = function (e) {
      var sel = e.target.closest('.ed-pos');
      if (sel) move(+sel.getAttribute('data-i'), +sel.value);
    };
    nums.onclick = function (e) {
      var b = e.target.closest('button[data-act]'); if (!b) return;
      var i = +b.getAttribute('data-i'), act = b.getAttribute('data-act');
      if (act === 'up') return move(i, i - 1);
      if (act === 'down') return move(i, i + 1);
      if (!confirm('למחוק את השאלה "' + qs[i].title + '"?')) return;
      qs.splice(i, 1); changed(); rerender();
    };
    nums.insertAdjacentElement('afterend', addBtn('+ הוספת שאלה', function () {
      var t = ctx().t;
      var title = h.clean(prompt('כותרת השאלה (למשל: בגרות 2026 שאלה 1):') || '');
      if (!title) return;
      t.questions.push({ title: title }); changed();
      location.href = h.qLink(t, t.questions.length - 1);
    }));
  }

  function decorateQuestion() {
    var c = ctx(); if (!c.q) return;
    editable($('q-title'), 'q.title');
    // thumbnails of the question's images
    var box = $('ed-imgs'); if (!box) return;
    var imgs = c.q.images || [];
    box.innerHTML = imgs.length ? imgs.map(function (x, i) {
      var src = typeof x === 'string' ? x : x && x.image;
      return '<div class="ed-thumb">' + h.img(src, '') + '<div>' +
        '<button type="button" class="ed-mini" data-act="up" data-i="' + i + '"' + (i ? '' : ' disabled') + ' title="קודם">▲</button>' +
        '<button type="button" class="ed-mini" data-act="down" data-i="' + i + '"' + (i < imgs.length - 1 ? '' : ' disabled') + ' title="אחר כך">▼</button>' +
        '<button type="button" class="ed-mini" data-act="del" data-i="' + i + '" title="למחוק">✕</button></div></div>';
    }).join('') : '<span class="ed-hint">עוד אין תמונות</span>';
    box.onclick = function (e) {
      var b = e.target.closest('button[data-act]'); if (!b) return;
      var i = +b.getAttribute('data-i'), act = b.getAttribute('data-act'), arr = ctx().q.images;
      if (act === 'del') arr.splice(i, 1);
      if (act === 'up' && i > 0) arr.splice(i - 1, 0, arr.splice(i, 1)[0]);
      if (act === 'down' && i < arr.length - 1) arr.splice(i + 1, 0, arr.splice(i, 1)[0]);
      changed(); rerender();
    };
    if (h.clean(c.q.slides)) $('q-body').insertAdjacentElement('afterbegin', note(h.deckOnly(c.q)
      ? 'התלמידים לא עוברים בדף הזה: לחיצה על השאלה ברשימה פותחת להם ישר את המצגת.'
      : 'בשאלה הזאת יש עוד דברים חוץ מהמצגת, ולכן לחיצה על השאלה ברשימה מביאה את התלמידים קודם לדף הזה.'));
    if (!h.hasContent(c.q)) $('q-body').insertAdjacentElement('afterbegin', note('השאלה עוד ריקה, ולכן התלמידים רואים אותה כ"בקרוב". מוסיפים סרטון, מצגת, PDF או תמונה בטופס למעלה.', 'warn'));
  }

  // phone, WhatsApp, links
  function detailsDialog() {
    var d = document.createElement('div');
    d.className = 'ed-modal';
    d.innerHTML = '<div class="ed-modal-in"><h2>טלפון וקישורים</h2>' +
      row('טלפון', '<input id="ed-phone" dir="ltr">') +
      row('מספר וואטסאפ', '<input id="ed-wa" dir="ltr"><div class="ed-hint">בדרך כלל אותו מספר. אם ריק, משתמשים במספר הטלפון.</div>') +
      row('קישור לדף השיעורים הפרטיים', '<input id="ed-lessons" dir="ltr"><div class="ed-hint">אם ריק, הכפתור "שיעורים פרטיים" לא יופיע.</div>') +
      '<div class="ed-inline" style="margin-top:18px"><button type="button" class="ed-b ed-b-green" id="ed-ok">סיום</button></div></div>';
    document.body.appendChild(d);
    $('ed-phone').value = S.phone || ''; $('ed-wa').value = S.whatsapp || ''; $('ed-lessons').value = S.lessonsPage || '';
    function close() {
      var p = $('ed-phone').value.trim(), w = $('ed-wa').value.trim(), l = $('ed-lessons').value.trim();
      if (p !== (S.phone || '') || w !== (S.whatsapp || '') || l !== (S.lessonsPage || '')) {
        S.phone = p; S.whatsapp = w; S.lessonsPage = l; changed(); rerender();
      }
      d.remove();
    }
    $('ed-ok').onclick = close;
    d.onclick = function (e) { if (e.target === d) close(); };
  }

  function $(id) { return document.getElementById(id); }
  function addCss() {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'edit.css?v=1'; document.head.appendChild(l);
  }
})();
