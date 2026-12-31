// PakkaBill: any platform's sales or GST report on the GSTR-1 page, read by its columns.
// Meesho, Amazon and Flipkart GST reports are read as they are by the page. Any other file (Myntra,
// AJIO, JioMart, Snapdeal, Nykaa, Shopify or WooCommerce orders, an own website or shop's sales sheet)
// comes here: window.pbG1Map({ file, book, rows, h }) asks once which column holds what (most are
// guessed from their names and values), shows what will be read, and returns the rows in the page's
// own form. The choice is remembered for files laid out the same way. Nothing is ever sent anywhere.
// window.PBG1M is the engine (no DOM, tested in Node by test/gstr1map-audit.js).
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;

  /* ======================================================= engine (no DOM) */

  // Platforms a file can be read for. pan: the operator's PAN (only used to recognise its GSTIN in the
  // GST portal's TCS file; the GSTIN itself always comes from that file or from you). eco: false for
  // your own sales, which never go in Table 14.
  const PLATFORMS = [
    { key: 'myntra', name: 'Myntra', pan: 'AAECM9636P' },
    { key: 'ajio', name: 'AJIO', pan: 'AABCR1718E' },
    { key: 'jiomart', name: 'JioMart', pan: 'AABCR1718E' },
    { key: 'snapdeal', name: 'Snapdeal', pan: 'AABCJ8820B' },
    { key: 'nykaa', name: 'Nykaa', pan: 'AAFCN5072P' },
    { key: 'tatacliq', name: 'Tata CLiQ' },
    { key: 'firstcry', name: 'FirstCry' },
    { key: 'amazon', name: 'Amazon' },
    { key: 'flipkart', name: 'Flipkart' },
    { key: 'otherm', name: 'Other marketplace' },
    { key: 'website', name: 'Own website or shop', eco: false },
  ];
  const nameOf = (k) => (PLATFORMS.find((p) => p.key === k) || {}).name || k;
  // the platform a file is from, by its name or a column only that kind of file has
  function platformGuess(fileName, keys) {
    const n = String(fileName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const by = [['myntra', /myntra/], ['ajio', /ajio/], ['jiomart', /jiomart/], ['snapdeal', /snapdeal/], ['nykaa', /nykaa/],
      ['tatacliq', /tatacliq|cliq/], ['firstcry', /firstcry/], ['website', /shopify|woocommerce|ordersexport|wcorder|dukaan|instamojo/]];
    for (const [k, re] of by) if (re.test(n)) return k;
    const K = new Set(keys || []);
    if (K.has('lineitemquantity') || K.has('financialstatus') || K.has('shippingprovince')) return 'website';
    return '';
  }

  const key = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const RATES = [0, 0.25, 3, 5, 12, 18, 28, 40];

  // What each column can be. words: column names it goes by, best first (letters and digits only).
  // not: names it never is. need: has to be there (date and amount have alternatives, see problems()).
  const FIELDS = [
    { k: 'date', label: 'Invoice or order date', need: true,
      words: ['invoicedate', 'documentdate', 'buyerinvoicedate', 'orderdate', 'shipmentdate', 'dispatchdate', 'orderreleasedate', 'packeddate', 'transactiondate', 'createdat', 'paidat', 'orderedon', 'invoicedon', 'date'],
      not: /update|due|expected|promise|sla|birth|dob/ },
    { k: 'state', label: 'Customer state (place of supply)', need: true,
      words: ['placeofsupply', 'customerstate', 'customersstate', 'shiptostate', 'shippingstate', 'deliverystate', 'customerdeliverystate', 'destinationstate', 'billingstate', 'buyerstate', 'consigneestate', 'shippingprovincename', 'billingprovincename', 'shippingprovince', 'billingprovince', 'statename', 'state', 'pos'],
      not: /tax|sgst|utgst|status|amount|value|gstin/ },
    { k: 'taxable', label: 'Taxable value (before GST)',
      words: ['taxablevalue', 'taxableamount', 'totaltaxablevalue', 'totaltaxablesalevalue', 'taxable', 'taxexclusivegross', 'netamountexcltax', 'amountexcltax', 'amountexcludingtax', 'amountbeforetax', 'valuebeforetax', 'basevalue', 'basicamount', 'assessablevalue', 'principalamount', 'netsalesvalue'],
      not: /rate|percent|tcs|tds/ },
    { k: 'gross', label: 'Amount with GST',
      words: ['invoicevalue', 'invoiceamount', 'totalinvoicevalue', 'totalinvoiceamount', 'invoicetotal', 'totalamount', 'grossamount', 'grandtotal', 'ordertotal', 'orderamount', 'finalamount', 'sellingprice', 'totalsaleamount', 'saleamount', 'total', 'amount'],
      not: /tax|rate|percent|tcs|tds|commission|fee|discount|refund|shipping|mrp|unit/ },
    { k: 'tax', label: 'GST amount (all of it)',
      words: ['totaltaxamount', 'totaltax', 'taxamount', 'gstamount', 'totalgst', 'totalgstamount', 'taxes', 'tax', 'gst'],
      not: /rate|percent|igst|cgst|sgst|utgst|taxable|exclusive|exc|inclusive|incl|tcs|tds|gstin|number|cess|name/, amount: true },
    { k: 'igst', label: 'IGST amount', words: ['igstamount', 'igst', 'integratedtax', 'integratedtaxamount', 'igsttax'], not: /rate|percent/, amount: true },
    { k: 'cgst', label: 'CGST amount', words: ['cgstamount', 'cgst', 'centraltax', 'centraltaxamount', 'cgsttax'], not: /rate|percent/, amount: true },
    { k: 'sgst', label: 'SGST or UTGST amount', words: ['sgstamount', 'sgstutgstamount', 'sgstamountorutgstasapplicable', 'sgst', 'utgstamount', 'utgst', 'statetax', 'stateuttax', 'sgsttax'], not: /rate|percent/, amount: true },
    { k: 'rate', label: 'GST rate %', words: ['gstrate', 'taxrate', 'gstpercent', 'gstpercentage', 'taxpercent', 'taxpercentage', 'rateofgst', 'rateoftax', 'gst', 'rate'], not: /amount|value|code|igst|cgst|sgst|utgst/, rate: true },
    { k: 'hsn', label: 'HSN code', words: ['hsncode', 'hsnsaccode', 'hsnsac', 'hsnno', 'hsnnumber', 'hsn'], not: /desc/ },
    { k: 'qty', label: 'Quantity', words: ['quantity', 'qty', 'lineitemquantity', 'itemquantity', 'units', 'unitssold', 'noofitems'], not: /return|cancel|rate|price|amount/ },
    { k: 'inv', label: 'Invoice number', words: ['invoicenumber', 'invoiceno', 'invoiceid', 'invoicenum', 'buyerinvoiceid', 'documentnumber', 'documentno', 'docno', 'billnumber', 'billno'], not: /date|amount|value|type/ },
    { k: 'type', label: 'Type or status (finds returns and cancellations)', words: ['transactiontype', 'eventtype', 'eventsubtype', 'documenttype', 'ordertype', 'returntype', 'type', 'orderstatus', 'itemstatus', 'financialstatus', 'status'], not: /tax|payment|gstin|method/ },
    { k: 'bgst', label: 'Buyer GSTIN (sales to businesses)', words: ['buyergstin', 'customergstin', 'billtogstin', 'customergstnumber', 'buyergstnumber', 'gstinofbuyer', 'recipientgstin', 'customerbilltogstid', 'businessgstnumber', 'customergst'], not: /seller|supplier/ },
    { k: 'seller', label: 'Your GSTIN', words: ['sellergstin', 'suppliergstin', 'gstinofsupplier', 'yourgstin', 'merchantgstin', 'gstin'], not: /buyer|customer|recipient|operator|ecommerce|eco|billto|shipto/ },
    { k: 'order', label: 'Order ID', words: ['orderid', 'orderno', 'ordernumber', 'suborderid', 'suborderno', 'orderreleaseid', 'orderitemid', 'name'], not: /date|status|type|product/ },
    { k: 'desc', label: 'Product name', words: ['productname', 'producttitle', 'itemdescription', 'productdescription', 'description', 'title', 'lineitemname', 'itemname', 'productdetails', 'product'], not: /hsn|code|id$/ },
  ];
  const ORDER = ['inv', 'bgst', 'seller', 'date', 'hsn', 'igst', 'cgst', 'sgst', 'rate', 'tax', 'taxable', 'gross', 'qty', 'state', 'type', 'order', 'desc'];

  const num = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    let s = String(v == null ? '' : v).trim(), neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    const n = parseFloat(s.replace(/[,₹\s]|Rs\.?|INR/gi, ''));
    return Number.isFinite(n) ? (neg ? -Math.abs(n) : n) : 0;
  };
  const blank = (v) => v == null || String(v).trim() === '';
  const r2 = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
  // a value that is a GST rate: 18, 18%, 0.18
  const asRate = (v) => {
    if (blank(v)) return null;
    let n = num(v);
    if (n > 0 && n <= 0.5) n *= 100;
    return RATES.some((r) => Math.abs(r - n) < 0.01) ? n : null;
  };

  // Header row: among the first 20 rows, the one with most text cells that read like column names.
  function headerRow(rows) {
    let best = -1, score = 0;
    const words = new Set(FIELDS.flatMap((f) => f.words));
    for (let i = 0; i < Math.min((rows || []).length, 20); i++) {
      const r = rows[i] || [];
      const text = r.filter((c) => typeof c === 'string' && /[a-z]/i.test(c) && c.trim().length <= 60).length;
      const known = r.filter((c) => typeof c === 'string' && (words.has(key(c)) || FIELDS.some((f) => f.words.some((w) => w.length >= 6 && key(c).includes(w))))).length;
      const s = text + 2 * known;
      if (text >= 3 && s > score) { best = i; score = s; }
    }
    return best;
  }
  const dataRows = (rows, hi) => (rows || []).slice(hi + 1).filter((r) => (r || []).some((c) => !blank(c)));

  // Guesses which column is which: by name first (exact, then starting with, then containing a long
  // word), with each column used once, then checked against the values (a rate column holds rates,
  // amounts hold numbers, the state column holds states).
  function guess(headers, rows, H) {
    const keys = (headers || []).map(key), used = new Set(), out = {};
    const sample = (rows || []).slice(0, 200);
    const col = (i) => sample.map((r) => (r || [])[i]).filter((v) => !blank(v));
    const numeric = (i) => { const v = col(i); return v.length > 0 && v.filter((x) => typeof x === 'number' || /^\(?-?[\d,₹\s.]+\)?$/.test(String(x).trim())).length >= v.length * 0.8; };
    const rateLike = (i) => { const v = col(i); return v.length > 0 && v.filter((x) => asRate(x) != null).length >= v.length * 0.9; };
    const stateLike = (i) => { const v = col(i).slice(0, 60); return v.length > 0 && v.filter((x) => stateOf(x, H)).length >= v.length * 0.6; };
    for (const k of ORDER) {
      const f = FIELDS.find((x) => x.k === k);
      let best = -1, bs = 0;
      keys.forEach((hk, i) => {
        if (!hk || used.has(i) || (f.not && f.not.test(hk))) return;
        let s = 0;
        f.words.forEach((w, j) => {
          const t = hk === w ? 300 - j : hk.startsWith(w) && w.length >= 3 ? 200 - j : w.length >= 6 && hk.includes(w) ? 100 - j : 0;
          if (t > s) s = t;
        });
        if (!s) return;
        if (f.rate && !rateLike(i)) return;
        if ((f.amount || k === 'taxable' || k === 'gross') && (!numeric(i) || rateLike(i) && k === 'tax')) return;
        if (k === 'state' && sample.length && !stateLike(i)) return;
        if (s > bs) { bs = s; best = i; }
      });
      if (best >= 0) { out[k] = best; used.add(best); }
    }
    // no column called a state: a column whose values are states
    if (out.state == null && sample.length) {
      const i = keys.findIndex((hk, j) => hk && !used.has(j) && !numeric(j) && stateLike(j));
      if (i >= 0) { out.state = i; used.add(i); }
    }
    return out;
  }

  // Indian states and union territories as the GST code, from a name, a code or a short form.
  const ABBR = { AN: '35', AP: '37', AR: '12', AS: '18', BR: '10', CH: '04', CG: '22', CT: '22', DN: '26', DD: '26', DH: '26', DL: '07', GA: '30', GJ: '24', HR: '06', HP: '02', JK: '01', JH: '20', KA: '29', KL: '32', LA: '38', LD: '31', MP: '23', MH: '27', MN: '14', ML: '17', MZ: '15', NL: '13', OR: '21', OD: '21', PY: '34', PB: '03', RJ: '08', SK: '11', TN: '33', TG: '36', TS: '36', TR: '16', UP: '09', UK: '05', UT: '05', WB: '19' };
  let NAMES = null;
  function stateOf(v, H) {
    const s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (H && H.state) { const c = H.state(s); if (c) return c; }
    const a = /^(?:IN[-\s])?([A-Za-z]{2})$/.exec(s);
    if (a && ABBR[a[1].toUpperCase()]) return ABBR[a[1].toUpperCase()];
    if (!(H && H.state)) {
      const m = /^(\d{2})(?!\d)/.exec(s);
      const ST = (root.PBG1 && root.PBG1.STATES) || {};
      if (m && ST[m[1]]) return m[1];
      if (!NAMES) { NAMES = new Map(); Object.entries(ST).forEach(([c, n]) => NAMES.set(key(n.replace(/&/g, ' and ')), c)); }
      return NAMES.get(key(s.replace(/&/g, ' and '))) || '';
    }
    return '';
  }

  const MONS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const p2 = (n) => String(n).padStart(2, '0');
  // a date as YYYY-MM-DD: the page's own reader first, then names of months ("12-Aug-2024", "Aug 12, 2024")
  function dateOf(v, H) {
    if (blank(v)) return '';
    const d = H && H.date ? H.date(v) : (v instanceof Date && !Number.isNaN(v.getTime()) ? `${v.getFullYear()}-${p2(v.getMonth() + 1)}-${p2(v.getDate())}` : '');
    if (d) return d;
    const s = String(v).trim();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m) return `${m[1]}-${p2(+m[2])}-${p2(+m[3])}`;
    m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(s);
    if (m) return `${m[3]}-${p2(+m[2])}-${p2(+m[1])}`;
    const yr = (y) => (y.length === 2 ? 2000 + +y : +y);
    m = /^(\d{1,2})[\s\-/.]+([A-Za-z]{3,9})\.?[\s\-/.,]+(\d{4}|\d{2})\b/.exec(s);
    if (m && MONS[m[2].slice(0, 3).toLowerCase()]) return `${yr(m[3])}-${p2(MONS[m[2].slice(0, 3).toLowerCase()])}-${p2(+m[1])}`;
    m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})\b/.exec(s);
    if (m && MONS[m[1].slice(0, 3).toLowerCase()]) return `${m[3]}-${p2(MONS[m[1].slice(0, 3).toLowerCase()])}-${p2(+m[2])}`;
    m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/.exec(s);
    if (m) return `${2000 + +m[3]}-${p2(+m[2])}-${p2(+m[1])}`;
    // a month alone ("2024-08", "Aug-2024", "August 2024"): its first day
    m = /^(\d{4})-(\d{1,2})$/.exec(s);
    if (m && +m[2] >= 1 && +m[2] <= 12) return `${m[1]}-${p2(+m[2])}-01`;
    m = /^([A-Za-z]{3,9})[\s\-/.,']+(\d{4})$/.exec(s);
    if (m && MONS[m[1].slice(0, 3).toLowerCase()]) return `${m[2]}-${p2(MONS[m[1].slice(0, 3).toLowerCase()])}-01`;
    return '';
  }

  // Values of the type or status column, and what each one means: 'sale', 'return' or 'skip' (left out).
  // On a type column (one row for each sale and each return, as tax reports have) a return or refund is
  // a return. On a status column (one row per order with where it ended up, as Shopify or WooCommerce
  // orders have) a refunded or returned order netted to nothing, so it is left out, like an order
  // cancelled before it shipped (no invoice). Minus amounts always take a sale back, so they are returns.
  // Pending payment (cash on delivery) is still a sale.
  const typeKey = (v) => String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ' ');
  function defaultKind(v, negShare, isStatus) {
    const t = typeKey(v).replace(/[^a-z]/g, '');
    if (/returncancel|returnreversal|cancelledreturn|rtocancel|partial/.test(t)) return 'sale';
    if (/return|refund|rto|creditnote|credit|reversal|reversed/.test(t)) return negShare >= 0.5 || !isStatus ? 'return' : 'skip';
    if (/cancel|void|fail|abandon|draft|unfulfil|declin|reject/.test(t)) return negShare >= 0.5 ? 'return' : 'skip';
    return 'sale';
  }
  const isStatusCol = (header) => /status|state$/.test(key(header)) && !/type/.test(key(header));
  function typeValues(rows, ci, amountCol, isStatus) {
    const m = new Map();
    (rows || []).forEach((r) => {
      const raw = (r || [])[ci], k = typeKey(raw);
      const e = m.get(k) || { v: k, label: String(raw == null ? '' : raw).trim() || '(blank)', n: 0, neg: 0 };
      e.n++;
      if (amountCol != null && amountCol >= 0 && num((r || [])[amountCol]) < 0) e.neg++;
      m.set(k, e);
    });
    return [...m.values()].sort((a, b) => b.n - a.n).map((e) => ({ ...e, kind: defaultKind(e.v, e.neg / Math.max(1, e.n), isStatus) }));
  }

  // What is missing before a file can be read with this choice (empty when it can).
  function problems(M) {
    const c = M.cols || {}, f = M.fixed || {}, has = (k) => c[k] != null && c[k] >= 0, out = [];
    if (!M.source) out.push('Choose the platform this file is from.');
    if (!has('date') && !f.month) out.push('Choose the date column, or the month every row is for.');
    if (!has('state')) out.push('Choose the customer state column (the place of supply).');
    if (!has('taxable') && !has('gross')) out.push('Choose the taxable value column, or the amount with GST.');
    const taxCols = has('tax') || has('igst') || has('cgst') || has('sgst'), rate = has('rate') || f.rate != null;
    if (!taxCols && !rate) out.push('Choose the GST amount or the GST rate column, or the rate every row has.');
    return out;
  }

  // Reads the rows with the choice M = { source, cols: { field: column }, fixed: { rate, hsn, month },
  // kinds: { typeValue: 'sale'|'return'|'skip' } }. H: the page's readers (date, state, gstin, rate),
  // each optional. Returns { tcs, docs, left, months, ... } with tcs rows as the page reads them.
  function read(rows, M, H) {
    H = H || {};
    const c = M.cols || {}, F = M.fixed || {}, K = M.kinds || {}, has = (k) => c[k] != null && c[k] >= 0;
    const tcs = [], left = { skip: 0, zero: 0, nodate: 0 }, desc = new Map();
    const gst = (v) => { const s = String(v == null ? '' : v).toUpperCase().replace(/[^0-9A-Z]/g, ''); return H.gstin ? H.gstin(s) : (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s) ? s : ''); };
    const snap = (rate, tx, tax) => {
      if (H.rate) return H.rate([rate || 0], tx, tax);
      let r = rate || (tx ? Math.abs(tax) / Math.abs(tx) * 100 : 0);
      return r ? RATES.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a), RATES[0]) : 0;
    };
    const text = (v) => (v == null ? '' : v instanceof Date ? dateOf(v, H) : String(v).trim());
    (rows || []).forEach((r) => {
      r = r || [];
      if (!r.some((x) => !blank(x))) return;
      const get = (k) => (has(k) ? r[c[k]] : '');
      let choice = 'sale';
      if (has('type')) {
        const tv = typeKey(get('type')), a = has('taxable') ? get('taxable') : has('gross') ? get('gross') : get('tax');
        choice = K[tv] || defaultKind(tv, num(a) < 0 ? 1 : 0, !!F.status);
      }
      if (choice === 'skip') { left.skip++; return; }
      const rr = get('rate'), rn = num(rr);
      const rv = has('rate') && !blank(rr) ? (asRate(rr) != null ? asRate(rr) : rn > 0 && rn <= 0.5 ? rn * 100 : rn) : (F.rate != null && F.rate !== '' ? +F.rate : null);
      let tx = has('taxable') && !blank(get('taxable')) ? num(get('taxable')) : null;
      let tax = has('tax') && !blank(get('tax')) ? num(get('tax')) : has('igst') || has('cgst') || has('sgst') ? num(get('igst')) + num(get('cgst')) + num(get('sgst')) : null;
      const g = has('gross') && !blank(get('gross')) ? num(get('gross')) : null;
      // no amount at all: not a row of its own (a Shopify order's second product, a sub-total line)
      if (tx == null && g == null && (tax == null || !['tax', 'igst', 'cgst', 'sgst'].some((k) => has(k) && !blank(get(k))))) return;
      if (tx == null) {
        if (g == null) { left.zero++; return; }
        if (tax != null) tx = g - tax;
        else if (rv != null) { tx = g / (1 + rv / 100); tax = g - tx; }
        else { left.zero++; return; }
      }
      if (tax == null) tax = rv != null ? tx * rv / 100 : 0;
      tx = r2(tx); tax = r2(tax);
      if (Math.abs(tx) < 0.005 && Math.abs(tax) < 0.005) { left.zero++; return; }
      const neg = tx < 0 || (!tx && tax < 0);
      const kind = choice === 'return' || neg ? 'returns' : 'sales';
      let date = has('date') ? dateOf(get('date'), H) : '';
      const period = date ? date.slice(0, 7) : F.month || '';
      if (!period) { left.nodate++; return; }
      const stateRaw = text(get('state')), inv = text(get('inv')), hsn = (text(get('hsn')) || String(F.hsn || '')).replace(/\D/g, '');
      const item = text(get('desc'));
      if (hsn && item && !desc.has(hsn)) desc.set(hsn, item);
      tcs.push({
        kind, source: M.source, bucket: 'main', itemDesc: item, exempt: false,
        buyerGstin: gst(get('bgst')), invNo: inv, invDate: date,
        cnNo: kind === 'returns' ? inv : '', cnDate: kind === 'returns' ? date : '',
        gstin: gst(get('seller')), etin: '', order: text(get('order')), hsn,
        qty: Math.abs(num(get('qty'))) || 1, rate: snap(rv, tx, tax),
        taxable: Math.abs(tx), tax: Math.abs(tax), total: g != null ? Math.abs(r2(g)) : r2(Math.abs(tx) + Math.abs(tax)),
        stateRaw, pos: stateOf(stateRaw, H), period,
      });
    });
    const sum = (k) => { const x = tcs.filter((t) => t.kind === k); return { n: x.length, taxable: r2(x.reduce((a, t) => a + t.taxable, 0)), tax: r2(x.reduce((a, t) => a + t.tax, 0)) }; };
    return {
      tcs, left, sales: sum('sales'), returns: sum('returns'),
      noState: tcs.filter((t) => !t.pos).length, b2b: tcs.filter((t) => t.buyerGstin && t.invNo).length,
      months: [...new Set(tcs.map((t) => t.period))].sort(),
      docs: [...desc].map(([h, d]) => ({ source: M.source, type: 'desc', order: '', hsn: h, number: '', date: '', desc: d })),
    };
  }

  // Files laid out the same way share their column names (in any order).
  const sigOf = (headers) => [...new Set((headers || []).map(key).filter(Boolean))].sort().join('|');
  // A choice kept by column names, so a file with its columns in another order still reads.
  function toSaved(M, headers) {
    const ks = (headers || []).map(key), cols = {};
    Object.entries(M.cols || {}).forEach(([k, i]) => { if (i != null && i >= 0 && ks[i]) cols[k] = ks[i]; });
    return { source: M.source, cols, fixed: { ...(M.fixed || {}) }, kinds: { ...(M.kinds || {}) } };
  }
  function fromSaved(s, headers) {
    const ks = (headers || []).map(key), cols = {};
    Object.entries((s && s.cols) || {}).forEach(([k, hk]) => { const i = ks.indexOf(hk); if (i >= 0) cols[k] = i; });
    return { source: (s && s.source) || '', cols, fixed: { ...((s && s.fixed) || {}) }, kinds: { ...((s && s.kinds) || {}) } };
  }

  root.PBG1M = { PLATFORMS, FIELDS, nameOf, platformGuess, headerRow, dataRows, guess, typeValues, defaultKind, isStatusCol, problems, read, sigOf, toSaved, fromSaved, stateOf, dateOf, asRate, key };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PBG1M;
  if (typeof document === 'undefined') return;

  /* ======================================================= dialog */

  const STORE = 'pb-g1map';
  const loadAll = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } };
  function saveOne(sig, saved) {
    try {
      const all = loadAll();
      all[sig] = { ...saved, at: Date.now() };
      const keep = Object.entries(all).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 30);
      localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(keep)));
    } catch (e) { /* ignore */ }
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const inr = (n) => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = (p) => (/^\d{4}-\d{2}$/.test(p) ? `${MON[+p.slice(5, 7) - 1]} ${p.slice(0, 4)}` : p);
  const KIND_LABEL = { sale: 'Sale', return: 'Return', skip: 'Leave out' };

  const CSS = `
.g1m-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:1100;display:grid;place-items:center;padding:16px}
.g1m{background:var(--paper,#fff);color:var(--ink,#111);border-radius:14px;width:min(760px,100%);max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 20px 50px rgba(0,0,0,.35);font-size:14px}
.g1m:focus{outline:none}
.g1m-hd{display:flex;gap:12px;align-items:flex-start;padding:16px 18px 6px}
.g1m-hd h2{margin:0;font-size:18px;line-height:1.3;flex:1;overflow-wrap:anywhere}
.g1m-x{border:0;background:none;font-size:24px;line-height:1;cursor:pointer;color:var(--ink-2,#555);padding:2px 6px;border-radius:6px}
.g1m-bd{padding:0 18px 8px}
.g1m-bd>p{margin:4px 0 12px;color:var(--ink-2,#555)}
.g1m-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;margin:0 0 12px}
.g1m-f{display:flex;flex-direction:column;gap:4px;min-width:0}
.g1m-f>span{font-weight:600;font-size:13px}
.g1m-f>span em{font-style:normal;color:var(--red,#b91c1c);font-weight:600}
.g1m-f select,.g1m-f input{font:inherit;padding:8px 10px;border:1px solid var(--rule,#ccc);border-radius:8px;background:var(--paper,#fff);color:inherit;min-width:0;width:100%;box-sizing:border-box}
.g1m-f small{color:var(--ink-2,#555);font-size:12px}
.g1m-or{display:flex;gap:8px;align-items:center}
.g1m-or>select,.g1m-or>input{flex:1}
.g1m-sec{margin:14px 0 6px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-2,#555)}
.g1m-kinds{width:100%;border-collapse:collapse;margin:0 0 10px}
.g1m-kinds td{padding:5px 6px;border-bottom:1px solid var(--rule-soft,#eee);vertical-align:middle}
.g1m-kinds td:first-child{overflow-wrap:anywhere}
.g1m-kinds select{font:inherit;padding:6px 8px;border:1px solid var(--rule,#ccc);border-radius:8px;background:var(--paper,#fff);color:inherit}
.g1m-prob{margin:8px 0;padding:10px 12px;border-radius:8px;background:var(--red-soft,#fef2f2);color:var(--red,#b91c1c)}
.g1m-prob ul{margin:0;padding-left:18px}
.g1m-sum{margin:8px 0;padding:10px 12px;border-radius:8px;background:var(--green-soft,#f0fdf4)}
.g1m-tw{overflow:auto;margin:6px 0 4px;border:1px solid var(--rule-soft,#eee);border-radius:8px}
.g1m-tw table{border-collapse:collapse;width:100%;font-size:12.5px}
.g1m-tw th,.g1m-tw td{padding:5px 8px;border-bottom:1px solid var(--rule-soft,#eee);text-align:right;white-space:nowrap}
.g1m-tw th:first-child,.g1m-tw td:first-child,.g1m-tw .l{text-align:left}
.g1m-ft{display:flex;justify-content:flex-end;gap:10px;padding:10px 18px 18px;flex-wrap:wrap}
.g1m-ft button{border-radius:8px;padding:11px 18px;font:600 15px/1 inherit;cursor:pointer;border:1px solid var(--rule,#ccc);background:var(--paper,#fff);color:inherit}
.g1m-ft .go{border:0;background:#2563eb;color:#fff}
.g1m-ft .go[disabled]{opacity:.5;cursor:not-allowed}
@media (max-width:560px){.g1m-grid{grid-template-columns:1fr}.g1m-hd{padding:14px 14px 6px}.g1m-bd{padding:0 14px 8px}.g1m-ft{padding:10px 14px 14px}}
`;
  function style() {
    if (document.getElementById('g1m-css')) return;
    const s = document.createElement('style'); s.id = 'g1m-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  // One dialog at a time. Files added in the same go as one whose columns were just chosen (or that was
  // cancelled), with the same columns, are read the same way (or not added) without asking again; a
  // file added later always shows the choice, filled in as last time.
  let queue = Promise.resolve();
  const recent = new Map(); // sig -> { saved, at, name, cancel }

  function sheetsOf(job) {
    const out = [];
    ((job.book && job.book.SheetNames) || []).forEach((name) => {
      let rows = [];
      try { rows = job.rows(name) || []; } catch (e) { rows = []; }
      const hi = headerRow(rows);
      if (hi < 0) return;
      const headers = (rows[hi] || []).map((h) => String(h == null ? '' : h).trim());
      const data = dataRows(rows, hi);
      if (data.length) out.push({ name, hi, headers, data });
    });
    return out.sort((a, b) => b.data.length - a.data.length);
  }

  function result(job, M, sh, picked) {
    const R = read(sh.data, M, job.h);
    const top = job.h && job.h.top ? job.h.top : (a) => a[0] || '';
    const bits = [];
    if (R.left.skip) bits.push(`${R.left.skip} cancelled or left-out ${R.left.skip === 1 ? 'row' : 'rows'}`);
    if (R.left.zero) bits.push(`${R.left.zero} ${R.left.zero === 1 ? 'row' : 'rows'} with no amount`);
    if (R.left.nodate) bits.push(`${R.left.nodate} ${R.left.nodate === 1 ? 'row' : 'rows'} with no date`);
    const note = `Read by its columns as ${nameOf(M.source)}${picked ? ` (the same columns as ${picked})` : ''}.${bits.length ? ' Left out: ' + bits.join(', ') + '.' : ''}`;
    return { ...job.file, source: M.source, kind: 'mixed', tcs: R.tcs, docs: R.docs, note, cancelled: [], period: top(R.tcs.map((t) => t.period)), message: '' };
  }

  function pbG1Map(job) {
    const queuedAt = Date.now();
    const run = () => new Promise((done) => {
      const sheets = sheetsOf(job);
      if (!sheets.length) { done({ message: 'No table with column names was found in this file. Use the sales or GST report exactly as downloaded.' }); return; }
      let sh = sheets[0];
      const sig = () => sigOf(sh.headers);
      // same layout as a file chosen while this one was waiting: the same choice
      const rc = recent.get(sig());
      if (rc && rc.at >= queuedAt) {
        if (rc.cancel) { done({ message: 'Not added: its columns were not chosen. Add the file again to choose them.' }); return; }
        done(result(job, fromSaved(rc.saved, sh.headers), sh, rc.name)); return;
      }
      style();
      const before = document.activeElement;
      const ov = document.createElement('div');
      ov.className = 'g1m-ov';
      let M = null;
      const start = () => {
        const saved = loadAll()[sig()];
        if (saved) { M = fromSaved(saved, sh.headers); return; }
        M = { source: platformGuess(job.file && job.file.name, sh.headers.map(key)), cols: guess(sh.headers, sh.data, job.h), fixed: {}, kinds: {} };
      };
      start();
      const letter = (i) => { let s = ''; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
      const colName = (i) => { const h = sh.headers[i]; return sh.headers.filter((x) => x === h).length > 1 ? `${h} (column ${letter(i)})` : h; };
      const fieldsHtml = () => FIELDS.map((f) => {
        const v = M.cols[f.k] != null ? M.cols[f.k] : -1;
        const opts = `<option value="-1">${f.need ? 'Choose a column' : 'Not in this file'}</option>` + sh.headers.map((h, i) => h ? `<option value="${i}"${i === v ? ' selected' : ''}>${esc(colName(i))}</option>` : '').join('');
        let extra = '';
        if (f.k === 'rate') extra = `<select data-fix="rate" aria-label="Or the GST rate of every row"><option value="">or every row is…</option>${RATES.map((r) => `<option value="${r}"${M.fixed.rate !== undefined && M.fixed.rate !== '' && +M.fixed.rate === r ? ' selected' : ''}>${r}%</option>`).join('')}</select>`;
        if (f.k === 'hsn') extra = `<input data-fix="hsn" inputmode="numeric" maxlength="8" placeholder="or one HSN for all" value="${esc(M.fixed.hsn || '')}" aria-label="Or one HSN code for every row">`;
        if (f.k === 'date') extra = `<input type="month" data-fix="month" value="${esc(M.fixed.month || '')}" aria-label="Or the month every row is for" title="Month for rows with no date">`;
        return `<label class="g1m-f"><span>${esc(f.label)}${f.need ? ' <em>*</em>' : ''}</span>${extra ? `<span class="g1m-or"><select data-col="${f.k}">${opts}</select>${extra}</span>` : `<select data-col="${f.k}">${opts}</select>`}</label>`;
      }).join('');
      const amtCol = () => (M.cols.taxable >= 0 ? M.cols.taxable : M.cols.gross >= 0 ? M.cols.gross : M.cols.tax);
      // the meaning of every value of the type column, as shown (kept when the file is read)
      const fillKinds = (reset) => {
        if (reset) M.kinds = {};
        if (!(M.cols.type >= 0)) { M.fixed.status = false; return; }
        M.fixed.status = isStatusCol(sh.headers[M.cols.type]);
        typeValues(sh.data, M.cols.type, amtCol(), M.fixed.status).forEach((t) => { if (!M.kinds[t.v]) M.kinds[t.v] = t.kind; });
      };
      const kindsHtml = () => {
        if (!(M.cols.type >= 0)) return '';
        const tv = typeValues(sh.data, M.cols.type, amtCol(), M.fixed.status);
        if (tv.length > 25) return `<p class="g1m-prob">The "${esc(sh.headers[M.cols.type])}" column has ${tv.length} different values, so it is not a type or status column. Choose another one, or "Not in this file".</p>`;
        return `<div class="g1m-sec">What each ${esc(sh.headers[M.cols.type])} means</div><table class="g1m-kinds"><tbody>${tv.map((t) => {
          const k = M.kinds[t.v] || t.kind;
          return `<tr><td>${esc(t.label)}</td><td>${t.n} ${t.n === 1 ? 'row' : 'rows'}${t.neg ? `, ${t.neg} with minus amounts` : ''}</td><td><select data-kind="${esc(t.v)}" aria-label="${esc(t.label)} counts as">${['sale', 'return', 'skip'].map((x) => `<option value="${x}"${x === k ? ' selected' : ''}>${KIND_LABEL[x]}</option>`).join('')}</select></td></tr>`;
        }).join('')}</tbody></table>`;
      };
      const previewHtml = () => {
        const P = problems(M);
        if (P.length) return `<div class="g1m-prob"><ul>${P.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>`;
        const R = read(sh.data, M, job.h);
        if (!R.tcs.length) return `<div class="g1m-prob">No row has an amount with these columns. Check the amount columns.</div>`;
        const left = R.left.skip + R.left.zero + R.left.nodate;
        const sample = R.tcs.slice(0, 6);
        return `<div class="g1m-sum"><b>${R.sales.n} ${R.sales.n === 1 ? 'sale' : 'sales'}</b> ${inr(R.sales.taxable)} taxable, GST ${inr(R.sales.tax)} · <b>${R.returns.n} ${R.returns.n === 1 ? 'return' : 'returns'}</b> ${inr(R.returns.taxable)}${R.b2b ? ` · ${R.b2b} to businesses (B2B)` : ''}<br>
          ${esc(R.months.map(monthLabel).join(', '))}${left ? ` · ${left} ${left === 1 ? 'row' : 'rows'} left out` : ''}${R.noState ? ` · <span style="color:var(--red,#b91c1c)">${R.noState} with a state that could not be read</span>` : ''}</div>
          <div class="g1m-tw"><table><thead><tr><th class="l">Date</th><th class="l">State</th><th>Taxable</th><th>Rate</th><th>GST</th><th class="l">HSN</th><th class="l">Counts as</th></tr></thead><tbody>${sample.map((t) => `<tr><td class="l">${esc(t.invDate || t.period)}</td><td class="l">${esc(t.stateRaw)}${t.pos ? '' : ' ⚠'}</td><td>${inr(t.taxable)}</td><td>${t.rate}%</td><td>${inr(t.tax)}</td><td class="l">${esc(t.hsn || '—')}</td><td class="l">${t.kind === 'returns' ? 'Return' : 'Sale'}</td></tr>`).join('')}</tbody></table></div>`;
      };
      const draw = () => {
        ov.innerHTML = `<div class="g1m" role="dialog" aria-modal="true" aria-labelledby="g1m-h" tabindex="-1">
          <div class="g1m-hd"><h2 id="g1m-h">Read ${esc(job.file && job.file.name || 'this file')}</h2><button type="button" class="g1m-x" data-x aria-label="Cancel">×</button></div>
          <div class="g1m-bd"><p>This is not a Meesho, Amazon or Flipkart GST report, so tell PakkaBill once which column holds what. Most are already picked from their names; check them. Files with the same columns are read the same way next time.</p>
            <div class="g1m-grid">
              <label class="g1m-f"><span>Platform <em>*</em></span><select data-src><option value="">Choose…</option>${PLATFORMS.map((p) => `<option value="${p.key}"${p.key === M.source ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select><small>${M.source === 'website' ? 'Your own sales: no operator, never in Table 14.' : M.source ? 'Sales through an operator that collects TCS (Table 14).' : 'Where these sales were made.'}</small></label>
              ${sheets.length > 1 ? `<label class="g1m-f"><span>Sheet</span><select data-sheet>${sheets.map((s, i) => `<option value="${i}"${s === sh ? ' selected' : ''}>${esc(s.name)} (${s.data.length} rows)</option>`).join('')}</select></label>` : `<div class="g1m-f"><span>Rows</span><small>${sh.data.length} rows on "${esc(sh.name)}", column names on row ${sh.hi + 1}</small></div>`}
            </div>
            <div class="g1m-sec">Columns</div>
            <div class="g1m-grid" data-fields>${fieldsHtml()}</div>
            <div data-kinds>${kindsHtml()}</div>
            <div class="g1m-sec">What will be read</div>
            <div data-prev aria-live="polite">${previewHtml()}</div>
          </div>
          <div class="g1m-ft"><button type="button" data-x>Cancel</button><button type="button" class="go" data-go${problems(M).length ? ' disabled' : ''}>Read this file</button></div></div>`;
      };
      const refresh = (kinds) => {
        if (kinds) ov.querySelector('[data-kinds]').innerHTML = kindsHtml();
        ov.querySelector('[data-prev]').innerHTML = previewHtml();
        ov.querySelector('[data-go]').disabled = problems(M).length > 0;
        const hint = ov.querySelector('[data-src] + small');
        if (hint) hint.textContent = M.source === 'website' ? 'Your own sales: no operator, never in Table 14.' : M.source ? 'Sales through an operator that collects TCS (Table 14).' : 'Where these sales were made.';
      };
      const close = (val) => {
        document.removeEventListener('keydown', onKey, true);
        ov.remove();
        if (before && before.focus) try { before.focus(); } catch (e) { /* ignore */ }
        done(val);
      };
      const cancel = () => { recent.set(sig(), { cancel: true, at: Date.now() }); close({ message: 'Not added: its columns were not chosen. Add the file again to choose them.' }); };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); cancel(); return; }
        if (e.key !== 'Tab') return;
        const f = [...ov.querySelectorAll('button,select,input')].filter((x) => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      };
      ov.addEventListener('change', (e) => {
        const t = e.target;
        if (t.matches('[data-src]')) { M.source = t.value; refresh(false); return; }
        if (t.matches('[data-sheet]')) { sh = sheets[+t.value] || sh; start(); fillKinds(false); draw(); ov.querySelector('[data-sheet]').focus(); return; }
        if (t.matches('[data-col]')) {
          const k = t.getAttribute('data-col'), i = +t.value;
          if (i >= 0) Object.keys(M.cols).forEach((x) => { if (x !== k && M.cols[x] === i) { M.cols[x] = -1; const o = ov.querySelector(`[data-col="${x}"]`); if (o) o.value = '-1'; } });
          M.cols[k] = i;
          if (k === 'type') fillKinds(true);
          refresh(k === 'type' || k === 'taxable' || k === 'gross');
          return;
        }
        if (t.matches('[data-fix]')) { const k = t.getAttribute('data-fix'); M.fixed[k] = k === 'rate' ? (t.value === '' ? undefined : +t.value) : k === 'hsn' ? t.value.replace(/\D/g, '') : t.value; refresh(false); return; }
        if (t.matches('[data-kind]')) { M.kinds[t.getAttribute('data-kind')] = t.value; refresh(false); }
      });
      ov.addEventListener('input', (e) => { if (e.target.matches('[data-fix="hsn"]')) { M.fixed.hsn = e.target.value.replace(/\D/g, ''); refresh(false); } });
      ov.addEventListener('click', (e) => {
        if (e.target === ov || e.target.closest('[data-x]')) { cancel(); return; }
        if (e.target.closest('[data-go]') && !problems(M).length) {
          fillKinds(false);
          const saved = toSaved(M, sh.headers);
          saveOne(sig(), saved);
          recent.set(sig(), { saved, at: Date.now(), name: job.file && job.file.name });
          close(result(job, M, sh, ''));
        }
      });
      fillKinds(false);
      draw();
      document.body.appendChild(ov);
      document.addEventListener('keydown', onKey, true);
      const d = ov.querySelector('.g1m');
      if (d) d.focus();
    });
    const p = queue.then(run, run);
    queue = p.catch(() => null);
    return p;
  }
  root.pbG1Map = pbG1Map;
})();
