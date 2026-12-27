// Audit of variant (size) costs in the Meesho P&L engine, read from pnl.html like test/pnl-audit.js.
// Run: node test/pnl-variants-audit.js   (exits 1 on any failure)
//
// 1. A SKU with sizes: each size is costed at its own price, a size with no price uses the SKU's.
// 2. The sizes of a SKU always add up to the SKU (sales, cost, profit), and to the whole P&L.
// 3. Selling price per size is read from the Meesho files (no typed price); margin = price - purchase price.
// 4. Price history: orders keep the price of their own date; a later price change never moves old months.
// 5. The price helpers (set from a day, clear, backdate) and the size lookup from the SKU or product name.
'use strict';
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'pnl.html'), 'utf8');
const start = html.indexOf('/* Hisaab engine');
const mod = { exports: {} };
new Function('module', 'self', html.slice(start, html.indexOf('</script>', start)))(mod, undefined);
const E = mod.exports;

let fails = 0, checks = 0;
function ok(cond, what, detail) { checks++; if (!cond) { fails++; console.log('FAIL  ' + what + (detail ? '  ' + detail : '')); } }
function eq(a, b, what) { ok(JSON.stringify(a) === JSON.stringify(b), what, `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }

const cfg = Object.assign({}, E.DEFAULTS);

/** The demo books, with the sizes of one SKU set to exactly two: orders of BPYG05 alternate 38 and 40. */
function books(split) {
  const D = E.demo();
  const sh = D.ordBook.sheets[0], rows = sh.rows, H = rows[0];
  const iSku = H.indexOf('SKU'), iSize = H.indexOf('Size');
  let k = 0;
  if (split) for (let i = 1; i < rows.length; i++) if (rows[i][iSku] === split) rows[i][iSize] = k++ % 2 ? '40' : '38';
  return D;
}
function run(D, costs, per0) {
  const files = [D.payBook, D.ordBook].map((b) => E.ingest(b.name, 0, b.sheets, cfg));
  const M = E.merge(files), IX = E.index(M, cfg, costs, {});
  const per = E.periodFor(per0 || { mode: 'all', basis: 'pay' }, M, IX);
  return { M, IX, per, R: E.compute(M, IX, cfg, [], per) };
}
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

/* ---- 1 + 2: sizes priced, sizes partly priced, sizes add up ---- */
const D0 = books('BPYG05');
const base = run(D0, { BPYG05: { c: 9000, p: 1200 }, RGB12: { c: 9000 } });
const sizes = base.R.variants.filter((v) => v.sku === 'BPYG05').map((v) => v.size).sort();
eq(sizes, ['38', '40'], 'the two sizes of BPYG05 are read from the Orders report');

// both sizes priced like the SKU: nothing else in the P&L changes
const same = run(books('BPYG05'), { BPYG05: { c: 9000, p: 1200, v: { '38': { c: 9000 }, '40': { c: 9000 } } }, RGB12: { c: 9000 } });
eq(same.R.NP, base.R.NP, 'sizes priced like the SKU leave the net profit as it was');
eq(same.R.COGS, base.R.COGS, 'and the cost of goods');

// size 40 costs 100 more per piece: only size 40 changes, by its own pieces
const dear = run(books('BPYG05'), { BPYG05: { c: 9000, p: 1200, v: { '40': { c: 10000 } } }, RGB12: { c: 9000 } });
const v40 = dear.R.variants.find((v) => v.sku === 'BPYG05' && v.size === '40'), v38 = dear.R.variants.find((v) => v.sku === 'BPYG05' && v.size === '38');
const b40 = base.R.variants.find((v) => v.sku === 'BPYG05' && v.size === '40'), b38 = base.R.variants.find((v) => v.sku === 'BPYG05' && v.size === '38');
eq(v38.contrib, b38.contrib, 'a size without its own price still uses the SKU price, unchanged');
ok(v40.contrib < b40.contrib, 'a dearer size earns less');
eq(b40.contrib - v40.contrib, (dear.R.COGS - base.R.COGS), 'the whole cost difference sits on that size');
eq(dear.R.NP, base.R.NP - (dear.R.COGS - base.R.COGS), 'and in the net profit');

// a size listed with no price at all falls back to the SKU price
const empty = run(books('BPYG05'), { BPYG05: { c: 9000, p: 1200, v: { '40': { c: null } } }, RGB12: { c: 9000 } });
eq(empty.R.NP, base.R.NP, 'a listed size with no price uses the SKU price');

// variants of every SKU add up to the SKU, and all SKUs to the profit
for (const r of [base, dear]) {
  for (const x of r.R.skus) {
    const vs = r.R.variants.filter((v) => v.sku === x.sku);
    eq(sum(vs, (v) => v.contrib), x.contrib, 'sizes add up to the SKU profit: ' + x.sku);
    eq(sum(vs, (v) => v.S), x.S, 'sizes add up to the SKU gross sales: ' + x.sku);
    eq(sum(vs, (v) => v.COGS), x.COGS, 'sizes add up to the SKU cost of goods: ' + x.sku);
    eq(sum(vs, (v) => v.sold), x.sold, 'sizes add up to the SKU orders: ' + x.sku);
    eq(sum(vs, (v) => v.units), x.units, 'sizes add up to the SKU pieces: ' + x.sku);
  }
  eq(sum(r.R.variants, (v) => v.contrib) + r.R.unalloc, r.R.NP, 'all sizes plus the unallocated money are the net profit');
}

/* ---- 3: selling price from the files, margin = selling price - purchase price ---- */
{
  const ids = {};
  for (const x of dear.IX.list) if (x.sku === 'BPYG05' && x.sale >= 0) { (ids[x.vsz] = ids[x.vsz] || []).push(x); }
  for (const z of ['38', '40']) {
    const list = ids[z], gross = sum(list, (x) => x.s), qty = sum(list, (x) => x.q || 1);
    const v = dear.R.variants.find((q) => q.sku === 'BPYG05' && q.size === z);
    eq(v.qty, qty, 'quantity sold of size ' + z + ' counts the sale rows');
    eq(v.price, Math.round(gross / qty), 'selling price of size ' + z + ' is what the files show the buyer paid');
    eq(v.margin, v.price - v.buy, 'margin of size ' + z + ' = selling price - purchase price');
    eq(v.marginTotal, v.S - v.fwd, 'margin total of size ' + z + ' = sales - purchase cost of the units sold');
  }
  eq(v40.buy, 10000 * 4, 'a 4 piece combo of size 40 costs 4 x its own piece price per unit');
  eq(v38.buy, 9000 * 4, 'a 4 piece combo of size 38 costs 4 x the SKU piece price per unit');
}

/* ---- 4: history ---- */
{
  const dates = base.IX.list.filter((x) => x.sku === 'BPYG05' && x.od).map((x) => x.od).sort();
  const mid = dates[Math.floor(dates.length / 2)];
  const early = dates[0], last = dates[dates.length - 1];
  ok(mid > early, 'the demo has orders on more than one day');
  const flat = run(books('BPYG05'), { BPYG05: { c: 9000, p: 1200 }, RGB12: { c: 9000 } });
  // price 9000 until the middle day, 10000 from it
  const hist = run(books('BPYG05'), { BPYG05: { c: 10000, p: 1200, h: [{ d: '', c: 9000 }, { d: mid, c: 10000 }] }, RGB12: { c: 9000 } });
  const dearAll = run(books('BPYG05'), { BPYG05: { c: 10000, p: 1200 }, RGB12: { c: 9000 } });
  ok(hist.R.COGS > flat.R.COGS && hist.R.COGS < dearAll.R.COGS, 'a price that changed mid-way costs between the old and the new price');
  const oldOrders = hist.IX.list.filter((x) => x.sku === 'BPYG05' && x.od < mid && x.sale >= 0), newOrders = hist.IX.list.filter((x) => x.sku === 'BPYG05' && x.od >= mid && x.sale >= 0);
  ok(oldOrders.length && newOrders.length, 'orders on both sides of the change');
  ok(oldOrders.every((x) => x.cost === 9000 * 4), 'orders before the change keep the old price');
  ok(newOrders.every((x) => x.cost === 10000 * 4), 'orders from the change day on use the new price');

  // changing the price AFTER the last order does not move a single rupee of the period
  const later = run(books('BPYG05'), { BPYG05: { c: 15000, p: 1200, h: [{ d: '', c: 9000 }, { d: '2099-01-01', c: 15000 }] }, RGB12: { c: 9000 } });
  eq(later.R.NP, flat.R.NP, 'a future price change leaves the P&L of past orders exactly as it was');
  eq(later.R.COGS, flat.R.COGS, 'and its cost of goods');
  // the same for one size
  const laterSize = run(books('BPYG05'), { BPYG05: { c: 9000, p: 1200, v: { '40': { c: 15000, h: [{ d: '', c: 9000 }, { d: '2099-01-01', c: 15000 }] } } }, RGB12: { c: 9000 } });
  eq(laterSize.R.NP, flat.R.NP, 'a future price change of one size leaves old orders as they were');

  // a price entered for the first time applies to orders before that day too (nothing older to keep)
  const first = run(books('BPYG05'), { BPYG05: { c: 9000, p: 1200, h: [{ d: '2099-01-01', c: 9000 }] }, RGB12: { c: 9000 } });
  eq(first.R.NP, flat.R.NP, 'the first price entered also covers earlier orders');

  // one period alone: months before the change do not move when the price changes later
  const jan = { mode: 'custom', from: early, to: early, basis: 'order' };
  const a = run(books('BPYG05'), { BPYG05: { c: 9000, p: 1200 }, RGB12: { c: 9000 } }, jan);
  const b = run(books('BPYG05'), { BPYG05: { c: 12000, p: 1200, h: [{ d: '', c: 9000 }, { d: last, c: 12000 }] }, RGB12: { c: 9000 } }, jan);
  eq(b.R.NP, a.R.NP, 'the first day, reported alone, ignores a price that starts on the last day');
}

/* ---- 5: helpers ---- */
{
  let r = { c: null };
  E.setCostAt(r, 9000, '2027-01-10');
  eq(r, { c: 9000, h: [{ d: '2027-01-10', c: 9000 }] }, 'the first price is dated');
  E.setCostAt(r, 10000, '2027-02-01');
  eq(r.c, 10000, 'the price now is the latest one');
  eq(E.effCost(r, '2027-01-20'), 9000, 'an order in January costs the January price');
  eq(E.effCost(r, '2027-02-01'), 10000, 'an order on the day of the change costs the new price');
  eq(E.effCost(r, '2026-12-01'), 9000, 'an order before the first price uses the first price');
  eq(E.effCost(r, ''), 10000, 'an order with no date uses the latest price');
  E.setCostAt(r, 11000, '2027-02-01');
  eq(r.h.length, 2, 'the same day again corrects the price instead of adding one');
  eq(E.effCost(r, '2027-02-05'), 11000, 'the correction counts');
  E.setCostAt(r, 8000, '2027-01-15');
  eq(r.h.map((x) => x.d), ['2027-01-10', '2027-01-15', '2027-02-01'], 'a backdated price lands in order');
  eq(r.c, 11000, 'and the latest price is still the newest day');
  E.setCostAt(r, null, '2027-03-01');
  eq(r.c, null, 'clearing a price');
  eq(E.effCost(r, '2027-02-10'), 11000, 'keeps what earlier days were costed at');
  eq(E.effCost(r, '2027-03-10'), null, 'and means no price from that day');
  const flatRec = { c: 5000 };
  E.setCostAt(flatRec, 6000, '2027-05-01');
  eq(E.effCost(flatRec, '2027-04-30'), 5000, 'an old flat price becomes history when it changes');
  eq(E.effCost(flatRec, '2027-05-01'), 6000, 'and the new one starts on its day');
  eq(E.effCost({ c: 7000 }, '2020-01-01'), 7000, 'a flat price (as before) applies to every date');
  ok(E.hasCost({ c: null, v: { XL: { c: 100 } } }), 'a SKU with a priced size has a cost');
  ok(!E.hasCost({ c: null, v: { XL: { c: null } } }), 'a SKU with only empty sizes has no cost');
  eq(E.vKey(' xl '), 'XL', 'sizes are written one way');
  eq(E.vKey('2xl'), 'XXL', 'and 2XL is XXL, as in the returns view');
  eq(E.vKey('Free Size'), 'Free size', 'free size');

  const e = { c: 100, v: { XL: { c: 1 }, M: { c: 2 }, '32': { c: 3 } } };
  eq(E.sizeOfOrder({ ord: { size: 'xl' }, sku: 'A' }, e), 'XL', 'the Size column wins');
  eq(E.sizeOfOrder({ sku: 'KURTI-RED-XL', pn: '' }, e), 'XL', 'a listed size at the end of the SKU is found');
  eq(E.sizeOfOrder({ sku: 'KURTI', pn: 'Cotton Kurti (M)' }, e), 'M', 'a listed size in brackets in the product name is found');
  eq(E.sizeOfOrder({ sku: 'KURTI', pn: 'Cotton Kurti Size: 32' }, e), '32', 'a "Size: 32" in the product name is found');
  eq(E.sizeOfOrder({ sku: 'KURTIXL', pn: 'Cotton Kurti' }, e), '', 'no guessing from the middle of a word');
  eq(E.sizeOfOrder({ sku: 'KURTI-XL', pn: '' }, { c: 1 }), '', 'a SKU without listed sizes is never split on its own');
  eq(E.costOf(e, 'XL', '2027-01-01'), { c: 1, src: 'size' }, 'the size price is used first');
  eq(E.costOf(e, 'XXL', '2027-01-01'), { c: 100, src: 'sku' }, 'an unlisted size uses the SKU price');
  eq(E.costOf(null, 'XL', ''), { c: null, src: 'none' }, 'no entry, no price');
}

console.log(`${checks - fails} of ${checks} checks passed`);
process.exit(fails ? 1 : 0);
