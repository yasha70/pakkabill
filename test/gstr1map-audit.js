// Checks of the GSTR-1 column picker (gstr1map.js, window.PBG1M): guessing which column is which for a
// marketplace tax report, a Shopify orders export and a shop's own sales sheet; reading sales, returns,
// cancellations, B2B rows, states (names, codes, short forms) and dates; what is missing before a file
// can be read; remembering a choice when the columns move; and that the GSTR-1 page hands unknown files
// to it. Run: node test/gstr1map-audit.js   (exits 1 on any failure)
'use strict';
const fs = require('fs');
const path = require('path');
require('../src/tools/gstr1check.js'); // state names (window.PBG1.STATES)
const M = require('../src/tools/gstr1map.js');

let fails = 0, checks = 0;
function ok(cond, what, detail) { checks++; if (!cond) { fails++; console.log('FAIL  ' + what + (detail ? '  ' + detail : '')); } }
function eq(a, b, what) { const A = JSON.stringify(a), B = JSON.stringify(b); ok(A === B, what, `expected ${B}, got ${A}`); }
const named = (headers, g) => Object.fromEntries(Object.entries(g).map(([k, i]) => [k, headers[i]]));

/* ---------------- a marketplace tax report (one row per sale or return) ---------------- */
const mkHead = ['Seller GSTIN', 'Order Release Id', 'Invoice Number', 'Invoice Date', 'HSN Code', 'Product Description', 'Quantity', 'Taxable Value',
  'IGST Rate', 'IGST Amount', 'CGST Rate', 'CGST Amount', 'SGST Rate', 'SGST Amount', 'Total Invoice Value', 'Customer State', 'Buyer GSTIN', 'Transaction Type'];
const SELLER = '24ABCDE1234F1Z5', BUYER = '27AAACB2222C1ZX';
const mkRows = [
  [SELLER, 'R1', 'INV-1', '2026-11-03', '6204', 'Women Rayon Kurta (Blue, XL)', 1, 1000, 5, 50, 0, 0, 0, 0, 1050, 'Karnataka', '', 'Sale'],
  [SELLER, 'R2', 'INV-2', '2026-11-04', '6204', 'Women Rayon Kurta (Red, M)', 2, 2000, 0, 0, 2.5, 50, 2.5, 50, 2100, 'Gujarat', '', 'Sale'],
  [SELLER, 'R3', 'CN-1', '2026-11-09', '6204', 'Women Rayon Kurta (Blue, XL)', 1, 500, 5, 25, 0, 0, 0, 0, 525, 'Karnataka', '', 'Return'],
  [SELLER, 'R4', 'INV-4', '2026-11-10', '6109', 'Cotton T-shirt', 1, -800, 5, -40, 0, 0, 0, 0, -840, 'Delhi', '', 'Cancellation'],
  [SELLER, 'R5', 'INV-5', '2026-11-11', '6109', 'Cotton T-shirt', 1, 700, 5, 35, 0, 0, 0, 0, 735, 'Delhi', '', 'Cancellation'],
  [SELLER, 'R6', 'INV-6', '2026-11-12', '6109', 'Cotton T-shirt', 3, 3000, 12, 360, 0, 0, 0, 0, 3360, 'Maharashtra', BUYER, 'Sale'],
  ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
];
const g1 = M.guess(mkHead, mkRows);
eq(named(mkHead, g1), {
  inv: 'Invoice Number', bgst: 'Buyer GSTIN', seller: 'Seller GSTIN', date: 'Invoice Date', hsn: 'HSN Code', igst: 'IGST Amount', cgst: 'CGST Amount',
  sgst: 'SGST Amount', taxable: 'Taxable Value', gross: 'Total Invoice Value', qty: 'Quantity', state: 'Customer State', type: 'Transaction Type',
  order: 'Order Release Id', desc: 'Product Description',
}, 'tax report: every column guessed from its name');
ok(g1.rate == null, 'tax report: "IGST Rate" is not taken as the GST rate (it is 0 on sales within the state)');
const tv = M.typeValues(mkRows.slice(0, 6), g1.type, g1.taxable, M.isStatusCol('Transaction Type'));
eq(tv.map((t) => [t.label, t.n, t.kind]), [['Sale', 3, 'sale'], ['Cancellation', 2, 'return'], ['Return', 1, 'return']].sort((a, b) => b[1] - a[1] || 0),
  'tax report: type values, a cancellation with minus amounts takes a sale back');
const kinds = Object.fromEntries(tv.map((t) => [t.v, t.kind]));
kinds.cancellation = 'return';
const r1 = M.read(mkRows, { source: 'myntra', cols: g1, fixed: {}, kinds });
eq(r1.tcs.length, 6, 'tax report: 6 rows read, the blank line skipped');
eq(r1.tcs.map((t) => [t.kind, t.taxable, t.tax, t.rate, t.pos]), [
  ['sales', 1000, 50, 5, '29'], ['sales', 2000, 100, 5, '24'], ['returns', 500, 25, 5, '29'], ['returns', 800, 40, 5, '07'], ['returns', 700, 35, 5, '07'], ['sales', 3000, 360, 12, '27'],
], 'tax report: kind, taxable, GST (IGST or CGST + SGST), rate and state of every row');
eq([r1.sales, r1.returns], [{ n: 3, taxable: 6000, tax: 510 }, { n: 3, taxable: 2000, tax: 100 }], 'tax report: totals');
eq([r1.tcs[0].invNo, r1.tcs[0].invDate, r1.tcs[0].period, r1.tcs[0].hsn, r1.tcs[0].qty, r1.tcs[0].gstin, r1.tcs[0].order, r1.tcs[0].source, r1.tcs[0].total],
  ['INV-1', '2026-11-03', '2026-11', '6204', 1, SELLER, 'R1', 'myntra', 1050], 'tax report: invoice, date, month, HSN, quantity, your GSTIN, order, platform');
eq([r1.tcs[2].cnNo, r1.tcs[2].cnDate], ['CN-1', '2026-11-09'], 'tax report: a return keeps its document number as the credit note');
eq([r1.tcs[5].buyerGstin, r1.b2b], [BUYER, 1], 'tax report: a sale to a business keeps the buyer GSTIN (B2B)');
eq(r1.docs, [{ source: 'myntra', type: 'desc', order: '', hsn: '6204', number: '', date: '', desc: 'Women Rayon Kurta (Blue, XL)' }, { source: 'myntra', type: 'desc', order: '', hsn: '6109', number: '', date: '', desc: 'Cotton T-shirt' }], 'tax report: one product name for each HSN');
kinds.cancellation = 'skip';
const r1b = M.read(mkRows, { source: 'myntra', cols: g1, fixed: {}, kinds });
eq([r1b.tcs.length, r1b.left.skip, r1b.returns.n], [4, 2, 1], 'tax report: "Leave out" leaves those rows out');
const r1c = M.read(mkRows, { source: 'myntra', cols: g1, fixed: {}, kinds: { sale: 'sale', return: 'return' } });
eq(r1c.tcs.filter((t) => t.kind === 'returns').map((t) => t.taxable), [500, 800], 'a value not chosen yet: minus amounts are a return, a plain cancellation is left out');

/* ---------------- a Shopify orders export (one row per product, order amounts on the first) ---------------- */
const shHead = ['Name', 'Email', 'Financial Status', 'Paid at', 'Fulfillment Status', 'Fulfilled at', 'Accepts Marketing', 'Currency', 'Subtotal', 'Shipping', 'Taxes', 'Total',
  'Discount Code', 'Discount Amount', 'Shipping Method', 'Created at', 'Lineitem quantity', 'Lineitem name', 'Lineitem price', 'Lineitem sku', 'Billing Name', 'Billing Province',
  'Shipping Name', 'Shipping Province', 'Shipping Country', 'Cancelled at', 'Payment Method', 'Refunded Amount', 'Vendor', 'Id', 'Tax 1 Name', 'Tax 1 Value', 'Billing Province Name', 'Shipping Province Name'];
const sh = (o) => shHead.map((h) => (o[h] == null ? '' : o[h]));
const shRows = [
  sh({ Name: '#1001', 'Financial Status': 'paid', Subtotal: 1180, Taxes: 180, Total: 1180, 'Created at': '2026-11-05 10:00:00 +0530', 'Lineitem quantity': 1, 'Lineitem name': 'Cotton Kurta - M', 'Shipping Province': 'MH', 'Tax 1 Name': 'IGST 18%', 'Tax 1 Value': 180, 'Shipping Province Name': 'Maharashtra' }),
  sh({ Name: '#1001', 'Lineitem quantity': 1, 'Lineitem name': 'Dupatta' }),
  sh({ Name: '#1002', 'Financial Status': 'refunded', Subtotal: 590, Taxes: 90, Total: 590, 'Created at': '2026-11-06 11:00:00 +0530', 'Lineitem quantity': 1, 'Lineitem name': 'Scarf', 'Shipping Province': 'KA', 'Shipping Province Name': 'Karnataka' }),
  sh({ Name: '#1003', 'Financial Status': 'pending', Subtotal: 1050, Taxes: 50, Total: 1050, 'Created at': '2026-11-07 12:00:00 +0530', 'Lineitem quantity': 2, 'Lineitem name': 'Saree', 'Shipping Province': 'GJ', 'Shipping Province Name': 'Gujarat' }),
  sh({ Name: '#1004', 'Financial Status': 'voided', Subtotal: 500, Taxes: 0, Total: 500, 'Created at': '2026-11-08 12:00:00 +0530', 'Lineitem quantity': 1, 'Lineitem name': 'Bag', 'Shipping Province': 'DL', 'Shipping Province Name': 'Delhi' }),
  sh({ Name: '#1005', 'Financial Status': 'partially_refunded', Subtotal: 2360, Taxes: 360, Total: 2360, 'Created at': '2026-11-09 12:00:00 +0530', 'Lineitem quantity': 1, 'Lineitem name': 'Lehenga', 'Shipping Province': 'TS', 'Shipping Province Name': 'Telangana' }),
];
const g2 = M.guess(shHead, shRows);
const n2 = named(shHead, g2);
eq([n2.date, n2.state, n2.gross, n2.tax, n2.qty, n2.type, n2.order, n2.desc, n2.taxable, n2.inv], ['Created at', 'Shipping Province Name', 'Total', 'Taxes', 'Lineitem quantity', 'Financial Status', 'Name', 'Lineitem name', undefined, undefined],
  'Shopify: order date, state, total, taxes, quantity, status, order and product guessed');
eq(M.platformGuess('orders_export_1.csv', shHead.map(M.key)), 'website', 'Shopify: own website, from the file name');
eq(M.platformGuess('report.csv', shHead.map(M.key)), 'website', 'Shopify: own website, from its columns');
const st2 = M.isStatusCol('Financial Status');
const tv2 = M.typeValues(shRows, g2.type, g2.gross, st2);
eq(Object.fromEntries(tv2.map((t) => [t.label, t.kind])), { paid: 'sale', '(blank)': 'sale', refunded: 'skip', pending: 'sale', voided: 'skip', partially_refunded: 'sale' },
  'Shopify: refunded and voided orders left out, cash on delivery (pending) and partly refunded orders are sales');
const r2 = M.read(shRows, { source: 'website', cols: g2, fixed: { status: st2 }, kinds: Object.fromEntries(tv2.map((t) => [t.v, t.kind])) });
eq(r2.tcs.map((t) => [t.order, t.taxable, t.tax, t.rate, t.pos, t.period]), [['#1001', 1000, 180, 18, '27', '2026-11'], ['#1003', 1000, 50, 5, '24', '2026-11'], ['#1005', 2000, 360, 18, '36', '2026-11']],
  'Shopify: taxable is the total less taxes, the rate comes from them, one row per order');
eq([r2.left.skip, r2.left.zero], [2, 0], 'Shopify: 2 orders left out; the second product line of an order is not a row of its own');

/* ---------------- a shop's own sales sheet: amount with GST and a rate ---------------- */
const owHead = ['Date', 'Bill No', 'Customer State', 'Amount', 'GST %', 'HSN'];
const owRows = [
  ['12-Aug-2026', 'B-1', 'MH', 1050, 5, '6204'],
  ['13 Aug 2026', 'B-2', 'IN-KA', 1180, '18%', '6109'],
  ['Aug 14, 2026', 'B-3', '07 - Delhi', 2240, 0.12, ''],
  [46249, 'B-4', 'Atlantis', 100, 5, '6204'], // an Excel date number (2026-08-15) and a state that is not one
  ['', 'B-5', 'Goa', 500, 5, '6204'],
];
const g3 = M.guess(owHead, owRows);
eq(named(owHead, g3), { inv: 'Bill No', date: 'Date', hsn: 'HSN', rate: 'GST %', gross: 'Amount', state: 'Customer State' }, 'own sheet: columns guessed, "GST %" holds rates');
const H = { date: (v) => (typeof v === 'number' ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : '') };
const r3 = M.read(owRows, { source: 'website', cols: g3, fixed: {}, kinds: {} }, H);
eq(r3.tcs.map((t) => [t.invDate, t.taxable, t.tax, t.rate, t.pos]), [
  ['2026-08-12', 1000, 50, 5, '27'], ['2026-08-13', 1000, 180, 18, '29'], ['2026-08-14', 2000, 240, 12, '07'], ['2026-08-15', 95.24, 4.76, 5, ''],
], 'own sheet: taxable worked out from the amount with GST and the rate; dates and states in many forms');
eq([r3.left.nodate, r3.noState], [1, 1], 'own sheet: a row with no date is left out, a state that is not one is flagged');
const r3b = M.read(owRows, { source: 'website', cols: g3, fixed: { month: '2026-08', hsn: '9999' }, kinds: {} }, H);
eq([r3b.tcs.length, r3b.tcs[4].period, r3b.tcs[4].invDate, r3b.tcs[2].hsn, r3b.tcs[0].hsn], [5, '2026-08', '', '9999', '6204'], 'own sheet: the month for rows with no date, one HSN where a row has none');
const r3c = M.read(owRows.slice(0, 1), { source: 'website', cols: { ...g3, rate: -1 }, fixed: { rate: 12 }, kinds: {} }, H);
eq([r3c.tcs[0].taxable, r3c.tcs[0].tax, r3c.tcs[0].rate], [937.5, 112.5, 12], 'own sheet: one rate for every row');

/* ---------------- what is missing, dates, states, kinds ---------------- */
eq(M.problems({ source: '', cols: {}, fixed: {} }).length, 5, 'nothing chosen: platform, date, state, amount and GST all asked for');
eq(M.problems({ source: 'website', cols: { state: 2, gross: 3 }, fixed: { month: '2026-08', rate: 5 } }), [], 'state, amount with GST, a month and a rate are enough');
eq(M.problems({ source: 'website', cols: { date: 0, state: 2, gross: 3 }, fixed: {} }), ['Choose the GST amount or the GST rate column, or the rate every row has.'], 'an amount with GST needs the GST or a rate');
eq(['2026-11-05 10:00:00 +0530', '05/11/2026', '5-Nov-26', 'November 5, 2026', 'Nov-2026', '2026-11', 'soon'].map((d) => M.dateOf(d)),
  ['2026-11-05', '2026-11-05', '2026-11-05', '2026-11-05', '2026-11-01', '2026-11-01', ''], 'dates in many forms');
eq(['Karnataka', 'KA', 'ka', 'IN-TG', '33', 'Jammu & Kashmir', 'Andaman and Nicobar Islands', 'XY', ''].map((s) => M.stateOf(s)),
  ['29', '29', '29', '36', '33', '01', '35', '', ''], 'states by name, short form and code');
eq([M.defaultKind('Customer Return'), M.defaultKind('RTO'), M.defaultKind('Return Cancelled'), M.defaultKind('Shipment'), M.defaultKind('Cancelled'), M.defaultKind('Cancelled', 1),
  M.defaultKind('refunded', 0, true), M.defaultKind('Refund', 0, false), M.defaultKind('COD pending', 0, true)],
['return', 'return', 'sale', 'sale', 'skip', 'return', 'skip', 'return', 'sale'], 'what type and status values mean');
eq([M.asRate('18%'), M.asRate(0.05), M.asRate(12), M.asRate(17), M.asRate('')], [18, 5, 12, null, null], 'GST rates');

/* ---------------- header row, layouts and remembering ---------------- */
eq(M.headerRow([['GST Sales Report'], ['From 01-11-2026 to 30-11-2026'], [], owHead, owRows[0]]), 3, 'the column names are found under title rows');
eq(M.headerRow([[1, 2, 3], [4, 5, 6]]), -1, 'no column names: no header row');
const moved = ['HSN', 'Amount', 'Date', 'Customer State', 'Bill No', 'GST %'];
eq(M.sigOf(owHead), M.sigOf(moved), 'the same columns in another order are the same layout');
ok(M.sigOf(owHead) !== M.sigOf(mkHead), 'other columns are another layout');
const saved = M.toSaved({ source: 'website', cols: g3, fixed: { hsn: '6204' }, kinds: {} }, owHead);
const back = M.fromSaved(saved, moved);
eq(named(moved, back.cols), named(owHead, g3), 'a remembered choice follows its columns when they move');
eq([back.source, back.fixed.hsn], ['website', '6204'], 'a remembered choice keeps the platform and fixed values');
eq(M.PLATFORMS.filter((p) => p.eco === false).map((p) => p.key), ['website'], 'only your own website or shop is outside Table 14');
ok(M.PLATFORMS.every((p) => !p.pan || /^[A-Z]{5}\d{4}[A-Z]$/.test(p.pan)), 'operator PANs are PANs');

/* ---------------- the GSTR-1 page hands unknown files to the picker ---------------- */
const src = (...f) => fs.readFileSync(path.join(__dirname, '..', 'src', ...f), 'utf8');
ok(src('tools', 'index.js').includes("import './gstr1map'"), 'the app loads gstr1map.js');
const reader = src('gstr1', 'readReport.js'), sources = src('gstr1', 'sources.js');
ok(/if \(pbR\.kind \|\| !window\.pbG1Map\) \{\s*return pbR;\s*\}\s*let pbM = await window\.pbG1Map\(\{\s*file: t,\s*book: A,/.test(reader), 'the GSTR-1 reader offers the column picker for files it does not know');
const names = /SOURCE_NAMES = \{([^}]*)\}/.exec(sources);
ok(names && M.PLATFORMS.every((p) => names[1].includes(p.key + ':')), 'the GSTR-1 page has a name for every platform', names && names[1]);
const markets = /MARKETPLACES = \[([^\]]*)\]/.exec(sources);
ok(markets && M.PLATFORMS.filter((p) => p.eco !== false).every((p) => markets[1].includes("'" + p.key + "'")) && !markets[1].includes("'website'"), 'every marketplace gets an operator GSTIN field, your own website none', markets && markets[1]);
ok(src('App.js').includes("import './tools'"), 'the tools are part of the app, which the offline cache keeps');

console.log(`${checks - fails}/${checks} column picker checks passed`);
if (fails) process.exit(1);
