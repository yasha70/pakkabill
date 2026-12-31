/* Hisaab app: state, storage, file reading, actions. Views live in views.js, exports in exports.js. */
import E from './engine';
import { HX } from './exports';

// what the views, the guide and the exports share
export const A = {};

export function startApp() {
  var LS = 'hisaab.v1.';
  var DOCS = ['settings', 'costs', 'expenses', 'marks'];
  var EMBED = document.documentElement.classList.contains('embed');
  A.EMBED = EMBED;

  /* ---------------- tiny utils ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toPaise(v) { var n = E.cleanNum(v); return n === null ? null : E.paise(n); }
  function rupeeInput(p) { if (p == null || p === '') return ''; var r = p / 100; return (Math.round(r) === r) ? String(r) : r.toFixed(2); }
  A.$ = $; A.esc = esc; A.toPaise = toPaise; A.rupeeInput = rupeeInput;

  var toastT;
  /* ---------------- language: English (default) or Hindi, for the whole tool ----------------
     Views are written in English; in Hindi every text on screen is swapped after drawing, using
     the words in hindi.js (loaded only when Hindi is picked). */
  var LANG = 'en';
  try { LANG = localStorage.getItem('hisaab:lang') === 'hi' ? 'hi' : 'en'; } catch (e) { /* ignore */ }
  A.lang = function () { return LANG; };
  function tr(x) { return LANG === 'hi' && window.HI18N ? window.HI18N.tr(String(x)) : x; }
  A.tr = tr;
  // Swaps English text inside `root` for Hindi (text, placeholders, labels and tooltips).
  function trDom(root) {
    if (LANG !== 'hi' || !window.HI18N || !root) return;
    // whole sentences whose word order changes in Hindi
    root.querySelectorAll('[data-i18n]').forEach(function (el) {
      var hh = window.HI18N.html && window.HI18N.html[el.getAttribute('data-i18n')];
      if (hh) { el.innerHTML = hh; el.setAttribute('data-noi18n', ''); }
    });
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var el = n.parentNode;
      return el && el.closest && el.closest('script,style,[data-noi18n]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    } }), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) { var v = t.nodeValue; if (/[A-Za-z]{2}/.test(v)) { var o = window.HI18N.tr(v); if (o !== v) t.nodeValue = o; } });
    root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(function (el) {
      if (el.closest('[data-noi18n]')) return;
      ['placeholder', 'aria-label', 'title'].forEach(function (a) { var v = el.getAttribute(a); if (v && /[A-Za-z]{2}/.test(v)) { var o = window.HI18N.tr(v); if (o !== v) el.setAttribute(a, o); } });
    });
  }
  A.trDom = trDom;
  function applyLang() {
    var h = document.documentElement;
    h.lang = LANG === 'hi' ? 'hi' : 'en-IN';
    h.classList.toggle('lang-hi', LANG === 'hi');
    document.querySelectorAll('#lang-sw [data-v]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === LANG)); });
  }
  function setLang(l) {
    LANG = l === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('hisaab:lang', LANG); localStorage.setItem('hisaab:glang', LANG); } catch (e) { /* ignore */ }
    if (A.guideSetLang) A.guideSetLang(LANG);
    if (LANG === 'hi' && !window.HI18N) {
      import('./hindi').then(function () { applyLang(); render(); }, function () {
        toast('Could not load Hindi. Check your internet and try again.'); LANG = 'en'; applyLang();
      });
      return;
    }
    applyLang(); render();
  }
  A.setLang = setLang;
  function ask(msg) { return confirm(tr(msg)); }

  function toast(msg, ms, done) {
    var t = $('#toast'); if (!t) return;
    t.textContent = done ? msg : tr(msg); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, ms || 3200);
  }
  function busy(msg) { var b = $('#busy'); if (!b) return; if (msg) { $('#busy-t').textContent = tr(msg); b.hidden = false; } else b.hidden = true; }
  A.toast = toast; A.busy = busy;

  /* ---------------- state ---------------- */
  var S = A.S = {
    real: { files: [], settings: Object.assign({}, E.DEFAULTS), costs: {}, expenses: [], marks: {}, ts: {} },
    demo: null,
    tab: '',
    sel: { mode: 'all', basis: 'pay', m: '', from: '', to: '' },
    plat: '', // the platform shown when files come from several ('' = all of them)
    rc: { b: 'all', q: '', n: 60 },
    cf: { q: '', miss: false, cat: '', mode: 'same', from: '', open: {} },
    db: null, uid: null, local: true
  };
  function W() { return S.demo || S.real; }
  A.W = W;

  /* ---------------- local storage (small docs) ---------------- */
  function lsGet(k) { try { var v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(LS + k); } catch (e) { /* ignore */ } }

  function toDoc(name, w) {
    if (name === 'settings') { var s = {}; for (var k in E.DEFAULTS) s[k] = w.settings[k]; return s; }
    if (name === 'costs') return { list: Object.keys(w.costs).map(function (k) { var c = w.costs[k], o = { s: k, c: c.c == null ? null : c.c, p: c.p == null ? null : c.p, n: c.n == null ? null : c.n, k: c.k || null, b: c.b == null ? null : c.b }; if (c.h && c.h.length) o.h = c.h; if (c.v && Object.keys(c.v).length) { o.v = {}; for (var z in c.v) { var vz = c.v[z]; o.v[z] = { c: vz.c == null ? null : vz.c }; if (vz.h && vz.h.length) o.v[z].h = vz.h; } } return o; }) };
    if (name === 'expenses') return { list: w.expenses.map(function (e) { return { id: e.id, name: e.name, amt: e.amt, when: e.when }; }) };
    return { list: Object.keys(w.marks).map(function (k) { return { i: k, c: w.marks[k] }; }) };
  }
  function fromDoc(name, d, w) {
    if (!d) return;
    if (name === 'settings') {
      var s = Object.assign({}, E.DEFAULTS);
      for (var k in E.DEFAULTS) if (d[k] !== undefined && d[k] !== null) s[k] = d[k];
      if (!(+d.sv >= 2)) { s.returnDefault = 'ok'; s.sv = 2; }
      if (!(+d.sv >= 3)) { if (s.packFromSku === true) s.packFromSku = 'auto'; else if (s.packFromSku === false) s.packFromSku = 'name'; s.sv = 3; }
      w.settings = s;
    } else if (name === 'costs') {
      var c = {};
      function hist(a) { return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.d === 'string'; }).map(function (x) { return { d: x.d, c: x.c == null ? null : +x.c }; }).sort(function (p, q) { return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; }) : []; }
      (d.list || []).forEach(function (r) {
        if (!r || !r.s) return;
        var e = { c: r.c == null ? null : +r.c, p: r.p == null ? null : +r.p, n: r.n == null ? null : +r.n, k: r.k ? String(r.k) : null, b: r.b == null ? null : +r.b }, h = hist(r.h);
        if (h.length) e.h = h;
        if (r.v && typeof r.v === 'object') {
          e.v = {};
          Object.keys(r.v).forEach(function (z) { var q = r.v[z] || {}, vh = hist(q.h), key = E.vKey(z); if (!key) return; e.v[key] = { c: q.c == null ? null : +q.c }; if (vh.length) e.v[key].h = vh; });
        }
        c[r.s] = e;
      });
      w.costs = c;
    } else if (name === 'expenses') {
      w.expenses = (d.list || []).filter(function (e) { return e && e.id && e.when; }).map(function (e) { return { id: String(e.id), name: String(e.name || 'Expense'), amt: +e.amt || 0, when: String(e.when) }; });
    } else {
      var m = {};
      (d.list || []).forEach(function (r) { if (r && r.i && (r.c === 'ok' || r.c === 'loss')) m[r.i] = r.c; });
      w.marks = m;
    }
  }
  function loadLocal() {
    DOCS.forEach(function (name) { var d = lsGet(name); if (d) { fromDoc(name, d, S.real); S.real.ts[name] = +d.updatedAt || 0; } });
    var ui = lsGet('ui');
    if (ui && ui.sel) { S.sel.basis = ui.sel.basis === 'order' ? 'order' : 'pay'; }
    if (ui && typeof ui.plat === 'string') S.plat = ui.plat;
  }

  /* ---------------- IndexedDB (uploaded data, can be large) ---------------- */
  var idbP = null;
  function idb() {
    if (idbP) return idbP;
    idbP = new Promise(function (res) {
      var done = false; function fin(v) { if (!done) { done = true; res(v); } }
      setTimeout(function () { fin(null); }, 4000);
      try {
        var r = indexedDB.open('hisaab', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
        r.onsuccess = function () { fin(r.result); };
        r.onerror = function () { fin(null); };
        r.onblocked = function () { fin(null); };
      } catch (e) { fin(null); }
    });
    return idbP;
  }
  function idbGet(k) {
    return idb().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        try { var q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; } catch (e) { res(null); }
      });
    });
  }
  function idbSet(k, v) {
    return idb().then(function (db) {
      if (!db) return false;
      return new Promise(function (res) {
        try {
          var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k);
          tx.oncomplete = function () { res(true); }; tx.onerror = function () { res(false); }; tx.onabort = function () { res(false); };
        } catch (e) { res(false); }
      });
    });
  }
  function saveFiles() {
    if (S.demo) return Promise.resolve(true);
    return idbSet('files', S.real.files).then(function (ok) {
      if (!ok) toast('Could not keep the uploaded data on this device. It will be gone after a reload.', 5000);
      return ok;
    });
  }

  /* ---------------- account sync (db capability, private per user) ---------------- */
  function cap(name) {
    try { return (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use(name)).catch(function () { return null; }) : Promise.resolve(null); }
    catch (e) { return Promise.resolve(null); }
  }
  A.cap = cap;
  function docPath(name) { return 'data/users/' + S.uid + '/' + name; }
  var timers = {}, chain = {};
  function writeRemote(name) {
    if (!S.db || !S.uid) return;
    chain[name] = (chain[name] || Promise.resolve()).then(function () {
      var body = toDoc(name, S.real); body.updatedAt = S.real.ts[name] || Date.now();
      return S.db.doc(docPath(name)).set(body);
    }).catch(function (e) {
      console.warn('Sync failed for ' + name, e && (e.code || e.message));
      if (e && e.code && e.code !== 'unavailable') toast('Could not save ' + name + ' to your account. It is still saved on this device.', 5000);
    });
  }
  function persist(name) {
    if (S.demo) return;
    var now = Date.now();
    S.real.ts[name] = now;
    var body = toDoc(name, S.real); body.updatedAt = now;
    lsSet(name, body);
    if (S.db && S.uid) { clearTimeout(timers[name]); timers[name] = setTimeout(function () { writeRemote(name); }, 800); }
  }
  A.persist = persist;
  async function initRemote() {
    var user = await cap('user'); if (!user) return;
    var id = null; try { id = await user.id(); } catch (e) { id = null; }
    if (!id) return;
    var db = await cap('db'); if (!db) return;
    S.uid = id; S.db = db; S.local = false;
    var changed = false;
    for (var i = 0; i < DOCS.length; i++) {
      var name = DOCS[i];
      try {
        var snap = await db.doc(docPath(name)).get();
        var remote = snap && snap.exists ? JSON.parse(JSON.stringify(snap.data() || {})) : null;
        var lt = S.real.ts[name] || 0, rt = remote ? (+remote.updatedAt || 0) : 0;
        if (remote && rt > lt) { fromDoc(name, remote, S.real); S.real.ts[name] = rt; lsSet(name, remote); changed = true; }
        else if (lt > rt) writeRemote(name);
      } catch (e) { console.warn('Could not read ' + name, e && (e.code || e.message)); }
    }
    if (changed && !S.demo) refresh();
    else if (S.tab === 'data' || S.tab === 'set') render();
    else renderChrome();
  }

  /* ---------------- libraries (loaded with defer from the CDN) ---------------- */
  var FALLBACK = {
    XLSX: ['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'],
    jsPDF: ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'],
    JSZip: ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js']
  };
  function have(n) {
    if (n === 'XLSX') return !!(window.XLSX && window.XLSX.utils);
    if (n === 'jsPDF') return !!(window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable);
    if (n === 'JSZip') return !!window.JSZip;
    return true;
  }
  var injected = {};
  function inject(n) {
    if (injected[n] || !FALLBACK[n]) return;
    injected[n] = true;
    var list = FALLBACK[n].slice();
    (function next() {
      var src = list.shift(); if (!src) return;
      var s = document.createElement('script'); s.src = src; s.onload = next; s.onerror = next; document.head.appendChild(s);
    })();
  }
  function libs(names) {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var miss = names.filter(function (n) { return !have(n); });
        if (!miss.length) return res();
        if (document.readyState === 'complete' && Date.now() - t0 > 2500) miss.forEach(inject);
        if (Date.now() - t0 > 25000) return rej(new Error('Could not load ' + miss.join(', ') + '. Check your internet connection and try again.'));
        setTimeout(poll, 120);
      })();
    });
  }
  A.libs = libs;

  /* ---------------- derived data ---------------- */
  function cfg() { return W().settings; }
  A.cfg = cfg;
  function saveUi() { lsSet('ui', { sel: { basis: S.sel.basis }, plat: S.plat }); }
  function recompute() {
    var w = W(), pl = S.demo ? '' : S.plat;
    S.M = E.merge(w.files, { pl: pl, cfg: cfg() });
    // a platform whose files were removed: show all of them again
    if (pl && S.M.plats.indexOf(pl) < 0) { S.plat = ''; S.M = E.merge(w.files, { cfg: cfg() }); }
    if (window.HI18N && window.HI18N.names) window.HI18N.names(S.M.plats.map(function (k) { return E.platName(k, S.M.pnames); }));
    S.IX = E.index(S.M, cfg(), w.costs, w.marks);
    S.H = E.health(S.M);
    S.months = E.dataMonths(S.M, S.IX, S.sel.basis);
    if (S.sel.mode === 'month' && S.months.indexOf(S.sel.m) < 0) S.sel.mode = 'all';
    S.per = E.periodFor(S.sel, S.M, S.IX);
    S.R = E.compute(S.M, S.IX, cfg(), w.expenses, S.per);
    S.TX = E.taxCheck(S.M, S.per);
    S.REC = E.reconcile(S.M, S.IX, cfg());
    S.RV = E.returnsView(S.M, S.IX, cfg(), S.per);
    S.PO = E.payouts(S.M);
    S.MO = E.monthly(S.M, S.IX, cfg(), w.expenses, S.sel.basis);
    if (!S.R.checks.bridge || !S.R.checks.sku) console.error('Hisaab identity check failed', S.R.checks);
  }
  A.recompute = recompute;
  function hasData() { return W().files.length > 0; }
  A.plView = function () { try { return localStorage.getItem('hisaab:plv') === 'full' ? 'full' : 'simple'; } catch (e) { return 'simple'; } };
  function stopSay() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ } }

  /* ---------------- access: the full report and downloads need a login and Pro ---------------- */
  function lsJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function host() { try { return window.parent !== window && window.parent.pbPnlAccess ? window.parent : null; } catch (e) { return null; } }
  // { login, pro, trialDays, play } from the PakkaBill app around this page, or from saved state when opened alone.
  function access() {
    var P = host();
    if (P) { try { return P.pbPnlAccess(); } catch (e) { /* fall through */ } }
    var a = lsJSON('pb-acct'), c = lsJSON('pb-cfg'), login = !!(a && a.token);
    return { login: login, pro: login && (!(c && c.enabled && c.enforce) || !!(a.user && a.user.paidUntil > Date.now())), trialDays: (c && c.trialDays) || 0, play: false, owner: login && !!(a.user && a.user.phone === 'owner') };
  }
  A.access = access;
  // Account health is only for the owner account for now.
  A.owner = function () { return !!access().owner; };
  // Sample data always shows in full, so people can see what the full report looks like.
  A.full = function () { if (S.demo) return true; var x = access(); return x.login && x.pro; };
  // Opens log in / sign up, or the Pro plans, in the app around this page.
  function askAccess(kind) {
    var P = host();
    if (P && P.pbUpgrade) { P.pbUpgrade(kind); return; }
    try { window.top.location.href = '/#/plan'; } catch (e) { location.href = '/#/plan'; }
  }
  A.askAccess = askAccess;
  // Checks with the server before a download, so a changed saved state on the device is not enough.
  async function verifyPro() {
    var a = lsJSON('pb-acct');
    if (!a || !a.token) return false;
    try {
      var r = await Promise.all([fetch('/api/me', { headers: { Authorization: 'Bearer ' + a.token }, cache: 'no-store' }), fetch('/api/config', { cache: 'no-cache' })]);
      if (r[0].status === 401) return false;
      if (!r[0].ok || !r[1].ok) throw new Error('server');
      var u = (await r[0].json()).user, c = await r[1].json();
      return !(c.enabled && c.enforce) || !!(u && u.pro);
    } catch (e) {
      return access().pro; // offline: use what the app last saw
    }
  }
  A.verifyPro = verifyPro;
  window.addEventListener('storage', function (e) { if (e.key === 'pb-acct' || e.key === 'pb-cfg') { try { render(); } catch (x) { /* ignore */ } } });
  A.hasData = hasData;

  /* ---------------- rendering hooks (views.js fills A.V) ---------------- */
  var TABS = [['pl', 'P&L'], ['ret', 'Returns'], ['rc', 'Reconcile'], ['data', 'Upload'], ['costs', 'Costs'], ['calc', 'Price check'], ['exp', 'Expenses'], ['set', 'Settings'], ['guide', 'How to use']];
  A.TABS = TABS;
  // the tabs this person sees: Account health only for the owner account, and first for them
  function tabs() { return A.owner() ? [['health', 'Account health']].concat(TABS) : TABS; }
  A.tabs = tabs;
  function renderChrome() {
    var st = cfg();
    var biz = $('#band-biz');
    if (biz) biz.innerHTML = (st.biz ? esc(st.biz) : '') + (st.gstin ? '<br>' + esc(st.gstin) : '');
    var miss = hasData() ? S.R.missing.length : 0, iss = hasData() ? S.REC.counts.issues.n : 0;
    $('#tabs-in').innerHTML = tabs().map(function (t) {
      var badge = t[0] === 'costs' && miss ? '<span class="dot" aria-label="' + miss + ' missing">' + miss + '</span>' : t[0] === 'rc' && iss ? '<span class="dot" aria-label="' + iss + ' need attention">' + iss + '</span>' : '';
      return '<button class="tab" role="tab" id="t-' + t[0] + '" aria-controls="p-' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '" data-act="tab" data-tab="' + t[0] + '">' + esc(t[1]) + badge + '</button>';
    }).join('');
    applyLang();
    var brand = document.querySelector('.band .brand');
    if (brand) {
      if (!brand._en) brand._en = brand.innerHTML;
      brand.innerHTML = brand._en;
      var pn = hasData() && S.R ? S.R.pn : 'Meesho', sub = brand.querySelector('span');
      if (sub && pn && pn !== 'Meesho') sub.textContent = pn === E.MANY ? 'P&L and reconciliation, all platforms' : pn + ' P&L and reconciliation';
    }
    trDom($('#tabs-in')); trDom(brand);
    var act = $('#t-' + S.tab), strip = $('#tabs-in');
    if (act && strip) {
      var l = act.offsetLeft - strip.offsetLeft, r = l + act.offsetWidth;
      if (l < strip.scrollLeft) strip.scrollLeft = Math.max(0, l - 16);
      else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r - strip.clientWidth + 16;
    }
  }
  // the tabs whose numbers can be shown for one platform at a time
  var PLAT_TABS = { pl: 1, ret: 1, rc: 1, costs: 1, health: 1 };
  function render() {
    if (S.tab === 'health' && !A.owner()) S.tab = hasData() ? 'pl' : 'data';
    renderChrome();
    tabs().concat(A.owner() ? [] : [['health']]).forEach(function (t) {
      var p = $('#p-' + t[0]);
      if (t[0] === S.tab) {
        p.hidden = false; p.innerHTML = (PLAT_TABS[t[0]] && hasData() ? A.platBar() : '') + A.V[t[0]]();
        if (t[0] !== 'guide') trDom(p);
        var chip = p.querySelector('.chip[aria-pressed="true"]');
        if (chip && chip.parentNode) chip.parentNode.scrollLeft = Math.max(0, chip.offsetLeft - chip.parentNode.offsetLeft - 16);
      }
      else { p.hidden = true; p.innerHTML = ''; }
    });
  }
  function refresh() { recompute(); render(); }
  A.render = render; A.refresh = refresh; A.renderChrome = renderChrome;
  function setTab(t, keepScroll) {
    S.tab = t; render();
    try { sessionStorage.setItem(LS + 'tab', t); } catch (e) { /* ignore */ }
    if (!keepScroll) window.scrollTo(0, 0);
  }
  A.setTab = setTab;

  /* ---------------- reading uploads ---------------- */
  /* A text file's characters, whatever wrote it: UTF-8 (with or without a byte-order mark), UTF-16 from
     Excel's "Unicode text", or Windows-1252 from older tools, so names and the rupee sign read right. */
  function textOf(u8) {
    if (u8.length >= 2 && u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder('utf-16le').decode(u8.subarray(2));
    if (u8.length >= 2 && u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder('utf-16be').decode(u8.subarray(2));
    var n = Math.min(u8.length, 400), z0 = 0, z1 = 0; // UTF-16 without the mark: every other byte is zero
    for (var i = 0; i < n; i++) if (!u8[i]) { if (i % 2) z1++; else z0++; }
    if (n >= 20 && z1 > n / 4 && z0 < n / 20) return new TextDecoder('utf-16le').decode(u8);
    if (n >= 20 && z0 > n / 4 && z1 < n / 20) return new TextDecoder('utf-16be').decode(u8);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8).replace(/^\uFEFF/, ''); }
    catch (e) { return new TextDecoder('windows-1252').decode(u8); }
  }
  A.textOf = textOf;
  function readBook(name, buf) {
    var wb;
    if (/\.(csv|txt|tsv|tab)$/i.test(name)) {
      var text = textOf(new Uint8Array(buf));
      if (/^\s*<\?xml|^\s*<AmazonEnvelope/i.test(text)) throw new Error('xml');
      wb = XLSX.read(text, { type: 'string', raw: true });
    } else {
      wb = XLSX.read(new Uint8Array(buf), { type: 'array', raw: true, cellDates: false });
    }
    return wb.SheetNames.map(function (n) {
      return { name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '', blankrows: false }) };
    });
  }
  A.readBook = readBook;
  /* Zip files. Meesho and phone downloads often come zipped, sometimes a zip inside a zip. This reader
     works offline (the browser's own inflate); JSZip from the CDN is only a fallback. */
  function kindOf(u8, name) {
    if (u8.length >= 4 && u8[0] === 0x50 && u8[1] === 0x4b && (u8[2] === 3 || u8[2] === 5)) return 'pk';
    if (u8.length >= 8 && u8[0] === 0xd0 && u8[1] === 0xcf && u8[2] === 0x11 && u8[3] === 0xe0) return 'xls';
    if (/\.xml$/i.test(name)) return 'xml';
    if (/\.(csv|txt|tsv|tab)$/i.test(name)) return 'csv';
    if (/\.(xlsx|xlsm|xls)$/i.test(name)) return 'sheet';
    // plain text that looks like a table is read as CSV (UTF-16 text too)
    var head = textOf(u8.subarray(0, 4000));
    if (/^\s*<\?xml|^\s*<AmazonEnvelope/i.test(head)) return 'xml';
    return /[,\t;|].*\n/.test(head) && !/[\u0000-\u0008]/.test(head) ? 'csv' : '';
  }
  function zipEntries(u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('broken');
    var out = [], p = dv.getUint32(eocd + 16, true), n = dv.getUint16(eocd + 10, true);
    for (var k = 0; k < n && p + 46 <= u8.length; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var nameLen = dv.getUint16(p + 28, true), utf8 = dv.getUint16(p + 8, true) & 0x800;
      var raw = u8.subarray(p + 46, p + 46 + nameLen);
      out.push({ flags: dv.getUint16(p + 8, true), method: dv.getUint16(p + 10, true), csize: dv.getUint32(p + 20, true), local: dv.getUint32(p + 42, true),
        name: utf8 ? new TextDecoder('utf-8').decode(raw) : Array.prototype.map.call(raw, function (c) { return String.fromCharCode(c); }).join('') });
      p += 46 + nameLen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }
    return out.map(function (e) {
      e.dir = /\/$/.test(e.name);
      e.data = function () {
        var st = e.local + 30 + dv.getUint16(e.local + 26, true) + dv.getUint16(e.local + 28, true);
        return u8.subarray(st, st + e.csize);
      };
      return e;
    });
  }
  async function inflate(e) {
    if (e.flags & 1) throw new Error('password');
    var d = e.data();
    if (e.method === 0) return d;
    if (e.method === 8 && typeof DecompressionStream !== 'undefined')
      return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    throw new Error('method');
  }
  // A workbook (.xlsx) is itself a zip; tell it apart from a zip of files.
  function isWorkbook(list) { return list.some(function (e) { return e.name === '[Content_Types].xml'; }) && list.some(function (e) { return /^xl\//.test(e.name); }); }

  async function expand(fileList) {
    var items = [], bad = [], from = {};
    async function take(name, u8, zipName, depth) {
      var k = kindOf(u8, name), base = name.split('/').pop();
      if (/(^|\/)(__MACOSX|\._)|(^|\/)\.DS_Store$|^~\$/.test(name) || /^~\$/.test(base)) return;
      if (k === 'pk') {
        var list;
        try { list = zipEntries(u8); } catch (e) { bad.push(base + ' is damaged or not a real ZIP file. Download it again'); return; }
        if (isWorkbook(list)) { items.push({ name: base, buf: u8, zip: zipName }); return; }
        if (depth > 2) return;
        var before = items.length, files = list.filter(function (e) { return !e.dir; });
        for (var i = 0; i < files.length; i++) {
          var e = files[i], inner;
          if (/(^|\/)(__MACOSX|\._)|\.DS_Store$/.test(e.name)) continue;
          if (!/\.(xlsx|xlsm|xls|csv|txt|tsv|tab|xml|zip)$/i.test(e.name)) continue;
          try { inner = await inflate(e); }
          catch (x) {
            if (x.message === 'password') { bad.push(base + ' is locked with a password. Unzip it on your phone or computer first, then upload the Excel files'); return; }
            inner = null;
          }
          if (!inner) { // an unusual zip: let JSZip try
            try {
              await libs(['JSZip']);
              var z = await window.JSZip.loadAsync(u8);
              inner = new Uint8Array(await z.file(e.name).async('arraybuffer'));
            } catch (x2) { bad.push(e.name.split('/').pop() + ' inside ' + base + ' could not be opened'); continue; }
          }
          await take(e.name, inner, zipName || base, depth + 1);
        }
        if (items.length === before) bad.push(base + ' has no Excel or CSV files inside');
        else from[zipName || base] = (from[zipName || base] || 0) + (items.length - before);
        return;
      }
      if (k === 'xml') { bad.push(base + ' is an XML file. For Amazon, open Payments, All statements and choose Download Flat File V2 (a .txt file) instead of XML'); return; }
      if (k === 'xls' || k === 'csv' || k === 'sheet') {
        var nm = k === 'csv' && !/\.(csv|txt|tsv)$/i.test(base) ? base + '.csv' : k === 'xls' && !/\.xls$/i.test(base) ? base.replace(/\.[^.]*$/, '') + '.xls' : base;
        items.push({ name: nm, buf: u8, zip: zipName });
        return;
      }
      bad.push(base + ' is not an Excel, CSV or ZIP file');
    }
    for (var i = 0; i < fileList.length; i++) {
      var f = fileList[i];
      await take(f.name, new Uint8Array(await f.arrayBuffer()), '', 0);
    }
    // two files with the same name from different folders: keep both
    var seen = {};
    items.forEach(function (it) { var k = it.name.toLowerCase(); if (seen[k]) it.name = it.name.replace(/(\.[^.]+)?$/, ' (' + (++seen[k]) + ')$1'); else seen[k] = 1; });
    items.forEach(function (it) { it.size = it.buf.byteLength; it.buf = it.buf.byteOffset || it.buf.byteLength !== it.buf.buffer.byteLength ? it.buf.slice().buffer : it.buf.buffer; });
    return { items: items, bad: bad, from: from };
  }
  // a report of the wrong kind: the one to download instead
  var HINTS = {
    'flipkart-orders': ' is Flipkart\u2019s orders report, which has no payments. For profit, download Settled transactions from Payments, Reports in Flipkart Seller Hub (an Excel file)',
    'amazon-mtr': ' is Amazon\u2019s tax report (MTR), which has no fees or payments. For profit, open Payments, All statements in Seller Central and choose Download Flat File V2',
    'meesho-gst': ' is Meesho\u2019s GST report, which has no payments. For profit, download the payment report from Payments in the Meesho Supplier Panel',
    'shopify-products': ' is Shopify\u2019s products export. For profit, export your orders: Orders, Export, All orders, as a CSV file'
  };
  /* A layout PakkaBill does not know (Myntra, Ajio, JioMart, a website...): the seller picks the columns
     once, and the choice is kept in Settings for every file with the same headings. */
  var MAP_FIELDS = [['id', 'Order number', 1], ['pd', 'Payment date', 1], ['f', 'Amount paid to you', 0], ['s', 'Sale amount', 0], ['r', 'Refund or return amount', 0],
    ['sku', 'SKU', 0], ['pn', 'Product name', 0], ['q', 'Quantity', 0], ['od', 'Order date', 0], ['st', 'Order status', 0], ['g', 'GST rate (%)', 0]];
  var KNOWN = [['myntra', 'Myntra'], ['ajio', 'Ajio'], ['jiomart', 'JioMart'], ['nykaa', 'Nykaa'], ['snapdeal', 'Snapdeal'], ['glowroad', 'GlowRoad'], ['limeroad', 'LimeRoad'],
    ['tatacliq', 'Tata CLiQ'], ['woocommerce', 'WooCommerce'], ['dukaan', 'Dukaan'], ['instamojo', 'Instamojo'], ['citymall', 'CityMall'], ['firstcry', 'FirstCry'],
    ['pepperfry', 'Pepperfry'], ['shopsy', 'Shopsy'], ['blinkit', 'Blinkit'], ['zepto', 'Zepto'], ['bigbasket', 'BigBasket'], ['indiamart', 'IndiaMART'], ['ondc', 'ONDC']];
  function pickColumns(fname, sheets) {
    var best = null;
    sheets.forEach(function (sh) {
      var g = E.guessMap(sh.rows || []);
      if (g && (!best || g.score > best.g.score || (g.score === best.g.score && sh.rows.length > best.sh.rows.length))) best = { sh: sh, g: g };
    });
    if (!best || typeof HTMLDialogElement === 'undefined') return Promise.resolve(null);
    var rows = best.sh.rows, g = best.g, head = (rows[g.hr] || []).map(E.txt), ex = rows[g.hr + 1] || [];
    var low = String(fname).toLowerCase().replace(/[^a-z]/g, ''), guess = '';
    KNOWN.forEach(function (k) { if (!guess && low.indexOf(k[0]) >= 0) guess = k[1]; });
    var opts = function (cur) {
      return '<option value="-1">' + tr('(none)') + '</option>' + head.map(function (x, j) {
        if (!x) return '';
        var e = E.txt(ex[j]); e = e.length > 18 ? e.slice(0, 17) + '\u2026' : e;
        return '<option value="' + j + '"' + (cur === j ? ' selected' : '') + '>' + esc(x) + (e ? ' (' + esc(e) + ')' : '') + '</option>';
      }).join('');
    };
    var d = document.createElement('dialog');
    d.className = 'cmap';
    d.setAttribute('aria-labelledby', 'cmap-h');
    d.innerHTML = '<form method="dialog" class="stack"><h2 id="cmap-h">Which columns are which?</h2>' +
      '<p class="small muted" style="margin:0">PakkaBill does not know this layout yet: <b data-noi18n>' + esc(fname) + '</b>. Pick the columns once; files with the same headings are then read by themselves.</p>' +
      '<label class="f">Platform name<input class="inp" name="pname" maxlength="30" value="' + esc(guess) + '" placeholder="For example Myntra, Ajio or my website"></label>' +
      '<div class="fgrid cmap-g">' + MAP_FIELDS.map(function (m) { return '<label class="f">' + m[1] + (m[2] ? ' *' : '') + '<select class="inp" name="' + m[0] + '">' + opts(g.cols[m[0]] >= 0 ? g.cols[m[0]] : -1) + '</select></label>'; }).join('') + '</div>' +
      '<p class="small muted" style="margin:0">Pick the amount paid to you when the file has it: fees, TCS and TDS are then found in the other columns. Without it, the sale amount less refunds is taken as paid; add the platform\u2019s charges in Expenses.</p>' +
      '<p class="cmap-err small" role="alert" hidden></p>' +
      '<div class="row"><button class="btn pri" value="ok">Read the file</button><button class="btn" value="cancel" formnovalidate>Not now</button></div></form>';
    document.body.appendChild(d);
    trDom(d);
    return new Promise(function (res) {
      var form = d.querySelector('form'), out = null;
      form.addEventListener('submit', function (e) {
        if (!e.submitter || e.submitter.value !== 'ok') return;
        var el = function (n) { return form.elements.namedItem(n); }; // not form[n]: form.id is the form's own id
        var cols = {}, lab = {}, name = el('pname').value.trim();
        MAP_FIELDS.forEach(function (m) { cols[m[0]] = +el(m[0]).value; if (cols[m[0]] >= 0) lab[m[0]] = head[cols[m[0]]]; });
        var err = !name ? 'Enter the platform name.' : cols.id < 0 ? 'Pick the order number column.' : cols.pd < 0 ? 'Pick the payment date column.'
          : cols.f < 0 && cols.s < 0 ? 'Pick the amount paid to you, or the sale amount.' : '';
        if (err) { e.preventDefault(); var b = d.querySelector('.cmap-err'); b.textContent = tr(err); b.hidden = false; return; }
        out = { name: name, pl: E.platSlug(name), cols: cols, lab: lab, sig: E.sigOf(rows[g.hr]) };
      });
      d.addEventListener('close', function () { d.remove(); res(out); });
      d.showModal();
    });
  }
  A.pickColumns = pickColumns;
  async function addFiles(fileList) {
    if (!fileList || !fileList.length) return;
    busy('Reading your files');
    try {
      await libs(['XLSX']);
      var ex = await expand(fileList), added = 0, msgs = ex.bad.slice();
      var target = S.real;
      for (var i = 0; i < ex.items.length; i++) {
        var it = ex.items[i];
        var size = it.size || it.buf.byteLength;
        if (target.files.some(function (f) { return f.name === it.name && f.size === size; })) { msgs.push(it.name + ' is already added'); continue; }
        var sheets;
        try { sheets = readBook(it.name, it.buf); }
        catch (e) {
          msgs.push(e && e.message === 'xml' ? it.name + ' is an XML file. For Amazon, open Payments, All statements and choose Download Flat File V2 (a .txt file) instead of XML'
            : it.name + ' could not be opened. If it is password protected, open it in Excel and save a copy without a password.');
          continue;
        }
        var f = E.ingest(it.name, size, sheets, target.settings);
        var nCats = Object.keys(f.cats || {}).length;
        var used = function () { return f.sheets.some(function (s) { return s.type !== 'skip' && s.n > 0; }); };
        if (!used() && !nCats) {
          // a report of the wrong kind says which one to download instead
          var hint = ''; f.sheets.forEach(function (s) { if (s.hint && !hint) hint = s.hint; });
          if (hint) { msgs.push(it.name + HINTS[hint]); continue; }
          // a layout PakkaBill does not know yet: the seller says once which columns are which
          busy();
          var m = await pickColumns(it.name, sheets);
          busy('Reading your files');
          if (m) {
            var maps = Object.assign({}, target.settings.maps || {});
            maps[m.sig] = { name: m.name, pl: m.pl, cols: m.cols, lab: m.lab };
            target.settings.maps = maps; persist('settings');
            f = E.ingest(it.name, size, sheets, target.settings);
          }
          if (!used()) {
            msgs.push(it.name + (m ? ' has no rows with an order number, a date and an amount in the columns you picked' : ' was not read. PakkaBill reads the payment reports of Meesho, Amazon, Flipkart and Shopify, Meesho\u2019s orders CSV and catalogue files; for another platform, say which columns are which when you add it'));
            continue;
          }
        }
        target.files.push(f); added++;
        if (nCats) msgs.push('Categories for ' + nCats + ' SKU' + (nCats === 1 ? '' : 's') + ' read from ' + it.name + '. Change any of them in the Costs tab');
      }
      if (added) {
        S.demo = null;
        await saveFiles();
        recompute();
        if (!S.tab || S.tab === 'data') S.tab = 'data';
        render();
      }
      busy();
      // each message in Hindi on its own: a file name in one must not swallow the next
      if (msgs.length) toast(msgs.map(function (m) { return tr(/[.!?]$/.test(m) ? m : m + '.'); }).join(' '), 7000, true);
      else if (added) {
        var zips = Object.keys(ex.from);
        toast((added === 1 ? 'File added' : added + ' files added') + (zips.length ? ' from ' + (zips.length === 1 ? zips[0] : zips.length + ' ZIP files') : ''));
      }
    } catch (e) {
      busy(); console.error(e);
      toast(e && e.message ? e.message : 'Could not read the files.', 6000);
    }
  }
  A.addFiles = addFiles;

  /* ---------------- sample data ---------------- */
  function startDemo() {
    var D = E.demo();
    var st = Object.assign({}, S.real.settings, { pack: D.pack, biz: S.real.settings.biz || 'Sample blouse store', gstReg: true, taxCredits: 'claim', returnDefault: 'ok', rtoDefault: 'ok' });
    var files = [E.ingest(D.payBook.name, 0, D.payBook.sheets, st), E.ingest(D.ordBook.name, 0, D.ordBook.sheets, st)];
    var dcosts = JSON.parse(JSON.stringify(D.costs));
    for (var dk in (D.sizeCosts || {})) if (dcosts[dk]) dcosts[dk].v = JSON.parse(JSON.stringify(D.sizeCosts[dk]));
    S.demo = { files: files, settings: st, costs: dcosts, expenses: D.expenses.map(function (e) { return Object.assign({}, e); }), marks: {}, ts: {}, sample: true };
    S.sel = { mode: 'all', basis: 'pay', m: '', from: '', to: '' };
    recompute(); setTab('pl');
    toast('Showing sample data. Nothing is saved.');
  }
  function endDemo() { S.demo = null; recompute(); setTab(hasData() ? 'pl' : 'data'); }
  A.startDemo = startDemo; A.endDemo = endDemo;

  /* ---------------- downloads ---------------- */
  var dlP = null;
  async function saveBlob(filename, blob) {
    if (!dlP) dlP = cap('downloads');
    var dl = await dlP;
    if (dl && typeof dl.save === 'function') {
      try { await dl.save({ filename: filename, data: blob }); toast('Saved ' + filename); return; }
      catch (e) {
        var code = e && e.code;
        if (code === 'declined') { toast('Download cancelled'); return; }
        if (code === 'rate_limited') { toast('A download is already waiting for your answer. Try again in a moment.'); return; }
        if (code === 'too_large') { toast('This file is too large to save here.'); return; }
        if (code === 'extension_not_enabled' || code === 'rejected_extension') { toast('This file type cannot be saved here.'); return; }
        console.warn('downloads.save failed, using a direct link', code);
      }
    }
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }
  A.saveBlob = saveBlob;
  function fileSlug() {
    var p = S.per, biz = (cfg().biz || 'Meesho').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'Meesho';
    var tag = p.mode === 'month' ? E.fmtMonth(p.m).replace(' ', '-') : p.mode === 'custom' ? p.from + '_to_' + p.to : 'All-' + (S.months[0] || '') + '_to_' + (S.months[S.months.length - 1] || '');
    return biz + '_PnL_' + tag;
  }
  /* The PDF's fonts (with the ₹ sign) load only when a PDF is made; without them it uses the built-in ones. */
  var fontsP = null;
  function pdfFonts() {
    if (window.HPF) return Promise.resolve();
    if (!fontsP) fontsP = new Promise(function (res) {
      var sc = document.createElement('script'), done = function () { res(); };
      sc.src = '/pnl-pdf-fonts.js'; sc.onload = done; sc.onerror = function () { fontsP = null; res(); };
      setTimeout(done, 15000); document.head.appendChild(sc);
    });
    return fontsP;
  }
  async function exportFile(kind, btn) {
    if (!hasData()) return;
    if (btn) btn.disabled = true;
    if (!(await verifyPro())) {
      if (btn) btn.disabled = false;
      askAccess('pnlDl');
      return;
    }
    busy(kind === 'xlsx' ? 'Building the Excel file' : kind === 'easy' ? 'Building your summary' : 'Building the PDF');
    try {
      await libs(kind === 'xlsx' ? ['XLSX'] : ['jsPDF']);
      if (kind !== 'xlsx') await pdfFonts();
      var ctx = { S: S, E: E, w: W(), cfg: cfg(), kind: kind === 'easy' ? 'summary' : 'report' };
      var blob = kind === 'xlsx' ? HX.xlsx(ctx) : HX.pdf(ctx);
      busy();
      await saveBlob(fileSlug() + (kind === 'easy' ? '_Summary.pdf' : '.' + kind), blob);
    } catch (e) {
      busy(); console.error(e);
      toast(e && e.message ? e.message : 'Could not build the file.', 6000);
    } finally { if (btn) btn.disabled = false; }
  }

  /* ---------------- costs import/export, backup ---------------- */
  async function importCosts(file) {
    try {
      await libs(['XLSX']);
      var buf = await file.arrayBuffer(), sheets = readBook(file.name, buf), n = 0, w = W(), autoCats = {};
      A.skuList().forEach(function (x) { autoCats[x.sku] = x.autoCat; });
      sheets.forEach(function (sh) {
        var rows = sh.rows, hr = -1, cs = -1, cc = -1, cp = -1, cn = -1, ck = -1, cg = -1, cz = -1;
        for (var i = 0; i < Math.min(rows.length, 15) && hr < 0; i++) {
          var H = (rows[i] || []).map(E.h);
          // the cost column: "cost" first, so our own sheet's "Buyer price" column is not taken for it
          var a = H.findIndex(function (x) { return /sku/.test(x); }), b = H.findIndex(function (x) { return /cost/.test(x) && !/packag/.test(x); });
          if (b < 0) b = H.findIndex(function (x) { return /price|rate/.test(x) && !/packag|buyer|selling|mrp|gst/.test(x); });
          if (a >= 0 && b >= 0) {
            hr = i; cs = a; cc = b;
            cp = H.findIndex(function (x) { return /packag/.test(x); });
            cn = H.findIndex(function (x) { return /piece|pcs|combo/.test(x) && !/cost|price|rate/.test(x); });
            ck = H.findIndex(function (x) { return /categor/.test(x); });
            cg = H.findIndex(function (x) { return /gst/.test(x); });
            cz = H.findIndex(function (x) { return /^(size|variant)\b|\b(size|variant)$/.test(x) && !/cost|price|rate|piece|pcs/.test(x); });
          }
        }
        if (hr < 0) return;
        for (var r = hr + 1; r < rows.length; r++) {
          var sku = E.txt(rows[r][cs]); if (!sku) continue;
          var zz = cz >= 0 ? E.vKey(E.txt(rows[r][cz])) : '';
          if (zz) {
            // a row with a size: the price of that size of the SKU, dated from today
            var vc = toPaise(rows[r][cc]); if (vc === null) continue;
            var ce = costEntry(sku); ce.v = ce.v || {};
            var vrec = ce.v[zz] || (ce.v[zz] = { c: null });
            if (vrec.c !== vc) E.setCostAt(vrec, vc, priceFrom());
            w.costs[sku] = ce; n++; continue;
          }
          var c = toPaise(rows[r][cc]), p = cp >= 0 ? toPaise(rows[r][cp]) : null, pc = cn >= 0 ? E.cleanNum(rows[r][cn]) : null;
          if (pc !== null && !(pc >= 1 && pc <= 50)) pc = null;
          var kk = ck >= 0 ? E.txt(rows[r][ck]) : '';
          var gt = cg >= 0 ? E.txt(rows[r][cg]).toLowerCase() : '', gb = null;
          if (gt) gb = /^(no|n|none|without)/.test(gt) ? 0 : (E.cleanNum(gt.replace('%', '')) !== null ? Math.max(0, Math.min(40, E.cleanNum(gt.replace('%', '')))) : null);
          if (c === null && p === null && pc === null && !kk && gb === null) continue;
          var cur = w.costs[sku] || {};
          var nn = cur.n == null ? null : cur.n;
          if (pc !== null) nn = Math.round(pc) === E.piecesOf(sku, w.settings, null, S.M) ? null : Math.round(pc);
          var autoK = autoCats[sku] || A.fileCat(sku) || E.categoryOf(sku);
          var ne = costEntry(sku);
          ne.p = p !== null ? p : ne.p; ne.n = nn; ne.k = kk ? (kk === autoK ? null : kk) : (cur.k || null); ne.b = gb !== null ? gb : ne.b;
          if (c !== null && c !== ne.c) E.setCostAt(ne, c, priceFrom());
          w.costs[sku] = ne; n++;
        }
      });
      if (!n) { toast('No rows found. The sheet needs an SKU column and a Cost column.', 6000); return; }
      persist('costs'); refresh(); toast(n + ' costs imported');
    } catch (e) { console.error(e); toast('Could not read that cost sheet.', 5000); }
  }
  function exportCosts() {
    var rows = [['SKU', 'Product', 'Category', 'Buyer price per order (Rs)', 'Pieces in combo', 'Cost per piece (Rs)', 'Packaging per parcel (Rs, optional)', 'GST bill % (0 = no GST bill, blank = default)', 'Size (blank on the main SKU row)']];
    A.skuList().forEach(function (x) {
      var c = W().costs[x.sku] || {};
      rows.push([x.sku, x.pn, x.cat, x.price ? rupeeInput(x.price) : '', x.pcs, c.c == null ? '' : rupeeInput(c.c), c.p == null ? '' : rupeeInput(c.p), c.b == null ? '' : c.b, '']);
      Object.keys(c.v || {}).sort(E.sizeCmp).forEach(function (z) { rows.push([x.sku, x.pn, x.cat, '', '', c.v[z].c == null ? '' : rupeeInput(c.v[z].c), '', '', z]); });
    });
    var csv = rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
    saveBlob('PakkaBill_costs.csv', new Blob(['\uFEFF' + csv], { type: 'text/csv' }));
  }
  function backup() {
    var w = S.real, out = { app: 'hisaab', v: 1, at: new Date().toISOString() };
    DOCS.forEach(function (d) { out[d] = toDoc(d, w); });
    saveBlob('PakkaBill_backup_' + new Date().toISOString().slice(0, 10) + '.json', new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
  }
  async function restore(file) {
    try {
      var d = JSON.parse(await file.text());
      if (!d || d.app !== 'hisaab') throw new Error('bad');
      S.demo = null;
      DOCS.forEach(function (n) { if (d[n]) { fromDoc(n, d[n], S.real); persist(n); } });
      refresh(); toast('Backup restored');
    } catch (e) { toast('That is not a PakkaBill backup file.', 5000); }
  }

  /* ---------------- SKU list for the Costs tab ---------------- */
  A.skuList = function () {
    var map = {}, w = W();
    (S.IX ? S.IX.list : []).forEach(function (x) {
      var k = x.sku; if (!k) return;
      var e = map[k] || (map[k] = { sku: k, pn: '', orders: 0, units: 0 });
      e.orders++; if (x.sale >= 0) e.units += x.q || 1;
      if (!e.pn && x.pn) e.pn = x.pn;
    });
    Object.keys(w.costs).forEach(function (k) { if (!map[k]) map[k] = { sku: k, pn: '', orders: 0, units: 0 }; });
    var price = {}, seen = {};
    (S.IX ? S.IX.list : []).forEach(function (x) {
      if (!x.sku) return;
      if (x.vsz) {
        var sg = (seen[x.sku] || (seen[x.sku] = {}))[x.vsz] || (seen[x.sku][x.vsz] = { qty: 0, sum: 0 });
        if (x.sale >= 0) { sg.qty += x.q || 1; sg.sum += x.s || 0; }
      }
      var v = x.s > 0 ? x.s / (x.q || 1) : x.ord && x.ord.price ? x.ord.price : 0; // buyer price per order, incl. GST
      if (v > 0) { var e = price[x.sku] || (price[x.sku] = { t: 0, n: 0 }); e.t += v; e.n++; }
    });
    Object.keys(map).forEach(function (k) {
      var e = map[k];
      e.pcs = E.piecesOf(k, w.settings, w.costs[k], S.M); e.auto = E.piecesOf(k, w.settings, null, S.M);
      e.autoCat = A.fileCat(k) || E.categoryOf(e.pn || k); e.cat = (w.costs[k] && w.costs[k].k) || e.autoCat;
      e.price = price[k] ? Math.round(price[k].t / price[k].n) : 0;
      e.sizes = seen[k] || {};
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.orders - a.orders || (a.sku < b.sku ? -1 : 1); });
  };

  // Category from an uploaded file for this SKU ('' when none).
  A.fileCat = function (sku) {
    var m = S.M && S.M.cats;
    if (!m) return '';
    if (m[sku]) return m[sku];
    if (!S.catIx || S.catIx.src !== m) { S.catIx = { src: m, ix: {} }; for (var k in m) S.catIx.ix[k.trim().toUpperCase()] = m[k]; }
    return S.catIx.ix[String(sku || '').trim().toUpperCase()] || '';
  };
  // The category list: PakkaBill's own, plus any new ones from uploaded files (before "Other").
  A.catList = function () {
    var base = E.catNames(), other = base.pop(), extra = {}, m = (S.M && S.M.cats) || {};
    for (var k in m) if (base.indexOf(m[k]) < 0 && m[k] !== other) extra[m[k]] = 1;
    return base.concat(Object.keys(extra).sort()).concat([other]);
  };
  A.catOf = function (sku, pn) { var c = W().costs[sku]; return (c && c.k) || A.fileCat(sku) || E.categoryOf(pn || sku); };

  /* SKU "family": the same product in another size or colour. Size words and trailing numbers are
     dropped, so KURTI-RED-XL, KURTI-RED-M and KURTI-RED-2XL are one family, and so are BG32 and BG34. */
  var SIZE = /^(xxs|xs|s|m|l|xl|xxl|xxxl|[2-6]xl|free|freesize|fs|small|medium|large|std|\d+(\.\d+)?|\d+[a-z]{0,2})$/;
  function familyOf(sku) {
    var parts = String(sku).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    while (parts.length > 1 && SIZE.test(parts[parts.length - 1])) parts.pop();
    var key = parts.join('-');
    if (parts.length === 1) key = key.replace(/\d+$/, '');
    return key.length >= 2 ? key : String(sku).toLowerCase();
  }
  A.familyOf = familyOf;

  /* Bulk cost filling, with one step of undo. */
  var lastFill = null;
  function groupMatch(x, g, q) {
    if (g === 'cat') return x.cat === q;
    if (g === 'text') return !q || x.sku.toUpperCase().indexOf(q.toUpperCase()) >= 0 || x.pn.toUpperCase().indexOf(q.toUpperCase()) >= 0;
    return true;
  }
  function fillCosts(label, plan) {
    // plan: [{ sku, c?, n?, p?, k? }]; fields left out keep their value
    if (!plan.length) return 0;
    var w = W();
    lastFill = { label: label, before: JSON.parse(JSON.stringify(w.costs)) };
    plan.forEach(function (x) {
      var cur = costEntry(x.sku);
      ['p', 'n', 'k'].forEach(function (f) { if (x[f] !== undefined) cur[f] = x[f]; });
      if (x.c !== undefined && x.c !== cur.c) E.setCostAt(cur, x.c, priceFrom());
      w.costs[x.sku] = cur;
    });
    persist('costs'); refresh();
    return plan.length;
  }
  A.undoLabel = function () { return lastFill ? lastFill.label : ''; };
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2); }
  /* Rows pasted from Excel or typed: SKU, cost per piece, [pieces], [packaging], separated by
     tabs, commas or spaces. A header row is skipped. */
  function parsePasted(text) {
    var out = [], bad = 0;
    String(text || '').split(/\r?\n/).forEach(function (line, i) {
      line = line.trim(); if (!line) return;
      var cells = line.indexOf('\t') >= 0 ? line.split('\t') : line.indexOf(',') >= 0 && !/\d,\d{3}/.test(line) ? line.split(',') : line.split(/\s+/);
      cells = cells.map(function (c) { return c.trim(); });
      if (i === 0 && /sku/i.test(cells[0])) return;
      var c = toPaise(cells[1]), n = cells[2] ? E.cleanNum(cells[2]) : null, pk = cells[3] ? toPaise(cells[3]) : null;
      if (!cells[0] || c === null || c < 0) { bad++; return; }
      var row = { sku: cells[0], c: c };
      if (n !== null && n >= 1 && n <= 50) row.n = Math.round(n);
      if (pk !== null && pk >= 0) row.p = pk;
      out.push(row);
    });
    return { rows: out, bad: bad };
  }
  A.parsePasted = parsePasted;
  function fillGroup() {
    var g = $('#fl-g') ? $('#fl-g').value : 'all';
    if (g.indexOf('cat:') === 0) return { g: 'cat', q: g.slice(4) };
    return { g: g, q: g === 'text' ? E.txt(($('#fl-q') || {}).value) : '' };
  }

  /* ---------------- actions ---------------- */
  function costEntry(sku) {
    var cur = W().costs[sku] || {}, o = { c: cur.c == null ? null : cur.c, p: cur.p == null ? null : cur.p, n: cur.n == null ? null : cur.n, k: cur.k || null, b: cur.b == null ? null : cur.b };
    if (cur.h) o.h = JSON.parse(JSON.stringify(cur.h));
    if (cur.v) o.v = JSON.parse(JSON.stringify(cur.v));
    return o;
  }
  // Prices are dated: the day a new price starts from (today unless the seller picked another day)
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function priceFrom() { return /^\d{4}-\d{2}-\d{2}$/.test(S.cf.from || '') ? S.cf.from : todayIso(); }
  A.priceFrom = priceFrom;
  function costBlank(c) { return c.c == null && c.p == null && c.n == null && c.b == null && !c.k && !c.h && !(c.v && Object.keys(c.v).length); }
  // Price of one size of a SKU (size = '' is the SKU's own price)
  function setVariantCost(sku, size, raw) {
    var key = E.vKey(size); if (!key) { toast('Write the size first, like M, XL or 32'); return false; }
    var empty = String(raw).trim() === '', v = empty ? null : toPaise(raw);
    if (v !== null && v < 0) { toast('Cost cannot be negative'); return false; }
    if (!empty && v === null) { toast('Enter a number, like 128 or 128.50'); return false; }
    var cur = costEntry(sku); cur.v = cur.v || {};
    var rec = cur.v[key] || (cur.v[key] = { c: null });
    E.setCostAt(rec, v, priceFrom());
    W().costs[sku] = cur;
    persist('costs'); recompute(); renderChrome();
    return true;
  }
  function addVariants(sku, sizes) {
    var cur = costEntry(sku), n = 0; cur.v = cur.v || {};
    sizes.forEach(function (z) { var k = E.vKey(z); if (k && !cur.v[k]) { cur.v[k] = { c: null }; n++; } });
    if (!n) return 0;
    W().costs[sku] = cur; persist('costs'); recompute(); renderChrome();
    return n;
  }
  // Remove a size: only while it has no price history, so old months keep the price they were costed at
  function dropVariant(sku, size) {
    var cur = costEntry(sku), key = E.vKey(size);
    if (!cur.v || !cur.v[key]) return false;
    if (E.hasPrice(cur.v[key])) { toast('This size has a price history that old months use. Clear its price to stop using it from today.', 6000); return false; }
    delete cur.v[key]; if (!Object.keys(cur.v).length) delete cur.v;
    if (costBlank(cur)) delete W().costs[sku]; else W().costs[sku] = cur;
    persist('costs'); recompute(); renderChrome();
    return true;
  }
  function setCost(sku, field, raw) {
    var w = W(), empty = String(raw).trim() === '', v;
    if (field === 'k') {
      v = empty ? null : String(raw);
    } else if (field === 'b') {
      v = empty ? null : Math.max(0, Math.min(40, +raw || 0));
    } else if (field === 'n') {
      v = empty ? null : E.cleanNum(raw);
      if (v !== null && !(v >= 1 && v <= 50 && Math.round(v) === v)) { toast('Pieces must be a whole number from 1 to 50'); return false; }
    } else {
      v = empty ? null : toPaise(raw);
      if (v !== null && v < 0) { toast('Cost cannot be negative'); return false; }
      if (!empty && v === null) { toast('Enter a number, like 128 or 128.50'); return false; }
    }
    var cur = costEntry(sku);
    if (field === 'c') E.setCostAt(cur, v, priceFrom()); else cur[field] = v;
    if (costBlank(cur)) delete w.costs[sku]; else w.costs[sku] = cur;
    persist('costs'); recompute(); renderChrome();
    return true;
  }
  function redrawCosts() { var box = $('#c-list'); if (box) { box.innerHTML = A.V.costRows(); trDom(box); if (A.V.costSummary) A.V.costSummary(); } }
  function refreshCostRow(el) {
    var row = el.closest('.crow'); if (!row) return;
    var sku = el.getAttribute('data-sku'), x = A.skuList().filter(function (s) { return s.sku === sku; })[0];
    if (x && A.V.costInfo) { var inf = row.querySelector('.info'); inf.innerHTML = A.V.costInfo(x); trDom(inf); }
    row.classList.toggle('miss', !E.hasCost(W().costs[sku]));
    if (A.V.costSummary) A.V.costSummary();
  }
  /* ---------------- price check state (not saved) ---------------- */
  A.pcState = function () {
    if (S.pc) return S.pc;
    var st = cfg(), d = hasData() && S.R.K.sales ? E.priceDefaults(S.R, S.RV, S.M, st, S.REC) : null;
    S.pc = Object.assign({ pay: 40000, n: 0, q: 1.2, tt: 0.006, gst: +st.defaultGst || 5, buy: +st.buyGst || 0, claim: st.taxCredits !== 'expense',
      retLoss: 12000, rtoLoss: 3000, rto: 0.15, ret: 0.1, loss: st.returnDefault === 'loss' ? 1 : 0 }, d || {}, { sku: '', cost: 20000, pcs: 1, target: 0, own: !!d });
    S.pc.pack = st.pack || 1000;
    S.pc.pay = Math.round(S.pc.pay / 100) * 100; // whole rupees, as the Supplier Panel shows it
    return S.pc;
  };
  /* A product's own numbers: its average payout, sale value, GST rate and return rates from the files; cost and packing from the Costs tab. */
  function pcSku(sku) {
    var x = S.R.skus.filter(function (s) { return s.sku === sku; })[0];
    if (!x) return;
    var st = cfg(), p = A.pcState();
    Object.assign(p, E.priceDefaults(S.R, S.RV, S.M, st, S.REC, sku), { sku: sku, own: true, pcs: x.pcs || 1 });
    p.pay = Math.round(p.pay / 100) * 100;
    var c = W().costs[sku] || W().costs[Object.keys(W().costs).filter(function (k) { return k.toUpperCase() === sku.toUpperCase(); })[0]];
    if (c && c.c != null) p.cost = +c.c;
    p.pack = c && c.p != null ? +c.p : (st.pack || 0);
    if (c && c.b != null) p.buy = +c.b;
  }
  function copyText(text, done) {
    function fallback() {
      var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast(done); } catch (e) { toast('Could not copy. Select the text and copy it.'); } t.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(done); }, fallback); else fallback();
  }

  // Ads profit by product: the products a campaign is for (settings.adMap)
  function adMap(key, change) {
    var st = W().settings, map = Object.assign({}, st.adMap || {}), l = change((map[key] || []).slice());
    if (l.length) map[key] = l; else delete map[key];
    st.adMap = map; persist('settings');
    S.adOpen = true; // the list stays open while the seller is matching
    render();
    var next = document.querySelectorAll('#ads-by-product select');
    for (var i = 0; i < next.length; i++) if (next[i].getAttribute('data-k') === key) { next[i].focus({ preventScroll: true }); break; }
  }
  var ACT = {
    tab: function (el) { setTab(el.getAttribute('data-tab')); },
    demo: startDemo,
    endDemo: endDemo,
    basis: function (el) { S.sel.basis = el.getAttribute('data-v'); saveUi(); refresh(); },
    plat: function (el) { S.plat = el.getAttribute('data-v') || ''; saveUi(); refresh(); },
    adrm: function (el) { adMap(el.getAttribute('data-k'), function (l) { return l.filter(function (s) { return s !== el.getAttribute('data-sku'); }); }); },
    forgetMap: function (el) {
      var st = W().settings, k = el.getAttribute('data-k'), maps = Object.assign({}, st.maps || {});
      delete maps[k]; st.maps = maps; persist('settings'); render();
      toast('Forgotten. Add a file of that layout again to pick its columns.');
    },
    xlsx: function (el) { A.markDl(); exportFile('xlsx', el); },
    pdf: function (el) { A.markDl(); exportFile('pdf', el); },
    pdfEasy: function (el) { A.markDl(); exportFile('easy', el); },
    share: function () { A.shareSummary(); },
    lang: function (el) { setLang(el.getAttribute('data-v')); },
    unlock: function () { askAccess('pnl'); },
    taxgo: function () { var d = document.getElementById('gst-more'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
    stepsHide: function () { try { localStorage.setItem('hisaab:steps', '1'); } catch (e) { /* ignore */ } refresh(); },
    plMode: function (el) {
      var v = el.getAttribute('data-v') === 'full' ? 'full' : 'simple';
      try { localStorage.setItem('hisaab:plv', v); } catch (e) { /* ignore */ }
      stopSay(); render(); window.scrollTo(0, 0);
    },
    perChip: function (el) {
      var v = el.getAttribute('data-v');
      if (v === 'custom') return;
      if (v === 'all') S.sel.mode = 'all'; else { S.sel.mode = 'month'; S.sel.m = v; }
      stopSay(); refresh();
    },
    say: function (el) {
      if (!window.speechSynthesis) return;
      if (speechSynthesis.speaking) { stopSay(); return; }
      var root = document.getElementById('p-pl');
      var text = [].map.call(root ? root.querySelectorAll('[data-say]') : [], function (n) { return n.textContent.replace(/\s+/g, ' ').trim(); })
        .filter(Boolean).map(function (t) { return /[.?!\u0964]$/.test(t) ? t : t + '.'; }).join(' ')
        .replace(/[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE0F\u200D]/g, '').replace(/[\u2212+] /g, '');
      try {
        var u = new SpeechSynthesisUtterance(text), hi = LANG === 'hi';
        u.lang = hi ? 'hi-IN' : 'en-IN'; u.rate = hi ? 0.9 : 0.95;
        var vs = speechSynthesis.getVoices().filter(function (v) { return v.lang && v.lang.toLowerCase().replace('_', '-').indexOf(hi ? 'hi' : 'en-in') === 0; });
        if (vs[0]) u.voice = vs[0];
        u.onend = u.onerror = function () { el.setAttribute('aria-pressed', 'false'); };
        speechSynthesis.cancel(); speechSynthesis.speak(u);
        el.setAttribute('aria-pressed', 'true');
      } catch (e) { /* no voice on this phone */ }
    },
    rmFile: function (el) {
      var id = el.getAttribute('data-id');
      if (S.demo) return;
      S.real.files = S.real.files.filter(function (f) { return f.id !== id; });
      saveFiles(); refresh(); toast('File removed');
    },
    clearFiles: function () {
      if (S.demo) { endDemo(); return; }
      if (!ask('Remove all uploaded files from this device? Costs, expenses and settings stay.')) return;
      S.real.files = []; saveFiles(); refresh(); toast('Uploaded files removed');
    },
    resetAll: function () {
      if (!ask('Erase uploaded files, costs, expenses, return marks and settings? This cannot be undone.')) return;
      S.demo = null;
      S.real = { files: [], settings: Object.assign({}, E.DEFAULTS), costs: {}, expenses: [], marks: {}, ts: {} };
      saveFiles(); DOCS.forEach(function (d) { lsDel(d); persist(d); });
      refresh(); toast('Everything erased');
    },
    rcb: function (el) { S.rc.b = el.getAttribute('data-b'); S.rc.n = 60; render(); },
    rcgo: function (el) {
      var b = el.getAttribute('data-b');
      if (b === 'returned') { try { localStorage.setItem('hisaab:rv', '1'); } catch (e) { /* ignore */ } }
      if (b === 'claims') { S.rc.ct = ''; b = 'all'; }
      S.rc.b = b; S.rc.n = 60; S.rc.q = ''; setTab('rc');
    },
    clt: function (el) { S.rc.ct = el.getAttribute('data-v'); render(); },
    copyTicket: function (el) { var c = A.claimsData().list[+el.getAttribute('data-i')]; if (c) copyText(c.ticket, 'Ticket text copied. Paste it in ' + (c.pl ? E.platName(c.pl, S.M.pnames) : 'Meesho') + ' support.'); },
    rvf: function (el) { S.rc.rv = el.getAttribute('data-v'); render(); },
    rtd: function (el) { (S.rt || (S.rt = { dim: '', sku: '' })).dim = el.getAttribute('data-v'); render(); },
    rtall: function () { var r = S.rt || (S.rt = { dim: '', sku: '' }); r.all = !r.all; render(); },
    copyRec: function (el) { var it = A.recovData().list[+el.getAttribute('data-i')]; if (it && it.ticket) copyText(it.ticket, 'Ticket text copied. Paste it in ' + (it.pl ? E.platName(it.pl, S.M.pnames) : 'Meesho') + ' support.'); },
    copyRecAll: function () {
      var D = A.recovData(), v = S.rc.rv, list = D.list.filter(function (it) { return it.ticket && (!v || it.verdict === v); });
      copyText(list.map(function (it, i) { return (i + 1) + '. ' + it.ticket; }).join('\n\n'), list.length + ' tickets copied.');
    },
    copyClaims: function () {
      var C = A.claimsData(), t = S.rc.ct, list = C.list.filter(function (c) { return !t || c.type === t; });
      copyText(list.map(function (c, i) { return (i + 1) + '. ' + c.ticket; }).join('\n\n'), list.length + ' tickets copied.');
    },
    goalEdit: function () { S.goalEdit = true; render(); },
    rcMore: function () { S.rc.n += 60; render(); },
    fillSame: function () {
      var gr = fillGroup(), c = toPaise($('#fl-c').value), onlyEmpty = $('#fl-e').checked, w = W();
      if (c === null || c < 0) { toast('Enter the cost per piece in rupees'); return; }
      var plan = A.skuList().filter(function (x) { return groupMatch(x, gr.g, gr.q) && !(onlyEmpty && E.hasCost(w.costs[x.sku])); })
        .map(function (x) { return { sku: x.sku, c: c }; });
      var n = fillCosts('same cost', plan);
      toast(n ? 'Cost set for ' + n + ' SKU' + (n > 1 ? 's' : '') : 'No SKU to fill in this group');
    },
    fillPct: function () {
      var gr = fillGroup(), pct = E.cleanNum($('#fl-pct').value), onlyEmpty = $('#fl-e').checked, w = W(), noPrice = 0, plan = [];
      if (pct === null || pct <= 0 || pct >= 100) { toast('Enter a percentage between 1 and 99'); return; }
      A.skuList().forEach(function (x) {
        if (!groupMatch(x, gr.g, gr.q) || (onlyEmpty && E.hasCost(w.costs[x.sku]))) return;
        if (!x.price) { noPrice++; return; }
        plan.push({ sku: x.sku, c: Math.round(x.price * pct / 100 / (x.pcs || 1)) });
      });
      var n = fillCosts(pct + '% of the buyer price', plan);
      toast(n ? 'Cost set for ' + n + ' SKU' + (n > 1 ? 's' : '') + (noPrice ? '. ' + noPrice + ' have no sale price yet' : '') : 'No SKU with a sale price to fill', 5000);
    },
    fillSimilar: function () {
      var w = W(), list = A.skuList(), fam = {}, name = {}, plan = [];
      list.forEach(function (x) {
        var c = w.costs[x.sku]; if (!c || c.c == null || E.hasVariants(c)) return;
        var f = familyOf(x.sku); (fam[f] = fam[f] || []).push(c.c);
        if (x.pn) { var k = x.pn.toLowerCase(); (name[k] = name[k] || []).push(c.c); }
      });
      list.forEach(function (x) {
        var c = w.costs[x.sku]; if (E.hasCost(c)) return;
        var from = (x.pn && name[x.pn.toLowerCase()]) || fam[familyOf(x.sku)];
        if (from && from.length) plan.push({ sku: x.sku, c: median(from) });
      });
      var n = fillCosts('copy from similar SKUs', plan);
      toast(n ? 'Copied costs to ' + n + ' similar SKU' + (n > 1 ? 's' : '') : 'No similar SKUs found. Give one size or colour a cost first.', 5000);
    },
    fillPaste: function () {
      var r = parsePasted($('#fl-paste').value);
      if (!r.rows.length) { toast('Paste rows like: SKU, cost per piece (copied from Excel)'); return; }
      var n = fillCosts('pasted list', r.rows);
      toast(n + ' cost' + (n > 1 ? 's' : '') + ' saved' + (r.bad ? '. ' + r.bad + ' line' + (r.bad > 1 ? 's' : '') + ' skipped (no cost)' : ''), 5000);
    },
    vtoggle: function (el) { var k = el.getAttribute('data-sku'); S.cf.open[k] = !S.cf.open[k]; redrawCosts(); },
    vadd: function (el) {
      var row = el.closest('.crow'), inp = row && row.querySelector('input[data-vnew]'), k = el.getAttribute('data-sku'), z = inp ? E.vKey(inp.value) : '';
      if (!z) { toast('Write the size first, like M, XL or 32'); return; }
      if (!addVariants(k, [z])) toast('That size is already there');
      S.cf.open[k] = true; redrawCosts();
    },
    vauto: function (el) {
      var k = el.getAttribute('data-sku'), x = A.skuList().filter(function (s) { return s.sku === k; })[0];
      var n = x ? addVariants(k, Object.keys(x.sizes || {})) : 0;
      toast(n ? n + ' size' + (n > 1 ? 's' : '') + ' added. Type the purchase price of each.' : 'No new size in your orders', 4000);
      S.cf.open[k] = true; redrawCosts();
    },
    vcopy: function (el) {
      var k = el.getAttribute('data-sku'), c = costEntry(k), src = Object.keys(c.v || {}).sort(E.sizeCmp).filter(function (z) { return c.v[z].c != null; })[0], n = 0;
      if (!src) return;
      Object.keys(c.v).forEach(function (z) { if (c.v[z].c == null) { E.setCostAt(c.v[z], c.v[src].c, priceFrom()); n++; } });
      W().costs[k] = c; persist('costs'); recompute(); renderChrome();
      toast(rs(c.v[src].c, true) + ' set for ' + n + ' size' + (n > 1 ? 's' : '') + ' (copied from ' + src + ')', 4000); redrawCosts();
    },
    vdel: function (el) { if (dropVariant(el.getAttribute('data-sku'), el.getAttribute('data-size'))) redrawCosts(); },
    fillMode: function (el) { S.cf.mode = el.getAttribute('data-v'); render(); },
    fillUndo: function () {
      if (!lastFill) return;
      W().costs = lastFill.before; var l = lastFill.label; lastFill = null;
      persist('costs'); refresh(); toast('Undone: ' + l);
    },
    costExport: exportCosts,
    addExp: function () {
      var name = E.txt($('#ex-n').value), a = toPaise($('#ex-a').value), how = $('#ex-w').value, m = $('#ex-m').value;
      if (!name) { toast('Write what the expense is for'); return; }
      if (a === null || a <= 0) { toast('Enter the amount in rupees'); return; }
      var w = W();
      w.expenses.push({ id: E.uid('x'), name: name, amt: a, when: how === 'monthly' ? 'monthly' : m });
      persist('expenses'); refresh(); toast('Expense added');
    },
    rmExp: function (el) {
      var id = el.getAttribute('data-id'), w = W();
      w.expenses = w.expenses.filter(function (e) { return e.id !== id; });
      persist('expenses'); refresh();
    },
    backup: backup,
    theme: function (el) { var v = el.getAttribute('data-v'); if (v === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', v); lsSet('theme', v); render(); },
    print: function () { window.print(); }
  };
  var CH = {
    per: function (el) {
      var v = el.value;
      if (v === 'all') S.sel.mode = 'all';
      else if (v === 'custom') {
        S.sel.mode = 'custom';
        if (!S.sel.from || !S.sel.to) { S.sel.from = S.per.from > '1990' ? S.per.from : ''; S.sel.to = S.per.to > '1990' ? S.per.to : ''; }
      } else { S.sel.mode = 'month'; S.sel.m = v.slice(2); }
      refresh();
    },
    from: function (el) { S.sel.from = el.value; if (S.sel.from && S.sel.to) refresh(); },
    to: function (el) { S.sel.to = el.value; if (S.sel.from && S.sel.to) refresh(); },
    cost: function (el) { if (setCost(el.getAttribute('data-sku'), 'c', el.value)) refreshCostRow(el); },
    vcost: function (el) {
      var k = el.getAttribute('data-sku'), z = el.getAttribute('data-size');
      if (!setVariantCost(k, z, el.value)) return;
      refreshCostRow(el);
      var x = A.skuList().filter(function (s) { return s.sku === k; })[0], ln = el.closest('.vrow') && el.closest('.vrow').querySelector('.vsell');
      if (x && ln) { ln.innerHTML = A.sizeLine(x, W().costs[k] || {}, z); trDom(ln); }
    },
    pfrom: function (el) { S.cf.from = el.value; var b = $('#c-list'); if (b) { b.innerHTML = A.V.costRows(); trDom(b); } },
    cpack: function (el) { if (setCost(el.getAttribute('data-sku'), 'p', el.value)) refreshCostRow(el); },
    cbuy: function (el) { if (setCost(el.getAttribute('data-sku'), 'b', el.value)) refreshCostRow(el); },
    cpcs: function (el) { if (setCost(el.getAttribute('data-sku'), 'n', el.value)) refreshCostRow(el); else { var c = W().costs[el.getAttribute('data-sku')]; el.value = c && c.n != null ? c.n : ''; } },
    pack: function (el) {
      var v = el.value.trim() === '' ? 0 : toPaise(el.value);
      if (v === null || v < 0) { toast('Enter the packaging cost in rupees'); return; }
      W().settings.pack = v; persist('settings'); recompute(); renderChrome(); toast('Packaging cost saved');
    },
    cmiss: function (el) { S.cf.miss = el.checked; render(); },
    adadd: function (el) { if (el.value) adMap(el.getAttribute('data-k'), function (l) { return l.indexOf(el.value) < 0 ? l.concat(el.value) : l; }); },
    ccatf: function (el) { S.cf.cat = el.value; var box = $('#c-list'); if (box) { box.innerHTML = A.V.costRows(); trDom(box); } },
    ccat: function (el) { var sku = el.getAttribute('data-sku'), x = A.skuList().filter(function (s) { return s.sku === sku; })[0]; setCost(sku, 'k', x && el.value === x.autoCat ? '' : el.value); },
    flg: function () { var g = $('#fl-g'), q = $('#fl-q'); if (g && q) q.hidden = g.value !== 'text'; },
    cond: function (el) {
      var id = el.getAttribute('data-id'), w = W();
      w.marks[id] = el.value; persist('marks'); recompute(); renderChrome();
      el.classList.remove('def');
      var tag = el.parentNode.querySelector('.cond-hint'); if (tag) tag.remove();
    },
    set: function (el) {
      var k = el.getAttribute('data-k'), st = W().settings, v;
      if (el.type === 'checkbox') v = el.checked;
      else if (k === 'buyGst') v = +el.value || 0;
      else if (k === 'defaultGst' || k === 'overdueDays' || k === 'gwPct' || k === 'shipOwn') {
        v = el.value.trim() === '' && (k === 'gwPct' || k === 'shipOwn') ? 0 : E.cleanNum(el.value);
        if (v === null || v < 0 || (k === 'defaultGst' && v > 40) || (k === 'overdueDays' && v > 365) || (k === 'gwPct' && v > 10) || (k === 'shipOwn' && v > 2000)) { toast('Enter a valid number'); el.value = st[k]; return; }
      } else v = el.value;
      st[k] = v; persist('settings');
      if (k === 'buyGst') toast(v ? 'Goods counted as bought with a ' + v + '% GST bill' : 'Goods counted as bought without a GST bill');
      if (k === 'buyGst' || k === 'gstReg' || k === 'taxCredits' || k === 'returnDefault' || k === 'rtoDefault' || k === 'packFromSku' || k === 'gwPct' || k === 'shipOwn') refresh(); else { recompute(); renderChrome(); }
      toast('Saved');
    },
    exw: function (el) { var m = $('#ex-m-wrap'); if (m) m.hidden = el.value === 'monthly'; },
    goal: function (el) {
      var v = el.value.trim() === '' ? 0 : toPaise(el.value);
      if (v === null || v < 0) { toast('Enter the goal in rupees'); return; }
      var st = W().settings;
      if (v === (+st.goal || 0) && !S.goalEdit) return;
      st.goal = v; persist('settings'); S.goalEdit = false;
      // drawn again after the change has finished (the box is still focused now)
      setTimeout(render, 0); toast(v ? 'Goal saved' : 'Goal removed');
    },
    rtsku: function (el) { (S.rt || (S.rt = { dim: '', sku: '' })).sku = el.value; render(); },
    pcsku: function (el) { S.pc = null; A.pcState(); if (el.value) pcSku(el.value); render(); },
    pcgst: function (el) { A.pcState().gst = +el.value; pcOut(); },
    pcbuy: function (el) { A.pcState().buy = +el.value || 0; pcOut(); }
  };
  function pcOut() { var o = $('#pc-out'); if (o) { o.innerHTML = A.V.pcOut(); trDom(o); } }
  var IN = {
    rcq: function (el) { S.rc.q = el.value; S.rc.n = 60; var box = $('#rc-list'); if (box) { box.innerHTML = A.V.rcList(); trDom(box); } },
    cq: function (el) { S.cf.q = el.value; var box = $('#c-list'); if (box) { box.innerHTML = A.V.costRows(); trDom(box); } },
    pc: function (el) {
      var k = el.getAttribute('data-k'), p = A.pcState(), v = E.cleanNum(el.value);
      if (v === null || v < 0) return;
      if (k === 'pcs') p.pcs = Math.max(1, Math.round(v));
      else if (k === 'rto' || k === 'ret' || k === 'loss') p[k] = Math.min(100, v) / 100;
      else p[k] = Math.round(v * 100);
      pcOut();
    }
  };
  document.addEventListener('toggle', function (e) { if (e.target && e.target.id === 'pc-more') S.pcMore = e.target.open; }, true);
  var inT;
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    var f = ACT[el.getAttribute('data-act')]; if (!f) return;
    e.preventDefault(); f(el, e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'fin') { var picked = Array.prototype.slice.call(el.files || []); el.value = ''; addFiles(picked); return; }
    if (el.getAttribute && el.getAttribute('data-file') === 'costs') { if (el.files[0]) importCosts(el.files[0]); el.value = ''; return; }
    if (el.getAttribute && el.getAttribute('data-file') === 'restore') { if (el.files[0]) restore(el.files[0]); el.value = ''; return; }
    var k = el.getAttribute && el.getAttribute('data-ch'); if (k && CH[k]) CH[k](el, e);
  });
  document.addEventListener('input', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-in'); if (!k || !IN[k]) return;
    clearTimeout(inT); inT = setTimeout(function () { IN[k](el); }, 160);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('#ex-n, #ex-a')) { e.preventDefault(); ACT.addExp(); }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('#fl-q, #fl-c')) { e.preventDefault(); ACT.fillSame(); }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('#fl-pct')) { e.preventDefault(); ACT.fillPct(); }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-vnew]')) { e.preventDefault(); var vb = e.target.closest('.vadd').querySelector('[data-act="vadd"]'); if (vb) vb.click(); return; }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('.clist .inp')) { e.target.blur(); }
  });
  ['dragenter', 'dragover'].forEach(function (t) {
    document.addEventListener(t, function (e) { var d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    document.addEventListener(t, function (e) { var d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
  });
  document.addEventListener('drop', function (e) {
    var d = e.target.closest && e.target.closest('#drop');
    if (d) { e.preventDefault(); addFiles(Array.prototype.slice.call(e.dataTransfer.files || [])); }
  });
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  /* ---------------- inside PakkaBill ---------------- */
  function parentDoc() { try { return window.parent && window.parent !== window ? window.parent.document : null; } catch (e) { return null; } }
  function followParentTheme() {
    var pd = parentDoc(); if (!pd) return;
    var sync = function () {
      var t = pd.documentElement.getAttribute('data-theme');
      if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
    };
    sync();
    try { new MutationObserver(sync).observe(pd.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) { /* ignore */ }
  }
  function useParentFonts() {
    var pd = parentDoc(); if (!pd) return;
    try {
      var css = '';
      for (var i = 0; i < pd.styleSheets.length; i++) {
        var rules; try { rules = pd.styleSheets[i].cssRules; } catch (e) { continue; }
        for (var j = 0; j < rules.length; j++) if (rules[j].type === 5 && /PB Hind/.test(rules[j].cssText)) css += rules[j].cssText + '\n';
      }
      if (!css) return;
      var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      document.documentElement.classList.add('pbfonts');
    } catch (e) { /* ignore */ }
  }
  function readShop() {
    return new Promise(function (res) {
      var done = false; function fin(v) { if (!done) { done = true; res(v); } }
      setTimeout(function () { fin(null); }, 3000);
      try {
        var rq = indexedDB.open('pakkabill', 1);
        rq.onupgradeneeded = function () { rq.transaction.abort(); }; // never create PakkaBill's database from here
        rq.onerror = function () { fin(null); };
        rq.onsuccess = function () {
          var db = rq.result;
          try { var g = db.transaction('kv').objectStore('kv').get('business'); g.onsuccess = function () { fin(g.result || null); db.close(); }; g.onerror = function () { fin(null); db.close(); }; }
          catch (e) { db.close(); fin(null); }
        };
      } catch (e) { fin(null); }
    }).then(function (b) {
      if (b) return b;
      try { return JSON.parse(localStorage.getItem('pakkabill:business') || 'null'); } catch (e) { return null; }
    });
  }
  function shopDefaults() {
    return readShop().then(function (b) {
      if (!b) return;
      var st = S.real.settings, changed = false;
      if (!st.biz && String(b.name || '').trim()) { st.biz = String(b.name).trim(); changed = true; }
      if (!st.gstin && String(b.gstin || '').trim()) { st.gstin = String(b.gstin).trim().toUpperCase(); changed = true; }
      if (changed && !S.demo) render();
    });
  }

  /* ---------------- boot ---------------- */
  async function boot() {
    if (EMBED) { followParentTheme(); useParentFonts(); }
    else { var th = lsGet('theme'); if (th === 'light' || th === 'dark') document.documentElement.setAttribute('data-theme', th); }
    loadLocal();
    recompute();
    var t0 = ''; try { t0 = sessionStorage.getItem(LS + 'tab') || ''; } catch (e) { t0 = ''; }
    S.tab = 'data'; render();
    var files = await idbGet('files');
    if (Array.isArray(files) && files.length && !S.demo) { S.real.files = files; recompute(); }
    S.tab = (t0 && tabs().some(function (t) { return t[0] === t0; })) ? t0 : (hasData() ? (A.owner() ? 'health' : 'pl') : 'data');
    if (!hasData() && (S.tab === 'pl' || S.tab === 'rc')) S.tab = 'data';
    render();
    if (EMBED) shopDefaults(); else initRemote();
  }
  A.boot = boot;
}
