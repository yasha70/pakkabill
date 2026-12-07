// Audit of the P&L engine (pnl.html) on other platforms' reports: Flipkart's settled transactions,
// Amazon's settlement flat file (V2), transaction view and date range report, Shopify's orders export
// and Shopify Payments payouts, and any other platform read with columns the seller picked.
// Run: node test/pnl-platforms-audit.js   (exits 1 on any failure)
//
// Each file is built in the platform's own layout. The money worked out straight from its rows (what
// was paid, sales, returns, TCS, TDS, ads) must equal the engine's, and for every platform and all of
// them together the profit must tie to the money received and the SKU profits must add up to it.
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
function eq(a, b, what) { const A = JSON.stringify(a), B = JSON.stringify(b); ok(A === B, what, `expected ${B}, got ${A}`); }
const P = (n) => Math.round(n * 100); // rupees to paise
const cfgOf = (o) => Object.assign({}, E.DEFAULTS, { gstReg: true, taxCredits: 'claim' }, o || {});
function run(books, opt) {
  opt = opt || {};
  const cfg = cfgOf(opt.cfg);
  const files = books.map((b, i) => E.ingest(b.name || 'file' + i + '.xlsx', 0, b.sheets, cfg));
  const M = E.merge(files, opt.pl ? { pl: opt.pl } : null);
  const IX = E.index(M, cfg, opt.costs || {}, opt.marks || {});
  const per = E.periodFor(opt.sel || { mode: 'all', basis: 'pay' }, M, IX);
  const R = E.compute(M, IX, cfg, opt.expenses || [], per);
  return { files, M, IX, per, R, cfg, REC: E.reconcile(M, IX, cfg) };
}
// the profit ties to the money received, and SKU profits add up to it, for every setting
function ties(books, what, opt) {
  for (const extra of [{}, { taxCredits: 'expense' }, { gstReg: false }, { returnDefault: 'loss', rtoDefault: 'loss', pack: 9 }]) {
    const x = run(books, Object.assign({}, opt, { cfg: Object.assign({}, (opt || {}).cfg, extra), costs: { 'FK-TEE-RED': { c: 150 }, 'SKU-A': { c: 300 }, 'TEE-BLK': { c: 120 } } }));
    ok(x.R.checks.bridge && x.R.checks.sku, what + ': profit ties to the money received ' + JSON.stringify(extra), JSON.stringify(x.R.checks));
  }
}
const sum = (rows, f) => rows.reduce((t, r) => t + f(r), 0);

/* ------------------------------------------------------------ Flipkart */
const FK_HEAD = ['NEFT ID', 'Neft Type', 'Payment Date', 'Bank Settlement Value (Rs.) = SUM(J:R)', 'Input GST + TCS Credits (Rs.)', 'Income Tax Credits (Rs.)',
  'Order ID', 'Order item ID', 'Sale Amount (Rs.)', 'Total Offer Amount (Rs.)', 'My share (Rs.)', 'Customer Add-ons Amount (Rs.)', 'Marketplace Fee (Rs.)',
  'Taxes (Rs.)', 'Offer Adjustments (Rs.)', 'Protection Fund (Rs.)', 'Refund (Rs.)', 'Tier', 'Commission Rate (%)', 'Commission (Rs.)', 'Fixed Fee  (Rs.)',
  'Collection Fee (Rs.)', 'Pick And Pack Fee (Rs.)', 'Shipping Fee (Rs.)', 'Reverse Shipping Fee (Rs.)', 'TCS (Rs.)', 'TDS (Rs.)', 'GST on MP Fees (Rs.)',
  'Dead Weight (kgs)', 'Order Date', 'Dispatch Date', 'Fulfilment Type', 'Seller SKU', 'Quantity', 'Product Sub Category', 'Return Type', 'Item Return Status'];
const FKC = (n) => FK_HEAD.indexOf(n);
// one Orders row from its parts: the sub-totals and the settlement are worked out like Flipkart does
function fkRow(o) {
  const fees = ['comm', 'fixed', 'coll', 'pick', 'ship', 'rev'].reduce((t, k) => t + (o[k] || 0), 0);
  const taxes = (o.tcs || 0) + (o.tds || 0) + (o.gstfee || 0);
  const settle = (o.sale || 0) + (o.offer || 0) + (o.share || 0) + fees + taxes + (o.prot || 0) + (o.refund || 0);
  const r = FK_HEAD.map(() => '');
  const set = (n, v) => { r[FKC(n)] = v; };
  set('NEFT ID', o.neft || 'NEFT0001'); set('Neft Type', 'Regular'); set('Payment Date', o.pd); set('Bank Settlement Value (Rs.) = SUM(J:R)', +settle.toFixed(2));
  set('Input GST + TCS Credits (Rs.)', +(-((o.tcs || 0) + (o.gstfee || 0))).toFixed(2)); set('Income Tax Credits (Rs.)', +(-(o.tds || 0)).toFixed(2));
  set('Order ID', o.order); set('Order item ID', o.item); set('Sale Amount (Rs.)', o.sale || 0); set('Total Offer Amount (Rs.)', o.offer || 0); set('My share (Rs.)', o.share || 0);
  set('Customer Add-ons Amount (Rs.)', 0); set('Marketplace Fee (Rs.)', +fees.toFixed(2)); set('Taxes (Rs.)', +taxes.toFixed(2)); set('Offer Adjustments (Rs.)', 0);
  set('Protection Fund (Rs.)', o.prot || 0); set('Refund (Rs.)', o.refund || 0); set('Tier', 'Gold'); set('Commission Rate (%)', 5);
  set('Commission (Rs.)', o.comm || 0); set('Fixed Fee  (Rs.)', o.fixed || 0); set('Collection Fee (Rs.)', o.coll || 0); set('Pick And Pack Fee (Rs.)', o.pick || 0);
  set('Shipping Fee (Rs.)', o.ship || 0); set('Reverse Shipping Fee (Rs.)', o.rev || 0); set('TCS (Rs.)', o.tcs || 0); set('TDS (Rs.)', o.tds || 0); set('GST on MP Fees (Rs.)', o.gstfee || 0);
  set('Dead Weight (kgs)', 0.45); set('Order Date', o.od || '2025-03-01'); set('Dispatch Date', '2025-03-02'); set('Fulfilment Type', 'Non FBF');
  set('Seller SKU', o.sku); set('Quantity', o.q || 1); set('Product Sub Category', 'T-Shirt'); set('Return Type', o.rt || ''); set('Item Return Status', o.rs || '');
  return { row: r, settle };
}
const fkOrders = [
  fkRow({ pd: '2025-03-10', order: 'OD330000000000000001', item: '330000000000000001', sku: 'FK-TEE-RED', q: 2, sale: 1000, offer: -100, comm: -50, fixed: -20, coll: -10, ship: -60, tcs: -4.29, tds: -0.9, gstfee: -25.2 }),
  fkRow({ pd: '2025-03-10', order: 'OD330000000000000002', item: '330000000000000002', sku: 'FK-SAREE-BLUE', sale: 500, comm: -25, fixed: -20, coll: -10, ship: -60, tcs: -2.38, tds: -0.5, gstfee: -20.7 }),
  // the same item, returned by the buyer: sale reversed, reverse shipping, commission given back
  fkRow({ pd: '2025-03-24', neft: 'NEFT0002', order: 'OD330000000000000002', item: '330000000000000002', sku: 'FK-SAREE-BLUE', refund: -500, comm: 25, rev: -60, tcs: 2.38, tds: 0.5, gstfee: -6.3, rt: 'customer_return', rs: 'return_completed' }),
  // sent back by the courier (RTO) before delivery: only the logistics charges
  fkRow({ pd: '2025-03-24', neft: 'NEFT0002', order: 'OD330000000000000003', item: '330000000000000003', sku: 'FK-TEE-RED', ship: -60, rev: -45, gstfee: -18.9, rt: 'courier_return', rs: 'return_completed' }),
  // seller protection fund paid for the damaged return
  fkRow({ pd: '2025-03-31', neft: 'NEFT0003', order: 'OD330000000000000002', item: '330000000000000002', sku: 'FK-SAREE-BLUE', prot: 200 })
];
const fkOther = (name, rows) => ({ name, rows: [['NEFT ID', 'Neft Type', 'Payment Date', 'Settlement Value (Rs.)', 'Description']].concat(rows) });
const FK_BOOK = { name: 'Flipkart settled transactions.xlsx', sheets: [
  { name: 'Report Help', rows: [['This report has your settled transactions'], ['Orders sheet: one row per order item']] },
  { name: 'Orders', rows: [['', '', 'Payment details', '', '', '', 'Order details']].concat([FK_HEAD], fkOrders.map((x) => x.row)) },
  fkOther('Ads', [['NEFT0003', 'Regular', '2025-03-31', -590, 'PLA campaign March']]),
  fkOther('Storage & Recall', [['NEFT0003', 'Regular', '2025-03-31', -118, 'Storage fee']]),
  fkOther('MP Fee Rebate', [['NEFT0003', 'Regular', '2025-03-31', 50, 'Fee rebate']]),
  fkOther('TCS_Recovery', [['NEFT0003', 'Regular', '2025-03-31', -5, 'TCS recovered']]),
  fkOther('TDS', [['NEFT0003', 'Regular', '2025-03-31', -12, 'TDS on non-order fees']])
] };
{
  const x = run([FK_BOOK]);
  const f = x.files[0], sh = (n) => f.sheets.find((s) => s.name === n);
  eq(f.pls, ['flipkart'], 'Flipkart: file says Flipkart');
  eq([sh('Orders').type, sh('Orders').n, sh('Orders').matched], ['pay', 5, 5], 'Flipkart: Orders sheet read, every row adds up to Bank Settlement Value');
  eq(['Ads', 'Storage & Recall', 'MP Fee Rebate', 'TCS_Recovery', 'TDS'].map((n) => sh(n).type), ['fkx', 'fkx', 'fkx', 'fkx', 'fkx'], 'Flipkart: money sheets read');
  eq(sh('Report Help').type, 'skip', 'Flipkart: help sheet left out');
  const F = sum(fkOrders, (o) => P(o.settle)), other = P(-590 - 118 + 50 - 5 - 12);
  eq(x.R.K.F, F, 'Flipkart: order settlements = sum of Bank Settlement Value');
  eq(x.R.payout, F + other, 'Flipkart: money received = orders + ads + other sheets');
  eq(x.R.K.S, P(1000 - 100 + 500), 'Flipkart: gross sales = sale amount less offers');
  eq(x.R.K.R, P(-500), 'Flipkart: returns = refunds');
  eq(x.R.K.T, P(-4.29 - 2.38 + 2.38 - 5), 'Flipkart: TCS from the TCS column and the TCS recovery sheet');
  eq(x.R.K.D, P(-0.9 - 0.5 + 0.5 - 12), 'Flipkart: TDS from the TDS column and the TDS sheet');
  eq(x.R.K.AD, P(-590), 'Flipkart: ads from the Ads sheet');
  eq(x.R.K.CL, P(200), 'Flipkart: protection fund is a claim received');
  eq(x.R.K.O, 0, 'Flipkart: nothing unexplained (parts used, sub-totals left out)');
  eq(x.R.CH.comm.v, P(-50 - 25 + 25), 'Flipkart: commission, less the commission given back');
  eq(x.R.CH.shipret.v, P(-60 - 45), 'Flipkart: reverse shipping');
  eq(x.R.CH.fees.g, P(-25.2 - 20.7 - 6.3 - 18.9) + Math.round(P(-118) * 18 / 118), 'Flipkart: GST on fees (and on storage) is input credit');
  const st = {}; x.IX.list.forEach((o) => { st[o.oid] = o.st; });
  eq([st['330000000000000001'], st['330000000000000002'], st['330000000000000003']], ['', 'RETURN', 'RTO'], 'Flipkart: statuses (customer return, courier return = RTO)');
  ok(x.IX.list.every((o) => /^flipkart:/.test(o.id) && o.pl === 'flipkart'), 'Flipkart: orders carry the platform');
  eq(x.R.pn, 'Flipkart', 'Flipkart: the statement names Flipkart');
  ok(x.R.lines.some((l) => l.l === 'Total Flipkart charges'), 'Flipkart: "Total Flipkart charges" line');
  ok(x.R.bridge.some((b) => b.l === 'Money received from Flipkart' && b.v === x.R.payout), 'Flipkart: "Money received from Flipkart"');
  ties([FK_BOOK], 'Flipkart');
  // a file with only the sub-totals (no fee or tax parts) still ties to what was paid
  const keep = FK_HEAD.map((hh, j) => !/^(commission \(|fixed fee|collection fee|pick and pack|shipping fee|reverse shipping|tcs \(|tds \(|gst on mp)/i.test(hh));
  const slim = { name: 'fk-slim.xlsx', sheets: [{ name: 'Orders', rows: [FK_HEAD.filter((_, j) => keep[j])].concat(fkOrders.map((o) => o.row.filter((_, j) => keep[j]))) }] };
  const y = run([slim]);
  eq([y.R.K.F, y.R.K.S, y.R.K.R], [F, P(1400), P(-500)], 'Flipkart, sub-totals only: settlements, sales and returns');
  ok(y.R.checks.bridge && y.R.checks.sku, 'Flipkart, sub-totals only: ties');
  // uploaded twice, or with an overlapping download: counted once
  const z = run([FK_BOOK, Object.assign({}, FK_BOOK, { name: 'copy.xlsx' })]);
  eq(z.R.payout, x.R.payout, 'Flipkart: the same report twice is counted once');
}

/* ------------------------------------------------------------ Amazon: settlement flat file V2 */
const V2_HEAD = ['settlement-id', 'settlement-start-date', 'settlement-end-date', 'deposit-date', 'total-amount', 'currency', 'transaction-type', 'order-id', 'merchant-order-id',
  'adjustment-id', 'shipment-id', 'marketplace-name', 'amount-type', 'amount-description', 'amount', 'fulfillment-id', 'posted-date', 'posted-date-time', 'order-item-code',
  'merchant-order-item-id', 'merchant-adjustment-item-id', 'sku', 'quantity-purchased', 'promotion-id'];
function v2(tt, on, ic, at, ad, amt, sku, q, pd) {
  const r = V2_HEAD.map(() => '');
  Object.assign(r, { 0: '1234567890', 6: tt, 7: on, 12: at, 13: ad, 14: amt, 16: pd || '2025-03-12', 18: ic, 21: sku || '', 22: q || '' });
  return r;
}
const O1 = '403-1111111-1111111', O2 = '403-2222222-2222222';
const V2_ROWS = [
  v2('Order', O1, '11111111111111', 'ItemPrice', 'Principal', 847.46, 'SKU-A', 1), v2('Order', O1, '11111111111111', 'ItemPrice', 'Tax', 152.54, 'SKU-A', 1),
  v2('Order', O1, '11111111111111', 'Promotion', 'Principal', -50, 'SKU-A', 1),
  v2('Order', O1, '11111111111111', 'ItemFees', 'Commission', -70, 'SKU-A', 1), v2('Order', O1, '11111111111111', 'ItemFees', 'Commission IGST', -12.6, 'SKU-A', 1),
  v2('Order', O1, '11111111111111', 'ItemFees', 'FixedClosingFee', -25, 'SKU-A', 1), v2('Order', O1, '11111111111111', 'ItemFees', 'FixedClosingFee IGST', -4.5, 'SKU-A', 1),
  v2('Order', O1, '11111111111111', 'ItemFees', 'ShippingChargeback', -60, 'SKU-A', 1), v2('Order', O1, '11111111111111', 'ItemFees', 'ShippingChargeback IGST', -10.8, 'SKU-A', 1),
  v2('Order', O1, '11111111111111', 'ItemWithheldTax', 'TCS-IGST', -4.24, 'SKU-A', 1), v2('Order', O1, '11111111111111', 'ItemWithheldTax', 'TDS (Section 194-O)', -0.95, 'SKU-A', 1),
  // an order-level charge with the order number but no item: joins the order's item
  v2('other-transaction', O1, '', 'other-transaction', 'Amazon Easy Ship Charges', -15, '', '', '2025-03-13'),
  v2('Refund', O2, '22222222222222', 'ItemPrice', 'Principal', -423.73, 'SKU-B', '', '2025-03-14'), v2('Refund', O2, '22222222222222', 'ItemPrice', 'Tax', -76.27, 'SKU-B', '', '2025-03-14'),
  v2('Refund', O2, '22222222222222', 'ItemFees', 'Commission', 35, 'SKU-B', '', '2025-03-14'), v2('Refund', O2, '22222222222222', 'ItemFees', 'RefundCommission', -7, 'SKU-B', '', '2025-03-14'),
  v2('Refund', O2, '22222222222222', 'ItemWithheldTax', 'TCS-IGST', 2.12, 'SKU-B', '', '2025-03-14'),
  v2('other-transaction', '', '', 'other-transaction', 'Cost of Advertising', -590, '', '', '2025-03-15'),
  v2('other-transaction', '', '', 'other-transaction', 'Subscription Fee', -423.73, '', '', '2025-03-15'), v2('other-transaction', '', '', 'other-transaction', 'Subscription Fee IGST', -76.27, '', '', '2025-03-15'),
  v2('other-transaction', '', '', 'other-transaction', 'Current Reserve Amount', -1000, '', '', '2025-03-16'), v2('other-transaction', '', '', 'other-transaction', 'Previous Reserve Amount Balance', 800, '', '', '2025-03-16')
];
const V2_TOTAL = +V2_ROWS.reduce((t, r) => t + r[14], 0).toFixed(2);
const V2_SUM = (() => { const r = V2_HEAD.map(() => ''); Object.assign(r, { 0: '1234567890', 1: '2025-03-06', 2: '2025-03-20', 3: '2025-03-22', 4: V2_TOTAL, 5: 'INR' }); return r; })();
const V2_BOOK = { name: 'settlement-1234567890.txt', sheets: [{ name: 'Sheet1', rows: [V2_HEAD, V2_SUM].concat(V2_ROWS) }] };
{
  const x = run([V2_BOOK]);
  const s = x.files[0].sheets[0];
  eq([s.type, s.plat, s.legs, s.reserve], ['amzv2', 'amazon', 3, P(-200)], 'Amazon V2: read, 3 settlement rows, reserve kept apart');
  const orderMoney = V2_ROWS.filter((r) => r[7] && !/Reserve/.test(r[13])).reduce((t, r) => t + P(r[14]), 0);
  eq(x.R.K.F, orderMoney, 'Amazon V2: order settlements = every amount with an order number');
  eq(x.R.payout, P(V2_TOTAL) - P(-200), 'Amazon V2: money received = the deposit, less the reserve held back');
  eq(x.R.K.S, P(847.46 + 152.54 - 50), 'Amazon V2: sales incl. GST, after the promotion');
  eq(x.R.K.R, P(-423.73 - 76.27), 'Amazon V2: refunds are returns');
  eq([x.R.K.T, x.R.K.D], [P(-4.24 + 2.12), P(-0.95)], 'Amazon V2: TCS and TDS');
  eq(x.R.K.AD, P(-590), 'Amazon V2: cost of advertising is ads');
  eq([x.R.CH.comm.g, x.R.CH.fees.g], [P(-12.6), P(-4.5 - 76.27)], 'Amazon V2: GST on commission and fees (IGST lines) is input credit');
  eq(x.R.CH.fees.v, P(-25 - 4.5 - 7 - 423.73 - 76.27), 'Amazon V2: closing fee, refund commission and the subscription are fees');
  eq(x.R.CH.shipfwd.v, P(-60 - 10.8 - 15), 'Amazon V2: shipping chargeback, its GST and Easy Ship charges are shipping');
  const o1 = x.IX.list.find((o) => o.oid === O1);
  eq([o1.legs.length, o1.sku, x.IX.list.length], [2, 'SKU-A', 2], 'Amazon V2: the order-level charge joins the order item');
  eq(x.files[0].pay[0].g, 18, 'Amazon V2: GST rate worked out from tax and principal (18%)');
  eq(x.files[0].pay[0].pd, '2025-03-22', 'Amazon V2: paid on the deposit date');
  eq(x.IX.O['amazon:' + O2 + '/22222222222222'].st, 'RETURN', 'Amazon V2: a refund is a customer return');
  ties([V2_BOOK], 'Amazon V2');
}

/* ------------------------------------------------------------ Amazon: transaction view (CSV) */
const TV_HEAD = ['Date', 'Transaction Status', 'Transaction type', 'Order ID', 'Product Details', 'Total product charges', 'Total promotional rebates', 'Amazon fees', 'Other', 'Total (INR)'];
const TV_ROWS = [
  ['05/03/2025', 'Released', 'Order Payment', '403-3333333-3333333', 'Cotton Kurti Blue', '₹1,000.00', '-50', '-180', '0', '770'],
  ['07/03/2025', 'Released', 'Refund', '403-3333333-3333333', 'Cotton Kurti Blue', '-1,000.00', '50', '30', '0', '-920'],
  ['08/03/2025', 'Released', 'Service Fees', '', 'Cost of Advertising', '0', '0', '-590', '0', '-590'],
  ['09/03/2025', 'Deferred', 'Order Payment', '403-4444444-4444444', 'Linen Shirt', '900', '0', '-150', '0', '750'],
  ['10/03/2025', 'Released', 'Order Payment', '403-5555555-5555555', 'Silk Saree Red', '2500', '0', '-400', '-10', '2090'],
  ['11/03/2025', 'Released', 'Amazon Easy Ship Charges', '403-5555555-5555555', 'Easy Ship shipping fee', '0', '0', '-70', '0', '-70']
];
const TV_BOOK = { name: 'transactions.csv', sheets: [{ name: 'Sheet1', rows: [TV_HEAD].concat(TV_ROWS) }] };
{
  const x = run([TV_BOOK]);
  const s = x.files[0].sheets[0];
  eq([s.type, s.plat, s.deferred, s.matched, s.rows], ['amzr', 'amazon', 1, 5, 5], 'Amazon transactions: read; deferred left out; every row adds up to Total');
  eq(x.R.payout, P(770 - 920 - 590 + 2090 - 70), 'Amazon transactions: money received = released totals');
  eq(x.R.K.S, P(1000 - 50 + 2500), 'Amazon transactions: sales');
  eq(x.R.K.R, P(-1000 + 50), 'Amazon transactions: refund rows are returns');
  eq(x.R.K.AD, P(-590), 'Amazon transactions: cost of advertising is ads');
  eq(x.IX.O['amazon:403-5555555-5555555'].legs.length, 2, 'Amazon transactions: Easy Ship charge joins its order');
  ties([TV_BOOK], 'Amazon transactions');
}

/* ------------------------------------------------------------ Amazon: date range report (with note lines above the table) */
const DR_HEAD = ['date/time', 'settlement id', 'type', 'order id', 'Sku', 'description', 'quantity', 'marketplace', 'account type', 'fulfillment', 'order city', 'order state',
  'order postal', 'tax collection model', 'product sales', 'shipping credits', 'gift wrap credits', 'promotional rebates', 'Total sales tax liable(GST before adjusting TCS)',
  'TCS-CGST', 'TCS-SGST', 'TCS-IGST', 'TDS (Section 194-O)', 'selling fees', 'fba fees', 'other transaction fees', 'other', 'total'];
const dr = (o) => {
  const t = +((o.ps || 0) + (o.tax || 0) + (o.tcs || 0) + (o.tds || 0) + (o.sell || 0) + (o.fba || 0) + (o.otf || 0) + (o.oth || 0)).toFixed(2);
  return [o.dt, '9988776655', o.type, o.on || '', o.sku || '', o.desc || '', o.q || '', 'amazon.in', 'Standard Orders', 'Seller', 'Pune', 'MAHARASHTRA', '411001', 'MarketplaceFacilitator',
    o.ps || 0, 0, 0, 0, o.tax || 0, 0, 0, o.tcs || 0, o.tds || 0, o.sell || 0, o.fba || 0, o.otf || 0, o.oth || 0, o.total != null ? o.total : t];
};
const DR_ROWS = [
  dr({ dt: 'Mar 5, 2025 10:15:00 AM IST', type: 'Order', on: '403-6666666-6666666', sku: 'SKU-A', desc: 'Kurti A', q: 1, ps: 952.38, tax: 47.62, tcs: -4.76, tds: -1, sell: -95.24, otf: -60 }),
  dr({ dt: 'Mar 9, 2025 1:00:00 PM IST', type: 'Refund', on: '403-6666666-6666666', sku: 'SKU-A', desc: 'Kurti A', q: 1, ps: -952.38, tax: -47.62, tcs: 4.76, tds: 1, sell: 80 }),
  dr({ dt: 'Mar 10, 2025 9:00:00 AM IST', type: 'Order', on: '403-7777777-7777777', sku: 'SKU-C', desc: 'Dupatta', q: 2, ps: 1123.81, tax: 56.19, tcs: -5.62, tds: -1.18, sell: -118 }),
  dr({ dt: 'Mar 12, 2025 9:00:00 AM IST', type: 'Service Fee', desc: 'Cost of Advertising', otf: -590 }),
  dr({ dt: 'Mar 14, 2025 9:00:00 AM IST', type: 'Transfer', desc: 'To account ending with 4321', total: -1200 })
];
const DR_BOOK = { name: '2025MarMonthlyTransaction.csv', sheets: [{ name: 'Sheet1', rows: [
  ['Includes Amazon Marketplace, Fulfillment by Amazon (FBA), and Amazon Webstore transactions'], ['All amounts in INR, unless specified'], [''], DR_HEAD].concat(DR_ROWS) }] };
{
  const x = run([DR_BOOK]);
  const s = x.files[0].sheets[0];
  eq([s.type, s.plat], ['amzr', 'amazon'], 'Amazon date range: found below its note lines');
  const paid = DR_ROWS.slice(0, 4).reduce((t, r) => t + P(r[27]), 0);
  eq(x.R.payout, paid, 'Amazon date range: money received = order, refund and fee totals (a transfer to the bank is not income)');
  eq(x.R.K.S, P(952.38 + 47.62 + 1123.81 + 56.19), 'Amazon date range: sales incl. GST (product sales + tax liable)');
  eq(x.R.K.R, P(-952.38 - 47.62), 'Amazon date range: refund row is a return');
  eq([x.R.K.T, x.R.K.D], [P(-4.76 + 4.76 - 5.62), P(-1 + 1 - 1.18)], 'Amazon date range: TCS and TDS');
  eq(x.files[0].pay.find((p) => p.sku === 'SKU-C').g, 5, 'Amazon date range: 5% worked out from tax liable and product sales');
  eq(x.files[0].pay.find((p) => p.sku === 'SKU-C').q, 2, 'Amazon date range: quantity');
  eq(x.R.K.AD, P(-590), 'Amazon date range: cost of advertising is ads');
  ties([DR_BOOK], 'Amazon date range');
}

/* ------------------------------------------------------------ Shopify: orders export + Shopify Payments */
const SH_HEAD = ['Name', 'Email', 'Financial Status', 'Paid at', 'Fulfillment Status', 'Fulfilled at', 'Accepts Marketing', 'Currency', 'Subtotal', 'Shipping', 'Taxes', 'Total',
  'Discount Code', 'Discount Amount', 'Shipping Method', 'Created at', 'Lineitem quantity', 'Lineitem name', 'Lineitem price', 'Lineitem compare at price', 'Lineitem sku',
  'Lineitem requires shipping', 'Lineitem taxable', 'Lineitem fulfillment status', 'Billing Name', 'Shipping Province', 'Cancelled at', 'Payment Method', 'Refunded Amount',
  'Id', 'Lineitem discount', 'Shipping Province Name'];
function sh(o, lines) {
  return lines.map((l, k) => {
    const r = SH_HEAD.map(() => '');
    const set = (n, v) => { r[SH_HEAD.indexOf(n)] = v; };
    set('Name', o.name); set('Lineitem quantity', l.q); set('Lineitem name', l.n); set('Lineitem price', l.p); set('Lineitem sku', l.sku); set('Lineitem discount', l.d || 0);
    if (k === 0) {
      set('Financial Status', o.fin); set('Paid at', o.paid || ''); set('Fulfillment Status', o.ful); set('Fulfilled at', o.fat || ''); set('Currency', 'INR');
      set('Subtotal', o.sub); set('Shipping', o.ship || 0); set('Taxes', o.tax || 0); set('Total', o.total); set('Discount Amount', o.disc || 0);
      set('Created at', o.created); set('Cancelled at', o.can || ''); set('Payment Method', o.pm || 'Razorpay Secure (UPI, Cards, Wallets, NetBanking)');
      set('Refunded Amount', o.ref || 0); set('Shipping Province Name', 'Maharashtra');
    }
    return r;
  });
}
const SH_ROWS = [].concat(
  sh({ name: '#1001', fin: 'paid', paid: '2025-03-02 10:00:00 +0530', ful: 'fulfilled', fat: '2025-03-03 11:00:00 +0530', sub: 1300, ship: 50, tax: 64.29, total: 1350, created: '2025-03-01 09:00:00 +0530' },
    [{ q: 2, n: 'Black Tee', p: 500, sku: 'TEE-BLK' }, { q: 1, n: 'Red Cap', p: 300, sku: 'CAP-RED' }]),
  sh({ name: '#1002', fin: 'refunded', paid: '2025-03-04 10:00:00 +0530', ful: 'fulfilled', sub: 500, tax: 23.81, total: 500, ref: 500, created: '2025-03-04 09:00:00 +0530' }, [{ q: 1, n: 'Black Tee', p: 500, sku: 'TEE-BLK' }]),
  sh({ name: '#1003', fin: 'partially_refunded', paid: '2025-03-05 10:00:00 +0530', ful: 'fulfilled', sub: 300, tax: 14.29, total: 300, ref: 30, created: '2025-03-05 09:00:00 +0530' }, [{ q: 1, n: 'Red Cap', p: 300, sku: 'CAP-RED' }]),
  sh({ name: '#1004', fin: 'pending', ful: 'fulfilled', fat: '2025-03-08 10:00:00 +0530', sub: 800, tax: 38.1, total: 800, created: '2025-03-06 09:00:00 +0530', pm: 'Cash on Delivery (COD)' }, [{ q: 1, n: 'Linen Shirt', p: 800, sku: 'SHIRT-LIN' }]),
  sh({ name: '#1005', fin: 'pending', ful: 'unfulfilled', sub: 600, total: 600, created: '2025-03-20 09:00:00 +0530', pm: 'Cash on Delivery (COD)' }, [{ q: 1, n: 'Kurta', p: 600, sku: 'KURTA-1' }]),
  sh({ name: '#1006', fin: 'voided', ful: 'unfulfilled', sub: 400, total: 400, created: '2025-03-21 09:00:00 +0530', can: '2025-03-21 12:00:00 +0530' }, [{ q: 1, n: 'Scarf', p: 400, sku: 'SCARF-1' }])
);
const SH_BOOK = { name: 'orders_export.csv', sheets: [{ name: 'Sheet1', rows: [SH_HEAD].concat(SH_ROWS) }] };
const SP_HEAD = ['Transaction Date', 'Type', 'Order', 'Card Brand', 'Card Source', 'Payout Status', 'Payout Date', 'Payout ID', 'Available On', 'Amount', 'Fee', 'Net', 'Checkout', 'Payment Method Name', 'Presentment Amount', 'Presentment Currency', 'Currency'];
const SP_BOOK = { name: 'payment_transactions_export.csv', sheets: [{ name: 'Sheet1', rows: [SP_HEAD,
  ['2025-03-02 10:00:00 +0530', 'charge', '#1001', 'visa', 'online', 'paid', '2025-03-05', '555', '2025-03-05', 1350, 27, 1323, '', 'card', 1350, 'INR', 'INR'],
  ['2025-03-05 10:00:00 +0530', 'charge', '#1003', 'visa', 'online', 'paid', '2025-03-07', '556', '2025-03-07', 300, 6, 294, '', 'card', 300, 'INR', 'INR'],
  ['2025-03-06 10:00:00 +0530', 'adjustment', '#1001', '', '', 'paid', '2025-03-07', '556', '2025-03-07', -10, 0, -10, '', '', -10, 'INR', 'INR'],
  ['2025-03-07 10:00:00 +0530', 'payout', '', '', '', 'paid', '2025-03-07', '556', '2025-03-07', -1607, 0, -1607, '', '', '', 'INR', 'INR']] }] };
{
  const x = run([SH_BOOK]);
  const s = x.files[0].sheets[0];
  eq([s.type, s.plat, s.legs, s.unpaid, s.cancelled], ['shop', 'shopify', 5, 1, 1], 'Shopify: 4 paid orders (5 products); 1 unpaid and 1 cancelled kept apart');
  eq(x.R.K.S, P(1350 + 500 + 300 - 30 + 800), 'Shopify: sales = paid order totals (a small part refund lowers the price)');
  eq(x.R.K.R, P(-500), 'Shopify: a full refund is a return');
  const legs = x.files[0].pay.filter((p) => p.oid === '#1001');
  eq(legs.map((p) => p.s), [P(1350 * 1000 / 1300), P(1350) - P(1350 * 1000 / 1300)], 'Shopify: order total shared by product value');
  eq(legs.map((p) => p.sku), ['TEE-BLK', 'CAP-RED'], 'Shopify: one row per product');
  eq(x.files[0].pay.find((p) => p.oid === '#1001').g, 5, 'Shopify: 5% from Taxes and Total');
  eq(x.files[0].pay.find((p) => p.oid === '#1001').pd, '2025-03-02', 'Shopify: paid at');
  eq(x.files[0].pay.find((p) => p.oid === '#1004').pd, '2025-03-08', 'Shopify: cash on delivery counted when fulfilled');
  eq(x.REC.rows.find((r) => r.oid === '#1005').b, 'transit', 'Shopify: unpaid unfulfilled order waits in Reconcile');
  eq(x.REC.rows.find((r) => r.oid === '#1006').b, 'cancelled', 'Shopify: cancelled order is not a sale');
  ties([SH_BOOK], 'Shopify');
  // Shopify Payments fees join their orders; a payout row is not income
  const y = run([SH_BOOK, SP_BOOK]);
  eq(y.R.payout, x.R.payout - P(27 + 6 + 10), 'Shopify + Payments: fees and the adjustment are taken from the money received');
  eq(y.R.CH.fees.v, P(-27 - 6), 'Shopify + Payments: payment fees are charges');
  eq(y.IX.list.length, x.IX.list.length, 'Shopify + Payments: fee rows join their orders (no new orders)');
  ties([SH_BOOK, SP_BOOK], 'Shopify + Payments');
  // gateway fee and courier cost per parcel from Settings
  const z = run([SH_BOOK], { cfg: { gwPct: 2, shipOwn: 60 } });
  eq(z.R.CH.fees.v, -(Math.round(P(1350) * 0.02) + Math.round(P(500) * 0.02) + Math.round(P(300) * 0.02)), 'Shopify: gateway % on prepaid orders (not COD)');
  eq(z.R.CH.shipfwd.v, -P(60) * 4, 'Shopify: courier cost per shipped parcel');
  ties([SH_BOOK], 'Shopify with costs', { cfg: { gwPct: 2, shipOwn: 60 } });
  // the costs in Settings apply to a file read before they were set, and come off again when cleared
  const later = (cfgNow) => {
    const cfg = cfgOf(cfgNow), files = [E.ingest('orders_export.csv', 0, SH_BOOK.sheets, cfgOf())];
    const M = E.merge(files, { cfg }), IX = E.index(M, cfg, {}, {}), per = E.periodFor({ mode: 'all', basis: 'pay' }, M, IX);
    return E.compute(M, IX, cfg, [], per);
  };
  const lz = later({ gwPct: 2, shipOwn: 60 });
  eq([lz.CH.fees.v, lz.CH.shipfwd.v, lz.payout], [z.R.CH.fees.v, z.R.CH.shipfwd.v, z.R.payout], 'Shopify: Settings costs apply to files read before');
  ok(lz.checks.bridge && lz.checks.sku, 'Shopify: Settings costs applied later still tie');
  const z0 = run([SH_BOOK], { cfg: { gwPct: 2, shipOwn: 60 } }), cleared = (() => {
    const cfg = cfgOf(), M = E.merge(z0.files, { cfg }), IX = E.index(M, cfg, {}, {});
    return E.compute(M, IX, cfg, [], E.periodFor({ mode: 'all', basis: 'pay' }, M, IX));
  })();
  eq([cleared.CH.fees.v, cleared.CH.shipfwd.v, cleared.payout], [0, 0, x.R.payout], 'Shopify: clearing the Settings costs takes them off');
}

/* ------------------------------------------------------------ any other platform: columns picked by the seller */
const MY_HEAD = ['Order Release ID', 'Seller SKU Code', 'Settlement Date', 'Order Value', 'Commission', 'Logistics Charges', 'TCS', 'TDS', 'Net Settlement Amount', 'Order Status'];
const MY_ROWS = [
  ['5001', 'MYN-SKU1', '10-03-2025', 1200, -180, -70, -5.71, -1.2, 943.09, 'DELIVERED'],
  ['5002', 'MYN-SKU2', '11-03-2025', 800, -120, -70, -3.81, -0.8, 605.39, 'DELIVERED'],
  ['5001', 'MYN-SKU1', '20-03-2025', -1200, 180, -70, 5.71, 1.2, -1083.09, 'RETURNED'],
  ['Total', '', '', 800, -120, -210, -3.81, -0.8, 465.39, '']
];
{
  const rows = [MY_HEAD].concat(MY_ROWS);
  const g = E.guessMap(rows);
  eq([g.hr, g.cols.id, g.cols.pd, g.cols.f, g.cols.s, g.cols.sku, g.cols.st], [0, 0, 2, 8, 3, 1, 9], 'Other platform: columns guessed (order, date, amount paid, sale, SKU, status)');
  const map = { name: 'Myntra', pl: E.platSlug('Myntra'), cols: g.cols };
  const maps = {}; maps[E.sigOf(rows[0])] = map;
  const x = run([{ name: 'myntra-settlement.xlsx', sheets: [{ name: 'Sheet1', rows }] }], { cfg: { maps } });
  const s = x.files[0].sheets[0];
  eq([s.type, s.plat, s.n, s.matched], ['pay', 'myntra', 3, 3], 'Other platform: read with the saved columns; totals row left out; rows add up');
  eq(x.files[0].pnames, { myntra: 'Myntra' }, 'Other platform: its name is kept');
  eq(x.R.payout, P(943.09 + 605.39 - 1083.09), 'Other platform: money received');
  eq([x.R.K.S, x.R.K.R], [P(2000), P(-1200)], 'Other platform: sales, and the returned sale as a return');
  eq([x.R.K.T, x.R.K.D], [P(-5.71 - 3.81 + 5.71), P(-1.2 - 0.8 + 1.2)], 'Other platform: TCS and TDS found by their headings');
  eq(x.R.pn, 'Myntra', 'Other platform: the statement names it');
  ties([{ name: 'm.xlsx', sheets: [{ name: 'Sheet1', rows }] }], 'Other platform', { cfg: { maps } });
  // no "amount paid" column: the sale less refunds is what was paid
  const g2 = { name: 'Website', pl: 'website', cols: { id: 0, pd: 2, s: 3, sku: 1, f: -1, r: -1, od: -1, pn: -1, q: -1, st: 9, g: -1 } };
  const m2 = {}; m2[E.sigOf(rows[0])] = g2;
  const y = run([{ name: 'w.xlsx', sheets: [{ name: 'Sheet1', rows }] }], { cfg: { maps: m2 } });
  eq(y.R.payout, P(1200 + 800 - 1200), 'Other platform without an amount-paid column: the sale is what was paid');
  ok(y.R.checks.bridge && y.R.checks.sku, 'Other platform without an amount-paid column: ties');
  // an unknown layout with no saved columns is not read, and is not mistaken for Meesho
  const z = E.ingest('unknown.xlsx', 0, [{ name: 'Sheet1', rows }], cfgOf());
  eq(z.sheets[0].type, 'skip', 'Unknown layout without saved columns: not read');
}

/* ------------------------------------------------------------ every platform together, and one at a time */
{
  const D = E.demo();
  const meesho = [D.payBook, D.ordBook];
  const maps = {}; const myRows = [MY_HEAD].concat(MY_ROWS); maps[E.sigOf(myRows[0])] = { name: 'Myntra', pl: 'myntra', cols: E.guessMap(myRows).cols };
  const books = meesho.concat([FK_BOOK, V2_BOOK, SH_BOOK, SP_BOOK, { name: 'my.xlsx', sheets: [{ name: 'Sheet1', rows: myRows }] }]);
  const all = run(books, { cfg: { maps } });
  eq(all.M.plats, ['meesho', 'amazon', 'flipkart', 'myntra', 'shopify'], 'Together: platforms found, Meesho first');
  eq(all.R.pn, 'All platforms', 'Together: the statement is for all platforms');
  ok(all.R.lines.some((l) => l.l === 'Total Platform charges'), 'Together: "Total Platform charges"');
  ok(all.R.checks.bridge && all.R.checks.sku, 'Together: ties');
  let pay = 0, ns = 0, legs = 0;
  for (const pl of all.M.plats) {
    const one = run(books, { cfg: { maps }, pl });
    eq(one.R.pn, E.platName(pl, { myntra: 'Myntra' }), 'One platform (' + pl + '): named');
    ok(one.R.checks.bridge && one.R.checks.sku, 'One platform (' + pl + '): ties');
    ok(one.M.pay.every((p) => (p.pl || 'meesho') === pl), 'One platform (' + pl + '): only its rows');
    pay += one.R.payout; ns += one.R.NS; legs += one.R.K.legs;
  }
  eq([pay, ns, legs], [all.R.payout, all.R.NS, all.R.K.legs], 'Together = the platforms added up (money received, net sales, payment rows)');
  // Meesho alone gives the very same statement as before other platforms existed
  const m1 = run(meesho), m2 = run(books, { cfg: { maps }, pl: 'meesho' });
  eq(JSON.stringify(m2.R.lines), JSON.stringify(m1.R.lines), 'Meesho filtered from all platforms = Meesho alone, line for line');
  eq(m1.R.pn, 'Meesho', 'Meesho alone: named Meesho');
  ok(m1.R.lines.some((l) => l.l === 'Total Meesho charges'), 'Meesho alone: "Total Meesho charges" as before');
}

/* ------------------------------------------------------------ the checks and tools around the statement */
{
  const x = run([FK_BOOK]);
  const acc = E.accuracy(x.files, x.M, x.IX, x.R, E.health(x.M), x.cfg, '2025-04-02');
  const t = (k) => (acc.checks.find((c) => c.k === k) || {});
  eq(t('ties').t, 'Profit ties to the money Flipkart paid, to the paisa', 'Accuracy (Flipkart): names Flipkart');
  ok(!/Meesho/.test(JSON.stringify(acc)), 'Accuracy (Flipkart): no Meesho wording', JSON.stringify(acc.checks.filter((c) => /Meesho/.test(JSON.stringify(c)))));
  ok(!t('orders').k, 'Accuracy (Flipkart): does not ask for a Meesho orders report');
  const tx = E.taxCheck(x.M, x.per);
  eq([tx.tcsState, tx.tdsState], ['ok', 'ok'], 'Tax check (Flipkart): 0.5% TCS and 0.1% TDS read as right');
  const sh1 = run([SH_BOOK]);
  eq(E.taxCheck(sh1.M, sh1.per), null, 'Tax check (Shopify): nothing to check on your own shop');
  const D = E.demo();
  const m = run([D.payBook, D.ordBook]), ms = run([D.payBook, D.ordBook, SH_BOOK]);
  const a = E.taxCheck(m.M, m.per), b = E.taxCheck(ms.M, ms.per);
  eq([b.rows, b.tcsState, b.tdsState], [a.rows, a.tcsState, a.tdsState], 'Tax check (Meesho + Shopify): Shopify orders are left out');
  const accAll = E.accuracy(ms.files, ms.M, ms.IX, ms.R, E.health(ms.M), ms.cfg, '2026-12-03');
  eq(accAll.checks.find((c) => c.k === 'ties').t, 'Profit ties to the money your platforms paid, to the paisa', 'Accuracy (all platforms): wording');
  const onlyPay = run([D.payBook, SH_BOOK]);
  const acc2 = E.accuracy(onlyPay.files, onlyPay.M, onlyPay.IX, onlyPay.R, E.health(onlyPay.M), onlyPay.cfg, '2026-12-03');
  eq((acc2.checks.find((c) => c.k === 'orders') || {}).t, 'Meesho orders report not added', 'Accuracy (all platforms): asks for the Meesho orders report by name');
  ok(/^Order OD1: /.test(E.ticketText({ type: 'lost', id: 'flipkart:1', oid: 'OD1', pl: 'flipkart', amt: 10000 })), 'Claim text: another platform\'s order by its own number');
  ok(/^Sub order 123: /.test(E.ticketText({ type: 'lost', id: '123', amt: 10000 })), 'Claim text: Meesho sub order as before');
}

/* ------------------------------------------------------------ reports that are not payment reports */
{
  const hint = (rows) => E.ingest('x.csv', 0, [{ name: 'S', rows }], cfgOf()).sheets[0].hint;
  eq(hint([['Order Id', 'Order Item ID', 'Order Date', 'SKU', 'Quantity', 'Order State']]), 'flipkart-orders', 'Hint: Flipkart orders report is not the settlement');
  eq(hint([['Seller Gstin', 'Invoice Number', 'Invoice Date', 'Transaction Type', 'Order Id', 'Tax Exclusive Gross', 'Igst Rate']]), 'amazon-mtr', 'Hint: Amazon MTR is a tax report');
  eq(hint([['Handle', 'Title', 'Variant SKU', 'Variant Price']]), 'shopify-products', 'Hint: Shopify products export');
}

/* ------------------------------------------------------------ money taken back, and when each platform pays */
{
  const all = run([FK_BOOK, V2_BOOK, TV_BOOK, DR_BOOK, SH_BOOK, SP_BOOK]);
  const RV = E.recoveries(all.M, all.IX, all.REC, all.cfg);
  const acct = RV.list.filter((it) => it.acct && it.pl);
  ok(acct.length > 0, 'Recoveries: account-level entries of other platforms are listed');
  ok(acct.every((it) => !/Meesho/.test(it.says + ' ' + it.todo)), 'Recoveries: another platform\'s entry does not say Meesho', JSON.stringify(acct.map((it) => it.says)));
  ok(acct.every((it) => it.says.indexOf(E.platName(it.pl)) >= 0 || !/took/.test(it.says)), 'Recoveries: the entry names its own platform', JSON.stringify(acct.map((it) => [it.pl, it.says])));
  const m = run([E.demo().payBook]), RM = E.recoveries(m.M, m.IX, m.REC, m.cfg);
  ok(RM.list.every((it) => !it.pl), 'Recoveries (Meesho): no platform tag');
  // an order-level recovery of another platform: the ticket gives the platform's own order number
  const t = E.ticketText({ type: 'lost', id: 'amazon:403-1', oid: '403-1', pl: 'amazon', amt: 5000 });
  ok(/^Order 403-1: /.test(t), 'Ticket: an Amazon order by its own number', t);
  // Shopify's payment date is when the buyer paid: it is not counted in "when you get paid"
  const sh = run([SH_BOOK]), MOs = E.monthly(sh.M, sh.IX, sh.cfg, [], 'pay');
  ok(!E.insights(sh.R, MOs, sh.M, sh.IX, sh.per, sh.cfg).some((x) => x.k === 'cash'), 'Insights (Shopify): no days-to-payment from the checkout date');
}

/* ------------------------------------------------------------ PakkaBill's template: any platform, many in one file */
const TPL_HEAD = E.tplExample()[0];
function tplRow(o) { const r = TPL_HEAD.map(() => ''); for (const k in o) r[TPL_HEAD.indexOf(E.TPL.find((t) => t[0] === k)[1])] = o[k]; return r; }
const TPL_ROWS = [TPL_HEAD].concat(E.tplExample().slice(1), [
  tplRow({ pl: 'Myntra', id: 'M-1', od: '02-11-2026', pd: '12-11-2026', sku: 'KURTI-RED-M', q: 1, st: 'Delivered', g: 5, s: 899, c: 135, sh: 65, fe: 10, gf: 37.8, tc: 4.28, td: 0.86 }),
  tplRow({ pl: 'Myntra', id: 'M-2', od: '03-11-2026', pd: '13-11-2026', sku: 'KURTI-BLU-L', q: 1, st: 'Delivered', g: 5, s: 999, c: 150, sh: 65, fe: 10, gf: 40.5, tc: 4.76, td: 0.95, f: 727.79 }),
  tplRow({ pl: 'Ajio', id: 'A-1', od: '04-11-2026', pd: '20-11-2026', sku: 'KURTI-BLU-L', q: 1, st: 'Customer return', g: 5, s: 999, r: 999, sh: 70, sr: 70, gf: 25.2 }),
  tplRow({ pl: 'Shop', id: 'S-1', od: '05-11-2026', pd: '05-11-2026', sku: 'SAREE-01', q: 1, st: 'Delivered', g: 5, s: 2499, f: 2499 }),
  tplRow({ pl: 'WhatsApp', id: 'W-1', od: '06-11-2026', sku: 'DUP-11', q: 2, st: 'Shipped', g: 5, s: 898 }),
  tplRow({ pl: 'WhatsApp', id: 'W-2', od: '06-11-2026', sku: 'DUP-11', q: 1, st: 'Cancelled', g: 5, s: 449 }),
  tplRow({ pl: 'Shop', id: 'Total', s: 4397 })
]);
const TPL_BOOK = { name: 'my-orders.xlsx', sheets: [{ name: 'Orders', rows: TPL_ROWS }] };
{
  const ex = E.tplExample();
  eq(ex[0], E.TPL.map((t) => t[1]), 'Template: the download has the template\'s headings');
  ok(E.isTpl(ex[0].map((x) => E.normH(x))) && ex.every((r) => r.length === ex[0].length), 'Template: its headings are found, every example row is complete');
  const z = E.ingest('PakkaBill_template.xlsx', 0, [{ name: 'Orders', rows: ex }, { name: 'How to fill', rows: [['Column', 'What to write']].concat(E.TPL.map((t) => [t[1], 'x'])) }], cfgOf());
  eq([z.sheets[0].type, z.sheets[0].hint, z.sheets[0].examples, z.sheets[1].type], ['skip', 'tpl-empty', 4, 'skip'], 'Template as downloaded: no orders (it says so), examples left out, the help sheet not read');
  const x = run([TPL_BOOK], { costs: { 'KURTI-RED-M': { c: P(300) }, 'KURTI-BLU-L': { c: P(320) }, 'SAREE-01': { c: P(1500) } } });
  const s = x.files[0].sheets[0];
  eq([s.type, s.tpl, s.plats, s.n, s.matched, s.unpaid, s.cancelled, s.examples, s.skipped], ['pay', 1, ['myntra', 'ajio', 'shop', 'whatsapp'], 4, 4, 1, 1, 4, 1],
    'Template: every platform in one file; unpaid, cancelled, example and totals rows told apart');
  eq(x.R.payout, P(646.06 + 727.79 - 165.2 + 2499), 'Template: money received (amount paid, or worked out from the row when empty)');
  eq([x.R.K.S, x.R.K.R], [P(899 + 999 + 999 + 2499), P(-999)], 'Template: sales, and the refund as a return');
  eq([x.R.K.T, x.R.K.D], [P(-4.28 - 4.76), P(-0.86 - 0.95)], 'Template: TCS and TDS');
  eq(x.files[0].ord.filter((o) => o.pl === 'whatsapp').map((o) => [o.oid, o.q, o.price]), [['W-1', 2, P(898)], ['W-2', 1, P(449)]], 'Template: orders not paid yet wait in Reconcile, with their quantity and price');
  eq(x.files[0].pnames, { myntra: 'Myntra', ajio: 'Ajio', shop: 'Shop', whatsapp: 'WhatsApp' }, 'Template: each platform keeps the name the seller wrote');
  ties([TPL_BOOK], 'Template');
  // charges written as minus numbers, the template's plus-number examples still in the file: they stay charges
  const mrows = [TPL_HEAD].concat(E.tplExample().slice(1), [tplRow({ id: 'N-1', pd: '07-11-2026', sku: 'KURTI-RED-M', s: 500, c: -75, sh: -40 }), tplRow({ id: 'N-2', pd: '08-11-2026', sku: 'KURTI-RED-M', s: 500, c: -75, sh: -40, fe: -12 })]);
  const y = run([{ name: 'Myntra_payments_Nov.csv', sheets: [{ name: 'S', rows: mrows }] }]);
  eq(y.R.payout, P(385 + 373), 'Template: minus-number charges next to the plus-number examples are still charges');
  eq(y.M.plats, ['myntra'], 'Template: no Platform written (only the examples have one): the file\'s name tells');
  const w = run([{ name: 'sales.csv', sheets: [{ name: 'S', rows: [TPL_HEAD, tplRow({ id: 'X-1', pd: '07-11-2026', s: 100 })] }] }]);
  eq([w.M.plats, w.M.pnames], [['other'], { other: 'Other' }], 'Template: no Platform and a plain file name: Other');
}

/* ------------------------------------------------------------ a layout PakkaBill does not know: smarter reading */
{
  const cg = (l) => { const x = E.classifyGen(l); return x.cat + '/' + x.gst + (x.amb ? '?' : ''); };
  eq([cg('igst_on_commission'), cg('Commission (incl. GST)'), cg('IGST'), cg('tcs_amount'), cg('Tax deducted at source'), cg('commission_refund'), cg('taxable_value')],
    ['comm/pure', 'comm/incl', 'other/pure?', 'tcs/none', 'tds/none', 'comm/none', 'other/none'], 'Unknown layout: headings read for their kind of money (GST on a fee, TCS, TDS, a fee given back)');
  // a store's orders export: no amount paid; its gateway fee is a charge, its "Shipping Charge" is what the buyer paid
  const head = ['Order Number', 'Date Paid', 'SKU', 'Item Name', 'Qty', 'Order Total', 'Refund Amount', 'Gateway Fee', 'Shipping Charge', 'Status'];
  const rows = [head, ['W-101', '2026-11-03', 'SAREE-01', 'Silk saree', 1, 2599, 0, 51.98, 100, 'completed'], ['W-102', '2026-11-04', 'DUP-11', 'Dupatta', 1, 549, 0, 10.98, 50, 'completed'],
    ['W-103', '2026-11-05', 'KURTI-RED-M', 'Red kurti', 1, 999, 999, 19.98, 50, 'refunded']];
  const g = E.guessMap(rows);
  eq([g.cols.id, g.cols.pd, g.cols.f, g.cols.s, g.cols.r, g.cols.fe, g.cols.sh], [0, 1, -1, 5, 6, 7, -1], 'Store export: order, date, sale, refund and gateway fee guessed; the buyer\'s shipping is not taken as a courier cost');
  const maps = {}; maps[E.sigOf(head)] = { name: 'My website', pl: E.platSlug('My website'), cols: g.cols };
  const x = run([{ name: 'store.csv', sheets: [{ name: 'S', rows }] }], { cfg: { maps } });
  eq(x.R.payout, P(2599 + 549 + 999 - 999 - 51.98 - 10.98 - 19.98), 'Store export: amount paid worked out (sale less refund and fees)');
  eq(x.M.pnames, { mywebsite: 'My website' }, 'Store export: named as the seller typed');
  ties([{ name: 'store.csv', sheets: [{ name: 'S', rows }] }], 'Store export', { cfg: { maps } });
  // snake_case headings (Myntra-like): GST on the commission is input credit, the taxable value is the sale
  const sh = ['order_release_id', 'seller_sku_code', 'settlement_date', 'taxable_value', 'igst', 'commission', 'igst_on_commission', 'logistics_charges', 'tcs_amount', 'tds_amount', 'total_settled_amount'];
  const sr = [sh, ['9001', 'SKU-A', '10-03-2025', 1000, 50, -150, -27, -60, -5, -1, 807], ['9002', 'SKU-A', '12-03-2025', 1000, 50, -150, -27, -60, -5, -1, 807]];
  const g2 = E.guessMap(sr);
  eq([g2.cols.id, g2.cols.pd, g2.cols.f, g2.cols.s, g2.cols.sku], [0, 2, 10, 3, 1], 'snake_case headings: columns guessed');
  const m2 = {}; m2[E.sigOf(sh)] = { name: 'Myntra', pl: 'myntra', cols: g2.cols };
  const y = run([{ name: 'm.csv', sheets: [{ name: 'S', rows: sr }] }], { cfg: { maps: m2 } });
  eq([y.R.payout, y.files[0].sheets[0].matched], [P(1614), 2], 'snake_case headings: every row adds up to the amount paid');
  eq(y.R.K.S, P(2100), 'snake_case headings: the IGST on the sale is part of the sale');
  ties([{ name: 'm.csv', sheets: [{ name: 'S', rows: sr }] }], 'snake_case headings', { cfg: { maps: m2 } });
}

/* ------------------------------------------------------------ profit by platform: the platforms add up to the profit */
{
  const D = E.demo();
  const maps = {}; const myRows = [MY_HEAD].concat(MY_ROWS); maps[E.sigOf(myRows[0])] = { name: 'Myntra', pl: 'myntra', cols: E.guessMap(myRows).cols };
  const books = [D.payBook, D.ordBook, FK_BOOK, V2_BOOK, SH_BOOK, SP_BOOK, { name: 'my.xlsx', sheets: [{ name: 'Sheet1', rows: myRows }] }, TPL_BOOK];
  const costs = Object.assign({}, D.costs, { 'FK-TEE-RED': { c: P(150) }, 'SKU-A': { c: P(300) }, 'TEE-BLK': { c: P(120) }, 'MYN-SKU1': { c: P(400) }, 'KURTI-RED-M': { c: P(300) }, 'KURTI-BLU-L': { c: P(320) } });
  let n = 0;
  for (const extra of [{}, { taxCredits: 'expense' }, { gstReg: false }, { returnDefault: 'loss', rtoDefault: 'loss', pack: 900 }]) {
    for (const ex of [[], D.expenses]) {
      const x = run(books, { cfg: Object.assign({ maps }, extra), costs, expenses: ex });
      const B = x.R.byPl, add = (f) => B.reduce((t, p) => t + f(p), 0);
      ok(x.R.checks.plat, 'By platform: the platforms less shared costs = net profit ' + JSON.stringify(extra) + (ex.length ? ' with expenses' : ''), JSON.stringify(x.R.checks));
      eq([add((p) => p.NS), add((p) => p.payout), add((p) => p.orders), add((p) => p.kept)], [x.R.NS, x.R.payout, x.R.K.sales, x.R.K.del], 'By platform: sales, money received, orders and kept orders add up ' + JSON.stringify(extra));
      n++;
    }
  }
  const x = run(books, { cfg: { maps }, costs });
  eq(x.R.byPl.map((p) => p.pl).sort(), ['ajio', 'amazon', 'flipkart', 'meesho', 'myntra', 'shop', 'shopify'], 'By platform: every platform with money (WhatsApp has only an unpaid order)');
  ok(x.R.byPl.every((p, i, a) => !i || a[i - 1].NS >= p.NS), 'By platform: biggest seller first');
  const one = run(books, { cfg: { maps }, costs, pl: 'flipkart' });
  eq(one.R.byPl.length, 1, 'By platform: one platform shown, one line');
  ok(one.R.checks.plat, 'By platform: one platform ties too');
}

/* ------------------------------------------------------------ Hindi for the other platforms */
{
  global.window = {};
  require(path.join(__dirname, '..', 'pnl-hi.js'));
  const H = global.window.HI18N;
  H.names(['Myntra']);
  const hi = (x) => H.tr(x);
  eq(hi('Received from Amazon'), 'Amazon से मिला', 'Hindi: a Meesho sentence with another platform\'s name');
  eq(hi('Money to claim from Myntra'), 'Myntra से क्लेम करने वाला पैसा', 'Hindi: a platform the seller named');
  eq(hi('Your platforms paid you'), 'प्लेटफ़ॉर्म ने आपको दिए', 'Hindi: all platforms together');
  eq(hi('Your platforms keep on a return'), 'एक रिटर्न पर प्लेटफ़ॉर्म काटता है', 'Hindi: "your platforms keep" read as Meesho\'s "keeps"');
  eq(hi('Received from Meesho'), 'Meesho से मिला', 'Hindi: Meesho as before');
  ok(!/[A-Za-z]{4,} [a-z]{3,}/.test(hi('Orders: 5 settlement rows, paid 10 Mar 2025 to 31 Mar 2025. 5 of 5 rows add up exactly to the amount paid').replace(/Orders/, '')), 'Hindi: a sheet line of another platform');
  ok(/XML फ़ाइल है/.test(hi('a.xml is an XML file. For Amazon, open Payments, All statements and choose Download Flat File V2 (a .txt file) instead of XML.')), 'Hindi: the XML message');
  ok(/^b\.zip खराब है/.test(hi('b.zip is damaged or not a real ZIP file. Download it again.')), 'Hindi: the damaged ZIP message without Meesho');
  // a file name must not swallow the message before it: each message is translated on its own in the toast
  ok(/^x\.xlsx से 2 SKU/.test(hi('Categories for 2 SKUs read from x.xlsx. Change any of them in the Costs tab.')), 'Hindi: categories message');
  // the template, the column picker and profit by platform
  const all = [
    'PakkaBill template, for any platform', 'Download template (Excel)', 'What goes in each column', 'Own website', 'Any other', 'Fees, TCS and TDS columns',
    'What is read with these columns', 'Profit by platform', 'Charges, ads and packaging', 'Per kept order', 'Tax credit not counted as profit',
    'The day the money reached you. Leave it and the amount paid empty for an order not paid yet: it waits in Reconcile.',
    'No rows are read with these columns. Check the order number, the payment date and the amounts.'
  ];
  all.forEach((t) => ok(hi(t) !== t && !/[a-z]{5,}/.test(hi(t).replace(/PakkaBill|Excel|Reconcile/g, '')), 'Hindi: ' + t));
  eq(hi('3 rows of 2 orders, paid 3 Nov 2026 to 5 Nov 2026.'), '2 ऑर्डर की 3 लाइनें, पेमेंट 3 नवंबर 2026 से 5 नवंबर 2026।', 'Hindi: the column picker\'s preview line');
  eq(hi('₹12,345 sales, 34 orders. Earns ₹45 on each order kept.'), '₹12,345 की बिक्री, 34 ऑर्डर। ग्राहक के रखे हर ऑर्डर पर ₹45 बचते हैं।', 'Hindi: a platform\'s line in Profit by platform');
  ok(/में अभी कोई ऑर्डर नहीं है/.test(hi('t.xlsx has no orders yet: only the template’s headings and EXAMPLE rows, which are left out. Write one row per order below them, then add the file again.')), 'Hindi: the empty template message');
  ok(/टेम्पलेट भरें/.test(hi('x.csv was not read. PakkaBill reads the payment reports of Meesho, Amazon, Flipkart and Shopify, Meesho’s orders CSV and catalogue files; for another platform, say which columns are which when you add it, or fill the PakkaBill template from the Upload tab.')), 'Hindi: a file not read points to the template');
  ok(['up.web', 'up.any', 'up.mkt'].every((k) => H.html && H.html[k]) && /\{p\}/.test(H.html['up.mkt']), 'Hindi: the steps for a store, any other place, and a marketplace by its name');
}

console.log(`${checks - fails} of ${checks} platform checks passed`);
if (fails) process.exit(1);
