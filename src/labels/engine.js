/* PakkaBill label engine: reads the text of Meesho shipping labels and the manifest, and sorts the
   labels. No browser APIs here, so test/labels-audit.js can run it in Node. */
(function (root) {
  'use strict';

  /* ---------------- reading a label ---------------- */
  var COURIERS = [['Valmo', /\bvalmo\b/i], ['Delhivery', /\bdelhivery\b/i], ['Xpress Bees', /xpress\s*bees/i], ['Ecom Express', /ecom\s*express/i],
    ['Shadowfax', /shadow\s*fax/i], ['Ekart', /\be-?kart\b/i], ['DTDC', /\bdtdc\b/i], ['Blue Dart', /blue\s*dart/i], ['Amazon Shipping', /amazon\s*(shipping|transportation)|\bATSPL\b/i],
    ['India Post', /india\s*post|speed\s*post/i], ['Smartr', /\bsmartr\b/i], ['Elastic Run', /elastic\s*run/i], ['Loadshare', /load\s*share/i],
    ['Shree Maruti', /shree\s*maruti/i], ['Gati', /\bgati\b/i], ['Shiprocket', /\bshiprocket\b/i]];
  var KEY = { sku: 'sku', skuid: 'sku', skucode: 'sku', size: 'size', qty: 'qty', quantity: 'qty', total: 'qty', color: 'color', colour: 'color',
    order: 'order', orderno: 'order', orderid: 'order', suborder: 'order', sub: 'order', s: 'sn', sno: 'sn', sr: 'sn', srno: 'sn', serial: 'sn',
    awb: 'awb', awbno: 'awb', tracking: 'awb', packed: 'packed' };
  var STOP = /tax\s*invoice|\binvoice\b|bill\s*to|ship\s*to|sold\s*by|original\s*for|bill\s*of\s*supply/i;
  var GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;
  var SEP = String.fromCharCode(1);

  // pdf.js text items -> words with positions (PDF points, y grows upwards)
  function words(items) {
    var out = [];
    (items || []).forEach(function (it) {
      var str = it && it.str; if (!str || !/\S/.test(str)) return;
      var tr = it.transform || [1, 0, 0, 1, 0, 0];
      var h = Math.hypot(tr[2], tr[3]) || it.height || 8, x = tr[4], y = tr[5];
      // where each word sits inside a longer run of text: rough Helvetica widths per character
      var cum = [0], tot = 0;
      for (var i = 0; i < str.length; i++) { tot += charW(str.charAt(i)); cum.push(tot); }
      var w = it.width || tot * h, re = /\S+/g, m;
      while ((m = re.exec(str))) out.push({ s: m[0], x: x + w * cum[m.index] / tot, w: w * (cum[m.index + m[0].length] - cum[m.index]) / tot, y: y, h: h });
    });
    return out;
  }
  function charW(c) { return c === ' ' ? 0.28 : /[A-Z]/.test(c) ? (c === 'I' ? 0.28 : /[MW]/.test(c) ? 0.85 : 0.68) : /[a-z]/.test(c) ? (/[iljtf]/.test(c) ? 0.26 : /[mw]/.test(c) ? 0.8 : 0.53) : /\d/.test(c) ? 0.56 : 0.33; }
  // words -> lines, top to bottom, each line left to right
  function lines(ws) {
    var a = ws.slice().sort(function (p, q) { return q.y - p.y || p.x - q.x; }), out = [], cur = null;
    a.forEach(function (w) {
      if (cur && Math.abs(w.y - cur.y) <= Math.max(1.5, 0.45 * Math.min(w.h, cur.h))) { cur.words.push(w); cur.h = Math.max(cur.h, w.h); }
      else { cur = { y: w.y, h: w.h, words: [w] }; out.push(cur); }
    });
    out.forEach(function (l) { l.words.sort(function (p, q) { return p.x - q.x; }); l.text = l.words.map(function (w) { return w.s; }).join(' '); });
    return out;
  }
  // a heading word on its own ("SKU", "Order", "Qty:"), never a value such as "SKU-7" or "SKU123"
  function keyOf(s) { var w = String(s).toLowerCase().replace(/[.:#]+$/, ''); return /^[a-z]+(-[a-z]+)*$/.test(w) ? KEY[w.replace(/-/g, '')] || null : null; }
  function cleanTok(s) { return String(s).replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9_]+$/g, '').toUpperCase(); }
  function digits(s) { return (String(s).match(/\d/g) || []).length; }
  function isTrackId(s) { return /^[A-Z0-9]{9,24}$/.test(s) && digits(s) >= 6 && !GSTIN.test(s); }

  // The heading line of a table (the first line with headings that pass `test`); columns from its words.
  function findHead(ls, test) {
    for (var i = 0; i < ls.length; i++) {
      var ks = {}, cs = [];
      ls[i].words.forEach(function (w) {
        var k = keyOf(w.s);
        if (k && !ks[k]) { ks[k] = 1; cs.push({ k: k, x0: w.x, x1: w.x + w.w }); }
        else if (cs.length) cs[cs.length - 1].x1 = Math.max(cs[cs.length - 1].x1, w.x + w.w); // "No." after "Order"
      });
      if (test(ks)) return { i: i, cols: cs, ks: ks };
    }
    return null;
  }
  var isItemHead = function (ks) { return ks.sku && (ks.size || ks.qty); };
  // the column a word belongs to: the heading it sits under, or the nearest one
  function colOf(w, cols) {
    var a = w.x, b = w.x + w.w, best = 0, bd = Infinity, bo = -1;
    cols.forEach(function (c, j) {
      var ov = Math.min(b, c.x1) - Math.max(a, c.x0), d = ov > 0 ? 0 : Math.max(c.x0 - b, a - c.x1);
      if (d < bd - 0.01 || (Math.abs(d - bd) <= 0.01 && ov > bo)) { bd = d; bo = ov; best = j; }
    });
    return cols[best].k;
  }
  function cellsOf(L, cols) {
    var cell = {};
    L.words.forEach(function (w) { var k = colOf(w, cols); cell[k] = cell[k] ? cell[k] + ' ' + w.s : w.s; });
    return cell;
  }
  // The same SKU typed in capitals or small letters, or with a full stop at the end, is one SKU:
  // "all color 8." and "All color 8" both become "ALL COLOR 8".
  function skuKey(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').replace(/[\s.,;:]+$/, '').trim(); }
  // the spelling to show for a group of spellings {spelling: uses}: without a stop at the end, then the most used, then capitals
  function bestSku(sp, key) {
    return Object.keys(sp).sort(function (a, b) { return /[.,;:]$/.test(a) - /[.,;:]$/.test(b) || sp[b] - sp[a] || (b === key) - (a === key) || (a < b ? -1 : 1); })[0];
  }
  function joinSku(a, b) { return a + (/[-_/(]$/.test(a) || /^[-_/)]/.test(b) ? '' : ' ') + b; }
  // A quantity is a whole number. A long size ("Free-Size: 30-34") or SKU can run on under the Qty
  // heading, so its last words land in the Qty cell ("30-34 1"): they go back to the column they ran
  // from, words after the number to the column on the right, and Qty keeps just its number.
  function splitQty(cell, cols) {
    var q = cell.qty;
    if (!q || /^\d{1,4}\.?$/.test(q)) return cell;
    var ks = cols.map(function (c) { return c.k; }), i = ks.indexOf('qty'), left = ks[i - 1], right = ks[i + 1];
    var ts = q.split(' '), n = -1;
    for (var j = ts.length - 1; j >= 0; j--) if (/^\d{1,4}\.?$/.test(ts[j])) { n = j; break; }
    var before = (n < 0 ? ts : ts.slice(0, n)).join(' '), after = n < 0 ? '' : ts.slice(n + 1).join(' ');
    if ((before && !left) || (after && !right)) return cell; // nowhere to put them back: keep the row as read
    if (before) cell[left] = !cell[left] ? before : left === 'sku' ? joinSku(cell[left], before) : cell[left] + ' ' + before;
    if (after) cell[right] = cell[right] ? after + ' ' + cell[right] : after;
    cell.qty = n < 0 ? '' : ts[n];
    return cell;
  }

  // The "Product Details" table on a Meesho label: SKU | Size | Qty | Color | Order No.
  function parseLabel(ls) {
    var pl = platOf(ls);
    if (pl === 'flipkart') { var fk = flipkartLabel(ls); if (fk) return fk; }
    else if (pl === 'amazoninv') return amazonInvoice(ls);
    else if (pl === 'amazon') return amazonLabel(ls);
    var h = findHead(ls, isItemHead);
    if (!h) return kvLabel(ls);
    var hi = h.i, cols = h.cols, head = ls[hi];
    var rows = [], prevY = head.y, lastY = head.y, end = hi;
    for (var j = hi + 1; j < ls.length && j <= hi + 30; j++) {
      var L = ls[j];
      if (prevY - L.y > Math.max(3 * head.h, 30)) break;
      if (STOP.test(L.text)) break;
      if (L.words.some(function (w) { return keyOf(w.s) === 'sku'; })) break;
      var cell = cellsOf(L, cols);
      var hasQ = cols.some(function (c) { return c.k === 'qty'; });
      var isRow = cell.sku && (!hasQ || /\d/.test(cell.qty || '') || cell.order);
      splitQty(cell, cols);
      if (isRow) {
        rows.push({ sku: cell.sku, size: cell.size || '', qty: cell.qty || '', color: cell.color || '', order: cell.order || '' });
      } else if (rows.length) {
        var r = rows[rows.length - 1];
        if (cell.sku) r.sku = joinSku(r.sku, cell.sku);
        if (cell.size) r.size += ' ' + cell.size;
        if (cell.color) r.color += ' ' + cell.color;
        if (cell.order) r.order += cell.order;
        if (cell.qty && !r.qty) r.qty = cell.qty;
      } else break;
      prevY = L.y; lastY = L.y; end = j;
    }
    rows = rows.map(fixRow).filter(function (r) { return r.sku; });
    if (!rows.length) return { ok: false, why: 'table' };
    var cutY = null;
    for (var k = end + 1; k < ls.length; k++) if (STOP.test(ls[k].text)) { cutY = ls[k].y + ls[k].h * 0.95; break; }
    return finish({ ok: true, rows: rows, headY: head.y + head.h, lastY: lastY, cutY: cutY }, ls);
  }
  // fallback for labels written as "SKU: ABC  Size: M  Qty: 1"
  function kvLabel(ls) {
    var txt = ls.map(function (l) { return l.text; }).join('\n');
    var m = txt.match(/\bSKU(?:\s*(?:ID|Code))?\s*[:\-]\s*(\S+)/i);
    if (!m) return { ok: false, why: ls.length ? 'table' : 'image' };
    var sz = txt.match(/\bSize\s*[:\-]\s*(.+?)(?=\s{1,}(?:Qty|Quantity|Colou?r|Order)\b|\n|$)/i);
    var q = txt.match(/\b(?:Qty|Quantity)\s*[:\-]\s*(\d+)/i), o = txt.match(/\bOrder\s*(?:No\.?|ID)?\s*[:\-]\s*([A-Za-z0-9_]+)/i);
    var r = fixRow({ sku: m[1], size: sz ? sz[1] : '', qty: q ? q[1] : '', color: '', order: o ? o[1] : '' });
    return finish({ ok: true, rows: [r], headY: null, lastY: null, cutY: null }, ls);
  }
  function fixRow(r) {
    var q = parseInt(String(r.qty).replace(/[^\d]/g, ''), 10);
    return { sku: String(r.sku).replace(/\s+/g, ' ').trim(), size: String(r.size).replace(/\s+/g, ' ').trim(), qty: q > 0 && q < 1000 ? q : 1,
      color: String(r.color).replace(/\s+/g, ' ').trim(), order: String(r.order).replace(/\s+/g, '').replace(/[^A-Za-z0-9_\-]/g, '') };
  }
  function finish(res, ls) {
    var top = ls.filter(function (l) { return res.cutY == null || l.y > res.cutY; });
    var txt = top.map(function (l) { return l.text; }).join('\n');
    res.courier = '';
    for (var i = 0; i < top.length && !res.courier; i++) for (var c = 0; c < COURIERS.length; c++) if (COURIERS[c][1].test(top[i].text)) { res.courier = COURIERS[c][0]; break; }
    res.pay = /\bCOD\b/.test(txt) ? 'COD' : /prepaid/i.test(txt) ? 'Prepaid' : '';
    var orders = {}, ids = {};
    res.rows.forEach(function (r) { (r.order.match(/[A-Za-z0-9]{6,}(?:_\d+)?/g) || []).forEach(function (o) { orders[o.toUpperCase()] = 1; }); });
    top.forEach(function (l) { l.words.forEach(function (w) { var s = cleanTok(w.s); if (isTrackId(s) && !orders[s]) ids[s] = 1; }); });
    res.orders = Object.keys(orders); res.ids = Object.keys(ids);
    res.buyer = buyerOf(ls);
    return res;
  }
  // The buyer's first name on a Meesho label (the line under "Customer Address", in the same column), for
  // "Thank you, Neha!". '' when it is not there or is not plainly a name in English letters.
  function buyerOf(ls) {
    for (var i = 0; i < ls.length; i++) {
      var ws = ls[i].words, a = -1;
      for (var j = 0; j + 1 < ws.length && a < 0; j++) if (/^customer$/i.test(ws[j].s) && /^address:?$/i.test(ws[j + 1].s)) a = j;
      if (a < 0) continue;
      var x0 = ws[a].x, h0 = ls[i].h || 8;
      for (var k = i + 1; k < ls.length && ls[i].y - ls[k].y < 4 * h0; k++) {
        // words from the address column only: the courier's box is on the same lines, further right
        var run = [], end = null;
        ls[k].words.forEach(function (w) { if (w.x < x0 - 6 || (end != null && w.x - end > 3 * h0) || (end == null && w.x > x0 + 3 * h0)) return; run.push(w.s); end = w.x + w.w; });
        if (run.length) return firstName(run.join(' '));
      }
      return '';
    }
    return '';
  }
  function firstName(s) {
    if (!/^[A-Za-z][A-Za-z .']*$/.test(s)) return '';
    var ps = s.split(/[ .]+/).filter(function (p) { return p.length >= 3 && p.length <= 14 && !/^(mrs|miss|shri|shree|smt|sri|kum|kumari|mohd|moh|prof|the)$/i.test(p); });
    return ps.length ? ps[0].charAt(0).toUpperCase() + ps[0].slice(1).toLowerCase() : '';
  }

  /* ---------------- other platforms ---------------- */
  // Whose page this is, from words only that platform prints: Flipkart's label (the "SKU ID | Description"
  // box, HBD and CPD dates, "Ordered through" with an OD order number), Amazon's label page (order number
  // 123-1234567-1234567) and Amazon's invoice page. 'meesho' for Meesho's, '' for any other page; both are
  // read as before.
  function platOf(ls) { return platText(ls.map(function (l) { return l.text; }).join('\n')); }
  function platText(txt) {
    txt = String(txt || '');
    if (/Tax\s*Invoice\s*\/\s*Bill\s*of\s*Supply\s*\/\s*Cash\s*Memo/i.test(txt) && /\b\d{3}-\d{7}-\d{7}\b/.test(txt)) return 'amazoninv';
    if (/\bSKU\s*ID\s*\|\s*Description\b/i.test(txt) || (/\bHBD\s*:/.test(txt) && /\bCPD\s*:/.test(txt)) || (/Ordered\s+through/i.test(txt) && /\bOD\d{12,}\b/.test(txt))) return 'flipkart';
    if (/\bOrder\s*Id\s*:?\s*\d{3}-\d{7}-\d{7}\b/i.test(txt) || /Sold\s+on\s*:?\s*(www\.)?amazon\.in/i.test(txt)) return 'amazon';
    if (/if\s+undelivered,?\s+return\s+to|\bmeesho\b/i.test(txt)) return 'meesho';
    return '';
  }
  // A size written in a product name: "Hoodie - Black (M)", "(Blue, XL)", "(6-7 Years)", "Size: 32"
  function looksSize(v) {
    var c = canonSize(v);
    if (!c || c.length > 14) return false;
    return c === 'FREE SIZE' || LETTER.indexOf(c) >= 0 || (/\d/.test(c) && sizeNumber(c) != null);
  }
  function sizeIn(desc) {
    var d = String(desc || ''), m = d.match(/\bSize\s*[:\-]\s*([A-Za-z0-9. \-]{1,14}?)\s*(?=[,;)|]|$)/i);
    if (m && looksSize(m[1])) return m[1].trim();
    var ps = d.match(/\(([^()]{1,40})\)/g) || [];
    for (var i = ps.length - 1; i >= 0; i--) {
      var parts = ps[i].slice(1, -1).split(/[,/]/), last = parts[parts.length - 1].trim();
      if (looksSize(last)) return last;
    }
    return '';
  }
  // a letter size at the end of a SKU ("KURTA-BLUE-XL"); never a number, which is more often a design number
  function sizeOfSku(sku) {
    var m = String(sku || '').match(/[-_ /]([A-Za-z0-9]{1,6})$/), c = m && canonSize(m[1]);
    return c && (c === 'FREE SIZE' || LETTER.indexOf(c) >= 0) ? m[1] : '';
  }
  // Flipkart's label: a box "SKU ID | Description" with QTY on the right; each product is
  // "1  SKU-ID | product name (size)", the name running on to the next lines. The Tax Invoice is under the label.
  function flipkartLabel(ls) {
    var hi = -1, qx = null;
    for (var i = 0; i < ls.length && hi < 0; i++) {
      if (!/\bSKU\s*ID\b/i.test(ls[i].text)) continue;
      ls[i].words.forEach(function (w) { if (/^(QTY|QUANTITY)[.:]?$/i.test(w.s)) qx = w; });
      if (qx) hi = i;
    }
    if (hi < 0) return null;
    var head = ls[hi], qx0 = qx.x - Math.max(6, qx.w * 0.6), items = [], cur = null, prevY = head.y, lastY = head.y, end = hi;
    for (var j = hi + 1; j < ls.length && j <= hi + 40; j++) {
      var L = ls[j];
      if (prevY - L.y > Math.max(3 * head.h, 30)) break;
      if (STOP.test(L.text) || /not\s+for\s+resale|printed\s+at/i.test(L.text)) break;
      var left = [], q = '';
      L.words.forEach(function (w) { if (w.x >= qx0) { if (!q && /^\d{1,4}$/.test(w.s)) q = w.s; } else left.push(w.s); });
      var txt = left.join(' ').trim();
      if (!txt) { if (q && cur && !cur.qty) cur.qty = q; prevY = L.y; continue; }
      if (left.length === 1 && isTrackId(cleanTok(txt))) break; // the tracking number under the box
      var m = txt.match(/^(\d{1,3})\s+(\S.*)$/), pipe = /\|/.test(txt);
      if (m && (q || /\|/.test(m[2]))) { cur = { text: m[2], qty: q }; items.push(cur); }
      else if (pipe && (q || !cur)) { cur = { text: txt, qty: q }; items.push(cur); }
      else if (cur) { cur.text += ' ' + txt; if (q && !cur.qty) cur.qty = q; }
      else break;
      prevY = L.y; lastY = L.y; end = j;
    }
    var all = ls.map(function (l) { return l.text; }).join('\n'), om = all.match(/\bOD\d{12,}\b/);
    var rows = items.map(function (it) {
      var t = it.text.replace(/\s+/g, ' ').trim(), k = t.indexOf('|');
      var sku = (k < 0 ? t.split(' ')[0] : t.slice(0, k)).trim(), desc = (k < 0 ? t.slice(sku.length) : t.slice(k + 1)).trim();
      return fixRow({ sku: sku, size: sizeIn(desc) || sizeOfSku(sku), qty: it.qty || '1', color: '', order: om ? om[0] : '' });
    }).filter(function (r) { return r.sku; });
    if (!rows.length) return { ok: false, why: 'table' };
    var cutY = null;
    for (var k2 = end + 1; k2 < ls.length; k2++) if (/^\s*tax\s*invoice\b/i.test(ls[k2].text)) { cutY = ls[k2].y + ls[k2].h * 0.95; break; }
    return finish({ ok: true, rows: rows, headY: head.y + head.h, lastY: lastY, cutY: cutY, firstGap: true }, ls);
  }
  // Amazon's label page, when its text can be read (often it is a picture): the order number and courier.
  // Its products are on the invoice page after it (pairInvoices).
  function amazonLabel(ls) {
    var all = ls.map(function (l) { return l.text; }).join('\n'), om = all.match(/\b\d{3}-\d{7}-\d{7}\b/);
    var res = finish({ ok: false, why: 'amz', rows: [], headY: null, lastY: null, cutY: null }, ls);
    res.order = om ? om[0] : '';
    return res;
  }
  // Amazon's invoice page: "Order Number: 402-...", then the table Sl. No | Description | Unit Price | Qty | ...
  // A product's description ends "| ASIN ( SKU )" before "HSN:"; that SKU is the one sorted by.
  function amazonInvoice(ls) {
    var all = ls.map(function (l) { return l.text; }).join('\n'), om = all.match(/\b\d{3}-\d{7}-\d{7}\b/), order = om ? om[0] : '';
    var res = { ok: false, why: 'inv', rows: [], order: order, headY: null, lastY: null, cutY: null, courier: '', pay: '', orders: order ? [order] : [], ids: [] };
    var hi = -1, dx = null, qx = null;
    for (var i = 0; i < ls.length && hi < 0; i++) {
      var d = null, q = null;
      ls[i].words.forEach(function (w) { var s = w.s.replace(/[.:]+$/, ''); if (!d && /^Description$/i.test(s)) d = w; else if (!q && /^(Qty|Quantity)$/i.test(s)) q = w; });
      if (d && q && q.x > d.x) { hi = i; dx = d; qx = q; }
    }
    if (hi < 0) return res;
    // the description column runs from "Description" to the next heading on its right
    var right = Infinity;
    ls[hi].words.forEach(function (w) { if (w.x > dx.x + dx.w + 2 && w.x < right) right = w.x; });
    var items = [], cur = null, qc = qx.x + qx.w / 2, qt = Math.max(14, qx.w);
    for (var j = hi + 1; j < ls.length; j++) {
      var L = ls[j];
      if (/^\s*TOTAL\b/i.test(L.text) || /amount\s+in\s+words/i.test(L.text)) break;
      var sn = '', desc = [], qq = '';
      L.words.forEach(function (w) {
        if (w.x + w.w <= dx.x + 1 && /^\d{1,3}\.?$/.test(w.s)) sn = w.s;
        else if (w.x >= dx.x - 4 && w.x < right - 2) desc.push(w.s);
        else if (Math.abs(w.x + w.w / 2 - qc) < qt && /^\d{1,4}$/.test(w.s)) qq = w.s;
      });
      if (sn && (desc.length || qq)) { cur = { text: desc.join(' '), qty: qq }; items.push(cur); }
      else if (cur && desc.length) { cur.text += ' ' + desc.join(' '); if (qq && !cur.qty) cur.qty = qq; }
    }
    res.rows = items.map(function (it) {
      var x = amazonSku(it.text);
      return fixRow({ sku: x.sku, size: x.size, qty: it.qty || '1', color: '', order: order });
    }).filter(function (r) { return r.sku; });
    return res;
  }
  function amazonSku(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var m = t.match(/\bB0[A-Z0-9]{8}\b\s*\(\s*([^()]+?)\s*\)/) || t.match(/\|\s*[A-Z0-9]{10}\s*\(\s*([^()]+?)\s*\)/);
    var title = t.split('|')[0].replace(/\bHSN\s*:?.*$/i, '').replace(/\bShipping\s+Charges\b.*$/i, '').trim();
    return { sku: m ? m[1].trim() : title.slice(0, 60).trim(), size: sizeIn(title) };
  }
  // Amazon gives each label page, then its invoice page(s). The invoice has the products, so they go to the
  // label before it (the same order number when the label's text can be read; a label that is a picture has
  // none), and the invoice pages travel with that label. An invoice with no label before it stands as a label.
  // pages: [{ lab }] in file order. Sets lab on each label, and on invoice pages: of (its label page).
  function pairInvoices(pages) {
    var last = null, prev = null;
    pages.forEach(function (p) {
      var lab = p.lab || {};
      if (lab.why !== 'inv') { prev = null; last = lab.why === 'amz' || lab.why === 'image' ? p : null; return; }
      var to = null;
      if (prev && prev.of && (!lab.order || lab.order === prev.lab.order)) to = prev.of; // the same invoice runs on
      else if (last && !last.att && (!last.lab.order || !lab.order || last.lab.order === lab.order)) to = last;
      else if (lab.order) pages.forEach(function (q) { if (!to && !q.att && q.lab && q.lab.why === 'amz' && q.lab.order === lab.order) to = q; });
      prev = p;
      if (!to) {
        if (lab.rows.length) p.lab = { ok: true, rows: lab.rows, headY: null, lastY: null, cutY: null, courier: 'Amazon', pay: '', orders: lab.orders, ids: [], order: lab.order, alone: true };
        else lab.why = 'table';
        p.of = null; return;
      }
      p.of = to; to.att = (to.att || []).concat([p]);
      var had = to.lab.ok ? to.lab : null;
      to.lab = { ok: lab.rows.length > 0 || !!had, rows: (had ? had.rows : []).concat(lab.rows), headY: null, lastY: null, cutY: null,
        courier: (had ? had.courier : to.lab.courier !== 'Amazon Shipping' && to.lab.courier) || 'Amazon', pay: (had || to.lab).pay || '',
        orders: lab.order ? [lab.order] : (had ? had.orders : []), ids: (had || to.lab).ids || [], order: lab.order || (had && had.order) || '' };
      if (!to.lab.ok) to.lab.why = 'amz';
    });
    return pages;
  }

  /* ---------------- the manifest ---------------- */
  /* Meesho's Supplier Manifest PDF: first "Picklist" pages (SKU | Color | Size | Total Quantity), then one
     table per courier ("Courier : Valmo"; S. No. | Sub Order No. | AWB | SKU | Qty. | Size | Packed) where
     the sub order number, AWB and size can run over two or three lines of one row. */
  function pageKind(ls) {
    var top = ls.slice(0, 8).map(function (l) { return l.text; }).join('\n');
    var h = findHead(ls, isItemHead);
    if (h && /^\s*pick\s*list\b/im.test(top)) return 'pick';
    if (h && (h.ks.awb || h.ks.sn || h.ks.packed)) return 'courier';
    if (!h && /\bmanifest\b/i.test(ls.map(function (l) { return l.text; }).join('\n'))) return 'other';
    return null;
  }
  function courierName(s) {
    for (var c = 0; c < COURIERS.length; c++) if (COURIERS[c][1].test(s)) return COURIERS[c][0];
    return String(s).replace(/\s+/g, ' ').trim();
  }
  var PAGE_NO = /^\(?\s*\d{1,4}\s*\)$|^page\s+\d+(\s+of\s+\d+)?$/i;
  // one page of the manifest -> {kind, rows, courier, supplier, date}
  function manifestPage(ls) {
    var kind = pageKind(ls), out = { kind: kind, rows: [], courier: '', supplier: '', date: '' };
    ls.slice(0, 8).forEach(function (l) {
      var m;
      if ((m = l.text.match(/courier\s*(?:partner|name)?\s*:\s*(.+)$/i)) && !out.courier) out.courier = courierName(m[1]);
      if ((m = l.text.match(/supplier\s*name\s*:\s*(.+)$/i)) && !out.supplier) out.supplier = m[1].trim();
      if ((m = l.text.match(/^date\s*:\s*(.+)$/i)) && !out.date) out.date = m[1].trim();
    });
    if (kind !== 'pick' && kind !== 'courier') return out;
    var h = findHead(ls, isItemHead), cols = h.cols, cur = null, prevY = ls[h.i].y;
    for (var j = h.i + 1; j < ls.length; j++) {
      var L = ls[j];
      if (PAGE_NO.test(L.text)) break;
      var cell = cellsOf(L, cols), near = prevY - L.y <= 2.6 * Math.max(L.h, 6);
      var sn = kind === 'courier' && cell.sn && cell.sn.match(/^(\d{1,5})\.?$/);
      var start = kind === 'courier' ? !!sn : !!(cell.sku && /\d/.test(cell.qty || ''));
      splitQty(cell, cols);
      if (start) {
        cur = { n: sn ? +sn[1] : out.rows.length + 1, sku: cell.sku || '', size: cell.size || '', qty: cell.qty || '', color: cell.color || '', order: cell.order || '', awb: cell.awb || '', courier: out.courier };
        out.rows.push(cur);
      } else if (cur && near) {
        if (cell.sku) cur.sku = joinSku(cur.sku, cell.sku);
        if (cell.size) cur.size += ' ' + cell.size;
        if (cell.color) cur.color += ' ' + cell.color;
        if (cell.order) cur.order += cell.order;
        if (cell.awb) cur.awb += cell.awb;
        if (cell.qty && !cur.qty) cur.qty = cell.qty;
      } else if (cur) break;
      else continue;
      prevY = L.y;
    }
    out.rows = out.rows.map(function (r) {
      var f = fixRow(r); f.n = r.n; f.courier = r.courier; f.awb = String(r.awb).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      f.ids = [f.order.toUpperCase(), f.awb].filter(function (x) { return x.length >= 6; });
      return f;
    }).filter(function (r) { return r.sku; });
    return out;
  }
  // The whole manifest: its rows (one per parcel), the picklist, and every ID on it.
  function parseManifest(pagesLines) {
    var tokens = {}, rows = [], pick = [], loose = [], total = null, couriers = {}, supplier = '', date = '';
    pagesLines.forEach(function (ls) {
      var pg = manifestPage(ls);
      if (pg.supplier && !supplier) supplier = pg.supplier;
      if (pg.date && !date) date = pg.date;
      if (pg.kind === 'pick') pick = pick.concat(pg.rows);
      if (pg.kind === 'courier') rows = rows.concat(pg.rows);
      if (pg.courier) couriers[pg.courier] = 1;
      ls.forEach(function (l) {
        var ids = [];
        l.words.forEach(function (w) { var s = cleanTok(w.s); if (s.length >= 8 && digits(s) >= 6) { ids.push(s); tokens[s] = 1; } });
        if (/^\d{1,4}\.?$/.test(l.words[0].s) && ids.length) loose.push({ n: parseInt(l.words[0].s, 10), ids: ids, text: l.text });
        var m = l.text.match(/total\s*(?:no\.?\s*of\s*)?(?:shipments|orders|packets|parcels|awbs?)\s*[:\-]?\s*(\d{1,5})\b/i);
        if (m && total == null) total = parseInt(m[1], 10);
        if (!pg.courier) COURIERS.forEach(function (c) { if (c[1].test(l.text)) couriers[c[0]] = 1; });
      });
    });
    var structured = rows.length > 0;
    if (!structured) rows = loose;
    rows.forEach(function (r) { r.ids.forEach(function (s) { tokens[s] = 1; var b = s.replace(/_\d+$/, ''); if (b !== s) tokens[b] = 1; }); });
    return { tokens: tokens, rows: rows, pick: pick, structured: structured, total: total == null ? null : total, couriers: Object.keys(couriers), supplier: supplier, date: date };
  }
  // Does the per-courier list add up to Meesho's own picklist on the first pages?
  function pickCheck(man) {
    if (!man || !man.structured || !man.pick.length) return null;
    var a = {}, b = {}, key = function (r) { return skuKey(r.sku) + SEP + String(r.size).toUpperCase().replace(/\s+/g, ''); };
    man.rows.forEach(function (r) { a[key(r)] = (a[key(r)] || 0) + r.qty; });
    man.pick.forEach(function (r) { b[key(r)] = (b[key(r)] || 0) + r.qty; });
    var diffs = [];
    Object.keys(a).concat(Object.keys(b)).forEach(function (k, i, all) {
      if (all.indexOf(k) !== i || (a[k] || 0) === (b[k] || 0)) return;
      var p = k.split(SEP); diffs.push({ sku: p[0], size: p[1], rows: a[k] || 0, pick: b[k] || 0 });
    });
    var pcs = function (o) { return Object.keys(o).reduce(function (s, k) { return s + o[k]; }, 0); };
    return { same: !diffs.length, diffs: diffs, pieces: pcs(a), pickPieces: pcs(b) };
  }
  function keysOf(lab) {
    var k = {};
    lab.orders.concat(lab.ids).forEach(function (s) { k[s] = 1; k[s.replace(/_\d+$/, '')] = 1; });
    return Object.keys(k);
  }
  // Which labels are on the manifest, and which manifest rows have no label.
  function checkManifest(labs, man) {
    if (!man) return null;
    var on = [], off = [], all = {};
    labs.forEach(function (L) {
      var ks = keysOf(L.lab); ks.forEach(function (k) { all[k] = 1; });
      (ks.some(function (k) { return man.tokens[k]; }) ? on : off).push(L);
    });
    var extra = man.rows.filter(function (r) { return !r.ids.some(function (s) { return all[s] || all[s.replace(/_\d+$/, '')]; }); });
    return { on: on, off: off, extra: extra, rows: man.rows.length, total: man.total };
  }

  /* ---------------- sizes and sorting ---------------- */
  var LETTER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL', '6XL', '7XL', '8XL'];
  var WORDS = { SMALL: 'S', MEDIUM: 'M', LARGE: 'L', EXTRALARGE: 'XL', XLARGE: 'XL', XXLARGE: 'XXL', DOUBLEXL: 'XXL', TRIPLEXL: 'XXXL' };
  function canonSize(s) {
    var u = String(s || '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (!u || /^(NA|N\/A|-|NONE|NIL)$/.test(u)) return '';
    var c = u.replace(/[\s\-_.]/g, '');
    if (/^(FREE|FREESIZE|FS|ONESIZE|FREESIZES)$/.test(c)) return 'FREE SIZE';
    if (WORDS[c]) return WORDS[c];
    var m = c.match(/^(\d)XL$/);
    if (m) { var n = +m[1]; return n === 1 ? 'XL' : n === 2 ? 'XXL' : n === 3 ? 'XXXL' : n + 'XL'; }
    if (/^X{4,8}L$/.test(c)) return (c.length - 1) + 'XL';
    if (LETTER.indexOf(c) >= 0) return c;
    return u;
  }
  function showSize(c) { return c === 'FREE SIZE' ? 'Free Size' : c; }
  function sizeKey(c) {
    var i = LETTER.indexOf(c);
    if (i >= 0) return [0, i, ''];
    var m = c.match(/\d+(?:\.\d+)?/);
    if (m && c !== 'FREE SIZE') return [1, parseFloat(m[0]), c];
    if (c === 'FREE SIZE') return [3, 0, ''];
    if (!c) return [4, 0, ''];
    return [2, 0, c];
  }
  function sizeCmp(a, b) {
    var p = sizeKey(canonSize(a)), q = sizeKey(canonSize(b));
    return p[0] - q[0] || p[1] - q[1] || (p[2] < q[2] ? -1 : p[2] > q[2] ? 1 : 0);
  }
  var coll = (typeof Intl !== 'undefined' && Intl.Collator) ? new Intl.Collator('en', { numeric: true, sensitivity: 'base' }) : null;
  function skuCmp(a, b) { a = skuKey(a); b = skuKey(b); return coll ? coll.compare(a, b) : (a < b ? -1 : a > b ? 1 : 0); }
  // blouse: sort inch sizes by their letter size (26, 28 and Free Size 26-30 all as L), then by the inches
  function itemCmp(by, blouse) {
    var g = function (r) { return (blouse && blouseSize(r.size, r.sku)) || r.size; };
    return function (a, b) {
      var s = sizeCmp(g(a), g(b)), k = skuCmp(a.sku, b.sku);
      return (by === 'size' ? (s || k) : (k || s)) || sizeCmp(a.size, b.size);
    };
  }
  function isMixed(lab, blouse) {
    var k = {}; lab.rows.forEach(function (r) { k[skuKey(r.sku) + SEP + ((blouse && blouseSize(r.size, r.sku)) || canonSize(r.size))] = 1; });
    return Object.keys(k).length > 1;
  }
  // the one size a label is packed as ('L', 'XL', 'Free Size'…); '' when its products are in different sizes
  function labelSize(lab, blouse) {
    var k = {}; lab.rows.forEach(function (r) { k[(blouse && blouseSize(r.size, r.sku)) || showSize(canonSize(r.size)) || '-'] = 1; });
    var ks = Object.keys(k); return ks.length === 1 ? ks[0] : '';
  }
  function courierOrder(labs) {
    var n = {}; labs.forEach(function (L) { var c = L.lab.courier || 'Other'; n[c] = (n[c] || 0) + 1; });
    var names = Object.keys(n).sort(function (a, b) { return (a === 'Other') - (b === 'Other') || n[b] - n[a] || (a < b ? -1 : 1); });
    var r = {}; names.forEach(function (c, i) { r[c] = i; });
    return { rank: r, names: names, count: n };
  }
  // labs: [{lab, i}] -> sorted copy. o: {by:'sku'|'size', courier:bool, mixedLast:bool, blouse:bool}
  function sortLabels(labs, o) {
    var bl = o.blouse === true, ic = itemCmp(o.by, bl), co = courierOrder(labs);
    var a = labs.map(function (L) { return { L: L, items: L.lab.rows.slice().sort(ic), mixed: isMixed(L.lab, bl) ? 1 : 0, c: co.rank[L.lab.courier || 'Other'] }; });
    a.sort(function (p, q) {
      if (o.courier && p.c !== q.c) return p.c - q.c;
      if (o.mixedLast && p.mixed !== q.mixed) return p.mixed - q.mixed;
      var n = Math.min(p.items.length, q.items.length);
      for (var i = 0; i < n; i++) { var d = ic(p.items[i], q.items[i]); if (d) return d; }
      return p.items.length - q.items.length || p.L.i - q.L.i;
    });
    return a.map(function (x) { return x.L; });
  }
  // SKU x size totals for packing
  function pickList(labs, by, blouse) {
    var m = {}, sp = {}, ic = itemCmp(by || 'sku');
    labs.forEach(function (L) {
      L.lab.rows.forEach(function (r) {
        var c = (blouse && blouseSize(r.size, r.sku)) || canonSize(r.size), k = skuKey(r.sku) + SEP + c;
        if (!m[k]) m[k] = { sku: r.sku, size: showSize(c) || r.size, pcs: 0, orders: 0 };
        m[k].pcs += r.qty; m[k].orders += 1;
        var g = skuKey(r.sku); (sp[g] = sp[g] || {})[r.sku] = (sp[g][r.sku] || 0) + 1;
      });
    });
    var best = {};
    Object.keys(sp).forEach(function (g) { best[g] = bestSku(sp[g], g); });
    return Object.keys(m).map(function (k) { var x = m[k]; x.sku = best[skuKey(x.sku)]; return x; }).sort(ic);
  }

  /* ---------------- packing chart ---------------- */
  /* Size groups: the sizes on labels counted together as one size, for any product. Each group has a name and
     counts a range of numbers (bust or waist inches, age, shoe size, cm...) and/or sizes written another way
     (XS, 3XL, Free Size...). A size that is a range ("2-3 Years", "Free Size 30-34") counts by its middle; a
     number between two groups goes up to the next one.
     PakkaBill's groups are for blouses, whose sizes are bust inches packed as letter sizes: 26 to 30 is L, 32 to
     34 XL, 36 to 40 XXL (31 and 35 go up to the next), so "Free Size 26-30" is L, "Free-Size: 30-34" XL and
     "Free Size 36-40" XXL; "38 Alterable" is 38. A seller sets their own with setSizes. */
  var SIZES0 = [{ size: 'L', from: 26, to: 30 }, { size: 'XL', from: 32, to: 34 }, { size: 'XXL', from: 36, to: 40 }];
  var MAX_SIZES = 8, MAX_NAME = 12, SIZES, BLOUSE, GROUP, ALSO;
  // {size, from, to, also}: from and to only for a group with numbers, also only when it has sizes in it
  function copySizes(gs) {
    return gs.map(function (g) {
      var o = { size: g.size };
      if (g.from != null) { o.from = g.from; o.to = g.to; }
      if (g.also && g.also.length) o.also = g.also.slice();
      return o;
    });
  }
  /* The groups with numbers, in number order -> [[from, below, name]]. A number between two groups goes up to
     the next one, a half size (30.5) stays with the group below, and the last group ends at its own 'to'.
     PakkaBill's groups give [[26, 31, 'L'], [31, 35, 'XL'], [35, 40.5, 'XXL']]. */
  function blouseRules(gs) {
    var rg = gs.filter(function (g) { return g.from != null; }).sort(function (a, b) { return a.from - b.from; }), r = [];
    rg.forEach(function (g, i) { var nx = rg[i + 1]; r.push([i ? r[i - 1][1] : g.from, nx ? Math.min(g.to + 1, nx.from) : g.to + 0.5, g.size]); });
    return r;
  }
  // a number as typed: 0 to 999, with up to 2 decimals ('30', 30, '7.5', '7,5'); null when it is not one
  function inch(v) {
    if (typeof v !== 'number' && !/^\s*\d+(?:[.,]\d+)?\s*$/.test(String(v == null ? '' : v))) return null;
    var n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
    return isFinite(n) && n >= 0 && n <= 999 ? Math.round(n * 100) / 100 : null;
  }
  function blank(v) { return v == null || String(v).replace(/\s+/g, '') === ''; }
  // a group's name as shown: letter sizes the PakkaBill way ("2xl" -> "XXL"), anything else as typed
  function groupName(s) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), c = canonSize(t);
    return LETTER.indexOf(c) >= 0 || c === 'FREE SIZE' ? showSize(c) : t;
  }
  // "XS, Free Size" or ['XS', 'Free Size'] -> the sizes, each once, as typed
  function alsoList(v) {
    var a = typeof v === 'string' ? v.split(',') : (v || []), out = [], seen = {};
    for (var i = 0; i < a.length; i++) {
      var s = String(a[i] == null ? '' : a[i]).replace(/\s+/g, ' ').trim(), c = canonSize(s);
      if (c && !seen[c]) { seen[c] = 1; out.push(s); }
    }
    return out;
  }
  /* A seller's own groups [{size, from, to, also}] (any order, numbers as typed, also as a list or "XS, S") ->
     {ok: true, sizes}: the groups with numbers in number order, then the others as given. Or {ok: false, why, at,
     to, size}, why one of: 'empty' | 'many' | 'name' (no name, or longer than 12) | 'same' (a name twice) | 'num'
     (only one number, or not a number from 0 to 999) | 'range' (from more than to) | 'nothing' (no numbers and no
     sizes) | 'taken' (a size that is another group's name) | 'twice' (a size in two groups) | 'overlap' (groups
     sharing numbers) | 'order' (letter sizes not going up with the numbers); at (and to) the place in the list given. */
  function checkSizes(list) {
    if (!list || !list.length) return { ok: false, why: 'empty' };
    if (list.length > MAX_SIZES) return { ok: false, why: 'many' };
    var gs = [], seen = {}, i, j;
    for (i = 0; i < list.length; i++) {
      var g = list[i] || {}, name = groupName(g.size), key = canonSize(name);
      if (!key || name.length > MAX_NAME) return { ok: false, why: 'name', at: i };
      if (seen[key] != null) return { ok: false, why: 'same', at: i, to: seen[key] };
      seen[key] = i;
      var none = blank(g.from) && blank(g.to), a = inch(g.from), b = inch(g.to);
      if (!none && (a == null || b == null)) return { ok: false, why: 'num', at: i, field: a == null ? 'from' : 'to' };
      if (!none && a > b) return { ok: false, why: 'range', at: i };
      gs.push({ size: name, key: key, from: none ? null : a, to: none ? null : b, also: alsoList(g.also), i: i });
    }
    var also = {};
    for (i = 0; i < gs.length; i++) {
      var own = gs[i], keep = [];
      for (j = 0; j < own.also.length; j++) {
        var s = own.also[j], k = canonSize(s);
        if (k === own.key) continue;
        if (seen[k] != null) return { ok: false, why: 'taken', at: own.i, to: seen[k], size: s };
        if (also[k] != null) return { ok: false, why: 'twice', at: own.i, to: also[k], size: s };
        also[k] = own.i; keep.push(s);
      }
      own.also = keep;
      if (own.from == null && !keep.length) return { ok: false, why: 'nothing', at: own.i };
    }
    var rg = gs.filter(function (x) { return x.from != null; }).sort(function (p, q) { return p.from - q.from; });
    for (j = 1; j < rg.length; j++) {
      if (rg[j].from <= rg[j - 1].to) return { ok: false, why: 'overlap', at: rg[j].i, to: rg[j - 1].i };
      var lo = LETTER.indexOf(rg[j - 1].key), hi = LETTER.indexOf(rg[j].key);
      if (lo >= 0 && hi >= 0 && hi < lo) return { ok: false, why: 'order', at: rg[j].i, to: rg[j - 1].i };
    }
    return { ok: true, sizes: copySizes(rg.concat(gs.filter(function (x) { return x.from == null; }))) };
  }
  // the groups sizes count in: the seller's own, or PakkaBill's when list is empty or not right. Returns them.
  function setSizes(list) {
    var c = list ? checkSizes(list) : null;
    SIZES = c && c.ok ? c.sizes : copySizes(SIZES0);
    BLOUSE = blouseRules(SIZES);
    GROUP = {}; ALSO = {};
    SIZES.forEach(function (g) { GROUP[canonSize(g.size)] = g.size; (g.also || []).forEach(function (s) { ALSO[canonSize(s)] = g.size; }); });
    return copySizes(SIZES);
  }
  function sizes() { return copySizes(SIZES); }
  function defaultSizes() { return copySizes(SIZES0); }
  setSizes(null);
  /* A size of just "Free Size" with the inches in the SKU ("BLOUSE-RED-26-30", "RB_30_34", "PNK 36 TO 40",
     "PGR3034"): the range from the SKU, like "30-34". Two numbers from 24 to 44, the second 2 to 8 more. */
  function skuRange(sku) {
    var u = String(sku || '').toUpperCase(), re = /(?:^|\D)(\d{2})(?:\s*(?:-|–|_|\/|\.|TO)\s*)?(\d{2})(?!\d)/g, m;
    while ((m = re.exec(u))) {
      var a = +m[1], b = +m[2];
      if (a >= 24 && b <= 44 && b - a >= 2 && b - a <= 8) return a + '-' + b;
      re.lastIndex = m.index + 1;
    }
    return '';
  }
  /* The number in a size written as a number: "32", "36 inch", "38 Alterable", "UK 7", "IND-6", "7.5", "100 cm",
     "Waist 30"; a range by its middle ("2-3 Years" 2.5, "Free-Size: 30-34" 32). Any other word ("32B", "XL",
     "0-6 Months") and it is not one: null. */
  var UNIT = { FREE: 1, SIZE: 1, FREESIZE: 1, ALTERABLE: 1, INCH: 1, INCHES: 1, IN: 1, BUST: 1, CHEST: 1, WAIST: 1, TO: 1,
    UK: 1, US: 1, EU: 1, IND: 1, INDIA: 1, CM: 1, AGE: 1, Y: 1, YR: 1, YRS: 1, YEAR: 1, YEARS: 1 };
  function sizeNumber(c) {
    var t = String(c || '').toUpperCase().match(/[A-Z]+|\d+(?:\.\d+)?/g) || [], nums = [];
    for (var i = 0; i < t.length; i++) {
      if (/^\d/.test(t[i])) nums.push(parseFloat(t[i]));
      else if (!UNIT[t[i]]) return null;
    }
    if (!nums.length || nums.length > 2) return null;
    return nums.length === 2 ? (nums[0] + nums[1]) / 2 : nums[0];
  }
  // the group a size counts in, or null (sku, optional: for a plain "Free Size", the inches written in the SKU)
  function blouseSize(sz, sku) {
    var c = canonSize(sz);
    if (!c) return null;
    if (GROUP[c]) return GROUP[c];
    if (ALSO[c]) return ALSO[c];
    if (c === 'FREE SIZE') { var r = skuRange(sku); return r ? blouseSize(r) : null; }
    var n = sizeNumber(c);
    if (n == null) return null;
    for (var i = 0; i < BLOUSE.length; i++) if (n >= BLOUSE[i][0] && n < BLOUSE[i][1]) return BLOUSE[i][2];
    return null;
  }
  // most pieces in sizes that a group turns into another size (with PakkaBill's groups: blouse inch sizes)
  function looksBlouse(items) {
    var all = 0, b = 0;
    items.forEach(function (it) { all += it.qty; var g = blouseSize(it.size, it.sku); if (g && canonSize(g) !== canonSize(it.size)) b += it.qty; });
    return all > 0 && b / all >= 0.5;
  }
  // items [{sku, size, qty}] -> SKU x size table. opt.blouse: sizes counted in their groups (L / XL / XXL...). opt.sort: 'most' | 'az'
  function packChart(items, opt) {
    opt = opt || {};
    var rows = {}, sp = {}, tot = {}, map = {}, grand = 0;
    items.forEach(function (it) {
      var raw = String(it.size || '').replace(/\s+/g, ' ').trim(), plain = showSize(canonSize(raw)) || '-';
      var col = (opt.blouse && blouseSize(raw, it.sku)) || plain, moved = canonSize(col) !== canonSize(plain), sr = moved && canonSize(raw) === 'FREE SIZE' && skuRange(it.sku);
      if (moved) { var mk = (sr ? raw + ' ' + sr + ' (SKU)' : raw) + SEP + col; map[mk] = (map[mk] || 0) + it.qty; }
      var g = skuKey(it.sku);
      if (!rows[g]) rows[g] = { sku: it.sku, cells: {}, total: 0 };
      (sp[g] = sp[g] || {})[it.sku] = (sp[g][it.sku] || 0) + 1;
      rows[g].cells[col] = (rows[g].cells[col] || 0) + it.qty; rows[g].total += it.qty;
      tot[col] = (tot[col] || 0) + it.qty; grand += it.qty;
    });
    if (opt.blouse) SIZES.forEach(function (g) { if (!tot[g.size]) tot[g.size] = 0; });
    var cols = Object.keys(tot).sort(function (a, b) { return (a === '-') - (b === '-') || sizeCmp(a, b); });
    var list = Object.keys(rows).map(function (g) {
      var r = rows[g]; r.sku = bestSku(sp[g], g); return r;
    });
    list.sort(function (a, b) { return (opt.sort === 'az' ? 0 : b.total - a.total) || skuCmp(a.sku, b.sku); });
    var mapped = Object.keys(map).map(function (k) { var p = k.split(SEP); return { from: p[0], to: p[1], pcs: map[k] }; })
      .sort(function (a, b) { return sizeCmp(a.to, b.to) || sizeCmp(a.from, b.from); });
    return { cols: cols, rows: list, totals: tot, grand: grand, mapped: mapped };
  }

  root.PBL = { words: words, lines: lines, parseLabel: parseLabel, parseManifest: parseManifest, checkManifest: checkManifest, canonSize: canonSize,
    showSize: showSize, sizeCmp: sizeCmp, skuCmp: skuCmp, itemCmp: itemCmp, sortLabels: sortLabels, pickList: pickList, isMixed: isMixed, labelSize: labelSize, courierOrder: courierOrder,
    skuKey: skuKey, pageKind: pageKind, platText: platText, platOf: platOf, pairInvoices: pairInvoices, sizeIn: sizeIn, manifestPage: manifestPage, pickCheck: pickCheck, blouseSize: blouseSize, skuRange: skuRange, looksBlouse: looksBlouse, packChart: packChart,
    sizes: sizes, setSizes: setSizes, checkSizes: checkSizes, defaultSizes: defaultSizes, groupName: groupName, sizeNumber: sizeNumber,
    LETTERS: LETTER.slice(), MAX_SIZES: MAX_SIZES, MAX_NAME: MAX_NAME };
})(typeof window !== 'undefined' ? window : this);
