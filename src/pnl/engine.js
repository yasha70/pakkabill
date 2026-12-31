/* Hisaab engine: Meesho payment-report parsing, calibration, P&L and reconciliation.
   Pure functions. All money is integer paise so every total ties to the paisa. */
(function (root, factory) {
  var E = factory();
  if (typeof module === 'object' && module.exports) module.exports = E; else root.HE = E;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TOL = 100; // a row "matches" when components explain Final Settlement within Rs 1

  /* ---------------- text, numbers, dates ---------------- */
  function txt(v) { return String(v == null ? '' : v).replace(/[\u00a0\s]+/g, ' ').trim(); }
  function h(v) { return txt(v).toLowerCase(); }
  function slug(v) { return h(v).replace(/%/g, ' pct').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'col'; }

  function cleanNum(v) {
    if (v == null) return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v === 'boolean') return null;
    var s = String(v).trim();
    if (!s) return null;
    s = s.replace(/[\u2212\u2012\u2013\u2014]/g, '-');
    var neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1).trim(); }
    // bank-style "12.50 Dr" is money out, "12.50 Cr" money in
    var dc = /^(.*?)\s*(dr|cr)\.?$/i.exec(s);
    if (dc && /\d/.test(dc[1])) { if (dc[2].toLowerCase() === 'dr') neg = !neg; s = dc[1]; }
    s = s.replace(/\u20b9|rs\.?|inr/gi, '').replace(/[,\s\u00a0]/g, '').replace(/%$/, '');
    if (/^[0-9.]+-$/.test(s)) { neg = !neg; s = s.slice(0, -1); }
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return null;
    var n = parseFloat(s);
    if (!isFinite(n)) return null;
    return neg ? -n : n;
  }
  function paise(n) { return n == null ? 0 : Math.round(n * 100 + (n >= 0 ? 1e-9 : -1e-9)); }

  var MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  var MNAME = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function ymd(y, m, d) {
    if (!(y >= 1990 && y <= 2100) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= dim(y, m))) return '';
    return y + '-' + pad(m) + '-' + pad(d);
  }
  function toDate(v) {
    if (v == null || v === '') return '';
    if (typeof v === 'number') {
      if (v > 20000 && v < 80000) {
        var t = new Date(Math.round((Math.floor(v) - 25569) * 864e5));
        return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
      }
      return '';
    }
    if (v instanceof Date) return isNaN(v) ? '' : ymd(v.getFullYear(), v.getMonth() + 1, v.getDate());
    var s = txt(v), m;
    if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return ymd(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})(?!\d)/))) {
      var a = +m[1], b = +m[2], y = +m[3];
      if (y < 100) y += 2000;
      if (b > 12 && a <= 12) return ymd(y, a, b); // month-first only when unambiguous
      return ymd(y, b, a); // Indian day-first
    }
    if ((m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s\-\/]+([a-z]{3,9})\.?[\s,\-\/]+(\d{2,4})/i))) {
      var mo = MON[m[2].toLowerCase().slice(0, 3)], yy = +m[3];
      if (yy < 100) yy += 2000;
      return mo ? ymd(yy, mo, +m[1]) : '';
    }
    if ((m = s.match(/^([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i))) {
      var mo2 = MON[m[1].toLowerCase().slice(0, 3)];
      return mo2 ? ymd(+m[3], mo2, +m[2]) : '';
    }
    if (/^\d{5}(\.\d+)?$/.test(s)) return toDate(parseFloat(s));
    return '';
  }
  function lastDateIn(v) {
    var s = txt(v);
    var re = /\d{4}-\d{1,2}-\d{1,2}|\d{1,2}(?:st|nd|rd|th)?[\s\-\/][A-Za-z]{3,9}\.?[\s,\-\/]+\d{2,4}|[A-Za-z]{3,9}\.? \d{1,2},? \d{4}|\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}|\d{1,2}-\d{1,2}-\d{4}/g;
    var all = s.match(re) || [], best = '';
    for (var i = 0; i < all.length; i++) { var d = toDate(all[i]); if (d && d > best) best = d; }
    return best;
  }
  function dnum(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5; }
  function addDays(s, n) { var t = new Date((dnum(s) + n) * 864e5); return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  function diffDays(a, b) { return Math.round(dnum(b) - dnum(a)); }
  function monthStart(m) { return m.slice(0, 7) + '-01'; }
  function monthEnd(m) { return m.slice(0, 7) + '-' + pad(dim(+m.slice(0, 4), +m.slice(5, 7))); }
  function nextMonth(m) { var y = +m.slice(0, 4), mo = +m.slice(5, 7) + 1; if (mo > 12) { mo = 1; y++; } return y + '-' + pad(mo); }
  function daysInMonth(m) { return dim(+m.slice(0, 4), +m.slice(5, 7)); }
  function fmtDate(d) { return d ? (+d.slice(8, 10)) + ' ' + MNAME[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : ''; }
  function fmtMonth(m) { return m ? MNAME[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4) : ''; }

  /* Indian digit grouping without relying on ICU: 12,34,567.89 */
  function grp(s) { if (s.length <= 3) return s; var last = s.slice(-3), rest = s.slice(0, -3); return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last; }
  function money(p, opt) {
    opt = opt || {};
    p = Math.round(+p || 0);
    var neg = p < 0, a = Math.abs(p);
    if (opt.noPaise) a = Math.round(a / 100) * 100; // whole rupees are rounded, not cut: 75.99 is 76
    var r = Math.floor(a / 100), ps = a % 100;
    if (!a) neg = false;
    var s = grp(String(r)) + (opt.noPaise ? '' : '.' + pad(ps));
    if (opt.sym) s = opt.sym + s;
    if (!neg) return s;
    return opt.paren ? '(' + s + ')' : '-' + s;
  }

  /* ---------------- statuses ---------------- */
  var RANK = { '': 0, OTHER: 1, TRANSIT: 2, DELIVERED: 3, EXCHANGE: 4, CANCELLED: 5, RTO: 6, RETURN: 7, LOST: 8 };
  function normSt(s) {
    var u = ' ' + String(s == null ? '' : s).toUpperCase().replace(/[^A-Z]+/g, ' ').trim() + ' ';
    if (!u.trim()) return '';
    if (/LOST/.test(u)) return 'LOST';
    if (/CANCEL/.test(u)) return 'CANCELLED';
    if (/RTO|RETURN TO ORIGIN|RETURNED TO ORIGIN/.test(u)) return 'RTO';
    if (/EXCHANGE/.test(u)) return 'EXCHANGE';
    if (/RETURN/.test(u)) return 'RETURN';
    if (/UNDELIVER|NOT DELIVER| NDR |FAILED/.test(u)) return 'TRANSIT';
    if (/DELIVER/.test(u)) return 'DELIVERED';
    if (/SHIP|TRANSIT|DISPATCH|PICK|READY|MANIFEST|OUT FOR|PENDING|HOLD|PLACED|ACCEPT|PACK| NEW |PROCESS|CONFIRM/.test(u)) return 'TRANSIT';
    return 'OTHER';
  }
  var ST_LABEL = { '': 'No status', OTHER: 'Other', TRANSIT: 'In transit', DELIVERED: 'Delivered', EXCHANGE: 'Exchanged', CANCELLED: 'Cancelled', RTO: 'RTO', RETURN: 'Customer return', LOST: 'Lost' };

  /* ---------------- column classification ---------------- */
  var CATL = {
    comm: 'Commission', shipfwd: 'Shipping charges', shipret: 'Return / RTO shipping',
    shipadj: 'GST compensation on shipping', fees: 'Platform & other fees', support: 'Other support services',
    penalty: 'Penalties', other: 'Other deductions',
    sale: 'Sales', ret: 'Returns', tcs: 'TCS', tds: 'TDS', comp: 'Compensation', claims: 'Claims', recovery: 'Recovery'
  };
  var CHARGE_CATS = ['comm', 'shipfwd', 'shipret', 'shipadj', 'fees', 'support', 'penalty', 'other'];

  function classify(lbl) {
    var s = h(lbl), cat;
    if (/sale\s*return|return\s*amount|refund/.test(s)) cat = 'ret';
    else if (/total\s*sale|sale\s*amount|gross\s*sale/.test(s)) cat = 'sale';
    else if (/\btcs\b/.test(s)) cat = 'tcs';
    else if (/\btds\b/.test(s)) cat = 'tds';
    else if (/gst\s*compensation/.test(s)) cat = 'shipadj';
    else if (/return\s*shipping|\brto\b|reverse\s*shipping|return\s*logistic/.test(s)) cat = 'shipret';
    else if (/shipping|delivery\s*charge|logistic/.test(s)) cat = 'shipfwd';
    else if (/commission/.test(s)) cat = 'comm';
    else if (/support\s*service|waiver/.test(s)) cat = 'support';
    else if (/penalt/.test(s)) cat = 'penalty';
    else if (/fee|premium|platform|charge/.test(s)) cat = 'fees';
    else if (/recover/.test(s)) cat = 'recovery';
    else if (/compensation/.test(s)) cat = 'comp';
    else if (/claim/.test(s)) cat = 'claims';
    else cat = 'other';
    var gst = 'none';
    if (cat === 'sale' || cat === 'ret') gst = 'sale';
    else if (['tcs', 'tds', 'comp', 'claims', 'recovery', 'shipadj'].indexOf(cat) < 0) {
      if (/\bgst on\b/.test(s) || s === 'gst' || /^gst amount/.test(s)) gst = 'pure';
      else if (/\binc(l|luding)?\b\.?\s*(of\s*)?(gst|taxes|tax)/.test(s)) gst = 'incl';
    }
    return { cat: cat, gst: gst };
  }
  function gstPart(v, mode) {
    if (mode === 'incl') return Math.round(v * 18 / 118);
    if (mode === 'pure') return v;
    return 0;
  }

  /* ---------------- sheet detection ---------------- */
  function findCol(H, res, ex) {
    for (var r = 0; r < res.length; r++)
      for (var j = 0; j < H.length; j++)
        if (H[j] && res[r].test(H[j]) && !(ex && ex.test(H[j]))) return j;
    return -1;
  }
  function detect(rows, sheetName, cfg) {
    var sn = h(sheetName), lim = Math.min(rows.length, 30), maps = cfg && cfg.maps, hint = '';
    for (var i = 0; i < lim; i++) {
      var cells = (rows[i] || []).map(h);
      var has = function (re) { for (var k = 0; k < cells.length; k++) if (re.test(cells[k])) return true; return false; };
      if (has(/sub\s*order/) && has(/final\s*settlement/)) return { type: 'pay', hr: i };
      // Flipkart's settled transactions: before the sheet-name rules below, as Flipkart also names a sheet TCS_Recovery
      if (has(/order\s*item\s*id/) && has(/settlement\s*value/)) return { type: 'pay', hr: i, plat: 'flipkart' };
      if (has(/neft\s*id/) && has(/settlement\s*value/)) return { type: 'fkx', hr: i, plat: 'flipkart' };
      if (has(/\bads?\s*cost/) && (has(/campaign/) || has(/deduction/))) return { type: 'ads', hr: i };
      if (has(/referral/) && has(/amount/)) return { type: 'ref', hr: i };
      if (/compensation|recovery/.test(sn) && has(/amount/)) return { type: 'adj', hr: i };
      if (has(/sub\s*order/) && (has(/reason\s*for\s*credit/) || has(/packet\s*id/) || has(/supplier\s*(listed|discounted)\s*price/) || has(/customer\s*state/) || has(/order\s*status/) || (has(/order\s*date/) && has(/status/)))) return { type: 'ord', hr: i };
      // Amazon: the settlement flat file (V2), and the transaction view or date range report
      if (has(/^settlement[\s_-]*id$/) && has(/^amount[\s_-]*type$/) && has(/^amount[\s_-]*description$/)) return { type: 'amzv2', hr: i, plat: 'amazon' };
      if ((has(/transaction\s*type/) || has(/^type$/)) && has(/order\s*id/) && has(/^total/) && (has(/amazon\s*fees?|selling\s*fees?|fba\s*fees?/) || has(/product\s*(sales|charges)/)))
        return { type: 'amzr', hr: i, plat: 'amazon' };
      // Shopify: the orders export, and the Shopify Payments transactions export
      if (has(/^name$/) && has(/financial\s*status/) && has(/lineitem\s*(quantity|name|price)/)) return { type: 'shop', hr: i, plat: 'shopify' };
      if (has(/payout\s*(id|date|status)/) && has(/^fee$/) && has(/^net$/) && has(/^order$/)) return { type: 'shoppay', hr: i, plat: 'shopify' };
      // a layout whose columns the seller picked before
      if (maps) { var sg = sigOf(rows[i]); if (sg && maps[sg]) return { type: 'gen', hr: i, map: maps[sg], plat: maps[sg].pl }; }
      if (!hint) hint = hintOf(cells);
    }
    return hint ? { type: 'skip', hr: -1, hint: hint } : { type: 'skip', hr: -1 };
  }
  function digitCount(s) { var m = String(s).match(/\d/g); return m ? m.length : 0; }

  /* ---------------- Order Payments ---------------- */
  var NONCOMP = /date|\bid\b|\bno\b|number|awb|%|percent|\brate\b|listing\s*price|quantity|\bqty\b|reason|status|type|name|sku|state|final\s*settlement|\bsize\b|hsn|invoice|packet|catalog|pincode|\butr\b|remark/;

  /* The column words of a platform's settlement sheet: one row per order item and payment, with the
     amount paid for it and the columns that make it up. Meesho's Order Payments sheet is the default;
     the other platforms below give their own words (and a few rules) and use the same reader. */
  var PROF_MEESHO = {
    id: [/^sub\s*order\s*(no|number|id)?\.?$/, /sub\s*order/], od: [/^order\s*date/, /order\s*date/], dd: [/dispatch\s*date/, /shipped\s*date/],
    pd: [/payment\s*date/, /settlement\s*date/, /paid\s*(on|date)/], st: [/live\s*order\s*status/, /order\s*status/, /status/],
    sku: [/supplier\s*sku/, /\bsku\b/], pn: [/product\s*name/, /^product$/], g: [/product\s*gst/, /gst\s*(%|rate|pct|percent)/],
    q: [/^quantity/, /quantity|\bqty\b/], tx: [/transaction\s*id/, /\butr\b/, /transaction/], f: [/final\s*settlement/],
    lp: [/listing\s*price/], pt: [/price\s*type/], wrc: [/recover(y|ies)?\s*reason/, /reason\s*for\s*recover/],
    wcl: [/claims?\s*reason/, /reason\s*for\s*claim/], wcp: [/compensation\s*reason/, /reason\s*for\s*compensation/]
  };
  var PCOLS = ['id', 'od', 'dd', 'pd', 'st', 'sku', 'pn', 'g', 'q', 'tx', 'f', 'lp', 'pt', 'wrc', 'wcl', 'wcp', 'on'];

  function parsePay(rows, hr, sheetName, cfg, prof) {
    var P = prof || PROF_MEESHO, pl = P.pl || '';
    var raw = (rows[hr] || []).map(txt), H = raw.map(h);
    // a column is found by its words, or given by its position (a column the seller picked)
    var c = {};
    PCOLS.forEach(function (k) { var v = P[k]; c[k] = typeof v === 'number' ? v : v ? findCol(H, v) : -1; });
    var idCols = {};
    for (var key0 in c) if (c[key0] >= 0) idCols[c[key0]] = 1;
    (P.info || []).forEach(function (j) { idCols[j] = 1; });

    var data = [], skipped = 0, minD = P.minDigits != null ? P.minDigits : 5;
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length) continue;
      var idv = txt(r[c.id]);
      if (!idv) continue;
      if (digitCount(idv) < minD || cleanNum(r[c.f]) === null || (pl && /^(grand\s*)?(sub\s*)?totals?\b/i.test(idv))) { skipped++; continue; }
      data.push(r);
    }

    var comps = [], seen = {};
    for (var j = 0; j < H.length; j++) {
      if (idCols[j] || !H[j] || ((NONCOMP.test(H[j]) || (P.skip && P.skip.test(H[j]))) && !(P.keep && P.keep.indexOf(j) >= 0))) continue;
      var ne = 0, nn = 0;
      for (var d = 0; d < data.length; d++) {
        var v = data[d][j];
        if (v === '' || v == null) continue;
        ne++;
        if (cleanNum(v) !== null) nn++;
      }
      if (!ne || nn / ne < 0.9) continue;
      var key = (pl ? pl + '.' : '') + slug(raw[j]);
      if (seen[key]) { var k2 = 2; while (seen[key + '#' + k2]) k2++; key = key + '#' + k2; }
      seen[key] = 1;
      var cl = (P.cls && P.cls(raw[j], j)) || classify(raw[j]);
      comps.push({ j: j, key: key, label: raw[j], cat: cl.cat, gst: cl.gst, dup: key.indexOf('#') > 0 });
    }

    var n = data.length, m = comps.length;
    var F = new Array(n), A = [];
    for (var k = 0; k < m; k++) A.push(new Array(n));
    for (var i2 = 0; i2 < n; i2++) {
      F[i2] = paise(cleanNum(data[i2][c.f]));
      for (var k3 = 0; k3 < m; k3++) A[k3][i2] = paise(cleanNum(data[i2][comps[k3].j]) || 0);
    }
    var best = calibrate(F, A, comps, P.pref ? P.pref(comps) : null);

    var reg = {}, recs = [], defG = +((cfg && cfg.defaultGst) || 5), pdFallback = 0;
    comps.forEach(function (cc) { reg[cc.key] = { label: cc.label, cat: cc.cat, gst: cc.gst }; });
    for (var i3 = 0; i3 < n; i3++) {
      var row = data[i3];
      var q = Math.abs(cleanNum(row[c.q]) || 0) || 1;
      var g = cleanNum(row[c.g]);
      if (g != null && g > 0 && g < 1) g = g * 100;
      if (g == null || g < 0 || g > 40) g = defG;
      var rec = {
        id: txt(row[c.id]), st: txt(row[c.st]), od: toDate(row[c.od]), dd: toDate(row[c.dd]), pd: toDate(row[c.pd]),
        tx: txt(row[c.tx]), sku: txt(row[c.sku]), pn: txt(row[c.pn]), q: q, g: g, f: F[i3], a: {}, s: 0, r: 0, o: 0,
        lp: c.lp >= 0 ? paise(cleanNum(row[c.lp]) || 0) : 0, pt: txt(row[c.pt])
      };
      if (pl) {
        // another platform: its own order number for the screen, the platform in the id so orders never mix
        rec.pl = pl; rec.oid = rec.id; rec.id = pl + ':' + rec.id;
        if (c.on >= 0 && txt(row[c.on])) rec.on = txt(row[c.on]);
        if (P.stMap) rec.st = P.stMap(rec.st, row);
      }
      if (!rec.pd) { rec.pd = rec.dd || rec.od; pdFallback++; }
      var why = {}, wv;
      if ((wv = txt(row[c.wrc]))) why.rc = wv;
      if ((wv = txt(row[c.wcl]))) why.cl = wv;
      if ((wv = txt(row[c.wcp]))) why.cp = wv;
      if (why.rc || why.cl || why.cp) rec.why = why;
      var sum = 0;
      for (var k4 = 0; k4 < m; k4++) {
        if (!best.coef[k4]) continue;
        var val = best.coef[k4] * A[k4][i3];
        if (!val) continue;
        rec.a[comps[k4].key] = val;
        sum += val;
        if (comps[k4].cat === 'sale') rec.s += val;
        else if (comps[k4].cat === 'ret') rec.r += val;
      }
      rec.o = rec.f - sum;
      recs.push(rec);
    }
    return {
      type: 'pay', recs: recs, reg: reg, skipped: skipped, pdFallback: pdFallback,
      cal: { matched: best.s, total: n, cols: comps.map(function (cc, idx) { return { key: cc.key, label: cc.label, cat: cc.cat, gst: cc.gst, coef: best.coef[idx] }; }) }
    };
  }

  /* Find which columns (and signs) add up to Final Settlement on the most rows. A platform that knows
     its own sheet can give its likely answer (pref: one coefficient list, or several) to try first; on
     equal results the first start wins, so a known layout is kept when it fits. */
  function calibrate(F, A, comps, pref) {
    var n = F.length, m = comps.length;
    var hasNet = comps.some(function (c) { return /net\s*other\s*support/.test(h(c.label)); });
    function isBreak(c) { var s = h(c.label); return hasNet && /support\s*service|waiver/.test(s) && !/net\s*other\s*support|\bgst on\b/.test(s); }
    function isNet(c) { return /net\s*other\s*support/.test(h(c.label)); }
    var base = comps.map(function (c) { return (c.dup || isBreak(c)) ? 0 : 1; });
    var pre = !pref ? [] : typeof pref[0] === 'number' ? [pref] : pref;
    var starts = pre.concat([
      base,
      comps.map(function () { return 1; }),
      comps.map(function (c) { return isNet(c) ? 0 : 1; }),
      base.map(function (b, k) { return comps[k].cat === 'sale' || comps[k].cat === 'ret' ? b : -b; }),
      base.map(function (b, k) { return comps[k].cat === 'sale' ? b : -b; })
    ]);
    function evalRes(res) {
      var s = 0, err = 0;
      for (var i = 0; i < n; i++) { var a = Math.abs(res[i]); if (a <= TOL) s++; err += Math.min(a, 1e9); }
      return { s: s, err: err };
    }
    var best = null;
    starts.forEach(function (st) {
      var coef = st.slice(), res = F.slice();
      for (var k = 0; k < m; k++) if (coef[k]) for (var i = 0; i < n; i++) res[i] -= coef[k] * A[k][i];
      var cur = evalRes(res);
      for (var pass = 0; pass < 6; pass++) {
        var improved = false;
        for (var k2 = 0; k2 < m; k2++) {
          if (comps[k2].cat === 'sale') continue;
          var alts = [1, 0, -1];
          for (var ai = 0; ai < 3; ai++) {
            var alt = alts[ai];
            if (alt === coef[k2]) continue;
            var dlt = alt - coef[k2], s = 0, err = 0, col = A[k2];
            for (var i2 = 0; i2 < n; i2++) { var a = Math.abs(res[i2] - dlt * col[i2]); if (a <= TOL) s++; err += Math.min(a, 1e9); }
            if (s > cur.s) {
              for (var i3 = 0; i3 < n; i3++) res[i3] -= dlt * col[i3];
              coef[k2] = alt; cur = { s: s, err: err }; improved = true;
            }
          }
        }
        if (!improved) break;
      }
      if (!best || cur.s > best.s || (cur.s === best.s && cur.err < best.err)) best = { coef: coef.slice(), s: cur.s, err: cur.err };
    });
    if (!best) best = { coef: [], s: 0, err: 0 };
    return best;
  }

  /* ---------------- Ads, Referral, Compensation & Recovery ---------------- */
  function parseAds(rows, hr) {
    var raw = (rows[hr] || []).map(txt), H = raw.map(h);
    var c = {
      cid: findCol(H, [/campaign\s*id/, /campaign/]),
      dt: findCol(H, [/deduction\s*date/, /^date$/, /date/], /duration/),
      dur: findCol(H, [/deduction\s*duration/, /duration|period/]),
      tot: findCol(H, [/total\s*ads?\s*cost/, /^total/]),
      gst: findCol(H, [/^gst$/, /^gst\b/, /\bgst\b/], /incl|total|cost/),
      cost: findCol(H, [/ad\s*cost\s*incl/, /\bads?\s*cost/], /total/)
    };
    var tmp = [];
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length) continue;
      var t = c.tot >= 0 ? cleanNum(r[c.tot]) : null;
      if (t === null && c.tot < 0 && c.cost >= 0) { var a = cleanNum(r[c.cost]); if (a !== null) t = a + (cleanNum(r[c.gst]) || 0); }
      if (t === null || t === 0) continue;
      var dt = toDate(r[c.dt]);
      if (!dt && c.dur >= 0) dt = lastDateIn(r[c.dur]);
      tmp.push({ cid: txt(r[c.cid]), dt: dt, dur: txt(r[c.dur]), t: paise(t), g: c.gst >= 0 ? cleanNum(r[c.gst]) : null });
    }
    var pos = 0, neg = 0;
    tmp.forEach(function (x) { if (x.t > 0) pos++; else neg++; });
    var flip = pos > neg;
    tmp.forEach(function (x) {
      if (flip) x.t = -x.t;
      x.g = x.g === null ? Math.round(x.t * 18 / 118) : (x.t < 0 ? -1 : 1) * Math.abs(paise(x.g));
    });
    return { type: 'ads', recs: tmp, flipped: flip };
  }
  function parseAmt(rows, hr, type) {
    var raw = (rows[hr] || []).map(txt), H = raw.map(h);
    var c = {
      dt: findCol(H, [/payment\s*date/, /credit\s*date/, /deduction\s*date/, /date/]),
      amt: type === 'ref' ? findCol(H, [/net\s*referral\s*amount/, /net\s*amount/, /referral\s*amount/, /amount/]) : findCol(H, [/amount\s*\(inc/, /net\s*amount/, /amount/]),
      desc: findCol(H, [/reason/, /description|remark|narration/, /type/, /referral\s*(id|code|name)|supplier|campaign/]),
      typ: type === 'adj' ? findCol(H, [/^type$/, /\btype\b/, /category/]) : -1,
      oid: type === 'adj' ? findCol(H, [/sub\s*order/]) : -1
    };
    var out = [];
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length) continue;
      var t = cleanNum(r[c.amt]);
      if (t === null || t === 0) continue;
      var x = { dt: toDate(r[c.dt]), t: paise(t), desc: txt(r[c.desc]) };
      if (c.typ >= 0 && c.typ !== c.desc) x.typ = txt(r[c.typ]);
      if (c.oid >= 0 && digitCount(txt(r[c.oid])) >= 5) x.oid = txt(r[c.oid]);
      out.push(x);
    }
    // a file that writes recoveries as positive amounts: when every row typed Recovery is positive, they are deductions
    var recs = out.filter(function (x) { return /^\s*recover/i.test(x.typ || ''); });
    if (recs.length && recs.every(function (x) { return x.t > 0; })) recs.forEach(function (x) { x.t = -x.t; });
    return { type: type, recs: out };
  }

  /* ---------------- Orders report ---------------- */
  function parseOrd(rows, hr) {
    var raw = (rows[hr] || []).map(txt), H = raw.map(h);
    var c = {
      id: findCol(H, [/^sub\s*order\s*(no|number|id)?\.?$/, /sub\s*order/]),
      od: findCol(H, [/^order\s*date/, /order\s*date/, /date/]),
      st: findCol(H, [/reason\s*for\s*credit/, /order\s*status/, /status/]),
      sku: findCol(H, [/supplier\s*sku/, /\bsku\b/]),
      pn: findCol(H, [/product\s*name/, /^product$/]),
      size: findCol(H, [/\bsize\b/]),
      q: findCol(H, [/quantity|\bqty\b/]),
      price: findCol(H, [/supplier\s*discounted\s*price/, /supplier\s*listed\s*price/, /selling\s*price/, /price/]),
      state: findCol(H, [/customer\s*state/, /\bstate\b/])
    };
    var out = [], skipped = 0;
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length) continue;
      var id = txt(r[c.id]);
      if (!id) continue;
      if (digitCount(id) < 5) { skipped++; continue; }
      out.push({
        id: id, od: toDate(r[c.od]), st: txt(r[c.st]), sku: txt(r[c.sku]), pn: txt(r[c.pn]), size: txt(r[c.size]),
        q: Math.abs(cleanNum(r[c.q]) || 0) || 1, price: paise(cleanNum(r[c.price]) || 0), state: txt(r[c.state])
      });
    }
    return { type: 'ord', recs: out, skipped: skipped };
  }

  /* ---------------- other marketplaces and shops ----------------
     Amazon, Flipkart, Shopify and any other platform are read into the same settlement rows as Meesho's
     Order Payments sheet: one row per order item and payment, its money split into named columns (sale,
     return, commission, shipping, fees, TCS, TDS...) and the amount paid for it. A row of another
     platform carries the platform (pl) and an id that starts with it ("amazon:403-..."), so orders of two
     platforms never mix; oid keeps the platform's own order number for the screen. As with Meesho, a
     row's columns must add up to what was paid for it: anything they do not explain is its own line,
     so the totals always tie to the money received. */
  var PLATS = { meesho: 'Meesho', amazon: 'Amazon', flipkart: 'Flipkart', shopify: 'Shopify' };
  var MANY = 'All platforms';
  function platName(k, names) { k = k || 'meesho'; return (names && names[k]) || PLATS[k] || k.charAt(0).toUpperCase() + k.slice(1); }
  function plOf(x) { return (x && x.pl) || 'meesho'; }
  function platSlug(name) { var s = h(name).replace(/[^a-z0-9]+/g, '').slice(0, 24); return s === 'meesho' || !s ? 'other' : s; }
  function colsOf(H, spec) { var c = {}; for (var k in spec) c[k] = findCol(H, spec[k]); return c; }
  function isTotalRow(v) { return /^(grand\s*)?(sub\s*)?totals?\b/i.test(txt(v)); }
  // The GST slab a rate worked out from two amounts belongs to: rounding to the rupee makes 5% read as 4.98%.
  var SLABS = [0, 0.1, 0.25, 1, 1.5, 3, 5, 6, 7.5, 12, 18, 28, 40];
  function slab(r) {
    if (!isFinite(r) || r < 0) return null;
    var best = null;
    SLABS.forEach(function (s) { if (Math.abs(r - s) <= Math.max(0.35, s * 0.06) && (best === null || Math.abs(r - s) < Math.abs(r - best))) best = s; });
    return best;
  }
  // A short, stable name for a header row: the seller's column choices for a layout are kept under it.
  function sigOf(cells) {
    var s = (cells || []).map(h).filter(Boolean).join('|');
    if (s.length < 8) return '';
    var a = 5381, b = 52711;
    for (var i = 0; i < s.length; i++) { var ch = s.charCodeAt(i); a = (a * 33) ^ ch; b = (b * 33) ^ ch; a |= 0; b |= 0; }
    return 'h' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }

  /* Flipkart: Seller Hub > Payments > Download Invoice / Reports > Payment Reports > Settled Transactions.
     Its Orders sheet has one row per order item and payment, and Bank Settlement Value is the sum of the
     sale, offer, fee, tax, refund and protection fund columns. Marketplace Fee and Taxes are sub-totals of
     the columns after them (commission, fixed, collection, shipping... and TCS, TDS, GST on fees): the parts
     are used and the sub-totals left out when the parts add up; when a file has only the sub-totals, they are. */
  var FK_SUB = /^marketplace\s*fees?\b|^taxes\b|^total\s*(discount|fees?|charges|taxes|deductions)/;
  function fkCls(lbl) {
    var s = h(lbl);
    if (/refund/.test(s) && !/fee|commission/.test(s)) return { cat: 'ret', gst: 'sale' };
    if (/sale\s*amount|offer\s*amount|my\s*share|offer\s*adjust|add-?ons?\s*amount(?!.*recover)/.test(s)) return { cat: 'sale', gst: 'sale' };
    if (/protection\s*fund|\bspf\b/.test(s)) return { cat: 'claims', gst: 'none' };
    if (/\btcs\b/.test(s)) return { cat: 'tcs', gst: 'none' };
    if (/\btds\b/.test(s)) return { cat: 'tds', gst: 'none' };
    if (/\b(gst|igst|cgst|sgst)\b/.test(s)) return { cat: 'fees', gst: 'pure' };
    if (/reverse\s*shipping|return\s*shipping/.test(s)) return { cat: 'shipret', gst: 'none' };
    if (/shipping/.test(s)) return { cat: 'shipfwd', gst: 'none' };
    if (/commission/.test(s)) return { cat: 'comm', gst: 'none' };
    if (/penalt|fine/.test(s)) return { cat: 'penalty', gst: 'none' };
    if (/fee|recovery|charge|discount/.test(s)) return { cat: 'fees', gst: 'none' };
    return null;
  }
  function fkSt(v) {
    var s = h(v);
    if (!s || /^(na|n\/a|-|none|null|no|nil|false)$/.test(s)) return '';
    if (/courier|logistic|\brto\b|undeliver/.test(s)) return 'RTO';
    if (/customer|buyer/.test(s)) return 'Customer return';
    if (/cancel/.test(s)) return 'Cancelled';
    return v;
  }
  var PROF_FK = {
    pl: 'flipkart', minDigits: 5,
    id: [/^order\s*item\s*id/, /order\s*item/], on: [/^order\s*id/],
    od: [/^order\s*date/, /order\s*date/], dd: [/dispatch\s*date/, /shipped\s*date/],
    pd: [/^payment\s*date/, /payment\s*date/, /neft\s*date/, /settlement\s*date/, /^date$/],
    st: [/return\s*type/, /item\s*return\s*status/, /order\s*status/],
    sku: [/seller\s*sku/, /\bsku\b/], pn: [/product\s*(name|title)/], g: [/gst\s*rate/, /tax\s*rate/],
    q: [/^quantity/, /quantity|\bqty\b/], tx: [/neft\s*id/, /\butr\b/],
    f: [/bank\s*settlement\s*value/, /settlement\s*value/],
    skip: /weight|length|breadth|height|slab|\btier\b|\bkgs?\b|dimension|\bcm\b|input\s*gst|tax\s*credits?/,
    cls: fkCls, stMap: fkSt,
    pref: function (comps) {
      return [comps.map(function (c) { return c.dup || FK_SUB.test(h(c.label)) ? 0 : 1; }),
        comps.map(function (c) { return c.dup ? 0 : 1; })];
    }
  };
  /* The other sheets of the same file (Ads, Storage & Recall, Non Order SPF, MP Fee Rebate, TDS, TCS
     Recovery...): one amount each, paid or taken with a NEFT. Ads are marketing; tax sheets are TCS or
     TDS; the rest are charges or credits outside orders. */
  function parseFkOther(rows, hr, sheetName) {
    var H = (rows[hr] || []).map(h), sn = h(sheetName).replace(/[_-]+/g, ' ');
    var c = colsOf(H, { f: [/bank\s*settlement\s*value/, /settlement\s*value/, /^amount/, /amount/], dt: [/payment\s*date/, /neft\s*date/, /settlement\s*date/, /date/],
      desc: [/description|narration|remark/, /\btype\b/, /campaign/, /service/, /reason/], oid: [/order\s*item\s*id/, /order\s*id/] });
    var kind = /\bads?\b|advert|campaign|promot/.test(sn) ? 'ads' : /\btds\b/.test(sn) ? 'tds' : /\btcs\b/.test(sn) ? 'tcs'
      : /rebate|spf|protection|compensat|claim|refund/.test(sn) ? 'credit' : 'fees';
    var ads = [], adj = [], label = txt(sheetName).replace(/_/g, ' ');
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length || isTotalRow(r[0])) continue;
      var v = cleanNum(r[c.f]);
      if (v === null || v === 0) continue;
      var t = paise(v), dt = toDate(r[c.dt]), desc = txt(r[c.desc]);
      if (kind === 'ads') { ads.push({ pl: 'flipkart', cid: desc || label, dt: dt, dur: '', t: t, g: Math.round(t * 18 / 118) }); continue; }
      var x = { pl: 'flipkart', dt: dt, t: t, desc: label + (desc && desc !== label ? ': ' + desc : ''), typ: '' };
      if (kind === 'tds' || kind === 'tcs') x.cat = kind;
      else if (kind === 'fees' && t < 0) { x.cat = /penalt|fine/.test(sn) ? 'penalty' : 'fees'; x.gst = 'incl'; }
      if (c.oid >= 0 && txt(r[c.oid])) x.oid = txt(r[c.oid]);
      adj.push(x);
    }
    return { ads: ads, adj: adj };
  }

  /* Amazon, settlement report: Seller Central > Payments > All Statements > Download Flat File V2 (a
     tab-separated .txt; the XML statement is turned into the same lines when uploaded). One line per
     amount: transaction-type (Order, Refund...), amount-type (ItemPrice, ItemFees, Promotion...) and
     amount-description (Principal, Tax, Commission, TCS-IGST...). The first line of each settlement holds
     its deposit date and total. The lines of one order item and posting make one settlement row, paid on
     the deposit date. Reserve held back or released is neither income nor cost, so it is left out. */
  function amzCls(tt, at, ad) {
    var a = h(at), d = h(ad), s = a + ' ' + d, t = h(tt), dd = d.replace(/[\s_-]+/g, '');
    var refund = /refund|return|reversal/.test(t) || /refund/.test(a);
    if (/\btcs\b/.test(s)) return { cat: 'tcs', gst: 'none' };
    if (/\btds\b|itemtds/.test(s)) return { cat: 'tds', gst: 'none' };
    var gstFee = /\b(igst|cgst|sgst|utgst|gst)\b/.test(d);
    if (!gstFee && (/itemprice|promotion/.test(a) || /^(principal|tax|shipping|shippingtax|giftwrap|giftwraptax|producttax)$/.test(dd)))
      return { cat: refund ? 'ret' : 'sale', gst: 'sale', tax: /tax/.test(dd) };
    if (/reimburs|safe-?t|claim|compensat|goodwill/.test(s)) return { cat: 'claims', gst: 'none' };
    var cat = /refundcommission/.test(dd) ? 'fees' : /commission|referral/.test(d) ? 'comm' : /return/.test(d) && /ship/.test(d) ? 'shipret'
      : /ship|weight|pick|pack|fulfil|delivery|courier/.test(d) ? 'shipfwd' : /fee|charge|commission|closing|subscription|storage|service/.test(s) ? 'fees' : 'other';
    return { cat: cat, gst: gstFee ? 'pure' : 'none' };
  }
  var CAT_OF_ADJ = { comm: 1, shipfwd: 1, shipret: 1, shipadj: 1, fees: 1, support: 1, penalty: 1, other: 1, tcs: 1, tds: 1 };
  // money outside orders, one entry per kind: charges and taxes go to their own lines, credits to claims
  function adjOf(pl, dt, v, cl, desc) {
    var x = { pl: pl, dt: dt, t: v, desc: desc, typ: '' };
    if (CAT_OF_ADJ[cl.cat] && cl.cat !== 'other') { x.cat = cl.cat; x.gst = cl.gst; }
    return x;
  }
  function parseAmzV2(rows, hr, cfg) {
    var H = (rows[hr] || []).map(function (x) { return h(x).replace(/[\s_]+/g, '-'); });
    function ix() { for (var i = 0; i < arguments.length; i++) { var j = H.indexOf(arguments[i]); if (j >= 0) return j; } return -1; }
    var c = { sid: ix('settlement-id'), dep: ix('deposit-date'), tot: ix('total-amount'), tt: ix('transaction-type'), on: ix('order-id'),
      adj: ix('adjustment-id'), at: ix('amount-type'), ad: ix('amount-description'), amt: ix('amount'), pd: ix('posted-date', 'posted-date-time'),
      ic: ix('order-item-code'), sku: ix('sku'), q: ix('quantity-purchased') };
    var defG = +((cfg && cfg.defaultGst) || 5), dep = {}, G = {}, keys = [], reserve = 0, skipped = 0, i, r;
    for (i = hr + 1; i < rows.length; i++) { r = rows[i]; if (r && !txt(r[c.tt]) && txt(r[c.tot])) dep[txt(r[c.sid])] = toDate(r[c.dep]); }
    for (i = hr + 1; i < rows.length; i++) {
      r = rows[i];
      if (!r || !r.length || !txt(r[c.tt])) continue;
      var v = cleanNum(r[c.amt]);
      if (v === null) { skipped++; continue; }
      if (!v) continue;
      var tt = txt(r[c.tt]), at = txt(r[c.at]), ad = txt(r[c.ad]), lbl = (at + ' ' + ad).replace(/\s+/g, ' ').trim() || tt;
      if (/reserve/i.test(lbl + ' ' + tt)) { reserve += paise(v); continue; }
      var pdv = toDate(r[c.pd]), sid = txt(r[c.sid]), on = txt(r[c.on]), ic = txt(r[c.ic]);
      var isAds = /advertis|sponsored/i.test(tt + ' ' + lbl);
      var key = [sid, tt, on, ic, pdv, txt(r[c.adj]), isAds ? 'ads' : ''].join('|'), g = G[key];
      if (!g) { g = G[key] = { sid: sid, tt: tt, on: on, ic: ic, pd: pdv, sku: '', q: 0, a: {}, cls: {}, ads: isAds }; keys.push(key); }
      var sk = txt(r[c.sku]);
      if (sk && !g.sku) g.sku = sk;
      var qq = Math.abs(cleanNum(r[c.q]) || 0);
      if (qq > g.q) g.q = qq;
      var cl = amzCls(tt, at, ad), k = 'amazon.' + slug((cl.cat === 'sale' || cl.cat === 'ret' ? cl.cat + ' ' : '') + lbl);
      g.a[k] = (g.a[k] || 0) + paise(v);
      g.cls[k] = { label: lbl, cat: cl.cat, gst: cl.gst, tax: !!cl.tax, ip: /itemprice/i.test(at.replace(/[\s_-]+/g, '')) };
    }
    var out = { pay: [], ads: [], adj: [], reg: {}, reserve: reserve, skipped: skipped };
    keys.forEach(function (key) {
      var g = G[key], f = 0, s = 0, rr = 0, tax = 0, base = 0, any = false, k;
      for (k in g.a) {
        var v = g.a[k], cl = g.cls[k];
        if (!v) continue;
        any = true; f += v;
        out.reg[k] = { label: cl.label, cat: cl.cat, gst: cl.gst };
        if (cl.cat === 'sale') s += v; else if (cl.cat === 'ret') rr += v;
        if ((cl.cat === 'sale' || cl.cat === 'ret') && cl.ip) { if (cl.tax) tax += v; else base += v; }
      }
      if (!any) return;
      var a = {}; for (k in g.a) if (g.a[k]) a[k] = g.a[k];
      var pd = dep[g.sid] || g.pd;
      if (g.on && !g.ads) {
        var rate = base ? slab(tax / base * 100) : null;
        out.pay.push({ pl: 'amazon', id: 'amazon:' + g.on + (g.ic ? '/' + g.ic : ''), oid: g.on, on: g.on, att: !g.ic,
          st: rr && !s ? 'Customer return' : '', od: /^order$/i.test(g.tt) ? g.pd : '', dd: '', pd: pd, tx: g.sid, sku: g.sku, pn: '',
          q: g.q || 1, g: rate != null ? rate : defG, f: f, a: a, s: s, r: rr, o: 0, lp: 0, pt: '' });
      } else if (g.ads) out.ads.push({ pl: 'amazon', cid: (g.cls[Object.keys(a)[0]] || {}).label || g.tt || 'Advertising', dt: pd, dur: '', t: f, g: Math.round(f * 18 / 118) });
      else for (k in a) out.adj.push(adjOf('amazon', pd, a[k], g.cls[k], g.tt + ': ' + g.cls[k].label));
    });
    return out;
  }

  /* Amazon, Payments > Transaction View (CSV) and the Date Range transaction report: one row per
     transaction (Order Payment, Refund, Service Fee...), the money in columns and the total paid. Which
     columns make up the total is found as for Meesho's sheet; a refund row's sale columns are returns.
     A transaction Amazon has not released yet (deferred, with no release date) is not money received. */
  function amzRowCls(lbl, refund) {
    var s = h(lbl);
    if (/product\s*(sales|charges)|shipping\s*credits?|gift\s*-?\s*wrap\s*credits?|promotional\s*rebates?|sales\s*tax|tax\s*liable|^principal/.test(s))
      return { cat: refund ? 'ret' : 'sale', gst: 'sale', tax: /tax/.test(s) };
    if (/\btcs\b/.test(s)) return { cat: 'tcs', gst: 'none' };
    if (/\btds\b/.test(s)) return { cat: 'tds', gst: 'none' };
    if (/selling\s*fees?|referral|commission/.test(s)) return { cat: 'comm', gst: 'incl' };
    if (/fba|fulfil|easy\s*ship|shipping|delivery/.test(s)) return { cat: 'shipfwd', gst: 'incl' };
    if (/fee|charge/.test(s)) return { cat: 'fees', gst: 'incl' };
    if (/reimburs|safe-?t|claim/.test(s)) return { cat: 'claims', gst: 'none' };
    return { cat: 'other', gst: 'none' };
  }
  var AMZ_INFO = /postal|pin\s*code|zip|city|state|marketplace|fulfil(l)?ment(?!\s*fee)|model|account\s*type|currency|quantity|\bqty\b|settlement\s*id|order\s*id|\bsku\b|description|product\s*details|status|type|date/;
  function parseAmzRows(rows, hr, cfg) {
    var raw = (rows[hr] || []).map(txt), H = raw.map(h), defG = +((cfg && cfg.defaultGst) || 5);
    var c = colsOf(H, { dt: [/^date\/time$/, /^date$/, /^posted/, /date\/time/, /\bdate\b/], rel: [/release\s*date/], st: [/transaction\s*status/],
      ty: [/^type$/, /transaction\s*type/], on: [/^order\s*id$/, /order\s*id/], sku: [/^sku$/, /\bsku\b/], pn: [/product\s*details/, /^description$/, /description/],
      q: [/^quantity/, /\bqty\b/], sid: [/settlement\s*id/], tot: [/^total\s*\(inr\)$/, /^total\s*\(/, /^total$/] });
    var data = [], deferred = 0, skipped = 0, transfers = 0, i;
    for (i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length || isTotalRow(r[0])) continue;
      if (cleanNum(r[c.tot]) === null) { skipped++; continue; }
      if (/^(transfer|disburse|payout|deposit)/i.test(txt(r[c.ty]))) { transfers++; continue; }
      if (c.st >= 0 && /defer|pending|unreleased|scheduled|on\s*hold/i.test(txt(r[c.st])) && !(c.rel >= 0 && toDate(r[c.rel]))) { deferred++; continue; }
      data.push(r);
    }
    var comps = [];
    H.forEach(function (x, j) {
      if (!x || j === c.tot || AMZ_INFO.test(x)) return;
      var ne = 0, nn = 0;
      data.forEach(function (r) { var v = r[j]; if (v === '' || v == null) return; ne++; if (cleanNum(v) !== null) nn++; });
      if (!ne || nn / ne < 0.9) return;
      var cl = amzRowCls(raw[j], false);
      comps.push({ j: j, label: raw[j], cat: cl.cat, gst: cl.gst, tax: !!cl.tax, key: slug(raw[j]) });
    });
    var n = data.length, F = [], A = comps.map(function () { return []; });
    data.forEach(function (r, i2) { F[i2] = paise(cleanNum(r[c.tot])); comps.forEach(function (cc, k) { A[k][i2] = paise(cleanNum(r[cc.j]) || 0); }); });
    var best = calibrate(F, A, comps, [comps.map(function () { return 1; })]);
    var out = { pay: [], ads: [], adj: [], reg: {}, deferred: deferred, skipped: skipped, transfers: transfers, matched: best.s, n: n };
    data.forEach(function (r, i3) {
      var ty = txt(r[c.ty]), pn = txt(r[c.pn]), on = txt(r[c.on]), sku = txt(r[c.sku]), refund = /refund|return/i.test(ty);
      var pd = toDate(r[c.rel]) || toDate(r[c.dt]), a = {}, s = 0, rr = 0, tax = 0, base = 0, sum = 0;
      var ads = /advertis|sponsored/i.test(ty + ' ' + pn);
      comps.forEach(function (cc, k) {
        var v = best.coef[k] * A[k][i3];
        if (!v) return;
        var cl = amzRowCls(cc.label, refund), key = 'amazon.' + (cl.cat === 'sale' || cl.cat === 'ret' ? cl.cat + '.' : '') + cc.key;
        a[key] = (a[key] || 0) + v; sum += v;
        out.reg[key] = { label: cc.label, cat: cl.cat, gst: cl.gst };
        if (cl.cat === 'sale') s += v; else if (cl.cat === 'ret') rr += v;
        if (cl.cat === 'sale' || cl.cat === 'ret') { if (cl.tax) tax += v; else base += v; }
      });
      var f = F[i3], o = f - sum;
      if (on && !ads) {
        var rate = base && tax ? slab(tax / base * 100) : null;
        out.pay.push({ pl: 'amazon', id: 'amazon:' + on + (sku ? '/' + sku : ''), oid: on, on: on, att: !sku, st: refund ? 'Customer return' : '',
          od: refund ? '' : toDate(r[c.dt]), dd: '', pd: pd, tx: txt(r[c.sid]), sku: sku, pn: /^(order|refund)/i.test(pn) ? '' : pn,
          q: Math.abs(cleanNum(r[c.q]) || 0) || 1, g: rate != null ? rate : defG, f: f, a: a, s: s, r: rr, o: o, lp: 0, pt: '' });
      } else if (ads) out.ads.push({ pl: 'amazon', cid: pn || ty || 'Advertising', dt: pd, dur: '', t: f, g: Math.round(f * 18 / 118) });
      else {
        for (var k in a) out.adj.push(adjOf('amazon', pd, a[k], out.reg[k], (ty || 'Other') + (pn ? ': ' + pn : '')));
        if (o) out.adj.push({ pl: 'amazon', dt: pd, t: o, desc: (ty || 'Other') + (pn ? ': ' + pn : ''), typ: '' });
      }
    });
    return out;
  }

  /* Shopify: Orders > Export (all columns). One line per product of an order; the order's money (Total,
     Refunded Amount, Taxes...) is on its first line. Each product gets its share of what the buyer paid
     and of any refund. A paid order (or a cash on delivery order that was fulfilled) is a sale on the day
     it was paid; an unpaid one waits in Reconcile; a cancelled one is not a sale. The export has no gateway
     or courier charges: add Shopify Payments' payouts file for exact fees, or set the gateway fee and the
     shipping cost per parcel in Settings and they are taken from each order. */
  function parseShopify(rows, hr, cfg) {
    var raw = (rows[hr] || []).map(txt), H = raw.map(h), defG = +((cfg && cfg.defaultGst) || 5);
    var c = colsOf(H, { name: [/^name$/], fin: [/financial\s*status/], paid: [/^paid\s*at/], ful: [/^fulfillment\s*status/], fat: [/^fulfilled\s*at/],
      ship: [/^shipping$/], tax: [/^taxes$/], tot: [/^total$/], created: [/^created\s*at/], q: [/lineitem\s*quantity/], ln: [/lineitem\s*name/],
      lp: [/lineitem\s*price/], lsku: [/lineitem\s*sku/], ld: [/lineitem\s*discount/], can: [/cancell?ed\s*at/], pm: [/payment\s*method/],
      ref: [/refunded\s*amount/], state: [/shipping\s*province\s*name/, /shipping\s*province/] });
    var orders = {}, list = [];
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length) continue;
      var nm = txt(r[c.name]);
      if (!nm) continue;
      var o = orders[nm];
      if (!o) { o = orders[nm] = { name: nm, head: null, lines: [] }; list.push(o); }
      if (!o.head && (txt(r[c.fin]) || txt(r[c.tot]))) o.head = r;
      if (txt(r[c.ln]) || txt(r[c.lsku]) || cleanNum(r[c.q])) o.lines.push(r);
    }
    var gw = +((cfg && cfg.gwPct) || 0), shipEach = paise(+((cfg && cfg.shipOwn) || 0));
    var out = { pay: [], ord: [], reg: {}, cancelled: 0, unpaid: 0 };
    out.reg['shopify.sale'] = { label: 'Order total (Shopify)', cat: 'sale', gst: 'sale' };
    out.reg['shopify.refund'] = { label: 'Refunded amount (Shopify)', cat: 'ret', gst: 'sale' };
    out.reg['shopify.adjust'] = { label: 'Part refunds (Shopify)', cat: 'sale', gst: 'sale' };
    out.reg['shopify.gateway'] = { label: 'Payment gateway fee (from Settings)', cat: 'fees', gst: 'incl' };
    out.reg['shopify.shipcost'] = { label: 'Courier charges (from Settings)', cat: 'shipfwd', gst: 'incl' };
    list.forEach(function (o) {
      var hd = o.head || o.lines[0];
      if (!hd) return;
      var total = paise(cleanNum(hd[c.tot]) || 0), refund = Math.abs(paise(cleanNum(hd[c.ref]) || 0)), tax = paise(cleanNum(hd[c.tax]) || 0);
      var fin = h(hd[c.fin]), ful = h(hd[c.ful]), pm = h(hd[c.pm]), cancelled = !!txt(hd[c.can]) || /void/.test(fin);
      var created = toDate(hd[c.created]), paidAt = toDate(hd[c.paid]), fulAt = toDate(hd[c.fat]);
      var shipped = /fulfilled|partial|shipped|delivered/.test(ful) && !/unfulfilled/.test(ful);
      var paid = /^(paid|partially[\s_]*paid|refunded|partially[\s_]*refunded)$/.test(fin) || (shipped && /cash|cod|on\s*delivery/.test(pm));
      var lines = o.lines.length ? o.lines : [hd];
      var w = lines.map(function (l) { var q = Math.abs(cleanNum(l[c.q]) || 0) || 1; return Math.max(0, (cleanNum(l[c.lp]) || 0) * q - Math.abs(cleanNum(l[c.ld]) || 0)); });
      var W = w.reduce(function (t, x) { return t + x; }, 0);
      if (!(W > 0)) { w = lines.map(function () { return 1; }); W = lines.length; }
      function share(amt) { var left = amt; return w.map(function (x, k) { var v = k === w.length - 1 ? left : Math.round(amt * x / W); left -= v; return v; }); }
      var multi = lines.length > 1, ids = {};
      var idOf = function (l, k) { var sk = txt(l[c.lsku]), base = 'shopify:' + o.name + (multi ? '/' + (sk || k + 1) : ''); if (ids[base]) base += '#' + (k + 1); ids[base] = 1; return base; };
      var st = cancelled ? 'Cancelled' : refund && refund >= total ? 'Customer return' : shipped ? 'Delivered' : 'Pending';
      if (cancelled || !paid || !total) {
        if (cancelled) out.cancelled++; else out.unpaid++;
        lines.forEach(function (l, k) {
          var q = Math.abs(cleanNum(l[c.q]) || 0) || 1;
          out.ord.push({ pl: 'shopify', id: idOf(l, k), oid: o.name, od: created, st: st, sku: txt(l[c.lsku]), pn: txt(l[c.ln]), size: '', q: q,
            price: Math.round(paise(cleanNum(l[c.lp]) || 0)), state: txt(hd[c.state]) });
        });
        return;
      }
      var rate = tax > 0 && total > tax ? slab(tax / (total - tax) * 100) : null;
      // a refund of most of the order is a return; a small part refund lowers the price instead
      var asReturn = refund && (refund >= total * 0.5 || /^refunded$/.test(fin)), sh = share(total), rf = share(refund);
      var prepaid = !/cash|cod|on\s*delivery/.test(pm), fee = gw > 0 && prepaid ? Math.round(total * gw / 100) : 0;
      lines.forEach(function (l, k) {
        var a = {}, s = sh[k], rv = -rf[k];
        a['shopify.sale'] = s;
        if (rv) { if (asReturn) a['shopify.refund'] = rv; else a['shopify.adjust'] = rv; }
        if (k === 0 && fee) a['shopify.gateway'] = -fee;
        if (k === 0 && shipEach && shipped) a['shopify.shipcost'] = -shipEach;
        var f = 0; for (var kk in a) f += a[kk];
        var rec = { pl: 'shopify', id: idOf(l, k), oid: o.name, on: o.name, st: st, od: created, dd: fulAt, pd: paidAt || fulAt || created, tx: '',
          sku: txt(l[c.lsku]), pn: txt(l[c.ln]), q: Math.abs(cleanNum(l[c.q]) || 0) || 1, g: rate != null ? rate : defG, f: f, a: a,
          s: s + (asReturn ? 0 : rv), r: asReturn ? rv : 0, o: 0, lp: 0, pt: '' };
        // what the gateway fee and the courier cost in Settings are taken from (merge applies the current ones)
        if (k === 0 && prepaid) rec.gwb = total;
        if (k === 0 && shipped) rec.shp = 1;
        out.pay.push(rec);
      });
    });
    return out;
  }
  /* Shopify Payments: Finances > Payouts > Export transactions. Each charge's fee (and any dispute) is
     taken from its order, on the payout date. */
  function parseShopPay(rows, hr) {
    var H = (rows[hr] || []).map(h);
    var c = colsOf(H, { ty: [/^type$/], on: [/^order$/], amt: [/^amount$/], fee: [/^fee$/], pd: [/^payout\s*date/], dt: [/transaction\s*date/], pid: [/payout\s*id/] });
    var out = { pay: [], reg: {} };
    out.reg['shopify.payfee'] = { label: 'Shopify Payments fees', cat: 'fees', gst: 'none' };
    out.reg['shopify.dispute'] = { label: 'Disputes and adjustments (Shopify Payments)', cat: 'other', gst: 'none' };
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r || !r.length) continue;
      var ty = h(r[c.ty]), on = txt(r[c.on]);
      if (!on || /payout|transfer/.test(ty)) continue;
      var fee = paise(cleanNum(r[c.fee]) || 0), amt = paise(cleanNum(r[c.amt]) || 0), a = {};
      if (fee) a['shopify.payfee'] = -Math.abs(fee);
      if (/dispute|chargeback|adjust/.test(ty) && amt) a['shopify.dispute'] = amt;
      var f = 0; for (var k in a) f += a[k];
      if (!f) continue;
      out.pay.push({ pl: 'shopify', id: 'shopify:' + on, oid: on, on: on, att: true, st: '', od: '', dd: '', pd: toDate(r[c.pd]) || toDate(r[c.dt]),
        tx: txt(r[c.pid]), sku: '', pn: '', q: 1, g: 0, f: f, a: a, s: 0, r: 0, o: 0, lp: 0, pt: '' });
    }
    return out;
  }

  /* Any other platform (Myntra, Ajio, JioMart, a website...): the seller says once which columns hold the
     order number, the payment date and the amount paid (or the sale), and the platform's name; the choice is
     kept for that layout. The other money columns are found and named as for Meesho's sheet. */
  function profOfMap(map) {
    var C = map.cols || {}, P = { pl: map.pl, minDigits: 1 };
    ['id', 'pd', 'od', 'sku', 'pn', 'q', 'st', 'g', 'f', 'on'].forEach(function (k) { P[k] = C[k] >= 0 ? C[k] : null; });
    P.keep = [C.s, C.r].filter(function (j) { return j >= 0; }); // picked by the seller: used whatever their heading says
    P.cls = function (lbl, j) { return j === C.s ? { cat: 'sale', gst: 'sale' } : j === C.r ? { cat: 'ret', gst: 'sale' } : null; };
    return P;
  }
  function parseMapped(rows, hr, map, cfg) {
    var C = map.cols || {};
    if (!(C.f >= 0)) {
      // no "amount paid" column: what was paid is the sale less any refund (charges come in other files or in Expenses)
      var w = rows.map(function (r, i) {
        if (i <= hr) return (r || []).concat(i === hr ? ['Amount paid (worked out)'] : ['']);
        var s = cleanNum((r || [])[C.s]), rv = C.r >= 0 ? cleanNum(r[C.r]) : 0;
        return (r || []).concat([s === null ? '' : s - Math.abs(rv || 0)]);
      });
      var cols = {}; for (var k in C) cols[k] = C[k];
      cols.f = (rows[hr] || []).length;
      return parseMapped(w, hr, { pl: map.pl, name: map.name, cols: cols }, cfg);
    }
    var p = parsePay(rows, hr, '', cfg, profOfMap(map));
    if (C.s >= 0) {
      var sk = null, k2;
      for (k2 in p.reg) if (p.reg[k2].cat === 'sale' && p.reg[k2].label === txt((rows[hr] || [])[C.s])) sk = k2;
      if (sk) {
        var rk = map.pl + '.ret.' + sk.slice(map.pl.length + 1), moved = 0;
        p.recs.forEach(function (x) {
          var v = x.a[sk];
          if (!(v < 0)) return;
          delete x.a[sk]; x.a[rk] = (x.a[rk] || 0) + v; x.s -= v; x.r += v; moved++;
        });
        if (moved) p.reg[rk] = { label: p.reg[sk].label + ' (taken back)', cat: 'ret', gst: 'sale' };
      }
    }
    return p;
  }
  /* A first guess at the columns of an unknown layout, for the seller to check. */
  function guessMap(rows) {
    var lim = Math.min(rows.length, 30), best = null;
    for (var i = 0; i < lim; i++) {
      var H = (rows[i] || []).map(h), named = H.filter(Boolean).length;
      if (named < 3) continue;
      var c = colsOf(H, {
        id: [/sub\s*order/, /order\s*item\s*id/, /^order\s*(id|no|number|#)/, /order\s*(id|no|number)/, /^(packet|shipment|item)\s*id/, /^name$/, /\border\b/],
        pd: [/settle(ment)?\s*date/, /payment\s*date/, /paid\s*(on|date)/, /payout\s*date/, /credit\s*date/, /neft\s*date/, /^date$/, /date/],
        f: [/net\s*settlement|settlement\s*(value|amount)|final\s*settlement/, /amount\s*(paid|received|settled|credited|payable)|payout|net\s*payable/, /^net(\s*amount)?$/, /net\s*amount/],
        od: [/order\s*date/, /created/], sku: [/\bsku\b/, /style\s*(id|code)/, /seller\s*(article|product)\s*code/], pn: [/product\s*(name|title|details)/, /^product$/, /item\s*name/, /^title$/],
        q: [/^quantity|\bqty\b|quantity/], st: [/status/, /return\s*type/], g: [/gst\s*(%|rate)|tax\s*rate/],
        s: [/^(total\s*)?sale\s*(amount|value|price)?/, /selling\s*price|order\s*(value|amount|total)|invoice\s*(value|amount)|gross\s*(sale|amount)/, /^total$/, /\bmrp\b/],
        r: [/refund|return\s*(amount|value)|sale\s*return/]
      });
      var score = (c.id >= 0 ? 3 : 0) + (c.pd >= 0 ? 2 : 0) + (c.f >= 0 ? 2 : 0) + (c.s >= 0 ? 1 : 0) + Math.min(named, 20) / 100;
      if (c.f === c.s) c.s = -1;
      if (!best || score > best.score) best = { hr: i, cols: c, score: score, head: (rows[i] || []).map(txt) };
    }
    return best;
  }

  /* Reports that are not payment reports: said so, with the one to download instead. */
  function hintOf(cells) {
    var has = function (re) { for (var k = 0; k < cells.length; k++) if (re.test(cells[k])) return true; return false; };
    if (has(/order\s*item\s*id/) && !has(/settlement/)) return 'flipkart-orders';
    if (has(/invoice\s*(number|no)/) && has(/transaction\s*type/) && has(/tax\s*exclusive\s*gross|igst\s*rate|cgst\s*rate/)) return 'amazon-mtr';
    if (has(/sub\s*order/) && has(/gst\s*rate|taxable/) && !has(/settlement/)) return 'meesho-gst';
    if (has(/^handle$/) && has(/variant\s*sku/)) return 'shopify-products';
    return '';
  }

  /* ---------------- one uploaded file (workbook or CSV) ---------------- */
  var seq = 0;
  function uid(p) { seq++; return (p || 'f') + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 6); }

  function ingest(name, size, sheets, cfg) {
    var f = { id: uid('f'), name: name, size: size || 0, at: Date.now(), pv: 2, sheets: [], pay: [], ads: [], ref: [], adj: [], ord: [], reg: {}, cats: {} };
    var maxPd = '';
    var pls = {}, names = {};
    function payInfo(info, recs) {
      recs.forEach(function (x) { if (x.pd > maxPd) maxPd = x.pd; });
      info.from = recs.reduce(function (a, x) { return !a || (x.pd && x.pd < a) ? x.pd : a; }, '');
      info.to = recs.reduce(function (a, x) { return x.pd > a ? x.pd : a; }, '');
    }
    // the rows another platform's reader gives: settlement rows, ads, entries outside orders, unpaid orders
    function take(info, p) {
      var n = 0;
      ['pay', 'ads', 'adj', 'ord'].forEach(function (t) { if (p[t] && p[t].length) { f[t] = f[t].concat(p[t]); n += p[t].length; } });
      for (var k in (p.reg || {})) f.reg[k] = p.reg[k];
      info.n = n;
      if (p.pay && p.pay.length) { info.legs = p.pay.length; payInfo(info, p.pay); }
      ['reserve', 'deferred', 'cancelled', 'unpaid', 'skipped', 'transfers'].forEach(function (k) { if (p[k]) info[k] = p[k]; });
      if (p.n) { info.matched = p.matched; info.rows = p.n; }
    }
    sheets.forEach(function (sh) {
      var rows = sh.rows || [];
      var d = detect(rows, sh.name, cfg);
      var info = { name: sh.name, type: d.type, n: 0 };
      if (d.plat) { info.plat = d.plat; pls[d.plat] = 1; }
      if (d.hint) info.hint = d.hint;
      var ct = readCats(rows);
      if (ct.n) { for (var ck in ct.map) f.cats[ck] = ct.map[ck]; info.cats = Object.keys(ct.map).length; }
      if (d.type === 'pay' || d.type === 'gen') {
        var p = d.type === 'gen' ? parseMapped(rows, d.hr, d.map, cfg) : parsePay(rows, d.hr, sh.name, cfg, d.plat === 'flipkart' ? PROF_FK : null);
        if (d.type === 'gen') { info.type = 'pay'; names[d.map.pl] = d.map.name; }
        f.pay = f.pay.concat(p.recs);
        for (var k in p.reg) f.reg[k] = p.reg[k];
        info.n = p.recs.length; info.matched = p.cal.matched; info.cols = p.cal.cols; info.skipped = p.skipped; info.pdFallback = p.pdFallback;
        payInfo(info, p.recs);
      } else if (d.type === 'fkx') {
        take(info, parseFkOther(rows, d.hr, sh.name));
      } else if (d.type === 'amzv2') {
        take(info, parseAmzV2(rows, d.hr, cfg));
      } else if (d.type === 'amzr') {
        take(info, parseAmzRows(rows, d.hr, cfg));
      } else if (d.type === 'shop') {
        take(info, parseShopify(rows, d.hr, cfg));
      } else if (d.type === 'shoppay') {
        take(info, parseShopPay(rows, d.hr));
      } else if (d.type === 'ads') {
        var a = parseAds(rows, d.hr); f.ads = f.ads.concat(a.recs); info.n = a.recs.length;
      } else if (d.type === 'ref' || d.type === 'adj') {
        var r = parseAmt(rows, d.hr, d.type); f[d.type] = f[d.type].concat(r.recs); info.n = r.recs.length;
      } else if (d.type === 'ord') {
        var o = parseOrd(rows, d.hr); f.ord = f.ord.concat(o.recs); info.n = o.recs.length;
        info.from = o.recs.reduce(function (a, x) { return !a || (x.od && x.od < a) ? x.od : a; }, '');
        info.to = o.recs.reduce(function (a, x) { return x.od > a ? x.od : a; }, '');
      }
      f.sheets.push(info);
    });
    var undated = 0;
    ['ads', 'ref', 'adj'].forEach(function (t) { f[t].forEach(function (x) { if (!x.dt) { x.dt = maxPd; undated++; } }); });
    f.undated = undated;
    // another platform's file says which (a Meesho file stays as it always was)
    var pk = Object.keys(pls);
    if (pk.length) { f.pls = pk; if (Object.keys(names).length) f.pnames = names; }
    return f;
  }

  /* ---------------- merge all files, removing overlaps ---------------- */
  function dedupe(files, prop, sig, dup) {
    var best = {};
    files.forEach(function (f, fi) {
      var cnt = {};
      (f[prop] || []).forEach(function (x) { var s = sig(x); cnt[s] = (cnt[s] || 0) + 1; });
      for (var s in cnt) if (!best[s] || cnt[s] > best[s].n) best[s] = { fi: fi, n: cnt[s] };
    });
    var out = [];
    files.forEach(function (f, fi) {
      (f[prop] || []).forEach(function (x) { if (best[sig(x)].fi === fi) out.push(x); else dup[f.id] = (dup[f.id] || 0) + 1; });
    });
    return out;
  }
  /* All files together, or only one platform's rows (opt.pl). */
  function merge(files, opt) {
    files = files || [];
    var want = opt && opt.pl ? opt.pl : '', seenPl = {}, names = {};
    files.forEach(function (f) {
      ['pay', 'ads', 'ref', 'adj', 'ord'].forEach(function (t) { (f[t] || []).forEach(function (x) { seenPl[plOf(x)] = 1; }); });
      for (var nk in (f.pnames || {})) names[nk] = f.pnames[nk];
    });
    if (want) files = files.map(function (f) {
      var g = { id: f.id, name: f.name, reg: f.reg, cats: f.cats, pv: f.pv };
      ['pay', 'ads', 'ref', 'adj', 'ord'].forEach(function (t) { g[t] = (f[t] || []).filter(function (x) { return plOf(x) === want; }); });
      return g;
    });
    var M = { pay: [], ads: [], ref: [], adj: [], ord: {}, reg: {}, dup: {} };
    files.forEach(function (f) { for (var k in f.reg) M.reg[k] = f.reg[k]; });
    M.pay = dedupe(files, 'pay', function (x) { return x.id + '|' + x.tx + '|' + x.pd + '|' + x.f; }, M.dup);
    // a payment for a whole order (a fee or charge without its product) joins a product row of that order
    var firstOf = {};
    M.pay.forEach(function (p) { if (p.on && !p.att) { var ok = plOf(p) + '|' + p.on; if (!firstOf[ok] || p.id < firstOf[ok]) firstOf[ok] = p.id; } });
    M.pay = M.pay.map(function (p) {
      var to = p.att && firstOf[plOf(p) + '|' + p.on];
      if (!to || to === p.id) return p;
      var q = {}; for (var k in p) q[k] = p[k];
      q.id = to;
      return q;
    });
    // Shopify: the gateway fee and courier cost from Settings as they are now (the file may have been read before they changed)
    var cf = opt && opt.cfg;
    if (cf) {
      var gwp = +cf.gwPct || 0, se = paise(+cf.shipOwn || 0);
      M.pay = M.pay.map(function (p) {
        if (p.gwb == null && !p.shp) return p;
        var a = {}, k, q = {};
        for (k in p.a) a[k] = p.a[k];
        var old = (a['shopify.gateway'] || 0) + (a['shopify.shipcost'] || 0);
        delete a['shopify.gateway']; delete a['shopify.shipcost'];
        var fee = p.gwb && gwp > 0 ? -Math.round(p.gwb * gwp / 100) : 0, sc = p.shp && se > 0 ? -se : 0;
        if (fee) a['shopify.gateway'] = fee;
        if (sc) a['shopify.shipcost'] = sc;
        if (fee + sc === old && !!fee === ('shopify.gateway' in p.a) && !!sc === ('shopify.shipcost' in p.a)) return p;
        for (k in p) q[k] = p[k];
        q.a = a; q.f = p.f - old + fee + sc;
        return q;
      });
    }
    M.pay.sort(function (a, b) { return a.pd < b.pd ? -1 : a.pd > b.pd ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
    M.ads = dedupe(files, 'ads', function (x) { return x.cid + '|' + x.dt + '|' + x.t; }, M.dup);
    M.ref = dedupe(files, 'ref', function (x) { return x.dt + '|' + x.t + '|' + x.desc; }, M.dup);
    M.adj = dedupe(files, 'adj', function (x) { return x.dt + '|' + x.t + '|' + x.desc; }, M.dup);
    files.forEach(function (f) { (f.ord || []).forEach(function (o) { M.ord[o.id] = o; }); });
    M.cats = {};
    files.forEach(function (f) { for (var k in (f.cats || {})) M.cats[k] = f.cats[k]; });
    M.pk = packInfo(M);
    M.oldParse = files.some(function (f) { return !(f.pv >= 2) && (f.pay || []).length; }); // read before reasons were kept
    // the platforms in the files (Meesho first), and the name the statement uses
    M.plats = Object.keys(seenPl).sort(function (a, b) { return a === b ? 0 : a === 'meesho' ? -1 : b === 'meesho' ? 1 : a < b ? -1 : 1; });
    M.pnames = names; M.pl = want;
    M.pn = want ? platName(want, names) : M.plats.length > 1 ? MANY : platName(M.plats[0], names);
    return M;
  }

  /* ---------------- product categories ----------------
     Read from Meesho's product name (the SKU is the seller's own code, so it rarely says what the
     product is). The first matching group wins, so the specific groups come first. Sellers can
     change any SKU's category in the Costs tab. */
  var CATS = [
    ['Kids', /\b(kids?|baby|babies|infant|toddler|new ?born|boys?|girls?)\b|\d+\s*-\s*\d+\s*(years?|yrs?|months?)\b/],
    ['Sarees', /\b(sarees?|saris?)\b/],
    ['Lehengas', /\b(lehengas?|lehnga|ghagra|chaniya)\b/],
    ['Kurtis & suits', /\b(kurtis?|kurtas?|salwar|suit sets?|dress material|anarkali|churidar|co-?ord|kaftan)\b/],
    ['Blouses', /\bblouses?\b/],
    ['Dupattas & stoles', /\b(dupattas?|stoles?|shawls?)\b/],
    ['Nightwear & innerwear', /\b(nighty|nighties|night ?suits?|nightwear|pyjama sets?|bras?|panty|panties|briefs?|innerwear|lingerie|camisoles?|shapewear|vests?)\b/],
    ['Jewellery', /\b(earrings?|necklaces?|jewell?e?ry|bangles?|bracelets?|rings?|anklets?|payal|mangalsutra|pendants?|chains?|jhumkas?|maang tikka|nose ?pins?|kada)\b/],
    ['Footwear', /\b(shoes?|sandals?|slippers?|chappals?|flip ?flops?|heels?|sneakers?|juttis?|mojaris?|footwear|bellies)\b/],
    ['Bags & wallets', /\b(bags?|wallets?|purses?|clutch(es)?|backpacks?|handbags?|sling)\b/],
    ['Beauty & personal care', /\b(lipsticks?|makeup|make-up|creams?|serums?|shampoo|hair oil|soaps?|perfumes?|nail|kajal|face ?wash|lotion|sunscreen|trimmer)\b/],
    ['Home & kitchen', /\b(bed ?sheets?|pillows?|cushions?|curtains?|towels?|door ?mats?|mats?|blankets?|quilts?|comforters?|dohar|kitchen|containers?|bottles?|organi[sz]ers?|storage|decor|lamps?|mugs?|plates?|bowls?|cookware|spoons?|tawa|pans?)\b/],
    ['Electronics & accessories', /\b(earphones?|earbuds?|headphones?|chargers?|cables?|mobile covers?|phone cases?|back covers?|power ?banks?|speakers?|smart ?watch(es)?|neckband|usb|led)\b/],
    ['Toys & stationery', /\b(toys?|puzzles?|dolls?|pens?|pencils?|notebooks?|diary|diaries|stationery|school)\b/],
    ['Fashion accessories', /\b(watch(es)?|sunglass(es)?|belts?|caps?|hats?|hair ?clips?|clips?|scrunchies?|socks|gloves?|masks?|hair ?bands?|brooch)\b/],
    ['Men’s clothing', /\b(men'?s?|male|gents|sherwani|kurta pyjama)\b/],
    ['Bottoms', /\b(palazzos?|leggings?|jeggings?|jeans|trousers?|pants?|track ?pants?|joggers?|shorts|skirts?|capris?|pyjamas?|lowers?)\b/],
    ['Dresses & tops', /\b(dress(es)?|gowns?|tops?|tunics?|t-?shirts?|tshirts?|shirts?|jackets?|shrugs?|sweaters?|sweatshirts?|hoodies?|cardigans?|frocks?)\b/]
  ];
  var CAT_OTHER = 'Other';
  function categoryOf(pn) {
    var n = ' ' + h(pn).replace(/[_/|+]/g, ' ') + ' ';
    for (var i = 0; i < CATS.length; i++) if (CATS[i][1].test(n)) return CATS[i][0];
    return CAT_OTHER;
  }
  function catNames() { return CATS.map(function (c) { return c[0]; }).concat([CAT_OTHER]); }

  /* Categories written in an uploaded file: Meesho's catalogue or inventory download, or any sheet
     with a SKU column and a Category column. Sub-category is more exact, so it wins over category.
     "Women Ethnic Wear > Sarees" keeps the last part. */
  function niceCat(v) {
    var t = String(v).split(/\s*(?:>|»|\/|\|)\s*/).filter(Boolean).pop() || '';
    t = t.replace(/\s+/g, ' ').trim();
    if (t === t.toUpperCase() || t === t.toLowerCase()) t = t.toLowerCase().replace(/(^|[\s&(-])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
    return t.slice(0, 40);
  }
  function readCats(rows) {
    var lim = Math.min(rows.length, 30);
    for (var i = 0; i < lim; i++) {
      var H = (rows[i] || []).map(h), sku = -1, cat = -1, sub = -1;
      H.forEach(function (c, j) {
        if (sku < 0 && /^(supplier\s*|seller\s*|product\s*|style\s*)?(sku|style)(\s*(id|code|no))?$/.test(c)) sku = j;
        if (/sub[\s_-]*categor/.test(c)) { if (sub < 0) sub = j; }
        else if (/categor/.test(c) && cat < 0) cat = j;
      });
      var col = sub >= 0 ? sub : cat, out = {}, n = 0;
      if (sku < 0 || col < 0) continue;
      for (var r = i + 1; r < rows.length; r++) {
        var k = txt((rows[r] || [])[sku]), v = txt((rows[r] || [])[col]);
        if (!k || !v || v.length > 80 || /^(na|n\/a|-|null|none|0)$/i.test(v)) continue;
        out[k] = niceCat(v); n++;
      }
      return { map: out, n: n };
    }
    return { map: {}, n: 0 };
  }

  /* ---------------- costs & conditions ---------------- */
  function costFn(costs) {
    costs = costs || {};
    var ci = {};
    for (var k in costs) ci[k.trim().toUpperCase()] = costs[k];
    return function (sku) { var s = String(sku || ''); return costs[s] || ci[s.trim().toUpperCase()] || null; };
  }
  /* ---------------- variant costs and price history ----------------
     A cost entry is { c, p, n, k, b, h, v }. c is the purchase price per piece now. h is its history,
     [{ d: 'YYYY-MM-DD' (from that day; '' = always), c }] sorted by d: an order is costed at the price that
     applied on its ORDER date, so changing a price never rewrites months that are already closed. v holds
     the sizes of the SKU, { 'XL': { c, h } }: a size with a price of its own uses it, any other size falls
     back to the SKU's price. An entry without h is one flat price, exactly as before. */
  function effCost(rec, date) {
    if (!rec) return null;
    var h = rec.h;
    if (!h || !h.length) return rec.c == null || rec.c === '' ? null : +rec.c;
    var pick = h[0];
    if (date) for (var i = 0; i < h.length; i++) if (h[i].d <= date) pick = h[i];
    if (!date) pick = h[h.length - 1];
    return pick.c == null || pick.c === '' ? null : +pick.c;
  }
  // Set a price from a day on (default: from today). Earlier days keep the price they had.
  function setCostAt(rec, v, date) {
    var old = rec.c == null || rec.c === '' ? null : +rec.c, h = (rec.h || []).slice();
    date = date || '';
    if (!h.length && old != null) h = [{ d: '', c: old }];
    if (!h.length && v == null) { rec.c = null; delete rec.h; return rec; }
    h = h.filter(function (x) { return x.d !== date; });
    h.push({ d: date, c: v });
    h.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    rec.h = h; rec.c = h[h.length - 1].c;
    if (h.length === 1 && h[0].d === date && h[0].c === null) { delete rec.h; rec.c = null; }
    return rec;
  }
  function vKey(size) { return normSize(size); }
  function hasPrice(rec) { return !!rec && (rec.c != null && rec.c !== '' || !!(rec.h && rec.h.some(function (x) { return x.c != null; }))); }
  // The SKU has a price: its own, or one for any of its sizes
  function hasCost(e) {
    if (!e) return false;
    if (hasPrice(e)) return true;
    for (var k in (e.v || {})) if (hasPrice(e.v[k])) return true;
    return false;
  }
  function hasVariants(e) { return !!e && !!e.v && Object.keys(e.v).length > 0; }
  /* The size of an order: the Size column of the Orders report. When that report is missing, a size the
     seller listed for this SKU is looked for at the end of the SKU or in the product name
     (KURTI-RED-XL, "Kurti (XL)"), never a guessed one. */
  function sizeOfOrder(x, e) {
    var sz = x.ord && x.ord.size ? vKey(x.ord.size) : '';
    if (sz) return sz;
    if (!hasVariants(e)) return '';
    var keys = Object.keys(e.v), sku = String(x.sku || '').toUpperCase(), pn = String(x.pn || '').toUpperCase(), i, k, K, re;
    for (i = 0; i < keys.length; i++) {
      k = keys[i]; K = k.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      re = new RegExp('(^|[-_ /.])' + K + '$');
      if (re.test(sku)) return k;
    }
    for (i = 0; i < keys.length; i++) {
      k = keys[i]; K = k.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp('[(\\[]\\s*' + K + '\\s*[)\\]]|\\bSIZE\\s*[:\\-]?\\s*' + K + '(?![A-Z0-9])').test(pn)) return k;
    }
    return '';
  }
  // The purchase price for one piece of an order: the size's own price, else the SKU's, on the order date
  function costOf(e, size, date) {
    if (!e) return { c: null, src: 'none' };
    var vr = size && e.v ? e.v[size] : null;
    if (vr && hasPrice(vr)) { var vc = effCost(vr, date); if (vc != null) return { c: vc, src: 'size' }; }
    var pc = effCost(e, date);
    return { c: pc, src: pc == null ? 'none' : 'sku' };
  }
  /* Combo size from the SKU: one piece per colour letter before the number. BPYG05 -> 4 pieces
     (the 05 is ignored). A colour written out in brackets is one more piece: PGWM(GREY)05 -> 5.
     When the bracket only spells out the letter just before it, it is not counted again:
     RYGPG(grey)05 -> 5, because (grey) says what that last G is. */
  function skuLetters(sku) {
    var s = String(sku == null ? '' : sku), cut = s.search(/\d/), head = cut < 0 ? s : s.slice(0, cut), n = 0, prev = '';
    var re = /\(\s*([A-Za-z][A-Za-z ]*)\)|\[\s*([A-Za-z][A-Za-z ]*)\]|([A-Za-z])/g, m;
    while ((m = re.exec(head))) {
      var word = m[1] || m[2];
      if (word) { if (!(prev && prev.toLowerCase() === word.charAt(0).toLowerCase())) n++; prev = ''; }
      else { n++; prev = m[3]; }
    }
    return n;
  }
  /* Combo size from Meesho's product name: "Combo of 2", "Pack of 5", "Set Of 3", "3 Pcs". */
  function nameCount(pn) {
    var s = String(pn == null ? '' : pn), m = s.match(/\b(?:combo|pack|set|bundle)\s*(?:of)?\s*(\d{1,2})\b/i) || s.match(/\b(\d{1,2})\s*(?:pcs|pieces|piece|pc)\b/i);
    var n = m ? +m[1] : 0;
    return n >= 2 && n <= 20 ? n : 0;
  }
  /* How this seller's combos are sized. The SKU-letters rule is used automatically only when
     the product names prove it: most SKUs whose name states a pack size have that many letters. */
  function packInfo(M) {
    var names = {}, agree = 0, stated = 0;
    function see(sku, pn) { if (!sku || names[sku] != null) return; var n = nameCount(pn); if (n) names[sku] = n; }
    (M.pay || []).forEach(function (p) { see(p.sku, p.pn); });
    for (var id in (M.ord || {})) see(M.ord[id].sku, M.ord[id].pn);
    for (var k in names) { stated++; if (skuLetters(k) === names[k]) agree++; }
    return { names: names, stated: stated, agree: agree, letters: stated >= 2 && agree / stated >= 0.8 };
  }
  function packRule(cfg, M) {
    var v = cfg && cfg.packFromSku;
    if (v === true || v === 'sku') return 'sku';
    if (v === false || v === 'name') return 'name';
    return M && M.pk && M.pk.letters ? 'sku' : 'name';
  }
  function piecesOf(sku, cfg, e, M) {
    if (e && e.n != null && e.n !== '' && +e.n >= 1) return Math.round(+e.n);
    // A pack size written in the product name ("Pack of 5") is the most reliable, so it comes first.
    var named = M && M.pk && M.pk.names[sku];
    if (named) return named;
    if (packRule(cfg, M) === 'sku') { var k = skuLetters(sku); return k >= 1 ? k : 1; }
    return 1;
  }
  /* GST rate on the seller's purchase bill for a SKU: its own setting (b), else the default in
     Settings (buyGst). 0 means bought without a GST bill. Only a GST registered seller gets
     the input credit back, so for others the full price stays the cost. */
  function buyRate(e, cfg) {
    if (!cfg || !cfg.gstReg) return 0;
    var b = e && e.b != null && e.b !== '' ? +e.b : +cfg.buyGst || 0;
    return b > 0 && b <= 40 ? b : 0;
  }
  /* The GST summary as [label, amount, bold] rows, used on screen, in Excel and in the PDF. */
  /* Where every Rs 100 of net sales went, from the statement's own sections: cost of goods, Meesho
     charges (less claims and compensation), GST, ads, expenses, other, and the profit left. Null when
     the parts do not add up to the sales exactly. The screen and both PDFs draw this. */
  function hundred(R) {
    var NS = R.NS;
    if (!(NS > 0)) return null;
    var groups = [], cur = null, gpLine = null;
    R.lines.forEach(function (l) {
      if (l.k === 'sec') { cur = { l: l.l, rows: [], tot: null, pre: !gpLine }; groups.push(cur); }
      else if ((l.k === 'row' || l.k === 'sub') && cur) cur.rows.push(l);
      else if (l.k === 'tot' && cur) cur.tot = l;
      else if (l.k === 'gp') gpLine = l;
    });
    groups.forEach(function (g) { if (!g.tot) g.tot = { v: g.rows.filter(function (r) { return r.k === 'row'; }).reduce(function (t, r) { return t + r.v; }, 0) }; });
    function kindOf(l) {
      return /^revenue/i.test(l) ? 'rev' : /cost of goods/i.test(l) ? 'cogs' : /^[\w ]+ charges\b/i.test(l) && !/claim/i.test(l) ? 'charges' : /claim|compensation|recover/i.test(l) ? 'credit'
        : /marketing|ads/i.test(l) ? 'ads' : /operating|expense/i.test(l) ? 'opex' : 'other';
    }
    var segs = [], credit = 0;
    if (R.NS - R.NR > 0) segs.push({ k: 'gst', l: 'GST to the government', v: R.NS - R.NR });
    groups.forEach(function (g) {
      if (g.pre && kindOf(g.l) === 'rev') return;
      var k = kindOf(g.l), v = -g.tot.v;
      if (k === 'credit' || v < 0) { credit += -v; return; }
      var lab = { cogs: 'Cost of goods', charges: (R.pw || 'Meesho') + ' charges', ads: 'Ads', opex: 'Expenses', other: 'Taxes and other' }[k] || 'Other';
      var hit = segs.filter(function (s) { return s.k === k; })[0];
      if (hit) hit.v += v; else segs.push({ k: k, l: lab, v: v });
    });
    if (credit) {
      var host = segs.filter(function (s) { return s.k === 'charges'; })[0] || segs.slice().sort(function (p, q) { return q.v - p.v; })[0];
      if (!host || host.v < credit) return null;
      host.v -= credit; if (host.k === 'charges') host.l = (R.pw || 'Meesho') + ' charges, after claims';
    }
    var sum = segs.reduce(function (t, s) { return t + s.v; }, 0);
    if (Math.abs(sum + R.NP - NS) > 2) return null;
    var order = ['cogs', 'charges', 'gst', 'ads', 'opex', 'other'];
    segs.sort(function (p, q) { return order.indexOf(p.k) - order.indexOf(q.k); });
    if (R.NP > 0) segs.push({ k: 'np', l: 'Net profit', v: R.NP });
    segs = segs.filter(function (s) { return s.v >= 50; }); // a nil part (under 50 paise) is left out
    var total = segs.reduce(function (t, s) { return t + s.v; }, 0);
    segs.forEach(function (s) { s.per100 = s.v / NS * 100; });
    return { NS: NS, NP: R.NP, total: total, segs: segs };
  }

  function gstRows(g) {
    var r = [['Output GST on net sales', g.out], ['Less: input credit on ' + (g.pw || 'Meesho') + ' charges', -g.itcCh], ['Less: input credit on ads', -g.itcAds]];
    if (g.itcGoods) r.push(['Less: input credit on goods bought with a GST bill', -g.itcGoods]);
    r.push(g.net >= 0 ? ['Net GST payable', g.net, 1] : ['Input credit more than GST on sales', g.net, 1]);
    r.push(['Less: TCS already collected by ' + (g.pf || 'Meesho'), -g.tcs]);
    r.push(g.cash >= 0 ? ['GST left to pay in cash', g.cash, 1] : ['GST credit carried forward (nothing to pay in cash)', -g.cash, 1]);
    if (g.unusable) r.push(['Input credit not counted as profit (only pays future GST)', g.unusable]);
    if (g.tcsUnused) r.push(['TCS not counted as profit (only pays future GST)', g.tcsUnused]);
    return r;
  }
  function condOf(x, cfg, marks) {
    var mk = marks && marks[x.id];
    if (mk === 'ok' || mk === 'loss') return { c: mk, def: false };
    if (x.st === 'LOST') return { c: 'loss', def: false };
    if (x.st === 'RTO') return { c: cfg.rtoDefault === 'loss' ? 'loss' : 'ok', def: true };
    return { c: cfg.returnDefault === 'ok' ? 'ok' : 'loss', def: true };
  }

  /* ---------------- per-order index + cost attribution to settlement legs ---------------- */
  function index(M, cfg, costs, marks) {
    var P = M.pay, n = P.length, reg = M.reg;
    function z() { var a = new Array(n); for (var i = 0; i < n; i++) a[i] = 0; return a; }
    var L = { fwd: z(), rst: z(), loss: z(), gfwd: z(), grst: z(), gloss: z(), pack: z(), fu: z(), ru: z(), lu: z(), rlu: z(), rlv: z(), nc: z(), parcel: z(), sale: z(), retn: z(), rto: z(), rdef: z() };
    var O = {}, list = [];
    function mk(id) { var x = { id: id, legs: [], rank: -1, st: '', stRaw: '', sku: '', pn: '', q: 1, od: '', sale: -1, ret: -1, f: 0, s: 0, r: 0, o: 0, rc: 0, cl: 0, hasPay: false, ord: null }; O[id] = x; list.push(x); return x; }
    for (var i = 0; i < n; i++) {
      var p = P[i], x = O[p.id] || mk(p.id);
      if (!x.legs.length) { x.q = p.q; }
      if (p.oid && !x.oid) { x.oid = p.oid; x.pl = p.pl; }
      x.legs.push(i); x.hasPay = true;
      var ns = normSt(p.st);
      if (RANK[ns] > x.rank) { x.rank = RANK[ns]; x.st = ns; x.stRaw = p.st; }
      x.f += p.f; x.s += p.s; x.r += p.r; x.o += p.o;
      if (!x.sku && p.sku) x.sku = p.sku;
      if (!x.pn && p.pn) x.pn = p.pn;
      if (!x.od && p.od) x.od = p.od;
      if (p.s > 0 && x.sale < 0) { x.sale = i; x.q = p.q; }
      if (p.r < 0 && x.ret < 0) x.ret = i;
      for (var k in p.a) {
        var cat = (reg[k] || {}).cat;
        if (cat === 'recovery') x.rc += p.a[k];
        else if (cat === 'claims' || cat === 'comp') x.cl += p.a[k];
      }
    }
    for (var id in M.ord) {
      var o = M.ord[id], y = O[id] || mk(id);
      y.ord = o;
      if (o.oid && !y.oid) { y.oid = o.oid; y.pl = o.pl; }
      var ns2 = normSt(o.st);
      if (RANK[ns2] > y.rank) { y.rank = RANK[ns2]; y.st = ns2; y.stRaw = o.st; }
      if (!y.sku) y.sku = o.sku;
      if (!y.pn) y.pn = o.pn;
      if (!y.od) y.od = o.od;
      if (!y.hasPay) y.q = o.q || 1;
    }
    /* Meesho took the sale back but the status still says delivered (or nothing): the reports lag, the
       money does not. It is a customer return (an RTO is never paid, so it has no sale to take back). */
    list.forEach(function (x) { if (x.ret >= 0 && x.rank < RANK.EXCHANGE) { x.st = 'RETURN'; x.rank = RANK.RETURN; x.stInf = true; } });
    var cf = costFn(costs), extra = [], PK = {};
    list.forEach(function (x) {
      if (x.rank < 0) x.rank = 0;
      var e = cf(x.sku), pcs = piecesOf(x.sku, cfg, e, M);
      // the size sold (Orders report), and the price that applied to it on the order date
      x.vsz = sizeOfOrder(x, e);
      var cs = costOf(e, x.vsz, x.od || '');
      x.csrc = cs.src;
      // cost entered per piece, as paid; one sold unit of a combo SKU holds pcs pieces
      var cost = cs.c != null ? cs.c * pcs : null;
      // Bought with a GST bill: the GST in the price comes back as input credit (for a GST
      // registered seller), so the goods cost the price without GST and the GST is tracked apart.
      var br = buyRate(e, cfg), gc = 0;
      if (cost != null && br > 0) { var net = Math.round(cost * 100 / (100 + br)); gc = cost - net; cost = net; }
      var pk = e && e.p != null && e.p !== '' ? +e.p : (+cfg.pack || 0);
      var q = x.q || 1, qp = q * pcs;
      x.cost = cost; x.pcs = pcs; x.pk = pk;
      if (x.sku) PK[x.sku] = pcs;
      if (x.sale >= 0) {
        var s = x.sale;
        L.fwd[s] += (cost || 0) * q; L.gfwd[s] += gc * q; L.fu[s] += qp; L.pack[s] += pk; L.parcel[s] = 1; L.sale[s] = 1;
        if (cost == null) L.nc[s] += qp;
      }
      if (x.ret >= 0 || x.st === 'RTO' || x.st === 'LOST' || x.st === 'RETURN') {
        var cd = condOf(x, cfg, marks); x.cond = cd.c; x.condDef = cd.def;
      }
      if (x.ret >= 0) {
        var rr = x.ret;
        L.retn[rr] = 1;
        if (x.cond === 'ok') { L.rst[rr] += (cost || 0) * q; L.grst[rr] += gc * q; L.ru[rr] += qp; }
        else { L.rlu[rr] += qp; L.rlv[rr] += (cost || 0) * q; }
        if (x.condDef) L.rdef[rr] = 1;
      }
      if (x.sale < 0 && x.ret < 0 && (x.st === 'RTO' || x.st === 'LOST')) {
        var loss = x.cond === 'loss' ? (cost || 0) * q : 0, gloss = x.cond === 'loss' ? gc * q : 0;
        if (x.legs.length) {
          var a0 = x.legs[0];
          L.pack[a0] += pk; L.parcel[a0] = 1; L.rto[a0] = 1; L.loss[a0] += loss; L.gloss[a0] += gloss;
          if (x.cond === 'loss') { L.lu[a0] += qp; if (cost == null) L.nc[a0] += qp; }
          if (x.condDef) L.rdef[a0] = 1;
        } else if (x.od) {
          extra.push({ id: x.id, dt: x.od, sku: x.sku, pn: x.pn, sz: x.vsz || '', pack: pk, loss: loss, gloss: gloss, lu: x.cond === 'loss' ? qp : 0, nc: (x.cond === 'loss' && cost == null) ? qp : 0, def: !!x.condDef });
        }
      }
    });
    return { O: O, list: list, L: L, extra: extra, PK: PK };
  }

  /* ---------------- periods ---------------- */
  function dataMonths(M, IX, basis) {
    var set = {};
    M.pay.forEach(function (p) { var d = basis === 'order' ? (p.od || p.pd) : p.pd; if (d) set[d.slice(0, 7)] = 1; });
    IX.extra.forEach(function (e) { if (e.dt) set[e.dt.slice(0, 7)] = 1; });
    [M.ads, M.ref, M.adj].forEach(function (arr) { arr.forEach(function (x) { if (x.dt) set[x.dt.slice(0, 7)] = 1; }); });
    return Object.keys(set).sort();
  }
  function periodFor(sel, M, IX) {
    var basis = sel.basis === 'order' ? 'order' : 'pay';
    if (sel.mode === 'custom' && sel.from && sel.to) {
      var a = sel.from <= sel.to ? sel.from : sel.to, b = sel.from <= sel.to ? sel.to : sel.from;
      return { from: a, to: b, basis: basis, mode: 'custom', label: fmtDate(a) + ' to ' + fmtDate(b) };
    }
    if (sel.mode === 'month' && sel.m) return { from: monthStart(sel.m), to: monthEnd(sel.m), basis: basis, mode: 'month', m: sel.m, label: fmtMonth(sel.m) };
    var ms = dataMonths(M, IX, basis);
    if (!ms.length) return { from: '0000-01-01', to: '0000-01-01', basis: basis, mode: 'all', empty: true, label: 'No data yet' };
    return { from: monthStart(ms[0]), to: monthEnd(ms[ms.length - 1]), basis: basis, mode: 'all', label: ms.length > 1 ? fmtMonth(ms[0]) + ' to ' + fmtMonth(ms[ms.length - 1]) : fmtMonth(ms[0]) };
  }

  /* ---------------- expenses ---------------- */
  function expFor(expenses, from, to) {
    var out = [];
    if (!from || !to || from > to || from < '1990') return out;
    (expenses || []).forEach(function (e) {
      var amt = 0, m = from.slice(0, 7), last = to.slice(0, 7), guard = 0;
      while (m <= last && guard++ < 1200) {
        var ms = monthStart(m), me = monthEnd(m);
        var s = from > ms ? from : ms, en = to < me ? to : me;
        var days = diffDays(s, en) + 1;
        if (days > 0 && (e.when === 'monthly' || e.when === m)) amt += Math.round((+e.amt || 0) * days / daysInMonth(m));
        m = nextMonth(m);
      }
      if (amt) out.push({ id: e.id, name: e.name || 'Expense', amt: amt, when: e.when });
    });
    return out;
  }

  /* ---------------- TCS and TDS rate check ----------------
     GST TCS (section 52): 1% of the net taxable value until 9 Jul 2024, 0.5% from 10 Jul 2024.
     Income tax TDS (section 194-O): 1% until 30 Sep 2024, 0.1% from 1 Oct 2024, 5% when Meesho has
     no working PAN (section 206AA). Each row is checked against the rate on its order date and on
     its payment date (either may apply around a change), on the value with and without GST, so a
     "wrong" only shows when no lawful reading gives Meesho's number. Amounts are in paise. */
  var TCS_RATES = [['2024-07-10', 0.01, 0.005]], TDS_RATES = [['2024-10-01', 0.01, 0.001]];
  function taxCheck(M, per) {
    var P = M.pay, reg = M.reg;
    var o = { rows: 0, base: 0, taxable: 0, tcs: 0, tds: 0, tcsLo: 0, tcsHi: 0, tdsLo: 0, tdsHi: 0, oldTcs: false, oldTds: false };
    function rates(p, tab) {
      var c = tab[0], out = [];
      [p.od || p.pd, p.pd].forEach(function (d) { if (!d) return; var r = d < c[0] ? c[1] : c[2]; if (out.indexOf(r) < 0) out.push(r); });
      return out.length ? out : [c[2]];
    }
    function span(p, tab, tx, base) {
      var v = []; rates(p, tab).forEach(function (r) { v.push(r * tx, r * base); });
      return [Math.min.apply(null, v), Math.max.apply(null, v)];
    }
    // another platform counts only when it deducts TCS or TDS at all (a shop of your own does not)
    var deducts = {};
    P.forEach(function (p) { if (p.pl && !deducts[p.pl]) for (var k in p.a) { var c = (reg[k] || {}).cat; if (c === 'tcs' || c === 'tds') { deducts[p.pl] = 1; break; } } });
    for (var i = 0; i < P.length; i++) {
      var p = P[i], d = per.basis === 'order' ? (p.od || p.pd) : p.pd;
      if (!d || d < per.from || d > per.to || (p.pl && !deducts[p.pl])) continue;
      var tcs = 0, tds = 0;
      for (var k in p.a) { var c = (reg[k] || {}).cat; if (c === 'tcs') tcs -= p.a[k]; else if (c === 'tds') tds -= p.a[k]; }
      var base = p.s + p.r;
      if (!base) continue;
      var tx = base * 100 / (100 + (+p.g || 0)), a = span(p, TCS_RATES, tx, base), b = span(p, TDS_RATES, tx, base);
      o.rows++; o.base += base; o.taxable += tx; o.tcs += tcs; o.tds += tds;
      o.tcsLo += a[0]; o.tcsHi += a[1]; o.tdsLo += b[0]; o.tdsHi += b[1];
      if (rates(p, TCS_RATES).indexOf(TCS_RATES[0][1]) >= 0) o.oldTcs = true;
      if (rates(p, TDS_RATES).indexOf(TDS_RATES[0][1]) >= 0) o.oldTds = true;
    }
    if (!o.rows || o.base <= 0) return null;
    // Meesho rounds each row to the paisa and may leave shipping out of the value: 3% or Rs 5 either way
    function verdict(got, lo, hi, nopan) {
      var tol = Math.max(500, 0.03 * hi, o.rows);
      if (Math.abs(got) < 1) return 'none';
      if (nopan && got > 0.03 * o.taxable) return 'nopan';
      if (got < lo - tol) return 'low';
      if (got > hi + tol) return 'high';
      return 'ok';
    }
    o.taxable = Math.round(o.taxable);
    o.tcsLo = Math.round(o.tcsLo); o.tcsHi = Math.round(o.tcsHi); o.tdsLo = Math.round(o.tdsLo); o.tdsHi = Math.round(o.tdsHi);
    o.tcsPct = o.taxable ? o.tcs / o.taxable * 100 : 0;
    o.tdsPct = o.base ? o.tds / o.base * 100 : 0;
    o.tcsState = verdict(o.tcs, o.tcsLo, o.tcsHi, false);
    o.tdsState = verdict(o.tds, o.tdsLo, o.tdsHi, true);
    return o;
  }

  /* ---------------- the P&L ---------------- */
  function compute(M, IX, cfg, expenses, per) {
    var P = M.pay, reg = M.reg, L = IX.L, REGD = !!cfg.gstReg, claim = cfg.taxCredits !== 'expense';
    function inP(d) { return !!d && d >= per.from && d <= per.to; }
    var K = { S: 0, R: 0, OUT: 0, T: 0, D: 0, CP: 0, CL: 0, RC: 0, O: 0, F: 0, fwd: 0, rst: 0, loss: 0, pack: 0, fu: 0, ru: 0, lu: 0, rlu: 0, rlv: 0, parcels: 0, retn: 0, rton: 0, rdef: 0, sales: 0, legs: 0, unexpl: 0, revPend: 0, revPendV: 0, revPendNR: 0, revPendBack: 0, revPendP: 0, AD: 0, ADG: 0, REF: 0, ADJ: 0, IG: 0 };
    // the platform the statement names: Meesho's wording stays as it always was
    var PN = M.pn || 'Meesho', MS = PN === 'Meesho', ONE = PN !== MANY, PW = ONE ? PN : 'Platform', PF = ONE ? PN : 'your platforms';
    var XT = 0, XC = 0, XCG = 0; // taxes and charges outside orders (another platform's account entries)
    var CH = {}; CHARGE_CATS.forEach(function (c) { CH[c] = { v: 0, g: 0 }; });
    var COLS = {}, SK = {}, NC = {};
    // each order's sale less its reversal over all files, whatever the period: an order sold in
    // August and returned in September is not a delivered order in the August view either
    var ORDNET = {};
    for (var oi = 0; oi < P.length; oi++) ORDNET[P[oi].id] = (ORDNET[P[oi].id] || 0) + P[oi].s + P[oi].r;
    /* Variants: the same sums as a SKU, one more level down (SKU + size). Every order lands in exactly one
       variant of its SKU (no size = ''), so the variants of a SKU always add up to the SKU. */
    var VK = {};
    function vk(sku, pn, sz) {
      var k = (sku || '(no SKU)') + '\u0001' + (sz || '');
      return VK[k] || (VK[k] = { sku: sku || '(no SKU)', size: sz || '', pn: pn || '', sold: 0, units: 0, qty: 0, retU: 0, rto: 0, S: 0, R: 0, OUT: 0, COGS: 0, MC: 0, OCR: 0, TX: 0, pack: 0, fwd: 0, nc: 0, ord: {} });
    }
    function sk(sku, pn) { var k = sku || '(no SKU)'; return SK[k] || (SK[k] = { sku: k, pn: pn || '', sold: 0, units: 0, retU: 0, rto: 0, S: 0, R: 0, OUT: 0, COGS: 0, MC: 0, OCR: 0, TX: 0, pack: 0 }); }
    for (var i = 0; i < P.length; i++) {
      var p = P[i], d = per.basis === 'order' ? (p.od || p.pd) : p.pd;
      if (!inP(d)) continue;
      var s = sk(p.sku, p.pn), xo0 = IX.O[p.id], vs = vk(p.sku, p.pn, xo0 ? xo0.vsz : '');
      if (!s.pn && p.pn) s.pn = p.pn;
      if (!vs.pn && p.pn) vs.pn = p.pn;
      K.F += p.f; K.legs++;
      var mc = 0, ocr = 0, tx = 0;
      for (var k in p.a) {
        var v = p.a[k], R = reg[k] || { cat: 'other', gst: 'none' };
        var col = COLS[k] || (COLS[k] = { v: 0, g: 0 });
        col.v += v;
        switch (R.cat) {
          case 'sale': K.S += v; break;
          case 'ret': K.R += v; break;
          case 'tcs': K.T += v; tx += v; break;
          case 'tds': K.D += v; tx += v; break;
          case 'comp': K.CP += v; ocr += v; break;
          case 'claims': K.CL += v; ocr += v; break;
          case 'recovery': K.RC += v; ocr += v; break;
          default: {
            var g = REGD ? gstPart(v, R.gst) : 0, cc = CH[R.cat] ? R.cat : 'other';
            CH[cc].v += v; CH[cc].g += g; col.g += g; mc += v - g;
          }
        }
      }
      K.O += p.o; mc += p.o;
      if (Math.abs(p.o) > TOL) K.unexpl++;
      var out = REGD ? Math.round((p.s + p.r) * p.g / (100 + p.g)) : 0;
      K.OUT += out;
      var cg = L.fwd[i] - L.rst[i] + L.loss[i];
      K.fwd += L.fwd[i]; K.rst += L.rst[i]; K.loss += L.loss[i]; K.pack += L.pack[i];
      K.IG += L.gfwd[i] - L.grst[i] + L.gloss[i];
      K.fu += L.fu[i]; K.ru += L.ru[i]; K.lu += L.lu[i]; K.rlu += L.rlu[i]; K.rlv += L.rlv[i];
      K.parcels += L.parcel[i]; K.retn += L.retn[i]; K.rton += L.rto[i]; K.rdef += L.rdef[i]; K.sales += L.sale[i];
      if (L.sale[i]) {
        var xo = IX.O[p.id];
        if (xo && (xo.st === 'RETURN' || xo.st === 'RTO') && xo.ret < 0) {
          K.revPend++; K.revPendV += p.s; K.revPendNR += p.s - out;
          if (xo.cond !== 'loss') K.revPendBack += (xo.cost || 0) * (xo.q || 1);
        }
      }
      if (L.nc[i]) NC[p.sku || '(no SKU)'] = (NC[p.sku || '(no SKU)'] || 0) + L.nc[i];
      s.S += p.s; s.R += p.r; s.OUT += out; s.COGS += cg; s.MC += mc; s.OCR += ocr; s.TX += tx; s.pack += L.pack[i];
      s.sold += L.sale[i]; s.units += L.fu[i]; s.retU += L.ru[i] + L.rlu[i]; s.rto += L.rto[i];
      // orders sold in this period that were delivered and kept (sale never reversed, in any file)
      if (L.sale[i] > 0) { if (!s.ord) s.ord = {}; s.ord[p.id] = 1; vs.ord[p.id] = 1; }
      vs.S += p.s; vs.R += p.r; vs.OUT += out; vs.COGS += cg; vs.MC += mc; vs.OCR += ocr; vs.TX += tx; vs.pack += L.pack[i];
      vs.sold += L.sale[i]; vs.units += L.fu[i]; vs.retU += L.ru[i] + L.rlu[i]; vs.rto += L.rto[i];
      if (L.sale[i]) { vs.qty += (xo0 && xo0.q) || 1; vs.fwd += L.fwd[i]; }
      vs.nc += L.nc[i];
    }
    IX.extra.forEach(function (e) {
      if (!inP(e.dt)) return;
      var s2 = sk(e.sku, e.pn);
      K.pack += e.pack; K.loss += e.loss; K.IG += e.gloss || 0; K.lu += e.lu; K.parcels++; K.rton++; if (e.def) K.rdef++;
      if (e.nc) NC[e.sku || '(no SKU)'] = (NC[e.sku || '(no SKU)'] || 0) + e.nc;
      s2.pack += e.pack; s2.COGS += e.loss; s2.rto++;
      var v2 = vk(e.sku, e.pn, e.sz); v2.pack += e.pack; v2.COGS += e.loss; v2.rto++; v2.nc += e.nc || 0;
    });
    M.ads.forEach(function (a) { if (inP(a.dt)) { K.AD += a.t; if (REGD) K.ADG += a.g; } });
    M.ref.forEach(function (r) { if (inP(r.dt)) K.REF += r.t; });
    K.ADJP = 0; K.ADJN = 0;
    M.adj.forEach(function (r) {
      if (!inP(r.dt)) return;
      if (r.cat === 'tcs' || r.cat === 'tds') { if (r.cat === 'tcs') K.T += r.t; else K.D += r.t; XT += r.t; return; }
      if (r.cat && CH[r.cat]) { var g2 = REGD ? gstPart(r.t, r.gst) : 0; CH[r.cat].v += r.t; CH[r.cat].g += g2; XC += r.t; XCG += g2; return; }
      K.ADJ += r.t; if (r.t > 0) K.ADJP += r.t; else K.ADJN += r.t;
    });
    if (XT || XC) { K.XT = XT; K.XC = XC; }
    var EXL = expFor(expenses, per.from, per.to), EXP = 0;
    EXL.forEach(function (e) { EXP += e.amt; });

    var CHv = 0, CHG = 0;
    CHARGE_CATS.forEach(function (c) { CHv += CH[c].v; CHG += CH[c].g; });
    // a pending return will also cost a return shipping fee: this period's average per return and RTO
    if (K.revPend) { var nb = K.retn + K.rton; K.revPendP = K.revPendNR - K.revPendBack + (nb ? Math.round(-(CH.shipret.v - CH.shipret.g) / nb) * K.revPend : 0); }
    var NS = K.S + K.R, NR = NS - K.OUT, COGS = K.fwd - K.rst + K.loss, GP = NR - COGS;
    var MCx = CHv - CHG + K.O, taxExp = claim ? 0 : K.T + K.D, OCR = K.CP + K.CL + K.RC;
    var adsNet = K.AD - K.ADG, credits = OCR + K.ADJ + K.REF, OPEX = K.pack + EXP;
    var NP = GP + MCx + taxExp + credits + adsNet - OPEX;
    // input credit: GST in Meesho charges and ads, and GST paid to suppliers on the goods sold
    var payout = K.F + K.AD + K.REF + K.ADJ + XT + XC, ITC = -(CHG + K.ADG) + K.IG, addBack = claim ? -(K.T + K.D) : 0;
    /* Input credit is never paid out in cash: it can only pay GST on sales. Credit beyond the GST
       on sales of the period stays in the GST portal for later returns, so it is not profit. */
    var UNU = REGD ? Math.max(0, ITC - K.OUT) : 0;
    /* TDS (income tax) comes back in the income tax return, so it is added back in full. TCS sits
       in the GST cash ledger and can only pay GST: it counts only up to the GST left to pay after
       input credit; the rest is not profit (nor any of it without GST registration). */
    var tcsLoss = !claim ? 0 : REGD ? Math.max(0, -K.T - Math.max(0, K.OUT - ITC)) : -K.T;
    NP -= UNU + tcsLoss;
    addBack -= tcsLoss;
    var bridgeNP = payout + addBack - Math.max(0, K.OUT - ITC) - COGS - K.IG - OPEX;

    var skus = Object.keys(SK).map(function (k) {
      var x = SK[k];
      x.NS = x.S + x.R; x.NR = x.NS - x.OUT;
      x.contrib = x.NR - x.COGS + x.MC + x.OCR + (claim ? 0 : x.TX) - x.pack;
      x.pcs = (IX.PK && IX.PK[x.sku]) || 1;
      x.perUnit = x.units ? Math.round(x.contrib / x.units) : 0;
      /* Delivered orders: sold and not returned or RTO (the sale was not reversed). Exchanges stay
         sales, so they count. Profit per order is the SKU's whole profit, with the money lost on
         returns and RTO already taken out, spread over only these delivered orders. */
      x.delivered = 0;
      for (var oid in (x.ord || {})) if (ORDNET[oid] > TOL) x.delivered++;
      delete x.ord;
      x.perOrder = x.delivered ? Math.round(x.contrib / x.delivered) : 0;
      var perSold = x.sold ? x.contrib / x.sold : 0;
      /* Customer price per order now, and the price where this SKU's profit per order is zero.
         Of each extra rupee the buyer pays, the seller keeps the part left after GST, and only on
         orders that are not returned (their sale is reversed). Meesho takes no commission on it. */
      x.avgPrice = x.sold ? Math.round(x.S / x.sold) : 0;
      var keep = x.S > 0 ? Math.max(0.05, 1 + x.R / x.S) : 0, netShare = x.NS > 0 ? x.NR / x.NS : 1;
      x.breakEven = x.sold && keep ? Math.max(0, Math.round(x.avgPrice - perSold / (keep * netShare))) : 0;
      return x;
    }).sort(function (a, b) { return b.NS - a.NS || (a.sku < b.sku ? -1 : 1); });
    /* One row per SKU and size: quantity sold, what Meesho paid the buyer side (selling price) and what the
       goods cost on the order dates, so margin = selling price - purchase price; profit is the SKU profit
       rule applied to the size (after charges, returns and packaging), so it adds up to the SKU. */
    var variants = Object.keys(VK).map(function (k) {
      var x = VK[k];
      x.NS = x.S + x.R; x.NR = x.NS - x.OUT;
      x.contrib = x.NR - x.COGS + x.MC + x.OCR + (claim ? 0 : x.TX) - x.pack;
      x.delivered = 0;
      for (var oid in x.ord) if (ORDNET[oid] > TOL) x.delivered++;
      delete x.ord;
      x.price = x.qty ? Math.round(x.S / x.qty) : 0;      // selling price per unit, as the Meesho report shows it
      x.buy = x.qty ? Math.round(x.fwd / x.qty) : 0;      // purchase cost per unit, at the price of each order's date
      x.margin = x.price - x.buy;
      x.marginTotal = x.S - x.fwd;
      return x;
    }).sort(function (a, b) { return a.sku === b.sku ? sizeCmp(a.size || '\uffff', b.size || '\uffff') : (a.sku < b.sku ? -1 : 1); });
    var unalloc = K.ADJ + K.REF + adsNet - EXP - UNU - tcsLoss + (XC - XCG) + (claim ? 0 : XT), skuSum = 0;
    skus.forEach(function (x) { skuSum += x.contrib; });
    K.del = 0; skus.forEach(function (x) { K.del += x.delivered; });

    var lines = [];
    function sec(l) { lines.push({ k: 'sec', l: l }); }
    function row(l, v, note) { lines.push({ k: 'row', l: l, v: v, note: note || '' }); }
    function tot(l, v, k) { lines.push({ k: k || 'tot', l: l, v: v }); }
    sec('Revenue');
    row('Gross sales' + (REGD ? ' (incl. GST)' : ''), K.S);
    row('Less: customer returns', K.R);
    tot('Net sales' + (REGD ? ' (incl. GST)' : ''), NS, 'sub');
    if (REGD) row('Less: output GST on net sales', -K.OUT);
    tot('Net revenue', NR);
    sec('Cost of goods sold' + (K.IG ? ' (without the GST you claim back)' : ''));
    function pcs(n) { return n + (n === 1 ? ' piece' : ' pieces'); }
    row('Cost of goods shipped (' + pcs(K.fu) + ')', -K.fwd);
    if (K.rst || K.ru) row('Returned goods back in stock (' + pcs(K.ru) + ')', K.rst);
    if (K.loss || K.lu) row('RTO / lost goods written off (' + pcs(K.lu) + ')', -K.loss);
    tot('Total cost of goods sold', -COGS);
    tot('Gross profit', GP, 'gp');
    sec(PW + ' charges' + (REGD ? ' (excl. GST)' : ' (incl. GST)'));
    var anyCh = false;
    CHARGE_CATS.forEach(function (c) { if (CH[c].v) { anyCh = true; row(CATL[c], CH[c].v - CH[c].g); } });
    if (K.O) { anyCh = true; row(MS ? 'Unexplained difference vs Final Settlement' : 'Unexplained difference vs the amount paid', K.O); }
    if (!anyCh) row('No charges in this period', 0);
    tot('Total ' + PW + ' charges', MCx);
    if (!claim && (K.T || K.D)) { sec('TCS & TDS (counted as expense)'); row('TCS deducted (GST)', K.T); row('TDS deducted (income tax)', K.D); tot('Total TCS & TDS', taxExp); }
    if (credits) {
      sec('Claims, compensation & recoveries');
      if (K.CP) row('Order compensation', K.CP);
      if (K.CL) row('Claims received', K.CL);
      if (K.RC) row('Recoveries on orders', K.RC);
      if (K.ADJP) row('Account-level compensation', K.ADJP);
      if (K.ADJN) row('Account-level recoveries', K.ADJN);
      if (K.REF) row('Referral payments', K.REF);
      tot('Total claims & credits', credits);
    }
    if (K.AD) { sec('Marketing'); row(PW + ' Ads' + (REGD ? ' (excl. GST)' : ' (incl. GST)'), adsNet); tot('Total marketing', adsNet); }
    sec('Operating expenses');
    row('Packaging (' + K.parcels + ' parcels)', -K.pack);
    EXL.forEach(function (e) { row(e.name + (e.when === 'monthly' ? ' (monthly)' : ''), -e.amt); });
    tot('Total operating expenses', -OPEX);
    if (UNU || tcsLoss) {
      sec('Tax credits not counted as profit');
      if (UNU) row('Input credit more than GST on sales (kept in the GST portal to pay future GST, not cash)', -UNU);
      if (tcsLoss) row(REGD ? 'TCS more than the GST left to pay (stays in the GST cash ledger for future GST)' : 'TCS deducted by ' + PF + ' (no GST registration to use it)', -tcsLoss);
      tot('Total credit not counted as profit', -(UNU + tcsLoss));
    }
    tot('Net profit', NP, 'np');

    var bridge = [];
    bridge.push({ l: MS ? 'Order settlements (sum of Final Settlement Amount)' : 'Order settlements (the amount paid for each order)', v: K.F });
    if (K.AD) bridge.push({ l: 'Ads cost deducted', v: K.AD });
    if (K.REF) bridge.push({ l: 'Referral payments', v: K.REF });
    if (K.ADJ) bridge.push({ l: 'Account-level compensation & recovery', v: K.ADJ });
    if (XC) bridge.push({ l: 'Charges outside orders', v: XC });
    if (XT) bridge.push({ l: 'TCS and TDS outside orders', v: XT });
    bridge.push({ l: 'Money received from ' + PF, v: payout, k: 'sub' });
    if (addBack) bridge.push({ l: tcsLoss ? 'Add back: TDS (claimed in your ITR) and the TCS used to pay GST' : 'Add back: TCS & TDS deducted (you claim these)', v: addBack });
    if (REGD) bridge.push(K.OUT - ITC >= 0 ? { l: 'Less: GST payable (output GST minus input credit)', v: -(K.OUT - ITC) }
      : { l: 'GST payable: none (input credit covers it; the extra credit is not counted as profit)', v: 0 });
    bridge.push({ l: 'Less: cost of goods sold', v: -COGS });
    if (K.IG) bridge.push({ l: 'Less: GST paid to suppliers on these goods (claimed back above)', v: -K.IG });
    bridge.push({ l: 'Less: operating expenses', v: -OPEX });
    bridge.push({ l: 'Net profit', v: bridgeNP, k: 'np' });

    var gst = REGD ? { out: K.OUT, itcCh: -CHG, itcAds: -K.ADG, itcGoods: K.IG, itc: ITC, net: K.OUT - ITC, tcs: -K.T, cash: K.OUT - ITC + K.T, unusable: UNU, tcsUnused: tcsLoss } : null;
    if (gst && !MS) { gst.pw = PW; gst.pf = PF; }
    var missing = Object.keys(NC).map(function (k) { return { sku: k, units: NC[k] }; }).sort(function (a, b) { return b.units - a.units; });

    var colList = Object.keys(COLS).map(function (k) {
      var R = reg[k] || { label: k, cat: 'other', gst: 'none' };
      return { key: k, label: R.label, cat: R.cat, gstMode: R.gst, v: COLS[k].v, g: COLS[k].g };
    });

    return {
      per: per, REGD: REGD, claim: claim, K: K, CH: CH, cols: colList,
      NS: NS, NR: NR, COGS: COGS, GP: GP, MCx: MCx, taxExp: taxExp, OCR: OCR, credits: credits, adsNet: adsNet,
      EXL: EXL, EXP: EXP, OPEX: OPEX, NP: NP, payout: payout, ITC: ITC, addBack: addBack, UNU: UNU, tcsLoss: tcsLoss,
      margin: NR ? NP / NR : 0, returnRate: K.parcels ? (K.retn + K.rton) / K.parcels : 0,
      lines: lines, bridge: bridge, gst: gst, skus: skus, variants: variants, unalloc: unalloc, missing: missing,
      checks: { bridge: bridgeNP === NP, sku: skuSum + unalloc === NP, bridgeNP: bridgeNP, skuSum: skuSum },
      pn: PN, pw: PW, pf: PF
    };
  }

  /* ---------------- ads profit by product ----------------
     The payment files give the cost of each ad campaign, not the product it was for. The seller picks the
     products once (cfg.adMap: { campaign key: [SKU, ...] }), and each campaign's cost in the period is then
     taken from those products, shared by their net sales in the period. Amounts are the statement's own
     (without GST when it is claimed back), so products + campaigns without a product = the ads line. */
  function adKey(a) { return plOf(a) + '|' + (a.cid || ''); }
  function adsView(M, cfg, per, R) {
    var by = {}, list = [], sk = {}, out = {}, map = (cfg && cfg.adMap) || {};
    (M.ads || []).forEach(function (a) {
      if (!a.dt || a.dt < per.from || a.dt > per.to) return;
      var k = adKey(a), c = by[k];
      if (!c) { c = by[k] = { key: k, cid: a.cid || '', pl: plOf(a), cost: 0, n: 0, last: '' }; list.push(c); }
      c.cost -= R.REGD ? a.t - a.g : a.t; c.n++; if (a.dt > c.last) c.last = a.dt;
    });
    R.skus.forEach(function (x) { sk[x.sku] = x; });
    var total = 0, tied = 0;
    list.forEach(function (c) {
      total += c.cost;
      var pick = (Array.isArray(map[c.key]) ? map[c.key] : []).filter(function (s, i, all) { return all.indexOf(s) === i; });
      c.skus = pick;
      if (!pick.length) return;
      tied += c.cost;
      var ws = pick.map(function (s) { return Math.max(0, (sk[s] || {}).NS || 0); }), sum = ws.reduce(function (p, q) { return p + q; }, 0), left = c.cost;
      if (!sum) { ws = pick.map(function () { return 1; }); sum = pick.length; }
      pick.forEach(function (s, i) {
        var v = i === pick.length - 1 ? left : Math.round(c.cost * ws[i] / sum); left -= v;
        out[s] = (out[s] || 0) + v;
      });
    });
    var rows = Object.keys(out).map(function (s) {
      var x = sk[s] || { NS: 0, contrib: 0, delivered: 0, pn: '' }, ads = out[s], each = x.delivered ? x.contrib / x.delivered : 0;
      return { sku: s, pn: x.pn || '', NS: x.NS, del: x.delivered, before: x.contrib, ads: ads, after: x.contrib - ads,
        perAd: x.delivered ? Math.round(ads / x.delivered) : null, each: Math.round(each),
        // the kept orders the ads must bring to pay for themselves (null: the product earns nothing per order)
        need: ads > 0 && each > 0 ? Math.ceil(ads / each) : null,
        // off: loses money even without ads, loss: the ads take it into a loss, ok: still in profit
        state: x.contrib <= 0 ? 'off' : x.contrib - ads < 0 ? 'loss' : 'ok' };
    }).sort(function (a, b) { return a.after - b.after || (a.sku < b.sku ? -1 : 1); });
    // by cost only, so a campaign keeps its place in the list when it is matched
    list.sort(function (a, b) { return b.cost - a.cost || (a.key < b.key ? -1 : 1); });
    return { campaigns: list, rows: rows, total: total, tied: tied, untied: total - tied };
  }

  function monthly(M, IX, cfg, expenses, basis) {
    return dataMonths(M, IX, basis).map(function (m) {
      var r = compute(M, IX, cfg, expenses, { from: monthStart(m), to: monthEnd(m), basis: basis, mode: 'month', m: m });
      return { m: m, NS: r.NS, NR: r.NR, COGS: r.COGS, GP: r.GP, MCx: r.MCx, ads: r.adsNet, credits: r.credits, OPEX: r.OPEX, NP: r.NP, payout: r.payout, orders: r.K.sales, parcels: r.K.parcels,
        del: r.K.del, taxExp: r.taxExp, tax: r.UNU + r.tcsLoss, skuSum: r.checks.skuSum };
    });
  }

  /* ---------------- insights: what the numbers say ----------------
     Each one is worked out from the same totals as the statement, so it always agrees with it.
       unit     one order a buyer keeps, step by step: what the buyer paid and where it went (the parts
                of E.hundred divided by the orders kept; they add up to the profit per order exactly)
       mom      this month against the month before, with the biggest reason (or the pace per day when
                a month is not complete in the files)
       conc     how much of the product profit the top 1 to 3 products make
       ads      what one kept order earns before ads, and how many more the ads must bring to pay off
       cash     days from the order to Meesho's payment
       ship     a product that pays much more forward shipping per order than the rest
       priceUp  what Rs 10 more on the best seller adds in a month, if orders stay the same */
  function spanDays(M, per) { var d = dataSpan(M, per); return d.exact ? diffDays(d.from, d.to) + 1 : 0; }
  function insights(R, MO, M, IX, per, cfg) {
    var out = [], K = R.K, del = K.del, REGD = !!cfg.gstReg, reg = M.reg;
    function inP(p) { var d = per.basis === 'order' ? (p.od || p.pd) : p.pd; return !!d && d >= per.from && d <= per.to; }
    var days = spanDays(M, per);

    // unit
    var HU = hundred(R);
    if (HU && del >= 5 && R.NS > 0) {
      var parts = HU.segs.filter(function (x) { return x.k !== 'np'; }).map(function (x) { return { k: x.k, l: x.l, v: Math.round(x.v / del) }; });
      var sale = Math.round(R.NS / del), profit = Math.round(R.NP / del), left = sale - parts.reduce(function (t, x) { return t + x.v; }, 0) - profit;
      // rounding each part to the paisa can leave a few paise: the biggest part takes them
      if (parts.length && Math.abs(left) <= parts.length) parts.slice().sort(function (p2, q2) { return q2.v - p2.v; })[0].v += left;
      if (parts.length && sale - parts.reduce(function (t, x) { return t + x.v; }, 0) === profit) out.push({ k: 'unit', del: del, sale: sale, parts: parts, profit: profit });
    }

    // mom
    var mo = (MO || []).filter(function (m) { return m.NS || m.NP || m.payout; }), ci = -1;
    if (per.mode === 'month') { for (var i = 0; i < mo.length; i++) if (mo[i].m === per.m) ci = i; }
    else if (per.mode === 'all') ci = mo.length - 1;
    if (ci >= 1 && nextMonth(mo[ci - 1].m) === mo[ci].m) {
      var cur = mo[ci], prev = mo[ci - 1], pay = per.basis !== 'order', slack = pay ? 6 : 2;
      // a month is complete in the files when its data starts in the first days and ends in the last
      // (payments come once a week, so a week either way)
      function span(m) {
        var sp = dataSpan(M, { from: monthStart(m.m), to: monthEnd(m.m), basis: per.basis });
        return { from: sp.from, to: sp.to, full: sp.exact && diffDays(monthStart(m.m), sp.from) <= slack && diffDays(sp.to, monthEnd(m.m)) <= slack };
      }
      var sc = span(cur), sp2 = span(prev);
      var o = { k: 'mom', m: cur.m, pm: prev.m, np: cur.NP, pnp: prev.NP, d: cur.NP - prev.NP, ns: cur.NS, pns: prev.NS,
        margin: cur.NR ? cur.NP / cur.NR : 0, pmargin: prev.NR ? prev.NP / prev.NR : 0, full: sc.full && sp2.full, cur: sc, prev: sp2,
        perOrder: cur.del ? Math.round(cur.NP / cur.del) : 0, pPerOrder: prev.del ? Math.round(prev.NP / prev.del) : 0, del: cur.del, pdel: prev.del,
        // product profit per kept order, before ads and monthly expenses: a month only partly in the files cannot bend it
        cpo: cur.del ? Math.round(cur.skuSum / cur.del) : 0, pcpo: prev.del ? Math.round(prev.skuSum / prev.del) : 0 };
      var dr = [['sales', (cur.NR - cur.COGS) - (prev.NR - prev.COGS)], ['charges', cur.MCx - prev.MCx], ['credits', cur.credits - prev.credits],
        ['ads', cur.ads - prev.ads], ['opex', -(cur.OPEX - prev.OPEX)], ['tax', (cur.taxExp - cur.tax) - (prev.taxExp - prev.tax)]];
      if (o.full && o.d && dr.reduce(function (t, x) { return t + x[1]; }, 0) === o.d) {
        var same = dr.filter(function (x) { return x[1] && (x[1] > 0) === (o.d > 0); }).sort(function (p2, q2) { return Math.abs(q2[1]) - Math.abs(p2[1]); });
        if (same.length) o.main = { k: same[0][0], v: same[0][1] };
      }
      if (o.full || (o.del >= 5 && o.pdel >= 5)) out.push(o);
    }

    // conc
    var pos = R.skus.filter(function (x) { return x.contrib > 0; }).sort(function (p2, q2) { return q2.contrib - p2.contrib; });
    var ptot = pos.reduce(function (t, x) { return t + x.contrib; }, 0);
    if (pos.length >= 4 && ptot > 0) {
      var top = [], acc = 0;
      for (var j = 0; j < 3 && acc < ptot / 2; j++) { top.push(pos[j]); acc += pos[j].contrib; }
      if (acc >= ptot / 2) out.push({ k: 'conc', skus: top.map(function (x) { return x.sku; }), share: acc / ptot, n: pos.length, amt: acc });
    }

    // ads
    if (R.adsNet < 0 && del > 0 && R.checks.skuSum > 0) {
      var each = R.checks.skuSum / del, need = Math.ceil(-R.adsNet / each);
      out.push({ k: 'ads', cost: -R.adsNet, share: R.NS > 0 ? -R.adsNet / R.NS : 0, each: Math.round(each), need: need, perWeek: days >= 7 ? need * 7 / days : 0 });
    }

    // cash
    var gaps = [];
    // Shopify's payment date is when the buyer paid, not when the money reaches you: no gap to show
    M.pay.forEach(function (p) { if (p.s > 0 && p.od && p.pd && p.pd >= p.od && p.pl !== 'shopify' && inP(p)) gaps.push(diffDays(p.od, p.pd)); });
    if (gaps.length >= 10) {
      gaps.sort(function (p2, q2) { return p2 - q2; });
      out.push({ k: 'cash', n: gaps.length, med: gaps[Math.floor((gaps.length - 1) / 2)], p90: gaps[Math.floor(gaps.length * 0.9)] || gaps[gaps.length - 1] });
    }

    // ship
    var SH = {}, shN = 0, shV = 0;
    M.pay.forEach(function (p) {
      if (!(p.s > 0) || !inP(p)) return;
      var v = 0; for (var k in p.a) if ((reg[k] || {}).cat === 'shipfwd') v -= p.a[k];
      if (v <= 0) return;
      var key = p.sku || '(no SKU)', x = SH[key] || (SH[key] = { sku: key, pn: p.pn || '', n: 0, v: 0 });
      x.n++; x.v += v; shN++; shV += v;
    });
    if (shN >= 20 && Object.keys(SH).length >= 2) {
      var avgAll = shV / shN, cand = null;
      Object.keys(SH).forEach(function (key) {
        var x = SH[key], othN = shN - x.n, avgOth = othN ? (shV - x.v) / othN : 0, avg = x.v / x.n;
        if (x.n < 5 || !othN || avg - avgOth < 500 || avg < avgOth * 1.08) return;
        var extra = (avg - avgOth) * x.n;
        if (!cand || extra > cand.extra) cand = { k: 'ship', sku: x.sku, pn: x.pn, n: x.n, avg: Math.round(avg), others: Math.round(avgOth), all: Math.round(avgAll), extra: Math.round(extra) };
      });
      if (cand) out.push(cand);
    }

    // priceUp
    var best = R.skus.filter(function (x) { return x.delivered >= 10 && x.sku !== '(no SKU)'; }).sort(function (p2, q2) { return q2.delivered - p2.delivered; })[0];
    if (best && days >= 7) {
      var gs = {}, S0 = 0, CM = 0;
      M.pay.forEach(function (p) {
        if (p.sku !== best.sku || !inP(p)) return;
        if (p.s > 0) { gs[p.g] = (gs[p.g] || 0) + 1; S0 += p.s; }
        for (var k in p.a) if ((reg[k] || {}).cat === 'comm') CM -= p.a[k];
      });
      var g = +Object.keys(gs).sort(function (x, y) { return gs[y] - gs[x]; })[0] || +cfg.defaultGst || 5;
      var commShare = S0 > 0 ? Math.max(0, CM / S0) : 0;
      var keepShare = (REGD ? 100 / (100 + g) : 1) - commShare * (REGD ? 100 / 118 : 1);
      var add = 1000, perOrder = Math.round(add * keepShare), perMonth = Math.round(perOrder * best.delivered * 30 / days);
      if (perOrder > 0) out.push({ k: 'priceUp', sku: best.sku, pn: best.pn, add: add, perOrder: perOrder, perMonth: perMonth, kept: best.delivered, gst: REGD ? g : 0 });
    }
    return out;
  }

  /* ---------------- returns, RTO and exchanges, each on its own ----------------
     RTO: the courier brought the parcel back undelivered. Customer return: delivered, then sent back.
     Exchange: delivered, then swapped for another size or colour. Rates use orders whose outcome is
     known: RTO against parcels that finished their trip (delivered, returned, exchanged, RTO or lost),
     returns and exchanges against delivered orders. Money is what Meesho cut from the payout for
     those orders (including GST, as in Meesho's file), plus packing and stock that could not be resold,
     less what Meesho paid back (claims, compensation, fee refunds). */
  function returnsView(M, IX, cfg, per) {
    var P = M.pay, reg = M.reg;
    function inP(d) { return !!d && d >= per.from && d <= per.to; }
    function grp() { return { n: 0, pcs: 0, retFee: 0, fwdShip: 0, fees: 0, back: 0, pack: 0, stock: 0, stockN: 0, pending: 0, noPay: 0, loss: 0, cols: {} }; }
    var G = { rto: grp(), ret: grp(), exch: grp(), lost: grp() }, SK = {}, COLK = {}, items = [], lastPd = '';
    var done = 0, delivered = 0, transit = 0, cancelled = 0;
    P.forEach(function (p) { if (p.pd > lastPd) lastPd = p.pd; });
    IX.list.forEach(function (x) {
      var first = x.legs.length ? P[x.legs[0]].pd : '', last = x.legs.length ? P[x.legs[x.legs.length - 1]].pd : '';
      var d = per.basis === 'order' ? (x.od || first) : (last || x.od);
      if (!inP(d)) return;
      if (x.st === 'CANCELLED') { cancelled++; return; }
      if (x.st === 'TRANSIT') { transit++; return; }
      var kind = x.st === 'RTO' ? 'rto' : x.st === 'RETURN' ? 'ret' : x.st === 'EXCHANGE' ? 'exch' : x.st === 'LOST' ? 'lost' : x.st === 'DELIVERED' ? 'ok' : '';
      if (!kind) return;
      var dl = kind === 'ok' || kind === 'ret' || kind === 'exch';
      done++; if (dl) delivered++;
      var sk = x.sku || '(no SKU)';
      var s = SK[sk] || (SK[sk] = { sku: sk, pn: x.pn || '', done: 0, delivered: 0, rto: 0, ret: 0, exch: 0, lost: 0, loss: 0, retFee: 0 });
      if (!s.pn && x.pn) s.pn = x.pn;
      s.done++; if (dl) s.delivered++;
      var o = x.ord, it = { kind: kind, sku: sk, pn: x.pn || '', q: x.q || 1, size: o ? normSize(o.size) : '', state: o ? normState(o.state) : '', od: x.od || '',
        value: x.s > 0 ? x.s : o ? (o.price || 0) * (o.q || 1) : 0, back: x.ret >= 0 ? P[x.ret].pd : kind === 'rto' || kind === 'lost' ? last : '', cond: x.cond || '', condDef: !!x.condDef, loss: 0, stock: 0 };
      items.push(it);
      if (kind === 'ok') return;
      var g = G[kind], q = x.q || 1, ro = { retFee: 0, fwdShip: 0, fees: 0, back: 0 };
      g.n++; g.pcs += q * (x.pcs || 1); s[kind]++;
      if (!x.legs.length) g.noPay++;
      if ((kind === 'ret' || kind === 'rto') && x.sale >= 0 && x.ret < 0) g.pending++;
      x.legs.forEach(function (i) {
        var p = P[i];
        for (var k in p.a) {
          var v = p.a[k], cat = (reg[k] || {}).cat || 'other';
          if (cat === 'sale' || cat === 'ret' || cat === 'tcs' || cat === 'tds' || !v) continue;
          // an exchanged order is still a sale: its forward shipping and commission are normal sale costs
          if (kind === 'exch' && cat !== 'shipret' && !/return|exchange|reverse/i.test((reg[k] || {}).label || k)) continue;
          g.cols[k] = (g.cols[k] || 0) + v; COLK[k] = 1;
          if (cat === 'shipret') ro.retFee -= v;
          else if (cat === 'shipfwd' || cat === 'shipadj') ro.fwdShip -= v;
          else if (cat === 'claims' || cat === 'comp' || cat === 'recovery' || v > 0) ro.back += v;
          else ro.fees -= v;
        }
        if (Math.abs(p.o) > 0 && kind !== 'exch') ro.fees -= p.o;
      });
      var stock = x.cond === 'loss' && kind !== 'exch' ? (x.cost || 0) * q : 0;
      var pk = kind === 'exch' ? 0 : (x.pk || 0);
      var loss = ro.retFee + ro.fwdShip + ro.fees + pk + stock - ro.back;
      g.retFee += ro.retFee; g.fwdShip += ro.fwdShip; g.fees += ro.fees; g.back += ro.back;
      g.pack += pk; g.stock += stock; if (stock || (x.cond === 'loss' && kind !== 'exch')) g.stockN++;
      g.loss += loss; s.loss += loss; s.retFee += ro.retFee;
      it.loss = loss; it.stock = stock;
    });
    function rate(a, b) { return b ? a / b : 0; }
    var cols = Object.keys(COLK).map(function (k) {
      return { key: k, label: (reg[k] || {}).label || k, cat: (reg[k] || {}).cat || 'other', rto: G.rto.cols[k] || 0, ret: G.ret.cols[k] || 0, exch: G.exch.cols[k] || 0, lost: G.lost.cols[k] || 0 };
    });
    var order = Object.keys(reg);
    cols.sort(function (a, b) { return order.indexOf(a.key) - order.indexOf(b.key); });
    var skus = Object.keys(SK).map(function (k) {
      var x = SK[k];
      x.rtoRate = rate(x.rto + x.lost, x.done); x.retRate = rate(x.ret, x.delivered); x.exchRate = rate(x.exch, x.delivered);
      return x;
    }).filter(function (x) { return x.rto || x.ret || x.exch || x.lost; })
      .sort(function (a, b) { return b.loss - a.loss || (b.rto + b.ret + b.exch) - (a.rto + a.ret + a.exch) || (a.sku < b.sku ? -1 : 1); });
    return {
      G: G, done: done, delivered: delivered, transit: transit, cancelled: cancelled, cols: cols, skus: skus, items: items, lastPd: lastPd,
      rtoRate: rate(G.rto.n, done), lostRate: rate(G.lost.n, done), retRate: rate(G.ret.n, delivered), exchRate: rate(G.exch.n, delivered),
      loss: G.rto.loss + G.ret.loss + G.exch.loss + G.lost.loss
    };
  }


  /* ---------------- returns, deep: the same orders and money as returnsView, cut every useful way ----------------
     Rates as in returnsView: RTO and lost of parcels shipped, returns and exchanges of orders delivered.
     Size and state come from the orders report. */
  function normSize(v) {
    var u = String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g, ' ');
    if (!u || u === 'NA' || u === 'N/A' || u === '-') return '';
    if (/^(FREE|FREE ?SIZE|FS|ONE ?SIZE|STANDARD|FREESIZE)$/.test(u)) return 'Free size';
    var m = { '2XL': 'XXL', '2 XL': 'XXL', '3XL': 'XXXL', '3 XL': 'XXXL', XXXXL: '4XL', XXXXXL: '5XL', '4 XL': '4XL', '5 XL': '5XL' };
    return m[u] || u;
  }
  function normState(v) {
    var t = String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ' ');
    if (!t) return '';
    return t.replace(/(^|[\s(&-])([a-z])/g, function (a, b, c) { return b + c.toUpperCase(); }).replace(/\bAnd\b/g, 'and');
  }
  var SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL', '6XL', '7XL'];
  /* Blouse sizes are bust sizes in inches; sellers read them as letter sizes: 26 to 30 is L, 32 to 34 XL, 36 to 40 XXL. */
  var BLOUSE_SIZES = [[26, 30, 'L'], [31, 34, 'XL'], [35, 40, 'XXL']];
  function isBlouse(cat, pn) { return cat === 'Blouses' || /\bblouses?\b/i.test(pn || ''); }
  function groupSize(sz, cat, pn) {
    if (!sz || !isBlouse(cat, pn) || !/^\d+(\.\d+)?\s*(IN|INCH|INCHES|")?$/.test(sz)) return sz;
    var n = parseFloat(sz);
    for (var i = 0; i < BLOUSE_SIZES.length; i++) if (n >= BLOUSE_SIZES[i][0] && n <= BLOUSE_SIZES[i][1]) return BLOUSE_SIZES[i][2];
    return sz;
  }
  function sizeCmp(a, b) {
    function rank(x) {
      var i = SIZE_ORDER.indexOf(x); if (i >= 0) return [0, i];
      var n = parseFloat(String(x).replace(/[^\d.]/g, ' ').trim().split(' ')[0]);
      if (!isNaN(n)) return [1, n];
      return x === 'Free size' ? [3, 0] : [2, 0];
    }
    var ra = rank(a), rb = rank(b);
    return ra[0] - rb[0] || ra[1] - rb[1] || (a < b ? -1 : a > b ? 1 : 0);
  }
  var PRICE_BANDS = [[0, 30000, 'Under ₹300'], [30000, 50000, '₹300 to ₹499'], [50000, 80000, '₹500 to ₹799'], [80000, 120000, '₹800 to ₹1,199'], [120000, 1e15, '₹1,200 and above']];
  var DAY_BANDS = [[0, 7, '0 to 7 days'], [8, 14, '8 to 14 days'], [15, 21, '15 to 21 days'], [22, 30, '22 to 30 days'], [31, 1e9, 'More than 30 days']];
  function dayDiff(a, b) { return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5); }
  function addDays(d, n) { var t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) + n * 864e5); return t.toISOString().slice(0, 10); }
  function returnsDeep(RV, opt) {
    opt = opt || {};
    var items = (RV && RV.items) || [];
    var catOf = opt.catOf || function (sku, pn) { return categoryOf(pn || sku); };
    items.forEach(function (it) { it.cat = catOf(it.sku === '(no SKU)' ? '' : it.sku, it.pn) || 'Other'; it.sz = groupSize(it.size, it.cat, it.pn); });
    // how long orders take to come back, from this shop's own returns and RTO
    var gaps = [];
    items.forEach(function (it) { if ((it.kind === 'ret' || it.kind === 'rto') && it.od && it.back && it.back >= it.od) gaps.push(dayDiff(it.od, it.back)); });
    gaps.sort(function (a, b) { return a - b; });
    var win = gaps.length >= 10 ? Math.min(45, Math.max(21, gaps[Math.floor(gaps.length * 0.9)] + 3)) : 30;
    // orders too new to have come back yet would make the rates look better than they are: count them out
    var last = opt.last || (RV && RV.lastPd) || '', cut = opt.cut != null ? opt.cut : last ? addDays(last, -win) : '';
    var recent = cut ? items.filter(function (it) { return it.od && it.od > cut; }).length : 0;
    var can = opt.cut != null ? !!opt.cut : recent > 0 && items.length - recent >= Math.max(20, items.length * 0.5), useCut = can && !opt.all;
    items.forEach(function (it) { it.mature = !useCut || !it.od || it.od <= cut; });
    function agg(list, keyFn) {
      var m = {}, keys = [];
      list.forEach(function (it) {
        var k = keyFn(it); if (k == null || k === '') return;
        var g = m[k]; if (!g) { g = m[k] = { key: k, done: 0, delivered: 0, rto: 0, ret: 0, exch: 0, lost: 0, loss: 0, value: 0, sizes: {} }; keys.push(k); }
        g.loss += it.loss;
        if (!it.mature) return;
        g.done++; if (it.kind === 'ok' || it.kind === 'ret' || it.kind === 'exch') g.delivered++;
        if (it.kind !== 'ok') g[it.kind]++;
        g.value += it.value;
        if (it.size) g.sizes[it.size] = (g.sizes[it.size] || 0) + 1;
      });
      return keys.map(function (k) {
        var g = m[k];
        g.rtoRate = g.done ? (g.rto + g.lost) / g.done : 0; g.retRate = g.delivered ? g.ret / g.delivered : 0;
        g.exchRate = g.delivered ? g.exch / g.delivered : 0; g.backRate = g.delivered ? (g.ret + g.exch) / g.delivered : 0;
        return g;
      }).filter(function (g) { return g.done || g.loss; });
    }
    var tot = agg(items, function () { return 'all'; })[0] || { key: 'all', done: 0, delivered: 0, rto: 0, ret: 0, exch: 0, lost: 0, loss: 0, value: 0, rtoRate: 0, retRate: 0, exchRate: 0, backRate: 0, sizes: {} };
    var bySize = agg(items, function (it) { return it.sz; }).sort(function (a, b) { return sizeCmp(a.key, b.key); });
    // sizes are only comparable inside one kind of product: one table per category
    var cats = {};
    items.forEach(function (it) { if (it.sz) (cats[it.cat] || (cats[it.cat] = [])).push(it); });
    var bySizeCat = Object.keys(cats).map(function (c) {
      var list = cats[c], t2 = agg(list, function () { return 'all'; })[0];
      return { cat: c, blouse: list.some(function (it) { return isBlouse(it.cat, it.pn); }), tot: t2, rows: agg(list, function (it) { return it.sz; }).sort(function (a, b) { return sizeCmp(a.key, b.key); }) };
    }).filter(function (c) { return c.tot && c.tot.done; }).sort(function (a, b) { return b.tot.done - a.tot.done; });
    var bySku = agg(items, function (it) { return it.sku; }).sort(function (a, b) { return b.loss - a.loss || b.done - a.done; });
    bySku.forEach(function (g) { var it = items.filter(function (x) { return x.sku === g.key; })[0]; g.pn = it ? it.pn : ''; });
    var bySkuSize = agg(items, function (it) { return it.sz ? it.sku + '\u0001' + it.sz : ''; }).filter(function (g) { return g.delivered >= 5; })
      .map(function (g) { var kk = g.key.split('\u0001'); g.sku = kk[0]; g.size = kk[1]; return g; })
      .sort(function (a, b) { return b.backRate - a.backRate || b.delivered - a.delivered; });
    var byState = agg(items, function (it) { return it.state; }).sort(function (a, b) { return b.done - a.done; });
    // an RTO parcel has no sale in the payment report: without the orders report, price it at its product's average
    var avgV = {};
    items.forEach(function (it) { if (it.value > 0) { var a = avgV[it.sku] || (avgV[it.sku] = [0, 0]); a[0] += it.value / (it.q || 1); a[1]++; } });
    var bandNames = PRICE_BANDS.map(function (x) { return x[2]; });
    var byPrice = agg(items, function (it) { var v = it.value > 0 ? it.value / (it.q || 1) : avgV[it.sku] ? avgV[it.sku][0] / avgV[it.sku][1] : 0; if (!(v > 0)) return ''; for (var i = 0; i < PRICE_BANDS.length; i++) if (v < PRICE_BANDS[i][1]) return PRICE_BANDS[i][2]; return ''; })
      .sort(function (a, b) { return bandNames.indexOf(a.key) - bandNames.indexOf(b.key); });
    var byMonth = agg(items, function (it) { return it.od ? it.od.slice(0, 7) : ''; }).sort(function (a, b) { return a.key < b.key ? -1 : 1; });
    var byCat = agg(items, function (it) { return it.cat; }).sort(function (a, b) { return b.done - a.done; });
    // how long after the order they come back: order date to the return entry in the payment report
    var days = DAY_BANDS.map(function (b) { return { key: b[2], ret: 0, rto: 0 }; }), dsum = { ret: [0, 0], rto: [0, 0] };
    items.forEach(function (it) {
      if ((it.kind !== 'ret' && it.kind !== 'rto') || !it.od || !it.back) return;
      var d = dayDiff(it.od, it.back); if (d < 0) return;
      for (var i = 0; i < DAY_BANDS.length; i++) if (d <= DAY_BANDS[i][1]) { days[i][it.kind]++; break; }
      dsum[it.kind][0] += d; dsum[it.kind][1]++;
    });
    // returns and RTO marked back in stock or not
    var cond = { ok: 0, loss: 0, def: 0, stock: 0 };
    items.forEach(function (it) { if (it.kind !== 'ret' && it.kind !== 'rto') return; if (it.cond === 'loss') cond.loss++; else cond.ok++; if (it.condDef) cond.def++; cond.stock += it.stock; });

    /* what stands out: each size against its own kind of product */
    var ins = [], hiSz = null, exSz = null;
    bySizeCat.forEach(function (c) {
      var T2 = c.tot, minN = Math.max(8, Math.round(T2.delivered * 0.04));
      c.rows.forEach(function (g) {
        if (g.delivered >= minN && g.backRate >= Math.max(T2.backRate * 1.4, T2.backRate + 0.05) && (!hiSz || g.backRate - T2.backRate > hiSz.rate - hiSz.avg)) hiSz = { k: 'sizeHigh', cat: c.cat, size: g.key, rate: g.backRate, avg: T2.backRate, n: g.delivered };
        if (g.delivered >= minN && g.exch >= 3 && g.exchRate >= Math.max(T2.exchRate * 2, 0.06) && (!exSz || g.exchRate > exSz.rate)) exSz = { k: 'sizeExch', cat: c.cat, size: g.key, rate: g.exchRate, avg: T2.exchRate };
      });
    });
    if (hiSz) ins.push(hiSz);
    if (exSz && (!hiSz || exSz.size !== hiSz.size || exSz.cat !== hiSz.cat)) ins.push(exSz);
    var combo = bySkuSize.filter(function (g) { return g.delivered >= 6 && g.backRate >= Math.max(0.2, tot.backRate * 1.5); })[0];
    if (combo) ins.push({ k: 'skuSize', sku: combo.sku, size: combo.size, rate: combo.backRate, n: combo.delivered });
    var stRto = byState.filter(function (g) { return g.done >= 10 && g.rtoRate >= Math.max(tot.rtoRate * 1.4, tot.rtoRate + 0.05); }).sort(function (a, b) { return b.rtoRate - a.rtoRate; })[0];
    if (stRto) ins.push({ k: 'stateRto', state: stRto.key, rate: stRto.rtoRate, avg: tot.rtoRate, n: stRto.done });
    var bands = byPrice.filter(function (g) { return g.delivered >= 10; });
    if (bands.length >= 2) {
      var hi = bands.slice().sort(function (a, b) { return b.retRate - a.retRate; })[0], lo = bands.slice().sort(function (a, b) { return a.retRate - b.retRate; })[0];
      if (hi.key !== lo.key && hi.retRate - lo.retRate >= 0.05) ins.push({ k: 'price', hi: hi.key, hiRate: hi.retRate, lo: lo.key, loRate: lo.retRate });
    }
    var worst = bySku.filter(function (g) { return g.loss > 0; })[0];
    if (worst) ins.push({ k: 'skuLoss', sku: worst.key, loss: worst.loss, retRate: worst.retRate, rtoRate: worst.rtoRate, share: tot.loss > 0 ? worst.loss / tot.loss : 0 });
    var months = Math.max(1, byMonth.filter(function (g) { return g.done; }).length), perRet = RV && RV.G && RV.G.ret.n ? RV.G.ret.loss / RV.G.ret.n : 0;
    var save = Math.round(tot.delivered / months * 0.05 * perRet);
    if (tot.retRate >= 0.07 && save > 0) ins.push({ k: 'save', amt: save, perRet: Math.round(perRet) });
    if (cond.stock > 0) ins.push({ k: 'stock', n: cond.loss, amt: cond.stock });
    if (cond.def && cond.def >= (cond.ok + cond.loss) / 2) ins.push({ k: 'marks', n: cond.def });

    return {
      tot: tot, bySize: bySize, bySizeCat: bySizeCat, bySku: bySku, bySkuSize: bySkuSize, byState: byState, byPrice: byPrice, byMonth: byMonth, byCat: byCat,
      days: days, avgDays: { ret: dsum.ret[1] ? dsum.ret[0] / dsum.ret[1] : 0, rto: dsum.rto[1] ? dsum.rto[0] / dsum.rto[1] : 0 },
      cond: cond, insights: ins, hasSize: bySize.length > 0, hasState: byState.length > 0, perOrderLoss: items.length ? tot.loss / items.length : 0,
      recent: useCut ? recent : 0, cut: useCut ? cut : '', can: can, cutAt: can ? cut : '', newer: can ? recent : 0, window: win, last: last
    };
  }

  /* ---------------- account health: order pattern, RTO, returns, exchanges, what to do ----------------
     A score out of 100 from how the account is doing against what a healthy Meesho account looks like,
     the order pattern (week by week, day of week, products rising and falling) and suggestions to get
     more orders and fewer returns, exchanges and RTO. Rates are the ones the Returns tab shows (D from
     returnsDeep); orders are counted by order date, cancelled ones included. */
  var HEALTH_BENCH = {
    rto: { good: 0.10, bad: 0.25, w: 25, min: 20 },     // of parcels shipped
    ret: { good: 0.08, bad: 0.20, w: 25, min: 20 },     // of orders delivered
    exch: { good: 0.03, bad: 0.10, w: 10, min: 20 },    // of orders delivered
    cancel: { good: 0.03, bad: 0.10, w: 10, min: 20 },  // of orders placed
    trend: { good: 0.10, bad: -0.25, w: 20, min: 10 },  // last weeks against the weeks before
    top: { good: 0.35, bad: 0.70, w: 10, min: 20 }      // share of orders from the best product
  };
  function accountHealth(IX, RV, D, per) {
    per = per || {};
    var B = HEALTH_BENCH, list = (IX && IX.list) || [];
    D = D || returnsDeep(RV);
    var T = D.tot;
    function inP(d) { return !!d && (!per.from || d >= per.from) && (!per.to || d <= per.to); }
    var placed = [], first = '', last = '';
    list.forEach(function (x) {
      if (!inP(x.od)) return;
      placed.push(x);
      if (!first || x.od < first) first = x.od;
      if (x.od > last) last = x.od;
    });
    var nOrd = placed.length, cancelled = placed.filter(function (x) { return x.st === 'CANCELLED'; }).length;
    var live = placed.filter(function (x) { return x.st !== 'CANCELLED'; });
    var span = nOrd ? dayDiff(first, last) + 1 : 0;

    // week by week, the newest week ending on the last order date
    var nW = Math.min(12, Math.floor(span / 7)), weeks = [];
    for (var k = nW - 1; k >= 0; k--) weeks.push({ from: addDays(last, -7 * k - 6), to: addDays(last, -7 * k), n: 0, cancel: 0 });
    placed.forEach(function (x) {
      for (var i = 0; i < weeks.length; i++) if (x.od >= weeks[i].from && x.od <= weeks[i].to) { weeks[i].n++; if (x.st === 'CANCELLED') weeks[i].cancel++; break; }
    });
    var h = Math.min(4, Math.floor(nW / 2)), recent = 0, prev = 0;
    for (var j = 0; j < h; j++) { recent += weeks[nW - 1 - j].n; prev += weeks[nW - 1 - h - j].n; }
    var growth = h && prev ? recent / prev - 1 : null;

    // day of the week (Monday first)
    var dow = [0, 0, 0, 0, 0, 0, 0];
    placed.forEach(function (x) { var d = new Date(Date.UTC(+x.od.slice(0, 4), +x.od.slice(5, 7) - 1, +x.od.slice(8, 10))).getUTCDay(); dow[(d + 6) % 7]++; });
    var bestDow = nOrd ? dow.indexOf(Math.max.apply(null, dow)) : -1;

    // products: orders, rising and falling, the best share
    var SK = {}, rFrom = h ? weeks[nW - h].from : '', pFrom = h ? weeks[nW - 2 * h].from : '';
    live.forEach(function (x) {
      var s = x.sku || '(no SKU)', g = SK[s] || (SK[s] = { sku: s, pn: x.pn || '', n: 0, recent: 0, prev: 0 });
      if (!g.pn && x.pn) g.pn = x.pn;
      g.n++;
      if (h && x.od >= rFrom) g.recent++; else if (h && x.od >= pFrom) g.prev++;
    });
    var skus = Object.keys(SK).map(function (s) { return SK[s]; }).sort(function (a, b) { return b.n - a.n || (a.sku < b.sku ? -1 : 1); });
    var top = skus[0] || null, topShare = top && live.length ? top.n / live.length : 0;
    var rd = {};
    (D.bySku || []).forEach(function (g) { rd[g.key] = g; });
    skus.forEach(function (g) { var r = rd[g.sku]; g.rtoRate = r ? r.rtoRate : 0; g.retRate = r ? r.retRate : 0; g.exchRate = r ? r.exchRate : 0; g.backRate = r ? r.backRate : 0; g.done = r ? r.done : 0; g.delivered = r ? r.delivered : 0; });

    // the score
    function sc(v, b) {
      var lo = b.good < b.bad; // lower is better
      if (lo ? v <= b.good : v >= b.good) return 1;
      if (lo ? v >= b.bad : v <= b.bad) return 0;
      return (b.bad - v) / (b.bad - b.good);
    }
    var metrics = [
      { k: 'rto', v: T.rtoRate, n: T.done, of: T.rto + T.lost },
      { k: 'ret', v: T.retRate, n: T.delivered, of: T.ret },
      { k: 'exch', v: T.exchRate, n: T.delivered, of: T.exch },
      { k: 'cancel', v: nOrd ? cancelled / nOrd : 0, n: nOrd, of: cancelled },
      { k: 'trend', v: growth, n: prev, of: recent },
      { k: 'top', v: topShare, n: live.length, of: top ? top.n : 0 }
    ].map(function (m) {
      var b = B[m.k];
      m.good = b.good; m.bad = b.bad; m.w = b.w;
      m.ok = m.v != null && m.n >= b.min;
      m.score = m.ok ? sc(m.v, b) : null;
      m.status = !m.ok ? '' : m.score >= 0.75 ? 'good' : m.score >= 0.35 ? 'warn' : 'bad';
      return m;
    });
    var W = 0, S0 = 0;
    metrics.forEach(function (m) { if (m.ok) { W += m.w; S0 += m.w * m.score; } });
    var score = W >= 40 ? Math.round(S0 / W * 100) : null;
    var grade = score == null ? '' : score >= 80 ? 'Healthy' : score >= 60 ? 'Fair' : score >= 40 ? 'Needs work' : 'At risk';
    var M = {}; metrics.forEach(function (m) { M[m.k] = m; });

    // suggestions: grow = more orders, cut = fewer returns, exchanges and RTO; pri: biggest first
    var sug = [], months = Math.max(1, span / 30);
    var G = (RV && RV.G) || {}, perRet = G.ret && G.ret.n ? G.ret.loss / G.ret.n : 0, perRto = G.rto && G.rto.n ? G.rto.loss / G.rto.n : 0;
    function add(x) { sug.push(x); }
    // returns and exchanges
    var hotSize = (D.bySkuSize || []).filter(function (g) { return g.delivered >= 6 && g.backRate >= Math.max(0.2, T.backRate * 1.5); }).slice(0, 3);
    if (hotSize.length) add({ kind: 'cut', k: 'skuSize', pri: 80, rows: hotSize.map(function (g) { return { sku: g.sku, size: g.size, rate: g.backRate, n: g.delivered }; }) });
    (D.insights || []).forEach(function (x) {
      if (x.k === 'sizeExch') add({ kind: 'cut', k: 'sizeExch', pri: 70, cat: x.cat, size: x.size, rate: x.rate });
      if (x.k === 'sizeHigh' && !hotSize.some(function (g) { return g.size === x.size; })) add({ kind: 'cut', k: 'sizeHigh', pri: 72, cat: x.cat, size: x.size, rate: x.rate, avg: x.avg });
    });
    var retSku = skus.filter(function (g) { return g.delivered >= 8 && g.retRate >= Math.max(B.ret.bad, T.retRate * 1.4); }).sort(function (a, b) { return b.retRate - a.retRate; }).slice(0, 3);
    if (retSku.length) add({ kind: 'cut', k: 'retSku', pri: 75, rows: retSku.map(function (g) { return { sku: g.sku, pn: g.pn, rate: g.retRate, n: g.delivered }; }) });
    if (M.ret.ok && M.ret.status !== 'good') {
      var saveRet = Math.round(Math.max(0, T.retRate - B.ret.good) * T.delivered / months * perRet);
      add({ kind: 'cut', k: 'retHow', pri: 60 + Math.round((1 - M.ret.score) * 20), rate: T.retRate, good: B.ret.good, save: saveRet });
    }
    if (M.exch.ok && M.exch.status !== 'good') add({ kind: 'cut', k: 'exchHow', pri: 50, rate: T.exchRate, good: B.exch.good });
    // RTO
    var rtoSt = (D.byState || []).filter(function (g) { return g.done >= 10 && g.rtoRate >= Math.max(B.rto.good * 1.5, T.rtoRate * 1.3); }).sort(function (a, b) { return b.rtoRate - a.rtoRate; }).slice(0, 3);
    if (rtoSt.length) add({ kind: 'cut', k: 'rtoState', pri: 68, rows: rtoSt.map(function (g) { return { state: g.key, rate: g.rtoRate, n: g.done }; }), avg: T.rtoRate });
    var rtoSku = skus.filter(function (g) { return g.done >= 10 && g.rtoRate >= Math.max(B.rto.good * 1.5, T.rtoRate * 1.3); }).sort(function (a, b) { return b.rtoRate - a.rtoRate; }).slice(0, 3);
    if (rtoSku.length) add({ kind: 'cut', k: 'rtoSku', pri: 66, rows: rtoSku.map(function (g) { return { sku: g.sku, pn: g.pn, rate: g.rtoRate, n: g.done }; }), avg: T.rtoRate });
    if (M.rto.ok && M.rto.status !== 'good') {
      var saveRto = Math.round(Math.max(0, T.rtoRate - B.rto.good) * T.done / months * perRto);
      add({ kind: 'cut', k: 'rtoHow', pri: 62 + Math.round((1 - M.rto.score) * 20), rate: T.rtoRate, good: B.rto.good, save: saveRto });
    }
    if (M.cancel.ok && M.cancel.status !== 'good') add({ kind: 'cut', k: 'cancel', pri: 55, rate: M.cancel.v, n: cancelled });
    // more orders
    var falling = [];
    if (M.trend.ok && growth < 0) {
      falling = skus.filter(function (g) { return g.prev >= 5 && g.recent <= g.prev * 0.6; }).sort(function (a, b) { return (b.prev - b.recent) - (a.prev - a.recent); }).slice(0, 3);
      add({ kind: 'grow', k: 'falling', pri: 70 + Math.round(-growth * 40), growth: growth, weeks: h, rows: falling.map(function (g) { return { sku: g.sku, pn: g.pn, prev: g.prev, recent: g.recent }; }) });
    }
    var stars = skus.filter(function (g) { return g.n >= Math.max(5, live.length * 0.03) && g.done >= 5 && g.backRate <= Math.max(T.backRate, 0.05) && g.rtoRate <= Math.max(T.rtoRate, 0.05) && falling.every(function (f) { return f.sku !== g.sku; }); }).slice(0, 3);
    if (stars.length) add({ kind: 'grow', k: 'stars', pri: 65, rows: stars.map(function (g) { return { sku: g.sku, pn: g.pn, n: g.n, back: g.backRate, rto: g.rtoRate }; }) });
    var rising = skus.filter(function (g) { return g.recent >= 5 && g.recent >= g.prev * 1.5 && stars.every(function (s) { return s.sku !== g.sku; }); }).sort(function (a, b) { return (b.recent - b.prev) - (a.recent - a.prev); }).slice(0, 3);
    if (rising.length) add({ kind: 'grow', k: 'rising', pri: 58, weeks: h, rows: rising.map(function (g) { return { sku: g.sku, pn: g.pn, prev: g.prev, recent: g.recent }; }) });
    if (M.top.ok && M.top.status !== 'good') add({ kind: 'grow', k: 'top', pri: 52, sku: top.sku, share: topShare, n: skus.length });
    var lowBand = (D.byPrice || []).filter(function (g) { return g.delivered >= 10; }).sort(function (a, b) { return (a.retRate + a.rtoRate) - (b.retRate + b.rtoRate); })[0];
    if (lowBand && (D.byPrice || []).filter(function (g) { return g.delivered >= 10; }).length >= 2) add({ kind: 'grow', k: 'band', pri: 40, band: lowBand.key, ret: lowBand.retRate, rto: lowBand.rtoRate });
    if (bestDow >= 0 && nOrd >= 28 && dow[bestDow] / nOrd >= 1.25 / 7) add({ kind: 'grow', k: 'dow', pri: 35, day: bestDow, share: dow[bestDow] / nOrd });
    if (M.trend.ok && growth >= 0.1) add({ kind: 'grow', k: 'growing', pri: 30, growth: growth, weeks: h });
    sug.sort(function (a, b) { return b.pri - a.pri; });

    return {
      score: score, grade: grade, metrics: metrics, m: M, bench: B,
      orders: nOrd, live: live.length, cancelled: cancelled, first: first, last: last, span: span, perDay: span ? live.length / span : 0,
      weeks: weeks, growth: growth, cmpWeeks: h, dow: dow, bestDow: bestDow, skus: skus, top: top, topShare: topShare,
      tot: T, suggestions: sug, grow: sug.filter(function (x) { return x.kind === 'grow'; }), cut: sug.filter(function (x) { return x.kind === 'cut'; })
    };
  }

  /* The first and last dates the reports really have in a period: payment dates (with ads, referral and
     compensation entries) when counted by payment date, order dates when counted by order date. */
  function dataSpan(M, per) {
    var lo = '', hi = '';
    function see(d) { if (!d || d < per.from || d > per.to) return; if (!lo || d < lo) lo = d; if (d > hi) hi = d; }
    if (per.basis === 'order') M.pay.forEach(function (p) { see(p.od || p.pd); });
    else { M.pay.forEach(function (p) { see(p.pd); }); (M.ads || []).concat(M.ref || [], M.adj || []).forEach(function (x) { see(x.dt); }); }
    return { from: lo || per.from, to: hi || per.to, exact: !!lo };
  }

  /* ---------------- reconciliation ---------------- */
  var BUCKETS = ['settled', 'awaiting', 'overdue', 'transit', 'returned', 'rto', 'cancelled', 'adjust', 'older', 'other'];
  function reconcile(M, IX, cfg) {
    var firstPd = '', lastPd = '';
    M.pay.forEach(function (p) { if (p.pd) { if (!firstPd || p.pd < firstPd) firstPd = p.pd; if (p.pd > lastPd) lastPd = p.pd; } });
    var od = +cfg.overdueDays || 21;
    var rows = [], counts = {};
    BUCKETS.concat(['issues']).forEach(function (b) { counts[b] = { n: 0, amt: 0 }; });
    IX.list.forEach(function (x) {
      var b, flags = [];
      var est = x.ord ? (x.ord.price || 0) * (x.ord.q || 1) : 0;
      if (x.st === 'CANCELLED') b = 'cancelled';
      else if (x.st === 'RTO' || x.st === 'LOST') b = 'rto';
      else if (x.st === 'RETURN') b = 'returned';
      else if (!x.hasPay) {
        var old = x.od && firstPd && x.od < addDays(firstPd, -25);
        if (x.st === 'DELIVERED' || x.st === 'EXCHANGE') {
          if (!lastPd) b = 'awaiting';
          else if (old) b = 'older';
          else b = (x.od && diffDays(x.od, lastPd) > od) ? 'overdue' : 'awaiting';
        } else if (x.st === 'TRANSIT') b = old ? 'older' : 'transit';
        else b = 'other';
      } else if (x.sale >= 0) b = 'settled';
      else b = 'adjust';
      if (x.hasPay && x.rc < 0) flags.push('recovery');
      else if (x.hasPay && x.rc > 0) flags.push('recoveryBack');
      if (x.hasPay && Math.abs(x.o) > TOL) flags.push('unexplained');
      if (x.st === 'CANCELLED' && x.s > 0) flags.push('paidCancelled');
      if (b === 'settled' && x.f < 0) flags.push('negative');
      if (x.cl > 0) flags.push('claim');
      if ((x.st === 'RETURN' || x.st === 'RTO') && x.sale >= 0 && x.ret < 0) flags.push('revPending');
      if (b === 'overdue') flags.push('overdue');
      var lastLeg = x.legs.length ? M.pay[x.legs[x.legs.length - 1]].pd : '';
      var r = { id: x.id, b: b, st: x.st, stRaw: x.stRaw, sku: x.sku, pn: x.pn, od: x.od, pd: lastLeg, legs: x.legs.length, f: x.f, s: x.s, r: x.r, rc: x.rc, cl: x.cl, o: x.o, est: est, cond: x.cond || '', condDef: !!x.condDef, flags: flags, q: x.q, hasPay: x.hasPay };
      if (x.oid) { r.oid = x.oid; r.pl = x.pl; }
      rows.push(r);
      counts[b].n++; counts[b].amt += x.hasPay ? x.f : est;
      var issue = flags.some(function (f) { return f === 'recovery' || f === 'unexplained' || f === 'paidCancelled' || f === 'negative' || f === 'overdue'; });
      if (issue) { r.issue = true; counts.issues.n++; counts.issues.amt += x.hasPay ? x.f : est; }
    });
    rows.sort(function (a, b) { return (b.od || '') < (a.od || '') ? -1 : (b.od || '') > (a.od || '') ? 1 : a.id < b.id ? -1 : 1; });
    return { rows: rows, counts: counts, firstPd: firstPd, lastPd: lastPd };
  }

  function payouts(M) {
    var G = {};
    function g(d) { return G[d] || (G[d] = { d: d, ids: {}, n: 0, f: 0, ads: 0, ref: 0, adj: 0, tx: {} }); }
    M.pay.forEach(function (p) { var x = g(p.pd || ''); if (!x.ids[p.id]) { x.ids[p.id] = 1; x.n++; } x.f += p.f; if (p.tx) x.tx[p.tx] = 1; });
    M.ads.forEach(function (a) { g(a.dt || '').ads += a.t; });
    M.ref.forEach(function (a) { g(a.dt || '').ref += a.t; });
    M.adj.forEach(function (a) { g(a.dt || '').adj += a.t; });
    return Object.keys(G).sort().reverse().map(function (d) {
      var x = G[d];
      return { d: d, n: x.n, f: x.f, ads: x.ads, ref: x.ref, adj: x.adj, net: x.f + x.ads + x.ref + x.adj, tx: Object.keys(x.tx) };
    });
  }

  function health(M) {
    var pd0 = '', pd1 = '', od0 = '', od1 = '', unexpl = 0, orders = {};
    M.pay.forEach(function (p) {
      if (p.pd) { if (!pd0 || p.pd < pd0) pd0 = p.pd; if (p.pd > pd1) pd1 = p.pd; }
      if (Math.abs(p.o) > TOL) unexpl++;
      orders[p.id] = 1;
    });
    Object.keys(M.ord).forEach(function (k) { var o = M.ord[k]; if (o.od) { if (!od0 || o.od < od0) od0 = o.od; if (o.od > od1) od1 = o.od; } });
    var dups = 0; for (var k in M.dup) dups += M.dup[k];
    return { pd0: pd0, pd1: pd1, od0: od0, od1: od1, legs: M.pay.length, orders: Object.keys(orders).length, ordRows: Object.keys(M.ord).length, ads: M.ads.length, ref: M.ref.length, adj: M.adj.length, unexpl: unexpl, dups: dups };
  }

  /* ---------------- accuracy: what the numbers rest on ----------------
     Each check is { k, lvl: 'ok' | 'warn' | 'bad' | 'info', t: title, d: detail, act, n }. Payment dates
     more than 15 days apart point to a payment file that was not uploaded (Meesho pays every week). */
  function accuracy(files, M, IX, R, H, cfg, today) {
    var out = [], mt = 0, nt = 0, fb = 0;
    // the platform the files are from: Meesho's wording stays as it always was
    var PN = R.pn || M.pn || 'Meesho', MS = PN === 'Meesho', PF = R.pf || (PN === MANY ? 'your platforms' : PN);
    (files || []).forEach(function (f) { (f.sheets || []).forEach(function (s) { if (s.type === 'pay') { mt += s.matched || 0; nt += s.n || 0; fb += s.pdFallback || 0; } }); });
    out.push(R.checks.bridge && R.checks.sku
      ? { k: 'ties', lvl: 'ok', t: 'Profit ties to the money ' + PF + ' paid, to the paisa', d: 'Money received ' + money(R.payout, { sym: '\u20b9' }) + (MS ? ' = Final Settlement of every payment row, plus ads, referral and compensation entries.' : ' = the amount paid on every payment row, plus ads and the money outside orders.') + ' Profit by SKU adds up to the total.' }
      : { k: 'ties', lvl: 'bad', t: 'The totals do not tie', d: 'Please report this to PakkaBill support with your files.' });
    if (nt) out.push(mt === nt
      ? { k: 'rows', lvl: 'ok', t: 'Every payment row adds up', d: nt + ' of ' + nt + (MS ? ' rows add up exactly to Meesho\u2019s Final Settlement Amount.' : ' rows add up exactly to the amount paid on them.') }
      : { k: 'rows', lvl: 'warn', t: (nt - mt) + ' of ' + nt + (MS ? ' payment rows do not add up from Meesho\u2019s columns' : ' payment rows do not add up from their columns'), d: 'The difference (' + money(Math.abs(R.K.O), { sym: '\u20b9' }) + ' in this period) is its own line, so the total still matches what ' + PF + ' paid.' });
    if (H.dups) out.push({ k: 'dups', lvl: 'ok', t: 'Repeated rows counted once', d: H.dups + ' rows that were in more than one file were skipped.' });
    // gaps between payment dates, for each platform that pays on a cycle (Shopify's orders are not payouts)
    var byPl = {}, gaps = [], dl = [];
    M.pay.forEach(function (p) { var k = plOf(p); if (p.pd && k !== 'shopify') (byPl[k] || (byPl[k] = {}))[p.pd] = 1; });
    var gpl = Object.keys(byPl), many = gpl.length > 1;
    gpl.forEach(function (k) {
      var d = Object.keys(byPl[k]).sort();
      dl = dl.concat(d);
      for (var i = 1; i < d.length; i++) { var g = diffDays(d[i - 1], d[i]); if (g > 15) gaps.push({ from: d[i - 1], to: d[i], days: g, pl: k }); }
    });
    dl.sort();
    var pays = MS ? 'Meesho pays every week' : PN === MANY ? 'Platforms pay every week or two' : PN + ' pays every week or two';
    if (gaps.length) out.push({ k: 'gaps', lvl: 'warn', n: gaps.length, gaps: gaps, t: 'A payment file may be missing', d: gaps.map(function (x) { return 'No ' + (many ? platName(x.pl, M.pnames) + ' ' : '') + 'payments between ' + fmtDate(x.from) + ' and ' + fmtDate(x.to) + ' (' + x.days + ' days)'; }).join('; ') + '. ' + pays + ': if you were paid in between, download that payment report and add it.', act: 'data' });
    else if (dl.length > 1) out.push({ k: 'gaps', lvl: 'ok', t: 'No gaps in your payment dates', d: 'Payments from ' + fmtDate(dl[0]) + ' to ' + fmtDate(dl[dl.length - 1]) + ' with no missing week.' });
    if (today && H.pd1 && diffDays(H.pd1, today) > 10) out.push({ k: 'stale', lvl: 'info', t: 'Newer payments may be waiting', d: 'The latest payment in your files is on ' + fmtDate(H.pd1) + '. Download the newer payment report from ' + PF + ' to stay up to date.', act: 'data' });
    if (fb) out.push({ k: 'nodate', lvl: 'warn', n: fb, t: fb + ' payment rows had no payment date', d: 'Their dispatch or order date was used, so they may sit in a different month.' });
    if (R.missing.length) out.push({ k: 'costs', lvl: 'bad', n: R.missing.length, t: 'Cost missing for ' + R.missing.length + ' SKU' + (R.missing.length > 1 ? 's' : ''), d: 'Profit looks higher than it really is until every SKU has a cost.', act: 'costs' });
    else if (R.K.sales) out.push({ k: 'costs', lvl: 'ok', t: 'Every SKU sold has a cost', d: 'Cost of goods is complete for this period.' });
    // Meesho's orders report shows the orders not paid yet (the other platforms' payment files have only paid ones)
    var meeshoPay = M.pay.some(function (p) { return !p.pl; }), meeshoOrd = Object.keys(M.ord).some(function (k) { return !M.ord[k].pl; });
    if (meeshoPay && !meeshoOrd) out.push({ k: 'orders', lvl: 'warn', t: MS ? 'Orders report not added' : 'Meesho orders report not added', d: 'Without it, orders that are not paid yet (in transit, awaiting or overdue payment) cannot be shown.', act: 'data' });
    if (R.K.rdef) out.push({ k: 'conds', lvl: 'info', n: R.K.rdef, t: R.K.rdef + ' returns and RTO parcels use the default condition', d: 'Mark any that came back damaged, used or wrong as Not resellable for exact stock cost.', act: 'returned' });
    if (R.K.revPend) out.push({ k: 'revpend', lvl: 'info', n: R.K.revPend, t: R.K.revPend + ' returns not reversed by ' + PF + ' yet', d: 'When ' + (PN === MANY ? 'the platforms take' : PN + ' takes') + ' these back, profit will drop by about ' + money(Math.max(0, R.K.revPendP), { sym: '\u20b9', noPaise: true }) + ' (' + money(R.K.revPendV, { sym: '\u20b9', noPaise: true }) + ' of sales, less the GST and the goods that come back to stock).' });
    var other = 0; IX.list.forEach(function (x) { if (x.st === 'OTHER') other++; });
    if (other) out.push({ k: 'status', lvl: 'info', n: other, t: other + ' orders have a status PakkaBill does not know', d: 'They are counted by their payments; check them in Reconcile under Other.' });
    var bad = 0, warn = 0; out.forEach(function (c) { if (c.lvl === 'bad') bad++; else if (c.lvl === 'warn') warn++; });
    return { checks: out, bad: bad, warn: warn, ok: out.filter(function (c) { return c.lvl === 'ok'; }).length };
  }

  /* ---------------- price check: profit of one product, from what Meesho pays ----------------
     It starts from the payout for one delivered order (the bank settlement Meesho shows in the
     Supplier Panel when the price is set), not from the price buyers see, which moves with offers and
     delivery charges. Everything else comes from the seller's own files.
     o: { pay (paise per delivered order), cost (paise per piece, as paid), pcs, pack (per parcel shipped),
     reg (GST registered), gst (product GST %), buy (GST % on the purchase bill), q (sale value divided by
     the payout, on delivered orders), tt (TCS and TDS as a share of the sale value), claim (TCS and TDS
     come back), retLoss and rtoLoss (what Meesho keeps on a customer return and on an RTO parcel: shipping
     both ways and fees, incl. GST), rto (RTO and lost, share of parcels shipped), ret (returns, share of
     orders delivered), loss (share of returned and RTO pieces that cannot be sold again) }.
     With GST registration, GST on the sale (sale value = payout x q) is paid to the government and the
     GST in Meesho's fees (sale value - payout - TCS/TDS) and on the purchase bill comes back. */
  function priceCheck(o) {
    var reg = !!o.reg, g = +o.gst || 0, b = reg ? (+o.buy || 0) : 0, q = Math.max(1, +o.q || 1), tt = Math.min(0.05, Math.max(0, +o.tt || 0));
    var rto = Math.min(0.95, Math.max(0, +o.rto || 0)), ret = Math.min(0.95, Math.max(0, +o.ret || 0)), loss = Math.min(1, Math.max(0, +o.loss || 0));
    var dlv = 1 - rto, kept = dlv * (1 - ret), back = dlv * ret;
    var ex = function (v) { return reg ? v * 100 / 118 : v; };
    var cost = (+o.cost || 0) * Math.max(1, +o.pcs || 1), costNet = b > 0 ? cost * 100 / (100 + b) : cost;
    // on each rupee of payout: GST on the sale less the input credit in Meesho's fees, and TCS/TDS that come back
    var gstRate = reg ? q * g / (100 + g) - Math.max(0, q - 1 - q * tt) * 18 / 118 : 0, taxBack = o.claim ? q * tt : 0;
    var keep = 1 - gstRate + taxBack;
    var risk = (back + rto) * loss * costNet + back * ex(+o.retLoss || 0) + rto * ex(+o.rtoLoss || 0), pack = +o.pack || 0;
    function per(pay) { return kept * (keep * pay - costNet) - risk - pack; }
    var P = +o.pay || 0, E1 = per(P), perOrder = kept > 0 ? E1 / kept : 0;
    function payFor(target) { return kept > 0 && keep > 0 ? Math.max(0, Math.ceil((target * kept + kept * costNet + risk + pack) / (kept * keep))) : 0; }
    function r0(v) { return Math.round(v) || 0; }
    return {
      perParcel: r0(E1), perOrder: r0(perOrder), margin: P > 0 ? perOrder / P : 0, breakEven: payFor(0), payFor: payFor,
      kept: kept, back: back, rto: rto, keep: keep, saleValue: r0(P * q),
      // where one payout goes, per order the buyer keeps; the parts add up to the payout
      split: { goods: r0(costNet), gst: r0(P * (gstRate - taxBack)), returns: kept > 0 ? r0(risk / kept) : 0, pack: kept > 0 ? r0(pack / kept) : 0, profit: r0(perOrder) },
      gstOut: r0(reg ? P * q * g / (100 + g) : 0), gstIn: r0(reg ? P * Math.max(0, q - 1 - q * tt) * 18 / 118 : 0), taxBack: r0(P * taxBack)
    };
  }
  /* The seller's own numbers for the price check: the shop's, or one SKU's when it has enough orders. */
  function priceDefaults(R, RV, M, cfg, REC, sku) {
    var K = R.K, G = RV ? RV.G : null, gs = {}, up = sku ? String(sku).toUpperCase() : '';
    M.pay.forEach(function (p) { if (p.s > 0 && (!up || String(p.sku).toUpperCase() === up)) gs[p.g] = (gs[p.g] || 0) + 1; });
    var gst = +Object.keys(gs).sort(function (x, y) { return gs[y] - gs[x]; })[0] || +cfg.defaultGst || 5;
    function paid(rows) {
      var n = 0, f = 0, s = 0;
      rows.forEach(function (r) { if (r.st === 'DELIVERED' && r.b === 'settled' && r.f > 0 && r.s > 0) { n++; f += r.f; s += r.s; } });
      return { n: n, f: f, s: s };
    }
    var rows = REC ? REC.rows : [], all = paid(rows), own = up ? paid(rows.filter(function (r) { return String(r.sku).toUpperCase() === up; })) : all;
    function kept1(g1, dflt) { return g1 && g1.n ? Math.max(0, Math.round((g1.retFee + g1.fwdShip + g1.fees - g1.back) / g1.n)) : dflt; }
    var d = {
      pay: own.n ? Math.round(own.f / own.n) : all.n ? Math.round(all.f / all.n) : 40000, n: own.n,
      q: own.n >= 3 ? own.s / own.f : all.n >= 5 ? all.s / all.f : 1.2,
      tt: K.S > 0 ? Math.max(0, (-K.T - K.D) / K.S) : 0.006,
      gst: gst, reg: !!cfg.gstReg, buy: +cfg.buyGst || 0, pack: +cfg.pack || 0, claim: cfg.taxCredits !== 'expense',
      retLoss: kept1(G && G.ret, 12000), rtoLoss: kept1(G && G.rto, 3000),
      rto: RV && RV.done >= 20 ? RV.rtoRate + RV.lostRate : 0.15, ret: RV && RV.delivered >= 20 ? RV.retRate : 0.1,
      loss: cfg.returnDefault === 'loss' ? 1 : 0, sales: K.sales || 0
    };
    // a SKU's own RTO and return rates once it has enough orders
    var rv = up && RV ? RV.skus.filter(function (x) { return String(x.sku).toUpperCase() === up; })[0] : null;
    if (rv && rv.done >= 15) { d.rto = rv.rtoRate; if (rv.delivered >= 15) d.ret = rv.retRate; }
    return d;
  }

  /* ---------------- recoveries: money Meesho took back, and whether it was right ----------------
     Order recoveries come from the Recovery column of the payment report, with Meesho's Recovery
     Reason; account-level ones from the Compensation and Recovery sheet. Each recovery is read as:
       back     Meesho took it and paid it back (net nothing)
       fair     Meesho took back a claim it had paid on the order (no more than the claim)
       dispute  a buyer complaint or weight difference you can contest with proof, the same amount
                taken twice, more than the order was worth, or more than the claim it paid
       ask      no reason given, a penalty, or a reason only Meesho can explain
     Only dispute and ask count as money you may get back. */
  var REC_KIND = [
    ['claimBack', /excess\s*(payment|payout|claim)|wrongly\s*paid|paid\s*(twice|in\s*excess)|claim\s*(reversal|reversed|recover)|lost\s*claim|shipment\s*(was\s*)?found|found\s*later/],
    ['weight', /weight|dimension|volumetric|slab/],
    ['missing', /missing|short\s*(qty|quantity|item|shipment)|less\s*(qty|quantity)|empty|partial/],
    ['wrong', /wrong|incorrect|different\s*(product|item|size|colou?r)|mismatch|not\s*as\s*(shown|described)/],
    ['damaged', /damag|defect|broken|torn|stain|faulty|tamper/],
    ['quality', /quality|\bused\b|fake|counterfeit|duplicate\s*product|\bold\b/],
    ['penalty', /penalt|late|delay|breach|\bsla\b|cancel/],
    ['claimBack', /claim|\blost\b|compensation/],
    ['shipping', /shipping|logistic|courier|freight/]
  ];
  function recKind(t) {
    var s = String(t || '').toLowerCase();
    if (!s.trim()) return 'none';
    for (var i = 0; i < REC_KIND.length; i++) if (REC_KIND[i][1].test(s)) return REC_KIND[i][0];
    return 'other';
  }
  var REC_SAYS = {
    wrong: 'The buyer said they got a wrong product, size or colour. Meesho refunded the buyer and took the money from you.',
    damaged: 'The buyer said the product was damaged or defective. Meesho refunded the buyer and took the money from you.',
    missing: 'The buyer said an item was missing from the parcel. Meesho refunded the buyer and took the money from you.',
    quality: 'The buyer complained about the quality, or said the product was used or fake.',
    weight: 'Meesho charged extra shipping because the parcel weighed more than listed.',
    penalty: 'A penalty, usually for late dispatch or a cancelled order.',
    shipping: 'Meesho took back a shipping amount.',
    claimBack: 'Meesho had paid you a claim on this order and took it back.',
    none: 'Meesho took money from this order without giving a reason.',
    other: 'Meesho took money from this order for the reason it gives.'
  };
  var REC_DO = {
    wrong: 'If you packed the right product, raise a ticket with your packing video and product photos.',
    damaged: 'If it left you in good shape, raise a ticket with your packing video. Damage on the way is not your fault.',
    missing: 'Raise a ticket with your packing video and the packed weight of the parcel.',
    quality: 'Raise a ticket with your packing video and photos of the product you sent.',
    weight: 'Raise a ticket with a photo of the packed parcel on a weighing scale.',
    penalty: 'Check your dispatch dates. If you shipped on time, ask Meesho to reverse it.',
    shipping: 'Ask Meesho what the shipping amount was for.',
    claimBack: 'Usually fair. If the parcel never reached the buyer or you, ask Meesho for proof of delivery.',
    none: 'Ask Meesho for the reason and the proof.',
    other: 'Ask Meesho to explain it if it does not look right.'
  };
  /* rupees, with paise only when there are any */
  function rsx(p, o) { return money(p, { sym: '\u20b9', noPaise: Math.round(p) % 100 === 0 }); }
  /* a recovery from another platform: its words name that platform */
  function recPl(it, pl, pnames) {
    if (!pl) return;
    var nm = platName(pl, pnames);
    it.pl = pl;
    it.says = String(it.says || '').replace(/\bMeesho\b/g, nm);
    it.todo = String(it.todo || '').replace(/\bMeesho\b/g, nm);
  }
  function recoveries(M, IX, REC, cfg) {
    var reg = M.reg, rows = {}, out = [], acct = [], sales = 0;
    (REC ? REC.rows : []).forEach(function (r) { rows[r.id] = r; });
    IX.list.forEach(function (x) {
      if (x.s > 0) sales += x.s;
      if (!x.hasPay) return;
      var legs = [], cl = 0, clWhy = '';
      x.legs.forEach(function (i) {
        var p = M.pay[i], rc = 0;
        for (var k in p.a) { var cat = (reg[k] || {}).cat; if (cat === 'recovery') rc += p.a[k]; else if (cat === 'claims' || cat === 'comp') cl += p.a[k]; }
        if (p.why && (p.why.cl || p.why.cp) && !clWhy) clWhy = p.why.cl || p.why.cp;
        if (rc) legs.push({ pd: p.pd, amt: rc, why: (p.why && p.why.rc) || '', tx: p.tx });
      });
      if (!legs.length) return;
      var took = 0, back = 0, why = '';
      legs.forEach(function (l) { if (l.amt < 0) { took -= l.amt; if (!why && l.why) why = l.why; } else back += l.amt; });
      var net = took - back, r = rows[x.id] || {}, value = x.s > 0 ? x.s : r.est || 0;
      var it = { id: x.id, sku: x.sku, pn: x.pn, od: x.od, st: x.st, legs: legs, took: took, back: back, net: Math.max(0, net), claim: Math.max(0, cl), claimWhy: clWhy,
        value: value, why: why, kind: recKind(why), first: legs.filter(function (l) { return l.amt < 0; }).map(function (l) { return l.pd; }).sort()[0] || legs[0].pd };
      // the same amount taken twice
      var seen = {}, dup = 0;
      legs.forEach(function (l) { if (l.amt < 0) { if (seen[l.amt]) dup = -l.amt; seen[l.amt] = 1; } });
      if (net <= TOL) { it.verdict = 'back'; it.amt = 0; it.says = 'Meesho took ' + rsx(took, { sym: '₹' }) + ' and paid it back.'; it.todo = 'Nothing to do.'; }
      else if (dup && back < dup) { it.verdict = 'dispute'; it.flag = 'twice'; it.amt = dup; it.says = 'Meesho took the same ' + rsx(dup, { sym: '₹' }) + ' twice on this order.'; it.todo = 'Raise a ticket to get the second one back.'; }
      else if (value > 0 && net > value + TOL) { it.verdict = 'dispute'; it.flag = 'over'; it.amt = net - value; it.says = 'Meesho took ' + rsx(net, { sym: '₹' }) + ', more than the order was worth (' + rsx(value, { sym: '₹' }) + ').'; it.todo = 'Raise a ticket for the extra ' + rsx(net - value, { sym: '₹' }) + '.'; }
      else if (it.kind === 'claimBack' || (it.kind === 'none' && cl > 0)) {
        if (cl > 0 && net > cl + TOL) { it.verdict = 'dispute'; it.flag = 'overClaim'; it.amt = net - cl; it.says = 'Meesho took back ' + rsx(net, { sym: '₹' }) + ' but had paid a claim of only ' + rsx(cl, { sym: '₹' }) + '.'; it.todo = 'Raise a ticket for the extra ' + rsx(net - cl, { sym: '₹' }) + '.'; }
        else { it.verdict = 'fair'; it.amt = 0; it.kind = 'claimBack'; it.says = REC_SAYS.claimBack + (x.st === 'DELIVERED' ? ' The order shows as delivered.' : ''); it.todo = REC_DO.claimBack; }
      }
      else if (/^(wrong|damaged|missing|quality|weight)$/.test(it.kind)) { it.verdict = 'dispute'; it.amt = net; it.says = REC_SAYS[it.kind]; it.todo = REC_DO[it.kind]; }
      else { it.verdict = 'ask'; it.amt = net; it.says = REC_SAYS[it.kind] || REC_SAYS.other; it.todo = REC_DO[it.kind] || REC_DO.other; }
      if (x.pl) { it.oid = x.oid; recPl(it, x.pl, M.pnames); }
      it.ticket = recTicket(it);
      out.push(it);
    });
    // account-level recoveries (not tied to one order in the payment report)
    var seenA = {};
    (M.adj || []).slice().sort(function (p, q) { return p.dt < q.dt ? -1 : p.dt > q.dt ? 1 : 0; }).forEach(function (a) {
      if (a.t >= 0) return;
      var key = a.t + '|' + (a.desc || ''), again = seenA[key]; seenA[key] = 1;
      var amt = -a.t, kind = recKind((a.desc || '') + ' ' + (a.typ || '').replace(/^\s*recover(y|ies)\s*$/i, '')), it = { acct: true, id: a.oid || '', dt: a.dt, first: a.dt, took: amt, back: 0, net: amt, why: a.desc || '', kind: kind };
      if (again) { it.verdict = 'dispute'; it.flag = 'twice'; it.amt = amt; it.says = 'The same ' + rsx(amt, { sym: '₹' }) + ' was taken more than once for the same reason.'; it.todo = 'Raise a ticket to get the repeated one back.'; }
      else if (kind === 'claimBack') { it.verdict = 'fair'; it.amt = 0; it.says = 'Meesho took back a compensation, claim or extra payment it had made.'; it.todo = 'Usually fair. Check that you really got the earlier payment it takes back.'; }
      else if (/^(wrong|damaged|missing|quality|weight)$/.test(kind)) { it.verdict = 'dispute'; it.amt = amt; it.says = REC_SAYS[kind].replace(' from this order', ''); it.todo = REC_DO[kind]; }
      else { it.verdict = 'ask'; it.amt = amt; it.says = kind === 'none' ? 'Meesho took money from your account without giving a reason.' : kind === 'penalty' ? REC_SAYS.penalty : 'Meesho took money from your account for the reason it gives.'; it.todo = REC_DO[kind] || REC_DO.other; }
      recPl(it, a.pl, M.pnames);
      it.ticket = recTicket(it);
      acct.push(it);
    });
    var all = out.concat(acct), by = { dispute: { n: 0, amt: 0 }, ask: { n: 0, amt: 0 }, fair: { n: 0, amt: 0 }, back: { n: 0, amt: 0 } }, kinds = {}, skus = {}, months = {};
    all.forEach(function (it) {
      var b = by[it.verdict]; b.n++; b.amt += it.verdict === 'back' ? it.took : it.verdict === 'fair' ? it.net : it.amt;
      if (it.net > 0) {
        var kk = it.flag === 'twice' ? 'twice' : it.kind, kd = kinds[kk] || (kinds[kk] = { n: 0, amt: 0 }); kd.n++; kd.amt += it.net;
        var m = (it.first || '').slice(0, 7); if (m) months[m] = (months[m] || 0) + it.net;
        if (it.sku && /^(wrong|damaged|missing|quality)$/.test(it.kind)) { var sk = skus[it.sku] || (skus[it.sku] = { sku: it.sku, pn: it.pn, n: 0, amt: 0 }); sk.n++; sk.amt += it.net; }
      }
    });
    var order = { dispute: 0, ask: 1, fair: 2, back: 3 };
    all.sort(function (a, b) { return order[a.verdict] - order[b.verdict] || (b.amt || b.took) - (a.amt || a.took) || (a.first < b.first ? -1 : 1); });
    var took = all.reduce(function (t, it) { return t + it.took; }, 0), back = all.reduce(function (t, it) { return t + it.back; }, 0);
    return {
      list: all, orders: out.length, account: acct.length, took: took, back: back, net: took - back, by: by, kinds: kinds,
      skus: Object.keys(skus).map(function (k) { return skus[k]; }).sort(function (a, b) { return b.n - a.n || b.amt - a.amt; }),
      months: Object.keys(months).sort().map(function (m) { return { m: m, amt: months[m] }; }),
      share: sales > 0 ? (took - back) / sales : 0, sales: sales, oldFiles: !!M.oldParse,
      noReason: all.filter(function (it) { return it.net > 0 && it.kind === 'none'; }).length
    };
  }
  function recTicket(it) {
    var amt = rsx(it.amt || it.net, { sym: '₹' }), when = it.first ? ' on ' + fmtDate(it.first) : '', said = it.why ? ' for "' + it.why + '"' : ' without a reason';
    var on = it.pl ? 'order ' : 'sub order ', oid = it.oid || it.id;
    var o = it.acct ? 'Account-level recovery' + (it.id ? ' (' + on + it.id + ')' : '') + when + ': ' : (it.pl ? 'Order ' : 'Sub order ') + oid + (it.sku ? ' (SKU ' + it.sku + ')' : '') + ': ';
    if (it.verdict === 'back' || it.verdict === 'fair') return '';
    if (it.flag === 'twice') return o + 'the same recovery of ' + amt + ' was charged twice' + said + '. Please refund the duplicate recovery.';
    if (it.flag === 'over') return o + rsx(it.net, { sym: '₹' }) + ' was recovered' + when + said + ', which is more than the order value of ' + rsx(it.value, { sym: '₹' }) + '. Please refund the extra ' + amt + '.';
    if (it.flag === 'overClaim') return o + rsx(it.net, { sym: '₹' }) + ' was recovered' + when + said + ', but the claim paid on this order was only ' + rsx(it.claim, { sym: '₹' }) + '. Please refund the extra ' + amt + '.';
    switch (it.kind) {
      case 'wrong': return o + amt + ' was recovered' + when + said + '. I dispatched the correct product; my packing video and product photos are attached. Please reverse the recovery.';
      case 'damaged': return o + amt + ' was recovered' + when + said + '. The product was packed in good condition; my packing video is attached. Please reverse the recovery.';
      case 'missing': return o + amt + ' was recovered' + when + said + '. The parcel was packed complete; my packing video and the packed weight are attached. Please reverse the recovery.';
      case 'quality': return o + amt + ' was recovered' + when + said + '. I sent a new product of the listed quality; my packing video and photos are attached. Please reverse the recovery.';
      case 'weight': return o + amt + ' was recovered' + when + ' for a weight difference. The packed parcel matches the listed weight; a photo of it on a weighing scale is attached. Please reverse the extra shipping charge.';
      case 'penalty': return o + amt + ' was recovered' + when + said + '. The order was dispatched on time. Please check and reverse the penalty.';
      default: return o + amt + ' was recovered' + when + said + '. Please share the reason and proof, and reverse it if it was charged by mistake.';
    }
  }

  /* ---------------- money to claim from Meesho ----------------
     Orders where the seller can ask Meesho for money: returns and RTO parcels marked damaged
     (Not resellable) with no claim paid yet, lost parcels with no claim paid, delivered orders with
     no payment past the overdue days, recoveries to check, and payments that do not add up. */
  function claims(M, IX, REC, cfg) {
    var out = [], rows = {}, RV = {};
    recoveries(M, IX, REC, cfg).list.forEach(function (it) { if (!it.acct) RV[it.id] = it; });
    REC.rows.forEach(function (r) { rows[r.id] = r; });
    IX.list.forEach(function (x) {
      var r = rows[x.id] || {}, q = x.q || 1, goods = x.cost != null ? x.cost * q : 0, value = x.s > 0 ? x.s : r.est || 0;
      var base = { id: x.id, sku: x.sku, pn: x.pn, od: x.od, st: x.st };
      if (x.pl) { base.pl = x.pl; base.oid = x.oid; }
      function add(type, amt, why) { var c = Object.assign({ type: type, amt: Math.max(0, Math.round(amt)), why: why }, base); c.ticket = ticketText(c); out.push(c); }
      if ((x.st === 'RETURN' || x.st === 'RTO') && x.cond === 'loss' && !x.condDef && x.cl <= 0)
        add(x.st === 'RTO' ? 'rtoDamaged' : 'damaged', goods || value, x.st === 'RTO' ? 'RTO parcel came back damaged' : 'Return came back damaged, used or wrong');
      if (x.st === 'LOST' && x.cl <= 0) add('lost', value || goods, 'Parcel lost, no claim paid yet');
      if (r.b === 'overdue') add('overdue', r.est || value, 'Delivered, no payment after ' + (+cfg.overdueDays || 21) + ' days');
      var rv = RV[x.id];
      if (rv && (rv.verdict === 'dispute' || rv.verdict === 'ask') && rv.amt > 0) { add('recovery', rv.amt, (rv.why ? 'Recovered for \u201c' + rv.why + '\u201d' : 'Recovered without a reason') + (rv.verdict === 'dispute' ? ': you can dispute it' : ': ask Meesho')); out[out.length - 1].ticket = rv.ticket; }
      if (x.hasPay && Math.abs(x.o) > TOL) add('unexplained', Math.abs(x.o), 'Payment does not add up from ' + (x.pl ? platName(x.pl, M.pnames) : 'Meesho') + '\u2019s columns');
    });
    out.sort(function (a, b) { return b.amt - a.amt || (a.id < b.id ? -1 : 1); });
    var by = {};
    out.forEach(function (c) { var t = by[c.type] || (by[c.type] = { n: 0, amt: 0 }); t.n++; t.amt += c.amt; });
    return { list: out, by: by, total: out.reduce(function (t, c) { return t + c.amt; }, 0) };
  }
  function ticketText(c) {
    var o = (c.pl ? 'Order ' + (c.oid || c.id) : 'Sub order ' + c.id) + (c.sku ? ' (SKU ' + c.sku + ')' : '') + (c.od ? ', ordered ' + fmtDate(c.od) : '') + ': ';
    var amt = money(c.amt, { sym: '\u20b9' });
    switch (c.type) {
      case 'damaged': return o + 'the customer return came back damaged, used or with a wrong product. Please process my return claim and compensate the product value (' + amt + '). Photos and the unboxing video are ready.';
      case 'rtoDamaged': return o + 'the RTO parcel came back damaged. Please process my claim for the product value (' + amt + '). Photos and the unboxing video are ready.';
      case 'lost': return o + 'the shipment was lost in transit and no claim has been paid yet. Please settle the lost shipment claim (' + amt + ').';
      case 'overdue': return o + 'the order was delivered but I have not received its payment yet. Please check and release the settlement (about ' + amt + ').';
      case 'recovery': return o + amt + ' was recovered from my payment. Please share the reason and proof, and reverse it if it was charged by mistake.';
      default: return o + 'the payment does not add up from the columns in the payment report (difference ' + amt + '). Please explain the difference.';
    }
  }

  /* ---------------- money on the way: orders not paid yet ---------------- */
  function onTheWay(REC) {
    var paidS = 0, paidF = 0, w = { awaiting: { n: 0, v: 0 }, overdue: { n: 0, v: 0 }, transit: { n: 0, v: 0 } };
    REC.rows.forEach(function (r) {
      if (r.b === 'settled' && r.s > 0 && r.r === 0) { paidS += r.s; paidF += r.f; }
      if (w[r.b]) { w[r.b].n++; w[r.b].v += r.est || 0; }
    });
    var ratio = paidS > 0 ? Math.max(0, Math.min(1, paidF / paidS)) : 0;
    var due = w.awaiting.v + w.overdue.v;
    return { awaiting: w.awaiting, overdue: w.overdue, transit: w.transit, ratio: ratio, due: Math.round(due * ratio), transitEst: Math.round(w.transit.v * ratio) };
  }

  /* ---------------- sample data in Meesho's real layout ---------------- */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function f2(n) { return (Math.round(n * 100) / 100).toFixed(2); }

  var PAY_HEAD = ['Sub Order No', 'Order Date', 'Dispatch Date', 'Product Name', 'Supplier SKU', 'Live Order Status', 'Product GST %', 'Listing Price (Incl. taxes)', 'Quantity', 'Transaction ID', 'Payment Date', 'Final Settlement Amount', 'Price Type', 'Total Sale Amount (Incl. Shipping & GST)', 'Total Sale Return Amount (Incl. Shipping & GST)', 'Fixed Fee (Incl. GST)', 'Warehousing fee (inc Gst)', 'Return premium (incl GST)', 'Return premium (incl GST) of Return', 'Meesho Commission Percentage', 'Meesho Commission (Incl. GST)', 'Meesho gold platform fee (Incl. GST)', 'Meesho mall platform fee (Incl. GST)', 'Return Shipping Charge (Incl. GST)', 'GST Compensation (PRP Shipping)', 'Shipping Charge (Incl. GST)', 'Other Support Service Charges (Excl. GST)', 'Waivers (Excl. GST)', 'Net Other Support Service Charges (Excl. GST)', 'GST on Net Other Support Service Charges', 'TCS', 'TDS Rate %', 'TDS', 'Compensation', 'Claims', 'Recovery', 'Compensation Reason', 'Claims Reason', 'Recovery Reason'];
  var PAY_COMPS = ['Total Sale Amount (Incl. Shipping & GST)', 'Total Sale Return Amount (Incl. Shipping & GST)', 'Fixed Fee (Incl. GST)', 'Warehousing fee (inc Gst)', 'Return premium (incl GST)', 'Return premium (incl GST) of Return', 'Meesho Commission (Incl. GST)', 'Meesho gold platform fee (Incl. GST)', 'Meesho mall platform fee (Incl. GST)', 'Return Shipping Charge (Incl. GST)', 'GST Compensation (PRP Shipping)', 'Shipping Charge (Incl. GST)', 'Net Other Support Service Charges (Excl. GST)', 'GST on Net Other Support Service Charges', 'TCS', 'TDS', 'Compensation', 'Claims', 'Recovery'];

  function demo() {
    var rnd = mulberry32(20260927);
    var SKUS = [
      { sku: 'BPYG05', pn: 'Readymade Cotton Blouse Combo of 4 Black Pink Yellow Green', size: '38', sizes: ['38', '36', '40', '38'], p: 649, w: 4, ship: 78.00 },
      { sku: 'RGB12', pn: 'Readymade Cotton Blouse Combo of 3 Red Green Blue', size: '36', p: 499, w: 4, ship: 70.21 },
      { sku: 'MN08', pn: 'Readymade Blouse Combo of 2 Maroon Navy', size: '38', sizes: ['38', '36'], p: 369, w: 5, ship: 62.54 },
      { sku: 'G21', pn: 'Art Silk Readymade Blouse Golden Zari', size: '40', p: 399, w: 3, ship: 62.54 },
      { sku: 'K34', pn: 'Padded Stretchable Readymade Blouse Black', size: '34', p: 349, w: 2, ship: 62.54 },
      { sku: 'BG32', pn: 'Men Track Pants Combo of 2 Black Grey', size: 'L', sizes: ['L', 'XL', 'L', 'XXL'], p: 549, w: 4, ship: 78.00 },
      { sku: 'BG34', pn: 'Men Track Pants Combo of 2 Black Grey', size: 'XL', p: 549, w: 3, ship: 78.00 },
      { sku: 'N30', pn: 'Men Solid Track Pant Navy', size: 'M', p: 329, w: 2, ship: 70.21 }
    ];
    var W = 0; SKUS.forEach(function (s) { W += s.w; });
    function pickSku() { var x = rnd() * W; for (var i = 0; i < SKUS.length; i++) { x -= SKUS[i].w; if (x < 0) return SKUS[i]; } return SKUS[0]; }
    function dow(d) { return new Date(dnum(d) * 864e5).getUTCDay(); }
    function nextWed(d) { return addDays(d, (3 - dow(d) + 7) % 7); }
    var CUT = '2026-09-25', START = '2026-08-01', END = '2026-09-24';
    var txFor = {};
    function tx(pd) { return txFor[pd] || (txFor[pd] = 'MSHO' + pd.replace(/-/g, '') + String(100000 + Math.floor(rnd() * 899999))); }
    var STATES = ['Madhya Pradesh', 'Uttar Pradesh', 'Maharashtra', 'Rajasthan', 'Bihar', 'Gujarat', 'West Bengal', 'Karnataka', 'Delhi', 'Haryana'];
    var pay = [], orders = [], legend = {};
    PAY_HEAD.forEach(function (hd) { legend[hd] = ''; });
    legend['Sub Order No'] = 'Unique id of each sub order';
    legend['Final Settlement Amount'] = 'L = N + O + P + Q + R + S + U + V + W + X + Y + Z + AC + AD + AE + AG + AH + AI + AJ';
    legend['Total Sale Amount (Incl. Shipping & GST)'] = 'Amount paid by customer incl. shipping and GST';
    legend['TCS'] = 'Tax collected at source under GST';
    legend['TDS'] = 'Tax deducted at source u/s 194-O';
    var expect = { F: 0, legs: 0, unexplainedRows: 1, orders: 0, overdue: 0 };
    function leg(o, pd, st, v) {
      var row = {};
      PAY_HEAD.forEach(function (hd) { row[hd] = ''; });
      row['Sub Order No'] = o.id; row['Order Date'] = o.od; row['Dispatch Date'] = o.dd || '';
      row['Product Name'] = o.s.pn; row['Supplier SKU'] = o.s.sku; row['Live Order Status'] = st;
      row['Product GST %'] = '5'; row['Listing Price (Incl. taxes)'] = f2(o.s.p); row['Quantity'] = '1';
      row['Transaction ID'] = tx(pd); row['Payment Date'] = pd; row['Price Type'] = 'Regular';
      row['Meesho Commission Percentage'] = v['Meesho Commission (Incl. GST)'] ? '2' : '0'; row['TDS Rate %'] = '0.1';
      var tot = 0;
      PAY_COMPS.forEach(function (c) { var x = r2(v[c] || 0); row[c] = f2(x); tot += Math.round(x * 100); });
      row['Other Support Service Charges (Excl. GST)'] = f2(v.osc || 0);
      row['Waivers (Excl. GST)'] = f2(v.wv || 0);
      if (v.reasons) for (var rk in v.reasons) row[rk] = v.reasons[rk];
      tot += Math.round((v.unexplained || 0) * 100);
      row['Final Settlement Amount'] = f2(tot / 100);
      expect.F += tot; expect.legs++;
      pay.push({ pd: pd, id: o.id, row: row });
    }
    function support() {
      if (rnd() < 0.35) return { osc: -8, wv: 3, net: -5, gst: -0.9 };
      return { osc: 0, wv: 0, net: 0, gst: 0 };
    }
    var seqN = 0, d = START, recoveryDone = false, unexplDone = false, missingPaid = 0;
    while (d <= END) {
      var perDay = 5 + Math.floor(rnd() * 6);
      for (var k = 0; k < perDay; k++) {
        seqN++;
        var s = pickSku();
        var o = { id: String(17550000000000 + seqN * 9173 + Math.floor(rnd() * 900)) + '_1', od: d, s: s, size: s.sizes ? s.sizes[(seqN * 7 + (seqN >> 2)) % s.sizes.length] : s.size };
        var x = rnd(), fate = x < 0.04 ? 'cancel' : x < 0.16 ? 'rto' : x < 0.27 ? 'return' : x < 0.28 ? 'lost' : 'deliver';
        o.dd = fate === 'cancel' ? '' : addDays(d, 1);
        var dl = o.dd ? addDays(o.dd, 3 + Math.floor(rnd() * 4)) : '';
        var ordStatus;
        var tcs = -r2(s.p / 1.05 * 0.005), tds = -r2(s.p * 0.001);
        if (fate === 'cancel') {
          ordStatus = 'CANCELLED';
          if (rnd() < 0.5) { var pdc = nextWed(addDays(d, 3)); if (pdc <= CUT) leg(o, pdc, 'Cancelled', {}); }
        } else if (fate === 'deliver' || fate === 'return') {
          if (o.dd > CUT) ordStatus = 'READY_TO_SHIP';
          else if (dl > CUT) ordStatus = 'SHIPPED';
          else ordStatus = 'DELIVERED';
          if (fate === 'deliver' && ordStatus === 'DELIVERED' && seqN % 17 === 0) ordStatus = 'EXCHANGE';
          var pd1 = nextWed(addDays(dl, 7));
          var skipPay = false;
          if (fate === 'deliver' && missingPaid < 3 && d >= '2026-08-03' && d <= '2026-08-08' && rnd() < 0.5) { skipPay = true; missingPaid++; expect.overdue++; }
          if (pd1 <= CUT && !skipPay) {
            var sp = support();
            var v = { 'Total Sale Amount (Incl. Shipping & GST)': s.p, 'Shipping Charge (Incl. GST)': -s.ship, 'Net Other Support Service Charges (Excl. GST)': sp.net, 'GST on Net Other Support Service Charges': sp.gst, osc: sp.osc, wv: sp.wv, 'TCS': tcs, 'TDS': tds };
            if (s.sku === 'G21') v['Meesho Commission (Incl. GST)'] = -r2(s.p * 0.02 * 1.18);
            if (!recoveryDone && d >= '2026-08-20' && fate === 'deliver') { v['Recovery'] = -50; v.reasons = { 'Recovery Reason': 'Wrong product dispatched' }; recoveryDone = true; }
            else if (!unexplDone && d >= '2026-08-25' && fate === 'deliver') { v.unexplained = -3; unexplDone = true; }
            var st1 = fate === 'return' && rnd() < 0.5 ? 'Shipped' : 'Delivered';
            leg(o, pd1, st1, v);
            if (fate === 'deliver' && rnd() < 0.06) {
              var pda = addDays(pd1, 7);
              if (pda <= CUT) leg(o, pda, '', { 'Net Other Support Service Charges (Excl. GST)': -2.5, 'GST on Net Other Support Service Charges': -0.45, osc: -2.5, wv: 0 });
            }
          }
          if (fate === 'return' && dl <= CUT) {
            var ri = addDays(dl, 2 + Math.floor(rnd() * 5));
            if (ri <= CUT) ordStatus = 'RETURN';
            var pd2 = nextWed(addDays(dl, 12 + Math.floor(rnd() * 9)));
            if (pd2 <= CUT && pd1 <= CUT) leg(o, pd2, 'Return', { 'Total Sale Return Amount (Incl. Shipping & GST)': -s.p, 'Return Shipping Charge (Incl. GST)': -r2(s.ship * 1.1), 'TCS': -tcs, 'TDS': -tds });
          }
        } else if (fate === 'rto') {
          var rtoDone = addDays(o.dd, 8 + Math.floor(rnd() * 7));
          ordStatus = o.dd > CUT ? 'READY_TO_SHIP' : rtoDone <= CUT ? 'RTO_COMPLETE' : (addDays(o.dd, 4) <= CUT ? 'RTO_INITIATED' : 'SHIPPED');
          var pdr = nextWed(addDays(rtoDone, 3));
          if (pdr <= CUT) leg(o, pdr, 'RTO', rnd() < 0.4 ? { 'Return Shipping Charge (Incl. GST)': -46.02 } : {});
        } else {
          ordStatus = addDays(o.dd, 20) <= CUT ? 'LOST' : 'SHIPPED';
          var pdl = nextWed(addDays(o.dd, 25));
          if (pdl <= CUT) leg(o, pdl, 'Lost', { 'Claims': r2(s.p * 0.8), reasons: { 'Claims Reason': 'Shipment lost in transit' } });
        }
        var disc = s.p - (rnd() < 0.3 ? 10 : 0);
        orders.push([ordStatus, o.id, d, STATES[Math.floor(rnd() * STATES.length)], s.pn, s.sku, o.size, '1', f2(s.p), f2(disc), 'PKT' + String(9000000 + seqN)]);
      }
      d = addDays(d, 1);
    }
    expect.orders = orders.length;
    pay.sort(function (a, b) { return a.pd < b.pd ? -1 : a.pd > b.pd ? 1 : a.id < b.id ? -1 : 1; });
    var payRows = [PAY_HEAD.slice(), PAY_HEAD.map(function (hd) { return legend[hd]; })];
    pay.forEach(function (p) { payRows.push(PAY_HEAD.map(function (hd) { return p.row[hd]; })); });
    var adsHead = ['Deduction Duration', 'Deduction Date', 'Campaign ID', 'Ad Cost', 'Credits / Waivers / Discounts', 'Ad Cost incl. Credits/Waivers/Discounts', 'GST', 'Total Ads Cost'];
    var adsRows = [adsHead, ['Period for which ads cost is deducted', 'Date of deduction', 'Campaign identifier', 'Ad spend', 'Credits applied', 'D - E', '18% of F', '-(F + G)']];
    expect.AD = 0; expect.ADG = 0;
    for (var wk = '2026-08-12'; wk <= '2026-09-23'; wk = addDays(wk, 7)) {
      var cost = 380 + Math.floor(rnd() * 320), cred = rnd() < 0.3 ? 25 : 0, net = cost - cred, g = r2(net * 0.18), t = -r2(net + g);
      expect.AD += Math.round(t * 100); expect.ADG -= Math.round(g * 100);
      adsRows.push([addDays(wk, -7) + ' to ' + addDays(wk, -1), wk, 'CMP' + wk.replace(/-/g, '').slice(2), f2(cost), f2(cred), f2(net), f2(g), f2(t)]);
    }
    var refRows = [['Payment Date', 'Referred Supplier', 'Net Referral Amount'], ['Date of credit', 'Supplier you referred', 'Amount credited'], ['2026-09-09', 'Shree Textiles (Surat)', '250.00']];
    var adjRows = [['Date', 'Type', 'Reason', 'Amount (inc GST) INR'], ['Date of entry', 'Compensation or Recovery', 'Why', 'Positive = credit'], ['2026-08-26', 'Compensation', 'Warehouse damage compensation', '180.00'], ['2026-09-16', 'Recovery', 'Label reprint charges', '-75.00']];
    var ordRows = [['Reason for Credit Entry', 'Sub Order No', 'Order Date', 'Customer State', 'Product Name', 'SKU', 'Size', 'Quantity', 'Supplier Listed Price (Incl. GST + Commission)', 'Supplier Discounted Price (Incl GST and Commision)', 'Packet Id']].concat(orders);
    expect.REF = 25000; expect.ADJ = 18000 - 7500;
    return {
      payBook: { name: 'SAMPLE_SP_ORDER_ADS_REFERRAL_PAYMENT_FILE_2026-08-01_2026-09-25.xlsx', sheets: [{ name: 'Order Payments', rows: payRows }, { name: 'Ads Cost', rows: adsRows }, { name: 'Referral Payments', rows: refRows }, { name: 'Compensation and Recovery', rows: adjRows }, { name: 'Disclaimer', rows: [['This file is generated for sample purposes.']] }] },
      ordBook: { name: 'SAMPLE_Orders_2026-08-01_2026-09-24.csv', sheets: [{ name: 'Orders', rows: ordRows }] },
      costs: {
        'BPYG05': { c: 9000, p: 1200 }, 'RGB12': { c: 9000, p: null }, 'MN08': { c: 9500, p: null }, 'G21': { c: 17500, p: null },
        'K34': { c: 15000, p: null }, 'BG32': { c: 12500, p: 1200 }, 'BG34': { c: 12500, p: 1200 }, 'N30': { c: 13000, p: 1200 }
      },
      // purchase prices per size, for the sample's Costs tab (kept out of `costs`, which the audits work out by hand).
      // BPYG05 size 40 got dearer on 10 Sep: orders before that day keep the old price.
      sizeCosts: {
        BPYG05: { '36': { c: 8500 }, '38': { c: 9000 }, '40': { c: 10000, h: [{ d: '', c: 9500 }, { d: '2026-09-10', c: 10000 }] } },
        MN08: { '36': { c: 9000 }, '38': { c: 9500 } },
        BG32: { L: { c: 12000 }, XL: { c: 12500 }, XXL: { c: 13500 } }
      },
      pack: 900,
      expenses: [
        { id: 'x1', name: 'Rent', amt: 300000, when: 'monthly' },
        { id: 'x2', name: 'Internet', amt: 49900, when: 'monthly' },
        { id: 'x3', name: 'Product photoshoot', amt: 120000, when: '2026-08' }
      ],
      expect: expect
    };
  }

  var DEFAULTS = { biz: '', gstin: '', gstReg: true, taxCredits: 'claim', defaultGst: 5, buyGst: 0, returnDefault: 'ok', rtoDefault: 'ok', overdueDays: 21, pack: 0, packFromSku: 'auto', sv: 3, maps: {}, gwPct: 0, shipOwn: 0, adMap: {} };

  return {
    TOL: TOL, DEFAULTS: DEFAULTS, CATL: CATL, CHARGE_CATS: CHARGE_CATS, BUCKETS: BUCKETS, ST_LABEL: ST_LABEL, RANK: RANK, MNAME: MNAME,
    txt: txt, h: h, cleanNum: cleanNum, paise: paise, toDate: toDate, lastDateIn: lastDateIn, addDays: addDays, diffDays: diffDays,
    monthStart: monthStart, monthEnd: monthEnd, nextMonth: nextMonth, fmtDate: fmtDate, fmtMonth: fmtMonth, money: money,
    skuLetters: skuLetters, nameCount: nameCount, packRule: packRule, piecesOf: piecesOf, normSt: normSt, classify: classify, detect: detect, parsePay: parsePay, parseAds: parseAds, parseAmt: parseAmt, parseOrd: parseOrd,
    effCost: effCost, setCostAt: setCostAt, hasCost: hasCost, hasPrice: hasPrice, hasVariants: hasVariants, vKey: vKey, sizeOfOrder: sizeOfOrder, costOf: costOf, normSize: normSize, sizeCmp: sizeCmp,
    calibrate: calibrate, ingest: ingest, merge: merge, index: index, dataMonths: dataMonths, periodFor: periodFor, expFor: expFor,
    compute: compute, adsView: adsView, adKey: adKey, monthly: monthly, reconcile: reconcile, returnsView: returnsView, categoryOf: categoryOf, catNames: catNames, readCats: readCats, niceCat: niceCat, payouts: payouts, health: health, accuracy: accuracy, priceCheck: priceCheck, priceDefaults: priceDefaults, claims: claims, ticketText: ticketText, taxCheck: taxCheck, hundred: hundred, recoveries: recoveries, recKind: recKind, returnsDeep: returnsDeep, accountHealth: accountHealth, HEALTH_BENCH: HEALTH_BENCH, normSize: normSize, sizeCmp: sizeCmp, groupSize: groupSize, dataSpan: dataSpan, insights: insights, onTheWay: onTheWay, demo: demo, uid: uid, buyRate: buyRate, gstRows: gstRows,
    PLATS: PLATS, MANY: MANY, platName: platName, plOf: plOf, platSlug: platSlug, sigOf: sigOf, guessMap: guessMap, hintOf: hintOf, slab: slab, colsOf: colsOf,
    PROF_MEESHO: PROF_MEESHO, PROF_FK: PROF_FK, parseFkOther: parseFkOther, parseAmzV2: parseAmzV2, parseAmzRows: parseAmzRows, parseShopify: parseShopify, parseShopPay: parseShopPay, parseMapped: parseMapped, profOfMap: profOfMap
  };
});
