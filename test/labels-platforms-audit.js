// Checks of the label sorter engine (labels.html) on other platforms' labels: Flipkart's label with its
// Tax Invoice under it, Amazon's label page followed by its invoice page (the products are on the invoice),
// a label that is a picture, and pages that must still read as before (Meesho, unknown).
// Layouts follow the platforms' label PDFs (demo data only). Run: node test/labels-platforms-audit.js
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

const W = (s, z) => [...s].reduce((t, c) => t + (c === ' ' ? 0.28 : /[A-Z]/.test(c) ? 0.68 : /\d/.test(c) ? 0.56 : 0.5), 0) * z;
const it = (str, x, y, z = 7) => ({ str, transform: [z, 0, 0, z, x, y], width: W(str, z) });
const up = (str, x, y, z = 7) => ({ str, transform: [0, -z, z, 0, x, y], width: W(str, z) }); // text turned to read downwards
const linesOf = (items) => L.lines(L.words(items));
const read = (items) => L.parseLabel(linesOf(items));

/* ---------- Flipkart: the label on top, the Tax Invoice under it ---------- */
function flipkart(rows, opts) {
  const o = opts || {};
  const a = [it('STD', 213, 800, 10), it('E-Kart Logistics', 250, 803, 8), it('SURFACE', 402, 803, 6), it('E', 515, 798, 10),
    it(o.od || 'OD512398745612345600', 250, 790, 8), it(o.pay || 'PREPAID', 402, 790, 8), it('Ordered through', 213, 776, 8),
    up('AWB No. FMPP51234567890', 300, 765, 7), up('(Z) LKO/RBY', 218, 700, 7),
    it('Shipping/Customer address:', 323, 705), it('Name: Naruto Uzumaki', 323, 694), it('Hidden Leaf Village, Hokage Road,', 323, 683),
    it('Konoha - 110001, IN-UP', 323, 672), it('HBD: 24 - 08', 213, 662, 8), it('CPD: 27 - 08', 213, 650, 8),
    it('Sold By:Shinobi Threads, 7th Hokage Lane, Leaf Market,', 213, 636, 6), it('Konoha, Hidden Leaf Village, Konoha - 110001', 213, 627, 6),
    it('GSTIN: 27AACTS1234A1Z9', 213, 613, 6), it('SKU ID | Description', 290, 600, 6.5), it('QTY', 503, 600, 6.5)];
  let y = 589;
  rows.forEach((r, i) => {
    a.push(it(String(i + 1), 212, y), it(r[0], 231, y), it(String(r[2]), 507, y));
    (r[1] || []).forEach((t) => { y -= 10; a.push(it(t, 231, y)); });
    y -= 11;
  });
  a.push(it('FMPP51234567890', 221, 525, 8), it('B2', 475, 512, 14), it('Not for resale.', 212, 494), it('Printed at 1045 hrs, 24/08/26', 360, 494),
    it('Tax Invoice', 86, 470, 8), it('Order Id:', 160, 470, 6), it('Invoice No:', 300, 470, 6), it('GSTIN: 27AACTS1234A1Z9', 430, 470, 6),
    it('Sold By', 86, 440, 6), it('Billing Address', 247, 440, 6), it('Shipping ADDRESS', 424, 440, 6),
    it('Product', 115, 400, 6), it('Description', 205, 400, 6), it('Qty', 305, 400, 6), it('Total', 560, 400, 6),
    it('Akatsuki Cloud Hoodie - Black (M)', 73, 388, 6), it('HSN: 61091000 | IGST: 18.00%', 205, 388, 6), it('1', 310, 388, 6),
    it('TOTAL QTY: 1', 73, 355, 6), it('TOTAL PRICE: ₹1,591.94', 500, 355, 6));
  return a;
}
{
  const r = read(flipkart([['ST-NBK-AKATSUKI-01 | Akatsuki Cloud', ['Hoodie - Black (M)'], 1]]));
  ok(r.ok, 'flipkart: label is read');
  eq(r.rows, [{ sku: 'ST-NBK-AKATSUKI-01', size: 'M', qty: 1, color: '', order: 'OD512398745612345600' }], 'flipkart: SKU without the serial number and name, size from the name');
  eq(r.courier, 'Ekart', 'flipkart: E-Kart Logistics is Ekart');
  eq(r.pay, 'Prepaid', 'flipkart: prepaid');
  ok(r.cutY != null && r.cutY > 470 && r.cutY < 494, 'flipkart: the label ends at the Tax Invoice', String(r.cutY));
  ok(r.ids.indexOf('FMPP51234567890') >= 0, 'flipkart: tracking number kept', JSON.stringify(r.ids));
  eq(r.orders, ['OD512398745612345600'], 'flipkart: order number');
  eq(L.platOf(linesOf(flipkart([['A | B', [], 1]]))), 'flipkart', 'flipkart: page is Flipkart');
}
{
  // two products, a size in "(Colour, Size)", a quantity of 2, a long name over three lines
  const r = read(flipkart([['KURTA-BLU | Women Rayon Kurta', ['(Blue, XL)'], 2], ['SAREE-07 | Silk Saree with Blouse Piece', ['Banarasi Weave, Free Size', 'Zari Border (Free Size)'], 1]], { pay: 'COD' }));
  eq(r.rows.map((x) => [x.sku, x.size, x.qty]), [['KURTA-BLU', 'XL', 2], ['SAREE-07', 'Free Size', 1]], 'flipkart: two products');
  eq(r.pay, 'COD', 'flipkart: COD');
}
{
  // size only in the SKU (a letter size), never a number at the end of a SKU
  const a = read(flipkart([['TSHIRT-RED-XXL | Men Round Neck T-Shirt', [], 1]]));
  eq(a.rows[0].size, 'XXL', 'flipkart: letter size from the SKU');
  const b = read(flipkart([['DESIGN-0042 | Printed Cotton Bedsheet', ['(Pack of 2)'], 1]]));
  eq(b.rows[0].size, '', 'flipkart: no size from a design number or "Pack of 2"');
  const c = read(flipkart([['KIDS-FROCK | Girls Frock', ['(Pink, 6-7 Years)'], 1]]));
  eq(c.rows[0].size, '6-7 Years', 'flipkart: kids age size');
}
{
  // a label with no pipe between SKU and name (drawn as a line): the SKU is the first word
  const r = read(flipkart([['ABC-100-M Cotton Kurti', ['Green (M)'], 1]]));
  eq([r.rows[0].sku, r.rows[0].size], ['ABC-100-M', 'M'], 'flipkart: no pipe, SKU is the first word');
}

/* ---------- Amazon: label page, then its invoice page ---------- */
const AMZ = '402-9876543-1111111';
function amazonLabel(order, opts) {
  const o = opts || {};
  return [it('AWB 987654321098', 205, 790, 8), it('SUR', 398, 805, 12), it('0.25 kgs', 393, 787, 8), it('30/06', 395, 750, 10), it(o.pay || 'PREPAID', 388, 730, 9),
    it('Ship To:', 150, 770, 8), it('Atul Uzumaki', 150, 757), it('74, Konoha Road, Hidden Leaf Village,', 150, 746), it('Konoha 821115, IN-BH', 150, 735),
    it('BOX 1 of 1', 437, 708, 6), it('Order Id: ' + order, 150, 690), it('Ship Date: 28/06/2024', 150, 680),
    it('DELIVERY STATION', 352, 690, 4), it('KNHA', 360, 680, 10), it('SECTOR', 430, 690, 4), it('A', 438, 680, 10), it('SORTZONE', 495, 690, 4), it('A1', 500, 680, 10),
    up('XYZ123456789', 505, 740, 7),
    it('Ship From: Rohit Kumo Traders', 150, 595, 6), it('Customer Self Declaration : The goods sold are intended for end user consumption. Not for resale.', 150, 560, 6),
    it('#', 152, 545, 6), it('SELLER', 180, 545, 6), it('GSTIN', 270, 545, 6), it('INVOICE', 350, 545, 6), it('DATE', 420, 545, 6), it('ITEM TYPE', 480, 545, 6),
    it('1', 152, 532, 6), it('Rohit Kumo Traders', 165, 532, 6), it('29KUMO1234A1Z5', 255, 532, 6), it('INV-2024-0777', 345, 532, 6), it('28-06-2024', 415, 532, 6), it('NINJA BAND', 480, 532, 6),
    it('Sold on: www.amazon.in', 150, 470, 6), it('ATSPL', 490, 470, 10)];
}
function amazonInvoice(order, items) {
  const a = [it('Tax Invoice/Bill of Supply/Cash Memo', 384, 805, 7), it('(Triplicate for Supplier)', 444, 797, 7),
    it('Sold By :', 150, 780, 6), it('Rohit Kumo Traders', 150, 772, 6), it('Billing Address :', 500, 780, 6), it('Atul Uzumaki', 520, 772, 6),
    it('PAN No: AABFK1234K', 150, 730, 6), it('GST Registration No: 29KUMO1234A1Z5', 150, 722, 6),
    it('Order Number: ' + order, 150, 690, 6), it('Order Date: 28.06.2024', 150, 682, 6), it('Invoice Number : INV-2024-0777', 440, 690, 6),
    it('Sl.', 150, 655, 5), it('No.', 150, 649, 5), it('Description', 170, 652, 5.5), it('Unit Price', 328, 652, 5.5), it('Qty', 367, 652, 5.5),
    it('Net Amount', 386, 652, 5.5), it('Tax', 420, 655, 5), it('Rate', 420, 649, 5), it('Tax', 445, 655, 5), it('Type', 445, 649, 5), it('Tax Amount', 470, 652, 5.5), it('Total', 508, 655, 5), it('Amount', 508, 649, 5)];
  let y = 640;
  items.forEach((x, i) => {
    a.push(it(String(i + 1), 153, y, 5.5), it('₹499.00', 330, y, 5.5), it(String(x.qty), 373, y, 5.5), it('₹499.00', 388, y, 5.5), it('18%', 428, y, 5.5), it('IGST', 450, y, 5.5), it('₹89.82', 478, y, 5.5), it('₹588.82', 510, y, 5.5));
    x.lines.forEach((t, k) => { a.push(it(t, 170, y - 7 * k, 5.5)); });
    y -= 7 * x.lines.length + 4;
    if (x.ship) { a.push(it('Shipping Charges', 170, y, 5.5), it('₹40.00', 330, y, 5.5), it('₹40.00', 388, y, 5.5)); y -= 11; }
  });
  a.push(it('TOTAL:', 150, y - 4, 5.5), it('₹89.82', 478, y - 4, 5.5), it('₹588.82', 510, y - 4, 5.5), it('Amount in Words:', 150, y - 14, 5.5),
    it('Five Hundred Eighty Eight Rupees and Eighty Two Paise Only', 150, y - 21, 5.5), it('Whether tax is payable under reverse charge - No', 150, y - 60, 5));
  return a;
}
const NINJA = { qty: 1, lines: ['Hidden Leaf Ninja Headband (Metal Plate) |', 'B0CXYZ1234 ( NINJA-BAND-01 )', 'HSN:7117'] };
{
  const lab = read(amazonLabel(AMZ)), inv = read(amazonInvoice(AMZ, [NINJA]));
  eq([lab.ok, lab.why, lab.order], [false, 'amz', AMZ], 'amazon: label page waits for its invoice');
  eq(lab.courier, 'Amazon Shipping', 'amazon: ATSPL is Amazon Shipping');
  eq([inv.ok, inv.why, inv.order], [false, 'inv', AMZ], 'amazon: invoice page is an invoice');
  eq(inv.rows, [{ sku: 'NINJA-BAND-01', size: '', qty: 1, color: '', order: AMZ }], 'amazon: SKU from "( SKU )" after the ASIN');
  const pages = [{ lab }, { lab: inv }];
  L.pairInvoices(pages);
  ok(pages[0].lab.ok, 'amazon: label gets the products');
  eq(pages[0].lab.rows.map((r) => [r.sku, r.qty]), [['NINJA-BAND-01', 1]], 'amazon: label rows');
  eq(pages[0].lab.orders, [AMZ], 'amazon: label order number');
  eq(pages[0].lab.pay, 'Prepaid', 'amazon: prepaid from the label');
  ok(pages[1].of === pages[0] && pages[0].att.length === 1 && pages[0].att[0] === pages[1], 'amazon: invoice travels with its label');
  eq([L.platOf(linesOf(amazonLabel(AMZ))), L.platOf(linesOf(amazonInvoice(AMZ, [NINJA])))], ['amazon', 'amazoninv'], 'amazon: page kinds');
}
{
  // label pages that are pictures (no text), two orders, two products and a quantity of 3, shipping charges row
  const o2 = '171-1234567-7654321';
  const two = [{ qty: 3, lines: ['Women Cotton Kurta Set (XL) |', 'B0ABCDE123 ( KRT-SET-RED-XL )', 'HSN:6204'], ship: true },
    { qty: 1, lines: ['Dupatta | B0ABCDE999 ( DUP-01 )', 'HSN:6214'] }];
  const pages = [{ lab: read([]) }, { lab: read(amazonInvoice(AMZ, [NINJA])) }, { lab: read([]) }, { lab: read(amazonInvoice(o2, two)) }];
  eq(pages[0].lab.why, 'image', 'amazon: a picture label has no text');
  L.pairInvoices(pages);
  eq([pages[0].lab.ok, pages[2].lab.ok], [true, true], 'amazon: picture labels get their invoices');
  eq(pages[2].lab.rows.map((r) => [r.sku, r.size, r.qty]), [['KRT-SET-RED-XL', 'XL', 3], ['DUP-01', '', 1]], 'amazon: two products, size from the name');
  eq(pages[2].lab.orders, [o2], 'amazon: second order');
  eq(pages[0].lab.courier, 'Amazon', 'amazon: courier unknown on a picture label is Amazon');
  ok(pages[3].of === pages[2] && pages[1].of === pages[0], 'amazon: each invoice with its own label');
}
{
  // an invoice page whose order differs from the label before it pairs by order number; an invoice alone stands as a label
  const o2 = '171-1234567-7654321';
  const pages = [{ lab: read(amazonLabel(o2)) }, { lab: read(amazonLabel(AMZ)) }, { lab: read(amazonInvoice(o2, [NINJA])) }, { lab: read(amazonInvoice('408-0000000-0000001', [NINJA])) }];
  L.pairInvoices(pages);
  ok(pages[2].of === pages[0], 'amazon: invoice finds its label by order number');
  eq(pages[1].lab.ok, false, 'amazon: label without its invoice is not read');
  ok(pages[3].lab.ok && pages[3].lab.alone && !pages[3].of, 'amazon: invoice with no label stands alone');
  // a second invoice page with the same order (the invoice runs on) stays with the same label
  const run = [{ lab: read([]) }, { lab: read(amazonInvoice(AMZ, [NINJA])) }, { lab: read(amazonInvoice(AMZ, [{ qty: 2, lines: ['Kunai Set | B0KUNAI001 ( KUNAI-SET )'] }])) }];
  L.pairInvoices(run);
  eq(run[0].lab.rows.map((r) => [r.sku, r.qty]), [['NINJA-BAND-01', 1], ['KUNAI-SET', 2]], 'amazon: invoice over two pages');
  ok(run[2].of === run[0] && run[0].att.length === 2, 'amazon: both invoice pages travel with the label');
  // an invoice without "( SKU )": the product name is the SKU, so the same products still sort together
  const plain = read(amazonInvoice(AMZ, [{ qty: 1, lines: ['Steel Water Bottle 1 Litre', 'HSN:7323'] }]));
  eq(plain.rows[0].sku, 'Steel Water Bottle 1 Litre', 'amazon: no SKU written, the name is used');
}

/* ---------- pages that read as before ---------- */
{
  // Meesho
  const meesho = [it('Customer Address', 28, 805, 9), it('Ramesh Kumar', 28, 792), it('If undelivered, return to:', 28, 752), it('Valmo', 260, 760, 14), it('VL0081234567', 270, 678, 10),
    it('Product Details', 28, 650, 9), it('SKU', 28, 636), it('Size', 160, 636), it('Qty', 220, 636), it('Color', 255, 636), it('Order No.', 310, 636),
    it('KURTI-RED-01', 28, 622), it('XL', 160, 622), it('1', 224, 622), it('Red', 255, 622), it('260000000000000_1', 310, 622), it('TAX INVOICE', 250, 435, 11)];
  const r = read(meesho);
  eq(L.platOf(linesOf(meesho)), 'meesho', 'meesho: page is Meesho');
  eq(r.rows, [{ sku: 'KURTI-RED-01', size: 'XL', qty: 1, color: 'Red', order: '260000000000000_1' }], 'meesho: read as before');
  // a label from another courier app with "SKU: ... Qty: ..." lines
  const kv = read([it('Ship To: Asha, Pune 411001', 30, 700), it('SKU: MUG-WHITE-11', 30, 650), it('Qty: 2', 30, 640)]);
  eq([kv.ok, kv.rows[0].sku, kv.rows[0].qty], [true, 'MUG-WHITE-11', 2], 'other: "SKU:" lines still read');
  eq(L.platText('Ship To: Asha'), '', 'other: unknown page');
}

console.log(fails ? `${fails} of ${checks} platform label checks FAILED` : `${checks} of ${checks} platform label checks passed`);
process.exit(fails ? 1 : 0);
