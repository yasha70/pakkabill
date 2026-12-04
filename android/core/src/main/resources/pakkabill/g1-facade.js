/* PakkaBill native app: GSTR-1 JSON. The parts that work out the return are the website's own, taken
   from index.html (PBG1B: reading the marketplace reports and building the return), gstr1check.js
   (PBG1: checks, Excel for the CA), gstr1view.js (PBG1V: statement, TCS report, summary) and gstr1map.js
   (PBG1M: any other platform's sales report, read by its columns). This file is the website page's glue
   around them (index.html, the GSTR-1 page: months, document series, defaults and the page's notes;
   gstr1map.js: the column picker's choices), line for line, with the page's state passed in. ES5 only. */
var PBGstr1 = (function () {
  'use strict';
  var B = PBG1B, V = PBG1V, C = PBG1, Mp = typeof PBG1M !== 'undefined' ? PBG1M : null;
  // the page's own readers (dates, states, GSTINs, rates), handed to the column reader as on the page
  var H = B.readers || { state: B.stateOf };
  var S = { files: [], Z: null, st: null, M: [], R: '', K: '' };
  // files none of the known reports, waiting for the seller to say which column is which: id -> { info, sheets }
  var jobs = {};
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var uniq = function (a) { var o = [], s = {}; a.forEach(function (x) { if (!s.hasOwnProperty(x)) { s[x] = 1; o.push(x); } }); return o; };
  var flat = function (a, f) { var o = []; a.forEach(function (x) { o.push.apply(o, f(x) || []); }); return o; };

  /* ---------------- reports ---------------- */

  // sheets: [{name, rows: [[cell, ...], ...]}] as the app reads the spreadsheet (index.html cp)
  function addFile(id, name, sheets) {
    var book = { SheetNames: sheets.map(function (s) { return s.name; }), Sheets: {} };
    sheets.forEach(function (s) { book.Sheets[s.name] = s.rows; });
    var info = { id: String(id), name: name, note: '', source: 'meesho', kind: null, tcs: [], docs: [], period: '', message: '' };
    var f, failed = false;
    try { f = B.parseBook(book, info); } catch (e) { failed = true; f = Object.assign({}, info, { message: "Couldn't read this file: " + (e && e.message || e) }); }
    if (!f.kind) {
      // none of the known reports: the page asks which column holds what (gstr1map.js)
      if (!Mp || failed) return { ok: false, message: f.message || "This doesn't look like a sales or GST report PakkaBill can read. Use the file exactly as downloaded." };
      var shs = sheetsOf(book);
      if (!shs.length) return { ok: false, message: 'No table with column names was found in this file. Use the sales or GST report exactly as downloaded.' };
      jobs[info.id] = { info: info, sheets: shs };
      return { ok: false, ask: true, sig: Mp.sigOf(shs[0].headers), message: '' };
    }
    S.files = S.files.filter(function (x) { return x.id !== f.id; }).concat([f]);
    return { ok: true, file: fileInfo(f) };
  }
  function removeFile(id) { S.files = S.files.filter(function (f) { return f.id !== String(id); }); }
  function clear() { S.files = []; S.Z = null; jobs = {}; }

  /* ---------------- any other platform's file, by its columns (gstr1map.js pbG1Map) ---------------- */

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var monthLabel = function (p) { return /^\d{4}-\d{2}$/.test(p) ? MON[+p.slice(5, 7) - 1] + ' ' + p.slice(0, 4) : p; };
  var plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };

  // the tables in a file that have column names, the biggest first
  function sheetsOf(book) {
    var out = [];
    book.SheetNames.forEach(function (name) {
      var rows = book.Sheets[name] || [];
      var hi = Mp.headerRow(rows);
      if (hi < 0) return;
      var headers = (rows[hi] || []).map(function (h) { return String(h == null ? '' : h).trim(); });
      var data = Mp.dataRows(rows, hi);
      if (data.length) out.push({ name: name, hi: hi, headers: headers, data: data });
    });
    return out.sort(function (a, b) { return b.data.length - a.data.length; });
  }
  function sheetOf(job, si) { return job.sheets[si] || job.sheets[0]; }
  var amtCol = function (M) { return M.cols.taxable >= 0 ? M.cols.taxable : M.cols.gross >= 0 ? M.cols.gross : M.cols.tax; };
  // the meaning of every value of the type column (kept when the file is read)
  function fillKinds(M, sh) {
    M.cols = M.cols || {}; M.fixed = M.fixed || {}; M.kinds = M.kinds || {};
    if (!(M.cols.type >= 0)) { M.fixed.status = false; return []; }
    M.fixed.status = Mp.isStatusCol(sh.headers[M.cols.type]);
    var tv = Mp.typeValues(sh.data, M.cols.type, amtCol(M), M.fixed.status);
    tv.forEach(function (t) { if (!M.kinds[t.v]) M.kinds[t.v] = t.kind; });
    return tv;
  }
  // the file as the page keeps it, read with the choice M
  function mapped(info, M, sh, picked) {
    var R = Mp.read(sh.data, M, H), bits = [];
    if (R.left.skip) bits.push(R.left.skip + ' cancelled or left-out ' + (R.left.skip === 1 ? 'row' : 'rows'));
    if (R.left.zero) bits.push(plural(R.left.zero, 'row', 'rows') + ' with no amount');
    if (R.left.nodate) bits.push(plural(R.left.nodate, 'row', 'rows') + ' with no date');
    var note = 'Read by its columns as ' + Mp.nameOf(M.source) + (picked ? ' (the same columns as ' + picked + ')' : '') + '.' + (bits.length ? ' Left out: ' + bits.join(', ') + '.' : '');
    var top = H.top || function (a) { return a[0] || ''; };
    return Object.assign({}, info, { source: M.source, kind: 'mixed', tcs: R.tcs, docs: R.docs, note: note, cancelled: [], period: top(R.tcs.map(function (t) { return t.period; })), message: '' });
  }
  function keep(f) { S.files = S.files.filter(function (x) { return x.id !== f.id; }).concat([f]); }

  /* What the column picker shows for a waiting file: its sheets and columns, the choice (M: given, else
     the one saved for files with the same columns, else guessed from the names and values), what each
     value of the type column means, what is missing, and what would be read. saved: sig -> saved choice. */
  function mapView(id, si, M, saved) {
    var job = jobs[String(id)];
    if (!job) return null;
    var sh = sheetOf(job, si), sig = Mp.sigOf(sh.headers);
    if (!M) {
      var sv = (saved || {})[sig];
      M = sv ? Mp.fromSaved(sv, sh.headers) : { source: Mp.platformGuess(job.info.name, sh.headers.map(Mp.key)), cols: Mp.guess(sh.headers, sh.data, H), fixed: {}, kinds: {} };
    }
    var tv = fillKinds(M, sh);
    var letter = function (i) { var s = ''; for (var n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
    var headers = sh.headers.map(function (h, i) { return sh.headers.filter(function (x) { return x === h; }).length > 1 ? h + ' (column ' + letter(i) + ')' : h; });
    var P = Mp.problems(M), preview = null;
    if (!P.length) {
      var R = Mp.read(sh.data, M, H);
      preview = !R.tcs.length ? { empty: true } : {
        empty: false, sales: R.sales, returns: R.returns, b2b: R.b2b, months: R.months.map(monthLabel), left: R.left.skip + R.left.zero + R.left.nodate, noState: R.noState,
        sample: R.tcs.slice(0, 6).map(function (t) { return { date: t.invDate || t.period, state: t.stateRaw, ok: !!t.pos, taxable: t.taxable, rate: t.rate, tax: t.tax, hsn: t.hsn || '', ret: t.kind === 'returns' }; })
      };
    }
    return {
      id: String(id), name: job.info.name, sheet: job.sheets.indexOf(sh), sig: sig, hi: sh.hi + 1, headers: headers,
      sheets: job.sheets.map(function (x) { return { name: x.name, rows: x.data.length }; }),
      map: M, problems: P, preview: preview,
      kinds: tv.length > 25 ? [] : tv.map(function (t) { return { v: t.v, label: t.label, n: t.n, neg: t.neg, kind: M.kinds[t.v] || t.kind }; }),
      kindsNote: tv.length > 25 ? 'The "' + sh.headers[M.cols.type] + '" column has ' + tv.length + ' different values, so it is not a type or status column. Choose another one, or "Not in this file".' : '',
      typeName: M.cols.type >= 0 ? sh.headers[M.cols.type] : '',
      platforms: Mp.PLATFORMS.map(function (p) { return { key: p.key, name: p.name }; }),
      fields: Mp.FIELDS.map(function (f) { return { k: f.k, label: f.label, need: !!f.need }; })
    };
  }
  // reads a waiting file with the seller's choice; gives what to keep for files with the same columns
  function readMapped(id, si, M) {
    var job = jobs[String(id)];
    if (!job) return { ok: false, message: 'This file is no longer waiting. Add it again.' };
    var sh = sheetOf(job, si), P = Mp.problems(M);
    if (P.length) return { ok: false, message: P[0] };
    fillKinds(M, sh);
    var f = mapped(job.info, M, sh, '');
    if (!f.tcs.length) return { ok: false, message: 'No row has an amount with these columns. Check the amount columns.' };
    delete jobs[String(id)];
    keep(f);
    return { ok: true, file: fileInfo(f), sig: Mp.sigOf(sh.headers), saved: Mp.toSaved(M, sh.headers) };
  }
  // another waiting file with the same columns, read with the choice just made for [picked]
  function readSaved(id, saved, picked) {
    var job = jobs[String(id)];
    if (!job) return { ok: false, message: 'This file is no longer waiting. Add it again.' };
    var sh = job.sheets[0];
    var f = mapped(job.info, Mp.fromSaved(saved, sh.headers), sh, picked);
    delete jobs[String(id)];
    keep(f);
    return { ok: true, file: fileInfo(f) };
  }
  function dropJob(id) { delete jobs[String(id)]; }
  function fileInfo(f) {
    return { id: f.id, name: f.name, source: f.source, kind: f.kind, period: f.period || '', rows: (f.tcs || []).length, docs: (f.docs || []).length,
      portal: (f.portal || []).length, note: f.note || '', platform: V.platformOf(f) };
  }

  /* ---------------- what the page fills in by itself (the page's useEffect) ---------------- */

  /* st.gstin is what the seller typed, st.etinBySource the operator GSTINs they have; returns the GSTIN of
     most rows, the newest month, the operator GSTINs (an empty one filled from the operator's PAN or the GST
     portal's TCS file, a guessed one replaced by the portal's) and HSN words */
  function defaults(st) {
    var L = flat(S.files, function (e) { return e.tcs; }).filter(function (e) { return st.cashback !== false || e.bucket !== 'cashback'; });
    var count = {}, best = '', bn = 0;
    L.forEach(function (e) { if (e.gstin) { count[e.gstin] = (count[e.gstin] || 0) + 1; if (count[e.gstin] > bn) { bn = count[e.gstin]; best = e.gstin; } } });
    var D = uniq(S.files.map(function (e) { return e.period; }).filter(Boolean)).sort().reverse();
    var gstin = best || st.gstin || '';
    var pbSt = gstin.slice(0, 2), ebs = Object.assign({}, st.etinBySource || {}), more = B.opPanMore || {};
    if (/^\d\d$/.test(pbSt)) {
      var portalRows = flat(S.files.filter(function (k) { return k.kind === 'portaltcs'; }), function (k) { return k.portal || []; });
      S.files.forEach(function (e) {
        var P = B.opPan[e.source] || more[e.source];
        if (!P) return;
        var G = B.opPan[e.source] ? B.opGstin(pbSt + P + '1C') : '', F = null;
        portalRows.forEach(function (r) { if (!F && r.etin && r.etin.slice(2, 12) === P && r.etin.slice(0, 2) === pbSt) F = r; });
        var W = F ? F.etin : G;
        if (W && (!ebs[e.source] || F && ebs[e.source] === G && G !== W)) ebs[e.source] = W;
      });
    }
    var desc = {};
    flat(S.files, function (e) { return e.docs; }).forEach(function (e) {
      if (e.hsn && !desc[e.hsn] && e.desc) desc[e.hsn] = e.desc.replace(/["\\`]+/g, '').split(/[|,(]| - /)[0].replace(/\s+/g, ' ').trim().slice(0, 30);
    });
    return { gstin: best, period: D[0] || '', etinBySource: ebs, hsnDesc: desc };
  }

  /* ---------------- the return (the page's render) ---------------- */

  function prevFp(fp, q) { var m = +fp.slice(0, 2) - (q ? 3 : 1), y = +fp.slice(2); while (m < 1) { m += 12; y--; } return pad(m) + y; }
  function carryGet(all, g, fp, q) { var a = (all || {})[g] || {}, p = prevFp(fp, q), c = a[p]; return c && c.items && c.items.length ? { from: p, items: c.items } : null; }

  /* st: { gstin, period 'YYYY-MM', quarterly, uqc, cashback, tagEtin, table14, bills (add PakkaBill bills), usePortal, carryOn,
          etinBySource, hsnDesc, docs (Table 13 counts changed by hand: key -> {count, cancel}), carry (saved carries),
          shopGstin, invoices (PakkaBill bills), hsnB2c, docTable } */
  function compute(st) {
    var a = S.files, d = st.period, p = !!st.quarterly, T = st.cashback !== false, k = st.docs || {}, Q = st.etinBySource || {};
    var L = flat(a, function (e) { return e.tcs; }).filter(function (e) { return T || e.bucket !== 'cashback'; });
    var M = p ? (function () { var y = +d.slice(0, 4), m0 = +d.slice(5, 7), t = m0 - (m0 - 1) % 3; return [0, 1, 2].map(function (i) { return y + '-' + pad(t + i); }); })() : [d];
    var last = M[M.length - 1], R = last ? last.slice(5, 7) + last.slice(0, 4) : '';
    var label = p ? B.monthLabel(M[0]).split(' ')[0] + ' to ' + B.monthLabel(M[2]) : B.monthLabel(d);
    var P = flat(a, function (e) { return e.tcs; }).filter(function (e) { return e.bucket === 'cashback' && M.indexOf(e.period) >= 0; }).length;
    var j = B.gstinCheck(st.gstin || ''), K = B.gstinClean(st.gstin || '');
    var G = !!st.shopGstin && B.gstinClean(st.shopGstin) === K;
    var invoices = st.invoices || [];
    var Vb = invoices.filter(function (e) { return e.docType === 'invoice' && M.indexOf(String(e.date || '').slice(0, 7)) >= 0; });
    var z = !!st.bills && G;
    var W = flat(a.filter(function (e) { return e.kind === 'invoices'; }), function (e) { return e.docs.filter(function (x) { return M.indexOf(x.date ? x.date.slice(0, 7) : e.period) >= 0; }); });
    var X = L.filter(function (e) { return M.indexOf(e.period) >= 0 && e.invNo; });
    var Y = flat(B.docSources || B.marketplaces, function (e) {
      var pbC = uniq(flat(a.filter(function (A) { return A.source === e; }), function (A) { return A.cancelled || []; }).filter(function (A) { return M.indexOf(A.period) >= 0; }).map(function (A) { return A.invNo; }));
      var cset = new Set(pbC);
      var A = uniq(X.filter(function (x) { return x.source === e && x.kind === 'sales' && !x.cbType; }).map(function (x) { return x.invNo; }).concat(pbC));
      var t = uniq(X.filter(function (x) { return x.source === e && (x.kind === 'returns' && !x.cbType || x.cbType === 'credit'); }).map(function (x) { return x.invNo; })).filter(function (x) { return A.indexOf(x) < 0; });
      var dn = uniq(X.filter(function (x) { return x.source === e && x.cbType === 'debit'; }).map(function (x) { return x.invNo; })).filter(function (x) { return A.indexOf(x) < 0 && t.indexOf(x) < 0; });
      return B.series(A, 1, B.ops[e], cset).concat(B.series(t, 5, B.ops[e]), B.series(dn, 4, B.ops[e]));
    });
    var J = B.series(W.filter(function (e) { return e.type === 'invoice'; }).map(function (e) { return e.number; }), 1, 'Meesho')
      .concat(B.series(W.filter(function (e) { return e.type === 'debit'; }).map(function (e) { return e.number; }), 4, 'Meesho'),
        B.series(W.filter(function (e) { return e.type === 'credit'; }).map(function (e) { return e.number; }), 5, 'Meesho'), Y,
        z ? B.series(Vb.map(function (e) { return e.number; }), 1, 'PakkaBill', new Set(Vb.filter(function (e) { return e.status === 'cancelled'; }).map(function (e) { return e.number; }))) : [])
      .map(function (e) {
        var A = k[e.key] || {}, t = Math.max(1, A.count != null ? A.count : e.count);
        return Object.assign({}, e, { count: t, cancel: Math.min(Math.max(0, A.cancel != null ? A.cancel : e.cancel), t) });
      });
    var cIx = /^\d{6}$/.test(R) && K ? carryGet(st.carry, K, R, p) : null, cU = st.carryOn !== false;
    var portal = st.usePortal ? flat(a.filter(function (e) { return e.kind === 'portaltcs'; }), function (e) { return e.portal; }).filter(function (e) { return M.indexOf(e.period) >= 0; }).map(function (e) {
      var A = null; Object.keys(Q).forEach(function (s) { var g = Q[s]; if (!A && g && g.slice(2, 12) === e.etin.slice(2, 12)) A = g; });
      return A && A !== e.etin ? Object.assign({}, e, { etin: A }) : e;
    }) : null;
    var Z = B.build({
      gstin: K, fp: R, months: M, tcs: cU && cIx ? L.concat(B.carryRows(cIx, M)) : L, carryIn: cU && cIx ? cIx.items : [], carryFrom: cIx ? cIx.from : '',
      etinBySource: Q, tagEtin: !!st.tagEtin, table14: st.table14 !== false, uqc: st.uqc || 'PCS', hsnDesc: st.hsnDesc || {}, docSeries: J, local: z ? invoices : [], portal: portal
    });

    // the page's notes around the return
    var q = Z.warnings.map(function (e) { return { tone: 'warn', text: e }; });
    var ee = a.some(function (e) { return e.source === 'meesho'; }), eA = B.kinds.filter(function (e) { return !a.some(function (A) { return A.kind === e; }); });
    if (ee && eA.length) q.unshift({ tone: 'warn', text: 'Meesho reports not added yet: ' + eA.map(function (e) { return B.kindNames[e]; }).join(', ') + '.' });
    B.marketplaces.forEach(function (e) {
      if (a.some(function (A) { return A.source === e; }) && !Q[e]) q.push({ tone: 'info', text: B.ops[e] + "'s report carries no operator GSTIN. Add it below if you report Table 14, otherwise those sales stay in Table 7 as ordinary B2C." });
    });
    if (Z.ecoB2bCount) q.push({ tone: 'info', text: Z.ecoB2bCount + ' marketplace ' + (Z.ecoB2bCount === 1 ? 'invoice was' : 'invoices were') + ' sold to registered buyers, so they go in Table 4 with their invoice numbers rather than the B2C table.' });
    a.filter(function (e) { return e.note; }).forEach(function (e) { q.push({ tone: 'info', text: e.name + ': ' + e.note }); });
    var et = uniq(L.map(function (e) { return e.gstin; })).filter(function (e) { return e && e !== K; });
    if (et.length) q.unshift({ tone: 'warn', text: 'Some reports are for a different GSTIN (' + et.join(', ') + '). Only file reports that belong to ' + (K || 'your GSTIN') + '.' });
    if (Z.outOfPeriod) q.push({ tone: 'info', text: Z.outOfPeriod + ' report rows belong to other months and are left out of ' + label + '.' });
    var er = new Set(W.filter(function (e) { return e.type === 'invoice'; }).map(function (e) { return e.order; }));
    var en = L.filter(function (e) { return e.kind === 'sales' && e.qty > 0 && M.indexOf(e.period) >= 0 && er.size && !er.has(e.order); });
    if (en.length) q.push({ tone: 'info', text: en.length + ' shipped ' + (en.length === 1 ? 'order has' : 'orders have') + ' no invoice number in the tax invoice report. Table 13 counts only the numbers in that report.' });
    J.filter(function (e) { return e.missing.length; }).forEach(function (e) {
      q.push({ tone: 'info', text: e.label + ' ' + e.from + ' to ' + e.to + ': ' + (e.rangeSize - e.count) + " numbers in between aren't in the report (" + e.missing.slice(0, 6).join(', ') + (e.missing.length > 6 ? ', …' : '') + '). If they were issued this period, raise the total in Table 13.' });
    });
    var es = Z.b2cs.length > 0 || Z.hsnB2c.length > 0 || Z.hsnB2b.length > 0, el = j.state === 'valid' || j.state === 'checksum', eo = es && el && /^\d{6}$/.test(R);
    S.Z = Z; S.M = M; S.R = R; S.K = K; S.st = st; S.label = label; S.L = L; S.cIx = cIx; S.cU = cU;

    // the steps view (gstr1view.js calc)
    var home = K.slice(0, 2);
    var portalRows = flat(a.filter(function (f) { return f.kind === 'portaltcs'; }), function (f) { return f.portal || []; });
    var stmt = V.statement(L, { home: home, months: M });
    stmt.months.forEach(function (m) { delete m.rows; });
    stmt.platforms.forEach(function (pl) { pl.months.forEach(function (m) { delete m.rows; }); });
    var tcs = V.tcsReport(L, portalRows, { months: M, etinBySource: Q });
    var cov = V.coverage(a, M).map(function (pl) {
      return { key: pl.key, name: pl.name, type: pl.type, color: pl.color, where: pl.where, optional: !!pl.optional, status: pl.status, need: pl.need, have: pl.have,
        added: pl.added.map(function (f) { return f.id; }),
        slots: pl.slots.map(function (sl) { return { id: sl.id, label: sl.label, file: sl.file, what: sl.what, done: sl.done, months: sl.months, files: sl.files.map(function (f) { return f.id; }) }; }) };
    });
    return {
      files: a.map(fileInfo), months: M, fp: R, label: label, gstin: K, gstinState: j.state, gstinMsg: j.message || '', ready: eo, fileName: 'GSTR1_' + (K || 'GSTIN') + '_' + R + '.json',
      cashbackRows: P, sameShop: G, notes: q, docSeries: J, carryFrom: cIx ? cIx.from : '', carryIn: cU && cIx ? cIx.items.length : 0,
      z: {
        b2bCount: Z.b2bCount, b2clCount: Z.b2clCount, cdnrCount: Z.cdnrCount, ecoB2bCount: Z.ecoB2bCount, outOfPeriod: Z.outOfPeriod, unknownStates: Z.unknownStates,
        sales: Z.sales, returns: Z.returns, net: Z.net, sourceTotals: Z.sourceTotals, carryOut: Z.carryOut, portalAdj: Z.portalAdj,
        b2cs: Z.b2cs, hsnB2c: Z.hsnB2c, hsnB2b: Z.hsnB2b, eco: Z.eco
      },
      summary: V.summary(Z.json), totals: V.returnTotals(Z.json), statement: stmt, tcs: tcs, coverage: cov,
      bridge: V.bridge(L, Z, { months: M, bills: z, carryOn: cU }), big: V.b2clCandidates(L, { home: home, months: M })
    };
  }

  /* ---------------- files out ---------------- */

  function trimmed() { return V.trimJson(S.Z.json, { hsnB2c: S.st.hsnB2c !== false, docs: S.st.docTable !== false }); }
  function jsonText() { return S.Z ? JSON.stringify(trimmed()) : null; }
  function extra() { return { carryOut: S.Z.carryOut, carryIn: S.Z.carryIn, carryFrom: S.cIx && S.cU ? S.cIx.from : '', sales: S.Z.sales, returns: S.Z.returns, sourceTotals: S.Z.sourceTotals, period: S.label }; }
  function workbook() { return S.Z ? C.workbook(trimmed(), extra()) : null; }
  function offline() { return S.Z ? V.offlineWorkbook(trimmed()) : null; }
  // what to keep for the next return (the page's pbCarrySave): gstin -> fp -> {items, at}
  function carrySave(all, now) {
    if (!S.Z || !S.K || !/^\d{6}$/.test(S.R)) return all || {};
    var o = JSON.parse(JSON.stringify(all || {}));
    o[S.K] = o[S.K] || {};
    o[S.K][S.R] = { items: S.Z.carryOut, at: now };
    return o;
  }

  /* ---------------- the checker (gstr1check.js) ---------------- */
  function check(text) {
    var j;
    try { j = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return C.check(null, { marketplace: true }); }
    return C.check(j, { marketplace: true });
  }
  function ownCheck() { return S.Z ? C.check(trimmed(), { marketplace: true }) : null; }
  function cleaned(text) { var r = C.clean(JSON.parse(text)); return { text: JSON.stringify(r.json), changes: r.changes }; }
  function compare(a, b) { return C.compare(JSON.parse(a), JSON.parse(b)); }
  function workbookOf(text) { return C.workbook(JSON.parse(text), {}); }

  return { addFile: addFile, removeFile: removeFile, clear: clear, mapView: mapView, readMapped: readMapped, readSaved: readSaved, dropJob: dropJob,
    defaults: defaults, compute: compute, jsonText: jsonText, workbook: workbook, offline: offline,
    carrySave: carrySave, check: check, ownCheck: ownCheck, cleaned: cleaned, compare: compare, workbookOf: workbookOf,
    states: function () { return B.states; } };
})();
