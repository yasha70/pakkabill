// Checks of the label sorter engine (read from labels.html): reading the Product Details table on a
// Meesho label in different layouts, sizes, sorting, the pick list and the manifest check.
// Run: node test/labels-audit.js   (exits 1 on any failure)
'use strict';
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'labels', 'engine.js'), 'utf8');
const start = html.indexOf('/* PakkaBill label engine');
const root = {};
new Function('window', html.slice(start, html.indexOf('</script>', start)))(root);
const L = root.PBL;

let fails = 0, checks = 0;
function ok(cond, what, detail) {
  checks++;
  if (!cond) { fails++; console.log('FAIL  ' + what + (detail ? '  ' + detail : '')); }
}
function eq(a, b, what) { const A = JSON.stringify(a), B = JSON.stringify(b); ok(A === B, what, `expected ${B}, got ${A}`); }

// A pdf.js-like text item at (x, y), font size z. Width from rough Helvetica metrics.
const W = (s, z) => [...s].reduce((t, c) => t + (c === ' ' ? 0.28 : /[A-Z]/.test(c) ? 0.68 : /\d/.test(c) ? 0.56 : 0.5), 0) * z;
const it = (str, x, y, z = 8) => ({ str, transform: [z, 0, 0, z, x, y], width: W(str, z) });
const read = (items) => L.parseLabel(L.lines(L.words(items)));

// the top half of a Meesho label: address, courier, AWB
function top(courier, awb, pay) {
  return [it('Customer Address', 28, 805, 9), it(pay || 'COD: Check the payable amount on the app', 230, 805), it('Ramesh Kumar', 28, 792), it('12 MG Road, Jaipur, Rajasthan, 302001', 28, 781),
    it('If undelivered, return to:', 28, 752), it('Kavya Fashions, Surat 395003', 28, 741), it(courier, 260, 760, 14), it('Pickup', 360, 760), it(awb, 270, 678, 10), it('Product Details', 28, 650, 9)];
}
const HEAD = [it('SKU', 28, 636), it('Size', 160, 636), it('Qty', 220, 636), it('Color', 255, 636), it('Order No.', 310, 636)];
const row = (y, sku, size, q, col, on) => [it(sku, 28, y), it(size, 160, y), it(String(q), 224, y), it(col, 255, y), it(on, 310, y)];
const INV = [it('TAX INVOICE', 250, 435, 11), it('Original For Recipient', 470, 435, 7), it('BILL TO / SHIP TO', 28, 415), it('Sold by : Kavya Fashions GSTIN - 24ABCDE1234F1Z5', 300, 415),
  it('Description', 28, 350), it('HSN', 79, 350), it('Qty', 102, 350), it('Total', 315, 350), it('KURTI-RED-01 - Women Kurti', 28, 338), it('6204', 143, 338), it('1', 168, 338)];

/* 1. the usual label */
{
  const r = read(top('Valmo', 'VL0081234567').concat(HEAD, row(622, 'KURTI-RED-01', 'XL', 1, 'Red', '260000000000000_1'), INV));
  ok(r.ok, 'plain label is read');
  eq(r.rows, [{ sku: 'KURTI-RED-01', size: 'XL', qty: 1, color: 'Red', order: '260000000000000_1' }], 'plain label: row');
  eq(r.courier, 'Valmo', 'plain label: courier'); eq(r.pay, 'COD', 'plain label: COD');
  eq(r.orders, ['260000000000000_1'], 'plain label: order number');
  eq(r.ids, ['VL0081234567'], 'plain label: AWB (not the GSTIN, PIN code or order number)');
  ok(r.cutY > 435 && r.cutY < 450, 'plain label: invoice starts at the TAX INVOICE line', String(r.cutY));
}
/* 1b. SKUs that start with the word SKU are values, not headings */
{
  const r = read(top('Valmo', 'VL0081234568').concat(HEAD, row(622, 'SKU-7', '2XL', 1, 'Red', '260000000000009_1'), row(608, 'SKU123', 'Size-M', 1, 'Red', '260000000000009_1'), INV));
  eq(r.rows.map((x) => [x.sku, x.size]), [['SKU-7', '2XL'], ['SKU123', 'Size-M']], 'SKU-7 and SKU123 are read as SKUs');
}
/* 2. headings centred over their columns, cells on the left (how HTML tables print) */
{
  const C = (s, l, r) => it(s, (l + r) / 2 - W(s, 8) / 2, 636);
  const head = [C('SKU', 28, 155), C('Size', 155, 215), C('Qty', 215, 250), C('Color', 250, 305), C('Order No.', 305, 400)];
  const r = read(top('Delhivery', '1490000000001', 'Prepaid: Do not collect cash').concat(head, row(622, 'SAREE-12', 'Free Size', 2, 'Blue', '260000000007919_1'), INV));
  eq(r.rows, [{ sku: 'SAREE-12', size: 'Free Size', qty: 2, color: 'Blue', order: '260000000007919_1' }], 'centred headings: row');
  eq([r.courier, r.pay], ['Delhivery', 'Prepaid'], 'centred headings: courier and prepaid');
}
/* 3. a long SKU that wraps onto a second line, and an order with two products */
{
  const items = top('Xpress Bees', '14900000000099').concat(HEAD, row(622, 'KURTI-COTTON-', 'M', 1, 'Red', '260000000000001_1'), [it('PRINTED-02', 28, 612)],
    row(598, 'BLOUSE-7', '34', 1, 'Gold', '260000000000001_1'), INV);
  const r = read(items);
  eq(r.rows.map((x) => x.sku), ['KURTI-COTTON-PRINTED-02', 'BLOUSE-7'], 'wrapped SKU is joined, second product is its own row');
  ok(L.isMixed(r), 'two products: marked as mixed');
  eq(r.courier, 'Xpress Bees', 'courier with a space in the name');
}
/* 4. header and cells in one run of text each */
{
  const r = read(top('Shadowfax', 'SF123456789XB').concat([it('SKU                Size     Qty   Color    Order No.', 28, 636)], [it('KURTI-RED-2        M        1     Red      260000000008019_1', 28, 622)], INV));
  ok(r.ok, 'one-run table is read');
  eq(r.rows.length && [r.rows[0].sku, r.rows[0].size, r.rows[0].qty], ['KURTI-RED-2', 'M', 1], 'one-run table: SKU, size, qty');
}
/* 4b. a long size that runs on under the Qty heading ("Free-Size: 30-34 2" as one run, as in
   android/ci/Meesho-labels-sample.pdf), or as its own text next to the quantity */
{
  const run = read(top('Valmo', 'VL0081234569').concat(HEAD, [it('BLOUSE-GRN', 28, 622), it('Free-Size: 30-34 2', 160, 622), it('Green', 255, 622), it('260000000000004_1', 310, 622)], INV));
  eq(run.rows, [{ sku: 'BLOUSE-GRN', size: 'Free-Size: 30-34', qty: 2, color: 'Green', order: '260000000000004_1' }], 'size running under Qty: whole size kept, qty 2 (not 1)');
  const own = read(top('Valmo', 'VL0081234570').concat(HEAD, row(622, 'BLOUSE-GRN', 'Free-Size: 30-34', 3, 'Green', '260000000000005_1'), INV));
  eq(own.rows.map((x) => [x.size, x.qty]), [['Free-Size: 30-34', 3]], 'size and qty as separate texts: whole size, qty 3');
  eq(L.blouseSize(run.rows[0].size), 'XL', 'the whole size counts as XL (32), not as a plain Free Size');
  const multi = read(top('Valmo', 'VL0081234571').concat(HEAD, [it('PGRBW005', 28, 622), it('Free Size 36 1', 160, 622), it('Multi Color', 228, 622), it('260000000000006_1', 310, 622)], INV));
  eq(multi.rows.map((x) => [x.size, x.qty, x.color]), [['Free Size 36', 1, 'Multi Color']], 'a number at the end of the size goes back to Size; colour words starting under Qty go to Color');
}
/* 5. pages that are not labels */
{
  eq(read([]).why, 'image', 'page without text: picture');
  const r = read(top('Valmo', 'VL0081234567').concat(INV));
  eq([r.ok, r.why], [false, 'table'], 'page with text but no SKU table');
  const inv = read(INV.concat([it('Purchase Order No.', 28, 390), it('260000000000000', 28, 378)]));
  ok(!inv.ok, 'invoice table (Description, HSN, Qty) is not taken for the label table');
  const kv = read([it('SKU: TSHIRT-9', 28, 600), it('Size: XXL', 28, 588), it('Qty: 3', 28, 576), it('Order No: 270000000000005_1', 28, 564)]);
  eq(kv.ok && [kv.rows[0].sku, kv.rows[0].size, kv.rows[0].qty, kv.rows[0].order], ['TSHIRT-9', 'XXL', 3, '270000000000005_1'], 'labels written as "SKU: ..." lines');
}

/* 6. sizes */
eq(['2XL', '3xl', 'xxxxl', 'Free size', 'free', 'FS', 'Small', 'medium', 'NA', ' xl ', '1XL', '34', '5-6 Years'].map(L.canonSize),
  ['XXL', 'XXXL', '4XL', 'FREE SIZE', 'FREE SIZE', 'FREE SIZE', 'S', 'M', '', 'XL', 'XL', '34', '5-6 YEARS'], 'sizes are written one way');
eq(['XL', 'S', 'Free Size', 'M', '2XL', 'XS', '34', '28', '30', 'L', '', '4XL', '3XL'].sort(L.sizeCmp),
  ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '28', '30', '34', 'Free Size', ''], 'sizes in wearing order, numbers by value, free size and blank last');
eq(['SKU-10', 'sku-2', 'SKU-1', 'ABC'].sort(L.skuCmp), ['ABC', 'SKU-1', 'sku-2', 'SKU-10'], 'SKUs: numbers by value, capitals ignored');

/* 7. sorting */
const lab = (i, courier, rows) => ({ i, lab: { courier, rows: rows.map(([sku, size, qty]) => ({ sku, size, qty: qty || 1, color: '', order: '' })), orders: ['26000000000000' + i + '_1'], ids: ['AWB000000' + i] } });
const LABS = [lab(0, 'Valmo', [['K-1', 'XL']]), lab(1, 'Delhivery', [['S-12', 'Free Size']]), lab(2, 'Valmo', [['K-1', 'M']]), lab(3, 'Valmo', [['B-7', '34']]),
  lab(4, 'Delhivery', [['K-1', 'L', 2]]), lab(5, 'Valmo', [['K-1', 'M'], ['S-12', 'Free Size']]), lab(6, 'Valmo', [['k-1', 'S']]), lab(7, 'Valmo', [['K-1', 'M']]), lab(8, '', [['A-1', 'M']])];
const ids = (a) => a.map((x) => x.i);
eq(ids(L.sortLabels(LABS, { by: 'sku', courier: false, mixedLast: false })), [8, 3, 6, 2, 7, 5, 4, 0, 1], 'SKU then size; same SKU+size keeps file order, single product before two');
eq(ids(L.sortLabels(LABS, { by: 'sku', courier: false, mixedLast: true })), [8, 3, 6, 2, 7, 4, 0, 1, 5], 'orders with two products at the end');
eq(ids(L.sortLabels(LABS, { by: 'sku', courier: true, mixedLast: true })), [3, 6, 2, 7, 0, 5, 4, 1, 8], 'courier with most labels first, unknown courier last');
eq(ids(L.sortLabels(LABS, { by: 'size', courier: false, mixedLast: true })), [6, 8, 2, 7, 4, 0, 3, 1, 5], 'size then SKU');
eq(L.sortLabels(LABS, { by: 'sku', courier: true, mixedLast: true }).length, LABS.length, 'no label lost or doubled');

/* 8. pick list */
{
  const pl = L.pickList(LABS, 'sku');
  eq(pl.reduce((s, r) => s + r.pcs, 0), LABS.reduce((s, x) => s + x.lab.rows.reduce((t, r) => t + r.qty, 0), 0), 'pick list pieces = pieces on all labels');
  eq(pl.map((r) => [r.sku, r.size, r.pcs, r.orders]), [['A-1', 'M', 1, 1], ['B-7', '34', 1, 1], ['K-1', 'S', 1, 1], ['K-1', 'M', 3, 3], ['K-1', 'L', 2, 1], ['K-1', 'XL', 1, 1], ['S-12', 'Free Size', 2, 2]],
    'pick list: SKU x size, one spelling per SKU');
}

/* 9. manifest */
{
  const lines = (rows) => [L.lines(L.words([it('MANIFEST', 240, 800, 16), it('Total shipments: ' + rows.length, 40, 775, 9)].concat(rows.map((r, i) => it((i + 1) + '      ' + r.join('      '), 40, 735 - i * 16, 9)))))];
  const man = L.parseManifest(lines([['260000000000000_1', 'AWB0000000'], ['260000000000002_1', 'AWB0000002'], ['AWB0000003'], ['269999999999999_1', 'VL0099999999']]));
  eq([man.rows.length, man.total], [4, 4], 'manifest: rows and total');
  const c = L.checkManifest(LABS.slice(0, 5), man);
  eq([ids(c.on), ids(c.off), c.extra.map((r) => r.ids[0])], [[0, 2, 3], [1, 4], ['269999999999999_1']], 'manifest: found by order number or AWB, missing both ways');
  const base = L.parseManifest(lines([['260000000000001'], ['260000000000004']]));
  eq(ids(L.checkManifest(LABS.slice(0, 5), base).on), [1, 4], 'manifest with order numbers without the _1');
}

/* 10. Meesho's Supplier Manifest: picklist pages and courier pages, laid out as in the real PDF */
{
  const hdr = (y) => [it('Supplier Name : KAVYA_COLLECTION7', 36, 791, 12), it('Date : 12 Oct, 2026', 36, 773, 12)];
  const pickPage = [it('Picklist', 36, 812, 18)].concat(hdr(), [it('SKU', 133, 748), it('Color', 291, 748), it('Size', 403, 748), it('Total Quantity', 484, 748)],
    [['PGWM(GREY)0005', 'Green', '32', 4, 722], ['PBYW(GREY)', 'White', 'Free-Size: 30-34', 1, 689], ['All color 8', 'Black', 'XXL', 1, 656], ['PGRBW005', 'Pink', '38 Alterable', 2, 623]]
      .flatMap(([sku, col, sz, q, y]) => [it(sku, 141 - W(sku, 10) / 2, y, 10), it(col, 301 - W(col, 10) / 2, y, 10), it(sz, 411 - W(sz, 10) / 2, y, 10), it(String(q), 511 - W(String(q), 10) / 2, y, 10)]), [it('(1)', 410, 40, 8)]);
  // a row: serial, first half of the sub order number, SKU, qty and size on one line; AWB below; the rest of the order number (and a long size) below that
  const crow = ([n, o1, awb, o2, sku, sz, sz2], y) => [it(String(n), 54, y, 10), it(o1, 82, y, 10), it(sku, 321 - W(sku, 10) / 2, y, 10), it('1', 400, y, 10), it(sz, 459 - W(sz, 10) / 2, y, 10),
    it(awb, 159, y - 8, 10), it(o2, 87, y - 15, 10)].concat(sz2 ? [it(sz2, 446, y - 15, 10)] : []);
  const courPage = (courier, rows) => [it('Courier : ' + courier, 36, 812, 18)].concat(hdr(), [it('S. No.', 45, 748), it('Sub Order No.', 85, 748), it('AWB', 194, 748), it('SKU', 313, 748), it('Qty.', 395, 748), it('Size', 451, 748), it('Packed', 513, 748)],
    rows.flatMap((r, i) => crow(r, 722 - i * 48)), [it('(17)', 410, 40, 8)]);
  const p1 = L.lines(L.words(pickPage));
  const p2 = L.lines(L.words(courPage('Delhivery', [[1, '34091807010', '1490842450481893', '8403712_1', 'PGWM(GREY)0005', '32'], [2, '34079173127', '1490842446612783', '4056832_1', 'PBYW(GREY)', 'Free-Size:', '30-34']])));
  const p3 = L.lines(L.words(courPage('Valmo', [[1, '34083848694', 'VL0085719638487', '7906240_1', 'PGWM(GREY)0005', '32'], [2, '34073169876', 'VL0085719638490', '2220416_1', 'PGWM(GREY)0005', '32'],
    [3, '34045846179', 'VL0085719638491', '0716608_1', 'PGWM(GREY)0005', '32'], [4, '34088015734', 'VL0085719638492', '9757632_1', 'All color 8', 'XXL'], [5, '34089698847', 'VL0085719638494', '7965568_1', 'PGRBW005', '38 Alterable'], [6, '34089698848', 'VL0085719638495', '7965569_1', 'PGRBW005', '38 Alterable']])));
  eq([L.pageKind(p1), L.pageKind(p2), L.pageKind(p3)], ['pick', 'courier', 'courier'], 'manifest pages are told apart from labels');
  ok(!read(pickPage).ok || L.pageKind(p1), 'picklist page is not taken for a label');
  const pg = L.manifestPage(p2);
  eq(pg.rows.map((r) => [r.n, r.order, r.awb, r.sku, r.size, r.qty, r.courier]), [[1, '340918070108403712_1', '1490842450481893', 'PGWM(GREY)0005', '32', 1, 'Delhivery'],
    [2, '340791731274056832_1', '1490842446612783', 'PBYW(GREY)', 'Free-Size: 30-34', 1, 'Delhivery']], 'courier page: order number joined over two lines, AWB, size over two lines');
  const man = L.parseManifest([p1, p2, p3]);
  eq([man.rows.length, man.pick.length, man.supplier, man.date, man.couriers], [8, 4, 'KAVYA_COLLECTION7', '12 Oct, 2026', ['Delhivery', 'Valmo']], 'manifest: rows, picklist, supplier, date, couriers');
  eq(L.pickCheck(man), { same: true, diffs: [], pieces: 8, pickPieces: 8 }, 'courier rows add up to the picklist');
  const short = L.parseManifest([p1, p2]);
  eq(L.pickCheck(short).diffs.map((d) => [d.sku, d.rows, d.pick]), [['PGWM(GREY)0005', 1, 4], ['ALL COLOR 8', 0, 1], ['PGRBW005', 0, 2]], 'missing courier rows show as differences from the picklist');
  // labels matched by the full order number or the AWB
  const labs = [{ i: 0, lab: { courier: 'Delhivery', rows: [{ sku: 'PGWM(GREY)0005', size: '32', qty: 1 }], orders: ['340918070108403712_1'], ids: [] } },
    { i: 1, lab: { courier: 'Valmo', rows: [{ sku: 'X', size: '32', qty: 1 }], orders: [], ids: ['VL0085719638490'] } }, { i: 2, lab: { courier: 'Valmo', rows: [{ sku: 'Y', size: 'M', qty: 1 }], orders: ['999999999999999999_1'], ids: [] } }];
  const c = L.checkManifest(labs, man);
  eq([ids(c.on), ids(c.off), c.extra.length, c.extra[0].sku], [[0, 1], [2], 6, 'PBYW(GREY)'], 'labels against the manifest: found, missing, and parcels with no label');
}

/* 10b. harder manifest rows: quantity 2, three-digit serials, a SKU over two lines, one row on the last page */
{
  const hdr = [it('Supplier Name : KAVYA_COLLECTION7', 36, 791, 12), it('Date : 12 Oct, 2026', 36, 773, 12)];
  const head = [it('S. No.', 45, 748), it('Sub Order No.', 85, 748), it('AWB', 194, 748), it('SKU', 313, 748), it('Qty.', 395, 748), it('Size', 451, 748), it('Packed', 513, 748)];
  const crow = ([n, o1, awb, o2, sku, q, sz, sku2, sz2], y) => [it(String(n), 54, y, 10), it(o1, 82, y, 10), it(sku, 321 - W(sku, 10) / 2, y, 10), it(String(q), 400, y, 10), it(sz, 459 - W(sz, 10) / 2, y, 10),
    it(awb, 159, y - 8, 10), it(o2, 87, y - 15, 10)].concat(sku2 ? [it(sku2, 321 - W(sku2, 10) / 2, y - 15, 10)] : [], sz2 ? [it(sz2, 446, y - 15, 10)] : []);
  const page = (rows) => L.lines(L.words([it('Courier : Shadowfax', 36, 812, 18)].concat(hdr, head, rows.flatMap((r, i) => crow(r, 722 - i * 48)), [it('(9)', 410, 40, 8)])));
  const man = L.parseManifest([
    page([[124, '34088412007', 'SF4255459317FPL', '6485760_1', 'PGRBW005', 2, '26'], [125, '34070630908', 'SF4256615721FPL', '4021632_1', 'RBGYP-LONG-COTTON-', 1, 'Free-Size:', 'BLOUSE-07', '30-34']]),
    page([[126, '34068735115', 'SF4255367206FPL', '0740160_1', 'PGRBW005', 3, '38 Alterable']])]);
  eq(man.rows.map((r) => [r.n, r.order, r.awb, r.sku, r.qty, r.size]), [[124, '340884120076485760_1', 'SF4255459317FPL', 'PGRBW005', 2, '26'],
    [125, '340706309084021632_1', 'SF4256615721FPL', 'RBGYP-LONG-COTTON-BLOUSE-07', 1, 'Free-Size: 30-34'], [126, '340687351150740160_1', 'SF4255367206FPL', 'PGRBW005', 3, '38 Alterable']],
    'manifest: quantity 2 and 3, serials past 99, SKU and size over two lines, one row on a page');
  const ch = L.packChart(man.rows, { blouse: true });
  eq([ch.totals.L, ch.totals.XL, ch.totals.XXL, ch.grand], [2, 1, 3, 6], 'chart counts pieces (quantity), not parcels');
}

/* 11. blouse sizes and the packing chart */
eq(['26', '28', '30', '31', '32', '34', '35', '36', '38', '40', 'L', '2XL', 'Free-Size: 26-30', 'Free-Size: 30-34', 'Free-Size: 36-40', '38 Alterable', '36 inch', '24', '42', 'M', 'Free Size', '5-6 Years'].map(L.blouseSize),
  ['L', 'L', 'L', 'XL', 'XL', 'XL', 'XXL', 'XXL', 'XXL', 'XXL', 'L', 'XXL', 'L', 'XL', 'XXL', 'XXL', 'XXL', null, null, null, null, null], 'blouse sizes: 26-30 L, 32-34 XL, 36-40 XXL, ranges by their middle');
{
  const items = [['PGRBW005', '30', 2], ['PGRBW005', '32', 1], ['PGRBW005', '38 Alterable', 1], ['RBGYP0005', 'XXL', 3], ['RBGYP0005', 'Free-Size: 30-34', 1], ['pgrbw005', '40', 1], ['ZETA', '42', 1], ['ABC', '26', 1]]
    .map(([sku, size, qty]) => ({ sku, size, qty }));
  ok(L.looksBlouse(items), 'inch sizes: looks like blouses');
  ok(!L.looksBlouse([{ sku: 'K', size: 'M', qty: 3 }, { sku: 'K', size: '32', qty: 1 }]), 'letter sizes: not blouses');
  const ch = L.packChart(items, { blouse: true });
  eq(ch.cols, ['L', 'XL', 'XXL', '42'], 'blouse chart: L, XL, XXL, then sizes outside 26-40 as they are');
  eq(ch.rows.map((r) => [r.sku, r.cells.L || 0, r.cells.XL || 0, r.cells.XXL || 0, r.total]), [['PGRBW005', 2, 1, 2, 5], ['RBGYP0005', 0, 1, 3, 4], ['ABC', 1, 0, 0, 1], ['ZETA', 0, 0, 0, 1]], 'blouse chart: rows, most pieces first, one spelling per SKU');
  eq([ch.totals.L, ch.totals.XL, ch.totals.XXL, ch.totals['42'], ch.grand], [3, 2, 5, 1, 11], 'blouse chart: totals add up');
  eq(ch.mapped.map((m) => m.from + '>' + m.to), ['26>L', '30>L', 'Free-Size: 30-34>XL', '32>XL', '38 Alterable>XXL', '40>XXL'], 'blouse chart: how each size was counted');
  eq(L.packChart(items, { blouse: true, sort: 'az' }).rows.map((r) => r.sku), ['ABC', 'PGRBW005', 'RBGYP0005', 'ZETA'], 'chart A to Z');
  eq(L.packChart([{ sku: 'K', size: 'M', qty: 2 }, { sku: 'K', size: '2XL', qty: 1 }], { blouse: true }).cols, ['M', 'L', 'XL', 'XXL'], 'L, XL and XXL columns are always there for blouses');
  eq(L.packChart(items, { blouse: false }).cols, ['XXL', '26', '30', 'FREE-SIZE: 30-34', '32', '38 ALTERABLE', '40', '42'], 'without blouse sizes every size is its own column');
}

/* 12. the same SKU written two ways is one SKU */
{
  eq(['all color 8.', 'All color 8', ' ALL  COLOR 8 ', 'All color 8,', 'All color 80'].map(L.skuKey), ['ALL COLOR 8', 'ALL COLOR 8', 'ALL COLOR 8', 'ALL COLOR 8', 'ALL COLOR 80'], 'SKU key: capitals, spaces and a stop at the end do not matter');
  const items = [['all color 8.', '32', 1], ['all color 8.', '36', 2], ['all color 8.', '38', 1], ['All color 8', '30', 1], ['All color 8', '40', 1], ['All color 80', '34', 1]].map(([sku, size, qty]) => ({ sku, size, qty }));
  const ch = L.packChart(items, { blouse: true });
  eq(ch.rows.map((r) => [r.sku, r.cells.L || 0, r.cells.XL || 0, r.cells.XXL || 0, r.total]), [['All color 8', 1, 1, 4, 6], ['All color 80', 0, 1, 0, 1]], 'chart: "all color 8." and "All color 8" are one row, shown without the stop');
  eq(L.pickList(items.map((x, i) => ({ i, lab: { rows: [Object.assign({ color: '', order: '' }, x)] } })), 'sku').map((r) => r.sku + ' ' + r.size), ['All color 8 30', 'All color 8 32', 'All color 8 36', 'All color 8 38', 'All color 8 40', 'All color 80 34'], 'pick list: merged and in size order');
  const labs = items.map((x, i) => ({ i, lab: { courier: 'Valmo', rows: [Object.assign({ color: '', order: '' }, x)], orders: [], ids: [] } }));
  eq(L.sortLabels(labs, { by: 'sku', courier: false, mixedLast: true }).map((x) => x.lab.rows[0].size), ['30', '32', '36', '38', '40', '34'], 'labels: both spellings sorted together by size');
  ok(!L.isMixed({ rows: [{ sku: 'all color 8.', size: '32', qty: 1 }, { sku: 'All color 8', size: '32', qty: 1 }] }), 'two spellings of one SKU and size are not a two-product order');
}

/* 13. blouse labels sorted as L / XL / XXL, and one size picked for download */
{
  eq(['Free Size 26-30', 'Free Size (26-30)', 'FREE SIZE 26 TO 30', 'Free-Size: 30-34', 'Free Size 30 - 34', 'Free Size 36-40', '28', '30', '32', '36'].map(L.blouseSize),
    ['L', 'L', 'L', 'XL', 'XL', 'XXL', 'L', 'L', 'XL', 'XXL'], 'free size 26-30 is L, 30-34 is XL, 36-40 is XXL');
  const lab = (i, sku, size) => ({ i, lab: { courier: 'Valmo', rows: [{ sku, size, qty: 1, color: '', order: '' }], orders: [], ids: [] } });
  const labs = [lab(0, 'B1', 'Free Size 36-40'), lab(1, 'B1', '30'), lab(2, 'B1', 'Free Size 30-34'), lab(3, 'B1', 'Free Size 26-30'), lab(4, 'B1', '32'), lab(5, 'A1', '38'), lab(6, 'A1', '28')];
  eq(L.sortLabels(labs, { by: 'size', courier: false, mixedLast: true, blouse: true }).map((x) => x.lab.rows[0].sku + ' ' + x.lab.rows[0].size),
    ['A1 28', 'B1 Free Size 26-30', 'B1 30', 'B1 Free Size 30-34', 'B1 32', 'A1 38', 'B1 Free Size 36-40'], 'size then SKU: all L, then all XL, then all XXL');
  eq(L.sortLabels(labs, { by: 'sku', courier: false, mixedLast: true, blouse: true }).map((x) => x.lab.rows[0].sku + ' ' + x.lab.rows[0].size),
    ['A1 28', 'A1 38', 'B1 Free Size 26-30', 'B1 30', 'B1 Free Size 30-34', 'B1 32', 'B1 Free Size 36-40'], 'SKU then size: L, XL, XXL inside each SKU');
  eq(labs.map((x) => L.labelSize(x.lab, true)), ['XXL', 'L', 'XL', 'L', 'XL', 'XXL', 'L'], 'each label is packed as one size');
  eq(L.labelSize(lab(0, 'B1', 'Free Size 36-40').lab, false), 'FREE SIZE 36-40', 'without blouse sizes a label keeps its own size');
  eq(L.labelSize({ rows: [{ sku: 'A', size: '28', qty: 1 }, { sku: 'B', size: '36', qty: 1 }] }, true), '', 'two products in different sizes: mixed');
  eq(L.labelSize({ rows: [{ sku: 'A', size: '28', qty: 1 }, { sku: 'B', size: 'Free Size 26-30', qty: 1 }] }, true), 'L', 'two products both L: L');
  eq(L.pickList(labs, 'sku', true).map((r) => r.sku + ' ' + r.size + ' ' + r.pcs), ['A1 L 1', 'A1 XXL 1', 'B1 L 2', 'B1 XL 2', 'B1 XXL 1'], 'pick list in L / XL / XXL');
}

/* 14. plain "Free Size" with the inches in the SKU */
{
  eq(['BLOUSE-RED-26-30', 'RB_30_34', 'PNK 36 TO 40', 'PGR3034', 'BLS-26–30', 'RBGYP0005', 'SAREE-12', 'KURTI-2024', 'X-40-26'].map(L.skuRange),
    ['26-30', '30-34', '36-40', '30-34', '26-30', '', '', '', ''], 'inch range read from the SKU');
  eq([['Free Size', 'BLOUSE-RED-26-30'], ['Free Size', 'BLOUSE-RED-30-34'], ['FREE SIZE', 'BLOUSE-RED-36-40'], ['Free', 'PGR3034'], ['Free Size', 'SAREE-12'], ['M', 'BLOUSE-26-30']].map(([z, k]) => L.blouseSize(z, k)),
    ['L', 'XL', 'XXL', 'XL', null, null], 'Free Size takes L / XL / XXL from the SKU; other sizes do not look at the SKU');
  const items = [['BLOUSE-RED-26-30', 2], ['BLOUSE-RED-30-34', 1], ['BLOUSE-RED-36-40', 3]].map(([sku, qty]) => ({ sku, size: 'Free Size', qty }));
  ok(L.looksBlouse(items), 'Free Size with inches in the SKU: a blouse seller');
  const ch = L.packChart(items, { blouse: true });
  eq(ch.cols, ['L', 'XL', 'XXL'], 'no separate Free Size column');
  eq([ch.totals.L, ch.totals.XL, ch.totals.XXL], [2, 1, 3], 'Free Size counted in L, XL and XXL');
  eq(ch.mapped.map((m) => m.from + '>' + m.to), ['Free Size 26-30 (SKU)>L', 'Free Size 30-34 (SKU)>XL', 'Free Size 36-40 (SKU)>XXL'], 'chart says the range came from the SKU');
  const labs = items.map((x, i) => ({ i, lab: { courier: 'Valmo', rows: [Object.assign({ color: '', order: '' }, x)], orders: [], ids: [] } }));
  eq(labs.map((x) => L.labelSize(x.lab, true)), ['L', 'XL', 'XXL'], 'labels with Free Size go under L / XL / XXL for download');
}

/* 15. the seller's own sizes ("Change sizes"), and back to PakkaBill's */
{
  const ps = [{ size: 'L', from: 26, to: 30 }, { size: 'XL', from: 32, to: 34 }, { size: 'XXL', from: 36, to: 40 }];
  eq(L.sizes(), ps, 'PakkaBill sizes to start with');
  eq(L.defaultSizes(), ps, 'PakkaBill sizes are the default');
  // as typed in the page: names in any spelling, inches as text, rows in any order
  const mine = [{ size: 'xl', from: '34', to: '36' }, { size: 'm', from: '26', to: '28' }, { size: 'L', from: 30, to: 32 }, { size: '2XL', from: ' 38 ', to: '40' }, { size: '3xl', from: '42', to: '44' }];
  const c = L.checkSizes(mine);
  ok(c.ok, 'own sizes are fine');
  eq(c.sizes, [{ size: 'M', from: 26, to: 28 }, { size: 'L', from: 30, to: 32 }, { size: 'XL', from: 34, to: 36 }, { size: 'XXL', from: 38, to: 40 }, { size: 'XXXL', from: 42, to: 44 }],
    'own sizes: in inch order, written the PakkaBill way, inches as numbers');
  eq(L.setSizes(mine), c.sizes, 'own sizes are used');
  eq(['26', '28', '29', '30', '32', '33', '34', '36', '37', '38', '40', '42', '44', '45', '24', 'Free Size 26-30', 'Free-Size: 30-34', 'Free Size 36-40', 'M', 'L', '2XL', 'S', '38 Alterable'].map((z) => L.blouseSize(z)),
    ['M', 'M', 'L', 'L', 'L', 'XL', 'XL', 'XL', 'XXL', 'XXL', 'XXL', 'XXXL', 'XXXL', null, null, 'M', 'L', 'XXL', 'M', 'L', 'XXL', null, 'XXL'],
    'own sizes: inches, numbers between two sizes go up, ranges by their middle, letter sizes as written');
  eq([['Free Size', 'BLOUSE-RED-26-30'], ['Free Size', 'RB_30_34'], ['Free Size', 'PNK 36 TO 40']].map(([z, k]) => L.blouseSize(z, k)), ['M', 'L', 'XXL'], 'own sizes: Free Size with the inches in the SKU');
  const items = [['B1', '26', 2], ['B1', '30', 1], ['B1', '34', 3], ['B1', 'M', 1], ['B2', '42', 2], ['B2', '46', 1], ['B2', 'Free Size 36-40', 1]].map(([sku, size, qty]) => ({ sku, size, qty }));
  ok(L.looksBlouse(items), 'own sizes: inch sizes look like blouses');
  const ch = L.packChart(items, { blouse: true });
  eq(ch.cols, ['M', 'L', 'XL', 'XXL', 'XXXL', '46'], 'own sizes: a column for each, then sizes outside them as they are');
  eq([ch.totals.M, ch.totals.L, ch.totals.XL, ch.totals.XXL, ch.totals.XXXL, ch.totals['46'], ch.grand], [3, 1, 3, 1, 2, 1, 11], 'own sizes: totals');
  eq(ch.mapped.map((m) => m.from + '>' + m.to), ['26>M', '30>L', '34>XL', 'Free Size 36-40>XXL', '42>XXXL'], 'own sizes: how each size was counted');
  const labs = items.map((x, i) => ({ i, lab: { courier: 'Valmo', rows: [Object.assign({ color: '', order: '' }, x)], orders: [], ids: [] } }));
  eq(labs.map((x) => L.labelSize(x.lab, true)), ['M', 'L', 'XL', 'M', 'XXXL', '46', 'XXL'], 'own sizes: each label is packed as one of them');
  eq(L.sortLabels(labs, { by: 'size', courier: false, mixedLast: true, blouse: true }).map((x) => x.lab.rows[0].size), ['M', '26', '30', '34', 'Free Size 36-40', '42', '46'], 'own sizes: labels in size order (inside a size, as written first)');
  // half sizes: with the size below when the next one starts higher, with the next when it starts there
  L.setSizes([{ size: 'L', from: 26, to: 30 }, { size: 'XL', from: 30.5, to: 34 }]);
  eq(['30', '30.5', '34', '34.5', '35'].map((z) => L.blouseSize(z)), ['L', 'XL', 'XL', null, null], 'half sizes go where the next size starts; the last size ends at its own number');
  L.setSizes([{ size: 'S', from: 32, to: 32 }, { size: 'M', from: 34, to: 34 }]);
  eq(['31', '32', '33', '34', '35', 'Free Size 32-34'].map((z) => L.blouseSize(z)), [null, 'S', 'M', 'M', null, 'M'], 'one number per size');
  // what is not right is not used
  const why = (gs) => { const r = L.checkSizes(gs); return r.ok ? 'ok' : r.why + (r.at != null ? ' ' + r.at : '') + (r.to != null ? '/' + r.to : '') + (r.field ? ' ' + r.field : ''); };
  const g = (size, from, to) => ({ size, from, to });
  eq([[], null, [g('L', 26, 30), g('', 32, 34)], [g('Kurti long size', 1, 2)], [g('L', 26, 30), g('l', 32, 34)], [g('L', 'abc', 30)], [g('L', 26, '')], [g('L', -1, 30)], [g('L', 26, 1000)], [g('L', 30, 26)],
    [g('L', 26, 30), g('XL', 30, 34)], [g('XL', 26, 30), g('L', 32, 34)], [g('XL', 32, 34), g('L', 26, 30)], L.LETTERS.slice(0, 9).map((z, i) => g(z, 10 + 2 * i, 10 + 2 * i)),
    [g('L', '', '')], [{ size: 'S', also: 'XS, M' }, g('M', 30, 32)], [{ size: 'S', also: 'XS' }, { size: 'M', also: ['xs'] }], [{ size: 'Big', from: 40, to: 44 }, g('L', 26, 30)]].map(why),
  ['empty', 'empty', 'name 1', 'name 0', 'same 1/0', 'num 0 from', 'num 0 to', 'num 0 from', 'num 0 to', 'range 0', 'overlap 1/0', 'order 1/0', 'ok', 'many', 'nothing 0', 'taken 0/1', 'twice 1/0', 'ok'],
  'groups that are not right, and why');
  eq(L.setSizes([g('L', 30, 26)]), ps, 'sizes that are not right: PakkaBill sizes are used');
  L.setSizes(mine);
  eq(L.setSizes(null), ps, 'back to PakkaBill sizes');
  eq(['26', '30', '31', '34', '35', '40', '40.5', 'M', 'XXXL'].map((z) => L.blouseSize(z)), ['L', 'L', 'XL', 'XL', 'XXL', 'XXL', null, null, null], 'PakkaBill sizes work as before');
  eq(L.packChart([{ sku: 'K', size: 'M', qty: 2 }], { blouse: true }).cols, ['M', 'L', 'XL', 'XXL'], 'PakkaBill columns are back');
}

/* 16. any product: size groups for jeans, shoes, kids, kurtis and merged letter sizes */
{
  const g = (size, from, to, also) => Object.assign({ size, from, to }, also ? { also } : {});
  // jeans and trousers: waist inches, one number a size
  eq(L.setSizes([g('S', 28, 28), g('M', 30, 30), g('L', 32, 32), g('XL', 34, 34), g('XXL', 36, 36)]).map((x) => x.size), ['S', 'M', 'L', 'XL', 'XXL'], 'jeans groups');
  eq(['28', '29', '30', 'Waist 32', '32 inch', '34', '36', '38', 'M', '30W 32L'].map((z) => L.blouseSize(z)), ['S', 'M', 'M', 'L', 'L', 'XL', 'XXL', null, 'M', null], 'jeans: waist sizes, words around them, letter sizes as they are');
  const jeans = [['J1', '28', 2], ['J1', '30', 1], ['J2', '32', 3], ['J2', '36', 1], ['J2', '40', 1]].map(([sku, size, qty]) => ({ sku, size, qty }));
  ok(L.looksBlouse(jeans), 'jeans: waist sizes are counted in the groups');
  const jc = L.packChart(jeans, { blouse: true });
  eq([jc.cols, jc.totals.S, jc.totals.M, jc.totals.L, jc.totals.XL, jc.totals.XXL, jc.totals['40']], [['S', 'M', 'L', 'XL', 'XXL', '40'], 2, 1, 3, 0, 1, 1], 'jeans chart');
  // shoes: UK / IND sizes with half sizes, groups named any way
  eq(L.setSizes([g('uk 6-7', 6, 7), g('UK 8-9', 8, 9.5)]).map((x) => x.size), ['uk 6-7', 'UK 8-9'], 'shoe groups keep their names as typed');
  eq(['UK 6', 'IND-7', '7.5', 'UK7', '8', 'UK 9.5', '10', 'UK10', 'uk 6-7', '6 UK (EU 39)'].map((z) => L.blouseSize(z)),
    ['uk 6-7', 'uk 6-7', 'uk 6-7', 'uk 6-7', 'UK 8-9', 'UK 8-9', null, null, 'uk 6-7', null], 'shoes: UK and IND sizes, half sizes, a size named like the group');
  eq(L.packChart([{ sku: 'SH', size: 'UK 6', qty: 1 }, { sku: 'SH', size: 'UK 9', qty: 2 }], { blouse: true }).cols, ['uk 6-7', 'UK 8-9'], 'shoes chart');
  // kids: age in years; months are not years, so they stay as written
  L.setSizes([g('2-4 Y', 2, 4), g('5-7 Y', 5, 7)]);
  eq(['2-3 Years', '3-4 Yrs', '4-5 Y', '5-6 Years', '6-7 Years', '7-8 Years', '0-6 Months', 'Age 6'].map((z) => L.blouseSize(z)), ['2-4 Y', '2-4 Y', '2-4 Y', '5-7 Y', '5-7 Y', null, null, '5-7 Y'], 'kids: ages by their middle, past the last group as written');
  // letter sizes merged, and sizes written another way, with no numbers at all
  const merge = L.checkSizes([{ size: 's', also: 'XS, xxs' }, { size: '3XL+', also: '3XL, 4XL,5xl, 3XL' }, { size: 'Big', also: ['Free Size', 'free', 'One Size'] }]);
  ok(merge.ok, 'groups without numbers are fine');
  eq(merge.sizes, [{ size: 'S', also: ['XS', 'xxs'] }, { size: '3XL+', also: ['3XL', '4XL', '5xl'] }, { size: 'Big', also: ['Free Size'] }], 'groups without numbers: each size once, as typed (One Size is Free Size)');
  L.setSizes(merge.sizes);
  eq(['XS', 'xs', 'S', 'XXS', '3XL', 'XXXL', '4XL', '5XL', '6XL', 'M', 'Free Size', 'ONE SIZE', '32', 'BIG'].map((z) => L.blouseSize(z)), ['S', 'S', 'S', 'S', '3XL+', '3XL+', '3XL+', '3XL+', null, null, 'Big', 'Big', null, 'Big'], 'merged letter sizes');
  const kurtis = [['K1', 'XS', 1], ['K1', 'S', 2], ['K1', 'M', 3], ['K2', '4XL', 1], ['K2', '3XL', 2]].map(([sku, size, qty]) => ({ sku, size, qty }));
  const kc = L.packChart(kurtis, { blouse: true });
  eq([kc.cols, kc.totals.S, kc.totals.M, kc.totals['3XL+'], kc.totals.Big], [['S', 'M', '3XL+', 'Big'], 3, 3, 3, 0], 'kurti chart with merged sizes');
  eq(kc.mapped.map((m) => m.from + '>' + m.to), ['XS>S', '3XL>3XL+', '4XL>3XL+'], 'kurti chart: how each size was counted');
  const klabs = kurtis.map((x, i) => ({ i, lab: { courier: 'Valmo', rows: [Object.assign({ color: '', order: '' }, x)], orders: [], ids: [] } }));
  eq(klabs.map((x) => L.labelSize(x.lab, true)), ['S', 'S', 'M', '3XL+', '3XL+'], 'kurti labels packed as their groups');
  // numbers and sizes written another way in one group; Free Size in a group wins over the SKU
  L.setSizes([g('L', 26, 30, 'Free Size'), g('XL', 32, 34)]);
  eq([L.blouseSize('Free Size', 'BLOUSE-32-34'), L.blouseSize('31'), L.blouseSize('Free Size 32-34')], ['L', 'XL', 'XL'], 'Free Size counted where the seller put it');
  // a group named like a number counts that size too
  L.setSizes([g('32', 31, 33)]);
  eq(['31', '32', '33', '34'].map((z) => L.blouseSize(z)), ['32', '32', '32', null], 'a group named 32');
  // the number in a size
  eq(['32', '36 inch', '38 Alterable', 'UK 7', 'IND-6', '7.5', '100 cm', 'Waist 30', '2-3 Years', 'Free-Size: 30-34', '32B', 'XL', '0-6 Months', '1 2 3', ''].map(L.sizeNumber),
    [32, 36, 38, 7, 6, 7.5, 100, 30, 2.5, 32, null, null, null, null, null], 'the number in a size');
  eq(L.setSizes(null), [{ size: 'L', from: 26, to: 30 }, { size: 'XL', from: 32, to: 34 }, { size: 'XXL', from: 36, to: 40 }], 'back to PakkaBill groups');
  eq(['UK 7', '5-6 Years', '28', '42'].map((z) => L.blouseSize(z)), [null, null, 'L', null], 'PakkaBill groups: only blouse inches');
}

/* the buyer's first name, for "Thank you, Neha!" */
{
  const name = (who, x) => read([it('Customer Address', 28, 805, 9), it('COD: Check the payable amount on the app', 230, 805), it(who, 28, 792), it(x || 'Delhivery', 260, 792, 12), it('12 MG Road, Jaipur', 28, 781)].concat(HEAD, row(622, 'K-1', 'M', 1, 'Red', '260000000000001_1'), INV)).buyer;
  eq(read(top('Valmo', 'VL0081234567').concat(HEAD, row(622, 'K-1', 'M', 1, 'Red', '260000000000001_1'), INV)).buyer, 'Ramesh', 'buyer: first name on a Meesho label');
  eq(['neha SHARMA', 'Mrs. Anjali Yadav', 'S K Gupta', 'Md Arif', 'अंजलि यादव', 'House No 12', 'R'].map((s) => name(s)), ['Neha', 'Anjali', 'Gupta', 'Arif', '', '', ''], 'buyer: titles and initials skipped, anything that is not plainly a name is left out');
  eq(read([it('SKU: TSHIRT-9', 28, 600), it('Size: XXL', 28, 588), it('Qty: 3', 28, 576)]).buyer, '', 'buyer: no address on the label');
}

console.log(`${checks - fails}/${checks} label checks passed`);
if (fails) process.exit(1);
