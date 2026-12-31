// Checks of the label cropper engine (cropper.js, window.PBCrop): finding the label on a page,
// ignoring specks, blank pages, the gap and "all sides" options, the minimum size, and turning the
// visual box into PDF coordinates for pages turned 0, 90, 180 and 270 degrees (same maths as PDF.js).
// Run: node test/cropper-audit.js   (exits 1 on any failure)
'use strict';
global.window = global;
require('../src/tools/cropper.js');
const E = global.PBCrop;

let fails = 0, checks = 0;
function ok(cond, what, detail) { checks++; if (!cond) { fails++; console.log('FAIL  ' + what + (detail ? '  ' + detail : '')); } }
function eq(a, b, what) { const A = JSON.stringify(a), B = JSON.stringify(b); ok(A === B, what, `expected ${B}, got ${A}`); }

function page(w, h, rects) {
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (const r of rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const i = (y * w + x) * 4; data[i] = data[i + 1] = data[i + 2] = r.c == null ? 0 : r.c;
  }
  return data;
}

// content box
eq(E.contentBox(page(100, 200, []), 100, 200), null, 'blank page is null');
eq(E.contentBox(page(100, 200, [{ x: 10, y: 5, w: 80, h: 90 }]), 100, 200), { top: 5, bottom: 95, left: 10, right: 90 }, 'label at the top');
eq(E.contentBox(page(100, 200, [{ x: 10, y: 5, w: 80, h: 90 }, { x: 50, y: 180, w: 1, h: 1 }]), 100, 200), { top: 5, bottom: 95, left: 10, right: 90 }, 'single speck below is ignored');
eq(E.contentBox(page(100, 200, [{ x: 10, y: 5, w: 80, h: 90 }, { x: 20, y: 150, w: 30, h: 2 }]), 100, 200).bottom, 152, 'a real line below is kept');
eq(E.contentBox(page(100, 200, [{ x: 0, y: 0, w: 100, h: 200, c: 245 }]), 100, 200), null, 'very light grey counts as white');
eq(E.contentBox(page(100, 200, [{ x: 10, y: 10, w: 20, h: 20, c: 200 }]), 100, 200), { top: 10, bottom: 30, left: 10, right: 30 }, 'mid grey counts as content');

// cut box
eq(E.cutBox(288, 842, { top: 10, bottom: 400, left: 20, right: 260 }, 8, false), { x0: 0, y0: 0, x1: 288, y1: 408 }, 'bottom only');
eq(E.cutBox(288, 842, { top: 10, bottom: 400, left: 20, right: 260 }, 8, true), { x0: 12, y0: 2, x1: 268, y1: 408 }, 'all sides');
eq(E.cutBox(288, 842, { top: 10, bottom: 838, left: 20, right: 260 }, 8, false).y1, 842, 'never past the page');
eq(E.cutBox(288, 842, { top: 2, bottom: 4, left: 100, right: 102 }, 0, true), { x0: 92, y0: 2, x1: 110, y1: 20 }, 'tiny content: at least the minimum size');

// PDF coordinates, checked against PDF.js's viewport transform
function pdfjsInverse(view, rot, vx, vy) {
  const [a, b, c, d] = view, cx = (a + c) / 2, cy = (b + d) / 2;
  let A, B, C, D;
  switch (rot) { case 90: A = 0; B = 1; C = 1; D = 0; break; case 180: A = -1; B = 0; C = 0; D = 1; break; case 270: A = 0; B = -1; C = -1; D = 0; break; default: A = 1; B = 0; C = 0; D = -1; }
  let ox, oy;
  if (A === 0) { ox = Math.abs(cy - b); oy = Math.abs(cx - a); } else { ox = Math.abs(cx - a); oy = Math.abs(cy - b); }
  const t = [A, B, C, D, ox - A * cx - C * cy, oy - B * cx - D * cy];
  const det = t[0] * t[3] - t[1] * t[2];
  const x = vx - t[4], y = vy - t[5];
  return [(x * t[3] - y * t[2]) / det, (y * t[0] - x * t[1]) / det];
}
const view = [15, 30, 303, 872]; // offset box, 288 x 842
for (const rot of [0, 90, 180, 270]) {
  const [vw, vh] = E.visualSize(view, rot);
  for (const [vx, vy] of [[0, 0], [vw, vh], [37, 121], [vw - 5, 9]]) {
    const got = E.toPdf(view, rot, vx, vy), want = pdfjsInverse(view, rot, vx, vy);
    ok(Math.abs(got[0] - want[0]) < 1e-9 && Math.abs(got[1] - want[1]) < 1e-9, `toPdf rot ${rot} (${vx},${vy})`, `expected ${want}, got ${got}`);
  }
  const full = E.pdfRect(view, rot, { x0: 0, y0: 0, x1: vw, y1: vh });
  eq(full, [15, 30, 288, 842], `full page rot ${rot} is the whole box`);
}
// rot 0: cut the bottom half → keeps the top half of user space
eq(E.pdfRect(view, 0, { x0: 0, y0: 0, x1: 288, y1: 421 }), [15, 451, 288, 421], 'rot 0 keeps the top');
// rot 90: visual is 842 wide x 288 tall; cut visual bottom at 100 → user x from 15 to 115
eq(E.pdfRect(view, 90, { x0: 0, y0: 0, x1: 842, y1: 100 }), [15, 30, 100, 842], 'rot 90 keeps the visual top');
eq(E.pdfRect(view, 180, { x0: 0, y0: 0, x1: 288, y1: 421 }), [15, 30, 288, 421], 'rot 180 keeps the visual top');
eq(E.pdfRect(view, 270, { x0: 0, y0: 0, x1: 842, y1: 100 }), [203, 30, 100, 842], 'rot 270 keeps the visual top');


// exact label sizes: the label fits inside the page with the margin, upright, centred; turned only when much bigger
eq(E.SIZES['4x4'], [288, 288], '4x4 inch is 288 x 288 pt');
eq(E.SIZES['4x6'], [288, 432], '4x6 inch is 288 x 432 pt');
const close = (a, b) => Math.abs(a - b) < 1e-6;
for (const rot of [0, 90, 180, 270]) {
  const [vw, vh] = E.visualSize(view, rot);
  // a tall label in the top part of the page as shown
  const cut = { x0: 10, y0: 12, x1: Math.min(vw, 10 + 260), y1: 12 + 380 };
  for (const [OW, OH, name] of [[288, 288, '4x4'], [288, 432, '4x6']]) {
    const f = E.fitMatrix(view, rot, cut, OW, OH, 6);
    const pts = [[cut.x0, cut.y0], [cut.x1, cut.y0], [cut.x0, cut.y1], [cut.x1, cut.y1]].map(([x, y]) => E.apply(f.m, ...E.toPdf(view, rot, x, y)));
    ok(pts.every(([x, y]) => x > 6 - 1e-6 && x < OW - 6 + 1e-6 && y > 6 - 1e-6 && y < OH - 6 + 1e-6), `${name} rot ${rot}: label inside the margin`, JSON.stringify(pts));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    ok(close((Math.min(...xs) + Math.max(...xs)) / 2, OW / 2) && close((Math.min(...ys) + Math.max(...ys)) / 2, OH / 2), `${name} rot ${rot}: centred`);
    ok(close(Math.max(...xs) - Math.min(...xs), OW - 12) || close(Math.max(...ys) - Math.min(...ys), OH - 12), `${name} rot ${rot}: as big as fits`);
    eq(f.turned, false, `${name} rot ${rot}: tall label is not turned`);
    // upright: the label's top-left (as shown) is at the top-left of the new page
    const tl = pts[0], br = pts[3];
    ok(tl[0] < br[0] && tl[1] > br[1], `${name} rot ${rot}: label stays upright`, JSON.stringify([tl, br]));
    const m = f.m; ok(m[0] * m[3] - m[1] * m[2] > 0, `${name} rot ${rot}: not mirrored`);
  }
  // a wide label on a 4x6 page is turned a quarter, and still not mirrored
  const wide = { x0: 0, y0: 0, x1: Math.min(vw, 280), y1: 120 };
  const fw = E.fitMatrix(view, rot, wide, 288, 432, 0);
  eq(fw.turned, true, `rot ${rot}: wide label turned on 4x6`);
  ok(fw.m[0] * fw.m[3] - fw.m[1] * fw.m[2] > 0, `rot ${rot}: turned label not mirrored`);
  const c = [[wide.x0, wide.y0], [wide.x1, wide.y1]].map(([x, y]) => E.apply(fw.m, ...E.toPdf(view, rot, x, y)));
  ok(c.every(([x, y]) => x > -1e-6 && x < 288 + 1e-6 && y > -1e-6 && y < 432 + 1e-6), `rot ${rot}: turned label inside the page`, JSON.stringify(c));
}

// whose label it is, and where its invoice starts (Meesho as before; Flipkart at its "Tax Invoice";
// Amazon's label page never; other couriers only at an invoice heading with invoice words under it)
eq(E.platText('If undelivered, return to: Kavya Fashions Product Details SKU Size Qty'), 'meesho', 'Meesho label');
eq(E.platText('E-Kart Logistics Ordered through Flipkart OD432187650912345678 SKU ID | Description QTY HBD: 12-11 CPD: 14-11'), 'flipkart', 'Flipkart label');
eq(E.platText('Ship To: Asha Order Id: 402-1234567-1234567 ATSPL Sold on: www.amazon.in'), 'amazon', 'Amazon label page');
eq(E.platText('Tax Invoice/Bill of Supply/Cash Memo (Original for Recipient) Order Number: 402-1234567-1234567'), 'amazoninv', 'Amazon invoice page');
eq(E.platText('Shiprocket Ship To: Asha AWB 1234'), '', 'other courier');
const MEESHO_STOP = /tax\s*invoice|\binvoice\b|bill\s*to|ship\s*to|sold\s*by|original\s*for|bill\s*of\s*supply/i;
const L = (str, top) => ({ str, top });
eq(E.invoiceTop([L('If undelivered, return to:', 20), L('Product Details', 200), L('BILL TO / SHIP TO', 430), L('TAX INVOICE', 420)], 'meesho', 842, MEESHO_STOP), 420, 'Meesho: first invoice word (unchanged)');
eq(E.invoiceTop([L('Sold By: Kavya Fashions', 300), L('SKU ID | Description', 250), L('Tax Invoice', 470), L('Sold By: Kavya', 500)], 'flipkart', 842, MEESHO_STOP), 470, 'Flipkart: its Tax Invoice heading, not "Sold By" on the label');
eq(E.invoiceTop([L('Sold By: Kavya Fashions', 300)], 'flipkart', 842, MEESHO_STOP), null, 'Flipkart label alone: no cut');
eq(E.invoiceTop([L('Ship To:', 200), L('Tax Invoice', 500)], 'amazon', 842, MEESHO_STOP), null, 'Amazon label page: never cut');
eq(E.invoiceTop([L('Ship To:', 200), L('Sold By: X', 300)], '', 842, MEESHO_STOP), null, 'other courier: "Ship To" and "Sold By" are not an invoice');
eq(E.invoiceTop([L('Ship To:', 200), L('Tax Invoice', 500), L('Invoice No: 77', 520), L('HSN 6204', 560)], '', 842, MEESHO_STOP), 500, 'other courier: invoice heading with invoice words under it');
eq(E.invoiceTop([L('Ship To:', 200), L('Tax Invoice', 500)], '', 842, MEESHO_STOP), null, 'other courier: a heading alone is not enough');
eq(E.invoiceTop([L('Tax Invoice', 50), L('Invoice No: 77', 70)], '', 842, MEESHO_STOP), null, 'invoice-only page (heading at the top): no cut');
eq(E.invoiceTop([L('Ship To:', 200), L('Invoice No: SR77', 300), L('Invoice Value: 499', 320), L('IGST 18%', 340)], '', 842, MEESHO_STOP), null, 'other courier: "Invoice No" and "Invoice Value" on the label are fields, not an invoice');
// words one at a time, joined into lines
const W = (str, x0, y, z = 10) => ({ str, top: y - z - 2, x0, x1: x0 + str.length * z * 0.5, y, z });
const R = E.runs([W('Invoice', 58, 510), W('Tax', 40, 510), W('Order', 300, 510), W('Ship', 40, 200), W('To:', 64, 200.2), W('Invoice', 40, 530), W('No:', 78, 530), W('77', 98, 530)]);
eq(R.map((l) => l.str).join(' | '), 'Ship To: | Tax Invoice | Order | Invoice No: 77', 'runs: words on a row join into lines; a far word stays apart');
eq(E.invoiceTop(R, 'flipkart', 842, MEESHO_STOP), 498, 'Flipkart: "Tax" "Invoice" given one at a time is still the heading');
eq(E.invoiceTop(R, '', 842, MEESHO_STOP), 498, 'other courier: the heading from words, with "Invoice No" under it');
eq(E.runs([W('Tax Invoice', 40, 500), W('Tax Invoice', 40.5, 500)]).map((l) => l.str).join(' | '), 'Tax Invoice | Tax Invoice', 'runs: text drawn twice (bold) is not joined into one line');
eq(E.runs([W('T', 40, 500), { ...W('ax', 45, 500), x0: 45.5 }]).map((l) => l.str).join(' | '), 'Tax', 'runs: letters given one at a time join without spaces');
// a dashed line across the page, a solid line and a line of text
function rowOf(w, segs) { const d = new Uint8ClampedArray(w * 4).fill(255); for (const [a, b] of segs) for (let x = a; x < b; x++) d[x * 4] = d[x * 4 + 1] = d[x * 4 + 2] = 0; return d; }
const dashes = []; for (let x = 20; x < 380; x += 12) dashes.push([x, x + 6]);
ok(E.dashRow(rowOf(400, dashes), 400, 0), 'dashed line across the page');
ok(!E.dashRow(rowOf(400, [[20, 380]]), 400, 0), 'a solid line is not dashed');
ok(!E.dashRow(rowOf(400, dashes.slice(0, 10)), 400, 0), 'a short dashed piece is not the line');
ok(!E.dashRow(rowOf(400, []), 400, 0), 'a white row is not the line');

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
