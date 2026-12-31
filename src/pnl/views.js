/* Hisaab views: each returns an HTML string. Every value from a file goes through esc(). */
import { A } from './app';
import E from './engine';

export function addViews() {
  var S = A.S, esc = A.esc;
  var V = A.V = {};

  // The platform the numbers are from (Meesho, Amazon, Flipkart, Shopify, one the seller named, or all
  // of them). With Meesho's files every sentence stays exactly as it always was.
  function PN() { return (A.hasData() && S.R && S.R.pn) || 'Meesho'; }
  function MS() { return PN() === 'Meesho'; }
  function ONE() { return PN() !== E.MANY; }
  function PW() { return ONE() ? PN() : 'Platform'; } // "Amazon charges", "Platform charges"
  function PF() { return ONE() ? PN() : 'your platforms'; } // "received from Amazon", "from your platforms"
  function PFc() { var x = PF(); return x.charAt(0).toUpperCase() + x.slice(1); } // at the start of a sentence
  function PFs() { return ONE() ? PN() + '\u2019s' : 'your platforms\u2019'; } // "Amazon’s", "your platforms’"
  function PAYS() { return ONE() ? PN() + ' pays' : 'Your platforms pay'; }
  function P1() { return ONE() ? PN() : 'a platform'; } // money a platform takes
  function P2() { return ONE() ? PN() : 'the platform'; } // Ask the platform
  function KEEPS() { return ONE() ? PN() + ' keeps' : 'Your platforms keep'; }
  A.PN = PN; A.PF = PF; A.PW = PW;
  /* The Excel and PDF reports were written for Meesho: with another platform's numbers, "Meesho" in their
     text becomes that platform ("Amazon charges", "received from Amazon"), or "your platforms" for all. */
  A.platText = function (x, R) {
    var pn = (R && R.pn) || 'Meesho';
    x = String(x == null ? '' : x);
    if (pn === 'Meesho' || x.indexOf('Meesho') < 0) return x;
    var one = pn !== E.MANY, pw = one ? pn : 'Platform', pf = one ? pn : 'your platforms';
    var start = function (str, off) { return off === 0 || /[.!?:]\s+$/.test(str.slice(0, off)); };
    var cap = function (w, str, off) { return start(str, off) ? w.charAt(0).toUpperCase() + w.slice(1) : w; };
    x = x.replace(/Meesho P&L (report|and reconciliation)/g, one ? pn + ' P&L $1' : 'P&L $1, all platforms')
      .replace(/the Meesho credits/g, one ? 'the ' + pn + ' credits' : 'the credits from your platforms')
      .replace(/one Meesho credit/g, one ? 'one ' + pn + ' credit' : 'one credit from your platforms')
      .replace(/Meesho product names/g, one ? pn + ' product names' : 'the product names')
      .replace(/Meesho(\u2019|')s monthly tax invoice/g, one ? pn + '$1s monthly tax invoice' : 'the platforms$1 monthly tax invoices')
      .replace(/Meesho seller account/g, one ? pn + ' seller account' : 'Online seller account')
      .replace(/Seller on Meesho/g, one ? 'Seller on ' + pn : 'Online seller')
      .replace(/Meesho sellers/g, 'online sellers').replace(/Meesho seller/g, one ? pn + ' seller' : 'Online seller')
      .replace(/Your Meesho shop/g, one ? 'Your ' + pn + ' shop' : 'Your online shop')
      .replace(/your Meesho (files|reports|payment file|payment report)/g, 'your $1')
      .replace(/the Meesho (payment report|payment file|orders report)/g, one ? 'the ' + pn + ' $1' : 'the $1s')
      .replace(/Meesho profit/g, one ? pn + ' profit' : 'Profit')
      .replace(/Meesho (charges|Ads|columns|file|fee|reason|settlement)/g, pw + ' $1')
      .replace(/Meesho(\u2019|')s/g, function (m0, q, off, str) { return cap(one ? pn + q + 's' : 'the platforms' + q, str, off); })
      .replace(/\bMeesho\b/g, function (m0, off, str) { return cap(pf, str, off); });
    // "your platforms" take the plural verb
    if (!one) x = x.replace(/([Yy]our platforms) (marks|shows|reverses|records|pays|takes|deducts|cuts|keeps|gives|charges|sends|holds|releases|adds|counts|lists|treats|collects|settles|recovers|says|has|does|is|was)\b/g, function (m0, w, v) {
      return w + ' ' + ({ has: 'have', does: 'do', is: 'are', was: 'were' }[v] || v.replace(/(ch|sh|ss|x)es$/, '$1').replace(/s$/, ''));
    });
    return x;
  };
  // All platforms, or one of them: shown when the files come from more than one
  A.platBar = function () {
    var M = S.M;
    if (!M || !M.plats || M.plats.length < 2) return '';
    var b = '<button data-act="plat" data-v="" aria-pressed="' + (!S.plat) + '">All platforms</button>';
    M.plats.forEach(function (k) { b += '<button data-act="plat" data-v="' + esc(k) + '" aria-pressed="' + (S.plat === k) + '">' + esc(E.platName(k, M.pnames)) + '</button>'; });
    return '<div class="sv-chips pl-plat no-print" role="group" aria-label="Platform">' + b + '</div>';
  };

  function mny(p) { return E.money(p, { paren: true }); }
  function amt(p) { return '<span class="amt' + (p < 0 ? ' neg' : '') + '">' + mny(p) + '</span>'; }
  function rs(p, np) { return E.money(p, { sym: '\u20b9', noPaise: !!np }); }
  function pct(x) { return (x * 100).toFixed(1) + '%'; }
  function pct0(x) { var v = x * 100; return (v >= 10 || v === 0 ? Math.round(v) : v.toFixed(1)) + '%'; }
  function fd(d) { return d ? E.fmtDate(d) : ''; }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function packMode(st) { var v = st.packFromSku; return v === true || v === 'sku' ? 'sku' : v === false || v === 'name' ? 'name' : 'auto'; }
  function packSel(st) {
    var cur = packMode(st);
    return '<select class="inp" data-ch="set" data-k="packFromSku">' + [['auto', 'Automatic'], ['name', 'From the product name'], ['sku', 'From the SKU letters (BPYG05 = 4)']].map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
  }
  function packNote(st) {
    var M = S.M, pk = M && M.pk, rule = E.packRule(st, M), mode = packMode(st);
    var sku = 'When the product name says the size ("Pack of 5"), that is used. Otherwise each letter before the number in the SKU is a piece and a colour in brackets is one more (BPYG05 = 4, PGWM(GREY)05 = 5, G21 = 1); the number is ignored.';
    var name = 'Read from the product name, like "Combo of 2" or "Pack of 5"; anything else counts as 1 piece.';
    if (mode !== 'auto') return rule === 'sku' ? sku : name;
    if (rule === 'sku') return 'Automatic: your SKUs follow the letters rule (' + pk.agree + ' of ' + pk.stated + ' combo names agree). ' + sku;
    return 'Automatic: ' + name;
  }
  A.packNote = packNote; // the Excel export (HX) prints it too

  function demoBar() {
    if (!S.demo) return '';
    return '<div class="note info demo-bar no-print"><p class="grow" style="margin:0">You are looking at sample data for a blouse and track pant store. Nothing here is saved.</p>' +
      '<button class="btn sm" data-act="endDemo">Close sample</button></div>';
  }
  function empty() {
    return hero(true) + '<section class="sheet empty"><h2>See your real profit in 2 minutes</h2><p class="muted">Upload the payment report from Meesho, Amazon, Flipkart, Shopify or any other platform. PakkaBill takes out every fee, return, RTO, GST and product cost, and shows what you really earned. Or look around with sample data first.</p>' +
      '<div class="row" style="justify-content:center"><button class="btn pri" data-act="tab" data-tab="data">Upload files</button><button class="btn" data-act="demo">Try with sample data</button></div></section>';
  }
  /* PakkaBill's promise, at the top of the P&L */
  function hero(big) {
    var R = A.hasData() ? S.R : null, kpi = '';
    // the Home screen of PakkaBill shows this (never for the sample data)
    if (!S.demo) { try { if (R && S.per && S.per.label) localStorage.setItem('hisaab:last', JSON.stringify({ np: R.NP, margin: R.NR ? R.margin : null, label: S.per.label, pn: PN() === E.MANY ? '' : PN(), at: Date.now() })); else if (!R) localStorage.removeItem('hisaab:last'); } catch (e) { /* ignore */ } }
    if (R && !big) {
      kpi = '<div class="hero-kpi"><div class="hk-top"><span>' + (R.NP < 0 ? 'Real loss' : 'Real profit') + '</span>' +
        (R.NR ? '<em class="hk-chip' + (R.NP < 0 ? ' neg' : '') + '">' + pct(R.margin) + ' margin</em>' : '') + '</div>' +
        '<b class="' + (R.NP < 0 ? 'neg' : '') + '">' + rs(R.NP, true) + '</b><small>' + esc(S.per.label) + '</small>' + vsPrev() + '</div>';
    }
    var play = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".22"/><path d="M10 8.5v7l6-3.5z" fill="currentColor"/></svg>';
    return '<section class="hero' + (big ? ' big' : '') + (kpi ? ' has-kpi' : '') + '"><div class="hero-t"><p class="hero-k"><i aria-hidden="true"></i>PakkaBill Profit &amp; Loss</p>' +
      '<h1>Know your real profit</h1>' +
      '<p class="hero-s">Every ' + (R && ONE() ? PN() : 'platform') + ' fee, return, RTO, GST and product cost taken out. Reconciled to the paisa.</p>' +
      '<div class="hero-acts">' + (big ? '<button class="hero-btn solid" data-act="tab" data-tab="data">Upload files</button>' : '') +
      '<button class="hero-btn" data-act="tab" data-tab="guide">' + play + 'How to use</button></div></div>' + kpi + '</section>';
  }

  function kv(pairs) {
    return '<div class="kv">' + pairs.map(function (p) {
      var b = p[2] ? ' class="b"' : '';
      return '<span' + b + '>' + esc(p[0]) + '</span><span' + (p[2] ? ' class="b' + (typeof p[1] === 'number' && p[1] < 0 ? ' neg' : '') + '"' : (typeof p[1] === 'number' && p[1] < 0 ? ' class="neg"' : '')) + '>' + (typeof p[1] === 'number' ? mny(p[1]) : esc(p[1])) + '</span>';
    }).join('') + '</div>';
  }

  /* ---------------- Returns, RTO and exchanges ---------------- */
  function returnsHtml() {
    var RV = S.RV, per = S.per;
    if (!RV || !RV.done) return '';
    var G = RV.G, ks = ['rto', 'ret', 'exch'], hasLost = G.lost.n > 0;
    if (hasLost) ks.push('lost');
    var HEAD = { rto: 'RTO', ret: 'Returns', exch: 'Exchanges', lost: 'Lost' };
    var SUB = { rto: 'Came back undelivered', ret: 'Customer sent it back', exch: 'Swapped for size or colour', lost: 'Lost by the courier' };
    var OF = { rto: [RV.rtoRate, RV.done, 'shipped'], ret: [RV.retRate, RV.delivered, 'delivered'], exch: [RV.exchRate, RV.delivered, 'delivered'], lost: [RV.lostRate, RV.done, 'shipped'] };
    function rupee(v) { return rs(Math.round(v), true); }
    function card(k) {
      var g = G[k], o = OF[k], lines = [
        ['Return shipping fee', g.retFee], ['Forward shipping', g.fwdShip], [PW() + ' fees kept', g.fees],
        ['Packing', g.pack], ['Stock not resellable', g.stock], ['Paid back by ' + PF(), -g.back]
      ].filter(function (l) { return Math.round(l[1]); });
      return '<div class="rv-card rv-' + k + '"><div class="rv-top"><div><b>' + HEAD[k] + '</b><small>' + SUB[k] + '</small></div><strong>' + pct(o[0]) + '</strong></div>' +
        '<div class="rv-bar"><i style="width:' + Math.min(100, o[0] * 100).toFixed(1) + '%"></i></div>' +
        '<p class="rv-of">' + g.n + ' of ' + o[1] + ' orders ' + o[2] + '</p>' +
        '<div class="rv-money"><span>Money lost</span><b class="' + (g.loss > 0 ? 'neg' : '') + '">' + rupee(g.loss) + '</b></div>' +
        (g.n && g.loss ? '<p class="rv-per">' + rupee(g.loss / g.n) + ' per order</p>' : '') +
        (lines.length ? '<ul class="rv-lines">' + lines.map(function (l) { return '<li><span>' + l[0] + '</span><span class="' + (l[1] < 0 ? 'pos' : '') + '">' + (l[1] < 0 ? '+ ' : '') + rupee(Math.abs(l[1])) + '</span></li>'; }).join('') + '</ul>'
          : '<p class="rv-per">' + (k === 'exch' ? 'Still a sale, no extra fee' : 'No fees charged') + '</p>') +
        '</div>';
    }
    var h = '<div class="rv-total"><span>Total money lost</span><b class="' + (RV.loss > 0 ? 'neg' : '') + '">' + rupee(RV.loss) + '</b></div>' +
      '<div class="rv-cards">' + ks.map(card).join('') + '</div>';
    var notes = ['RTO' + (hasLost ? ' and lost' : '') + ' rates are of parcels shipped; return and exchange rates are of orders delivered.', 'Money lost is what ' + PF() + ' cut from your payout for these orders (including GST), plus packing and stock you could not resell, less what ' + PF() + ' paid back.'];
    if (G.exch.n) notes.push('Exchanges are still sales, so only extra return or exchange fees count as lost.');
    if (G.ret.pending || G.rto.pending) notes.push(pl(G.ret.pending + G.rto.pending, 'order') + ' are marked returned or RTO but ' + PF() + (ONE() ? ' has' : ' have') + ' not taken the sale back yet, so some fees may still come.');
    var np = G.rto.noPay + G.ret.noPay + G.exch.noPay;
    if (np) notes.push(pl(np, 'order') + ' have no payment row yet, so their fees are not counted.');
    if (RV.transit) notes.push(pl(RV.transit, 'order') + ' still in transit are left out.');
    notes.push('RTO parcels and returns count as back in stock unless marked Not resellable in Reconcile or Settings. Counted by ' + (per.basis === 'order' ? 'order date' : 'payment date') + '.');
    h += '<details class="rv-sub"><summary>How this is counted</summary><ul class="rv-notes">' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></details>';
    var cols = RV.cols.filter(function (c) { return c.rto || c.ret || c.exch || c.lost; });
    if (cols.length) {
      h += '<details class="rv-sub"><summary>Each ' + PW() + ' fee on returns and RTO</summary><div class="tw"><table class="t"><thead><tr><th>Column in ' + PW() + ' file</th>' + ks.map(function (k) { return '<th class="n">' + HEAD[k] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        cols.map(function (c) { return '<tr><td>' + esc(c.label) + '</td>' + ks.map(function (k) { return '<td class="n">' + (c[k] ? amt(c[k]) : '–') + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div><p class="small muted" style="margin:6px 0 0">Minus is money ' + PF() + ' took; plus is money ' + (ONE() ? 'it' : 'they') + ' gave back on these orders.</p></details>';
    }
    if (RV.skus.length) {
      var more = RV.skus.length > 25;
      h += '<details class="rv-sub"><summary>RTO, returns and exchanges by SKU</summary><div class="tw"><table class="t"><thead><tr><th>SKU</th><th class="n">Shipped</th><th class="n">RTO</th><th class="n">Returns</th><th class="n">Exchanges</th><th class="n">Money lost</th></tr></thead><tbody>' +
        RV.skus.slice(0, 25).map(function (x) {
          function c(n, r) { return n ? n + ' <span class="small muted">(' + pct0(r) + ')</span>' : '–'; }
          return '<tr><td><b>' + esc(x.sku) + '</b>' + (x.pn ? '<div class="small muted">' + esc(x.pn) + '</div>' : '') + '</td><td class="n">' + x.done + '</td><td class="n' + (x.rtoRate >= 0.25 ? ' neg' : '') + '">' + c(x.rto + x.lost, x.rtoRate) + '</td><td class="n' + (x.retRate >= 0.25 ? ' neg' : '') + '">' + c(x.ret, x.retRate) + '</td><td class="n">' + c(x.exch, x.exchRate) + '</td><td class="n">' + (x.loss ? '<span class="neg">' + mny(-x.loss) + '</span>' : '–') + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="small muted" style="margin:6px 0 0">Red is 25% or more. ' + (more ? 'Showing the 25 SKUs that lose the most; the Excel download has all of them. ' : '') + 'A high RTO rate often means buyers change their mind before delivery (try fewer COD orders to far pincodes); a high return rate usually points to size, colour or quality not matching the photos.</p></details>';
    }
    return '<details class="sheet more" open><summary>Returns, RTO and exchanges</summary>' + h + '</details>';
  }
  A.returnsHtml = returnsHtml;

  /* ---------------- Profit by category ---------------- */
  function categoryRows() {
    var R = S.R, RV = S.RV, m = {};
    function row(k) { return m[k] || (m[k] = { cat: k, skus: 0, sold: 0, NS: 0, profit: 0, done: 0, delivered: 0, rto: 0, ret: 0, loss: 0 }); }
    R.skus.forEach(function (x) { var r = row(A.catOf(x.sku, x.pn)); r.skus++; r.sold += x.sold; r.NS += x.NS; r.profit += x.contrib; });
    (RV ? RV.skus : []).forEach(function (x) { var r = row(A.catOf(x.sku, x.pn)); r.rto += x.rto + x.lost; r.ret += x.ret; r.loss += x.loss; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.NS - a.NS; });
  }
  A.categoryRows = categoryRows;
  function categoryHtml() {
    var rows = categoryRows();
    if (!rows.length) return '';
    var tot = { NS: 0, profit: 0 }; rows.forEach(function (r) { tot.NS += r.NS; tot.profit += r.profit; });
    var body = rows.map(function (r) {
      var margin = r.NS > 0 ? r.profit / r.NS : 0;
      return '<tr><td><b>' + esc(r.cat) + '</b><div class="small muted">' + pl(r.skus, 'SKU') + '</div></td>' +
        '<td class="n' + (r.profit < 0 ? ' neg' : '') + '"><b>' + mny(r.profit) + '</b></td><td class="n' + (margin < 0 ? ' neg' : '') + '">' + (r.NS > 0 ? pct(margin) : '\u2013') + '</td>' +
        '<td class="n">' + mny(r.NS) + '</td><td class="n">' + r.sold + '</td>' +
        '<td class="n">' + (r.rto + r.ret) + '</td><td class="n">' + (r.loss ? '<span class="neg">' + mny(-r.loss) + '</span>' : '\u2013') + '</td></tr>';
    }).join('');
    return '<details class="sheet more"' + (rows.length > 1 ? ' open' : '') + '><summary>Profit by category</summary><div class="tw"><table class="t"><thead><tr><th>Category</th><th class="n">Profit</th><th class="n">Margin</th><th class="n">Net sales</th><th class="n">Orders</th><th class="n">RTO + returns</th><th class="n">Lost on them</th></tr></thead><tbody>' + body +
      '<tr class="tot"><td>All categories</td><td class="n"><b>' + mny(tot.profit) + '</b></td><td class="n">' + (tot.NS > 0 ? pct(tot.profit / tot.NS) : '') + '</td><td class="n">' + mny(tot.NS) + '</td><td></td><td></td><td></td></tr></tbody></table></div>' +
      '<p class="small muted" style="margin:8px 0 0">Categories come from a Category column in your uploaded files when there is one' + (MS() ? ' (for example Meesho\u2019s catalogue download), otherwise from Meesho\u2019s product names' : ', otherwise from the product names') + '. Change any SKU\u2019s category in the Costs tab. Profit is before ads and other expenses, like Profit by SKU.</p></details>';
  }

  /* ---------------- Simple helpers: next steps, share, compare ---------------- */
  function markDl() { try { localStorage.setItem('hisaab:dl', '1'); } catch (e) { /* ignore */ } }
  function flag(k) { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } }

  // TCS (GST, 0.5% from 10 Jul 2024) and TDS (income tax 194-O, 0.1% from 1 Oct 2024) Meesho took,
  // against the law for the same sales (E.taxCheck).
  function taxOff() { var t = S.TX; return !!t && (/low|high|nopan/.test(t.tcsState) || /low|high|nopan/.test(t.tdsState)); }
  function taxCheckHtml() {
    var t = S.TX;
    if (!t) return '';
    var TAG = { ok: ['good', 'Correct'], none: ['', 'Not deducted'], low: ['warn', 'Less than the law'], high: ['bad', 'More than the law'], nopan: ['bad', 'No-PAN rate'] };
    function row(name, st, got, text) {
      return '<div class="rv-row"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="tag ' + TAG[st][0] + '">' + TAG[st][1] + '</span><b class="grow">' + name + '</b><b>' + rs(got) + '</b></div>' +
        '<p class="small" style="margin:4px 0 0">' + text.map(esc).join(' ') + '</p></div>';
    }
    var range = function (lo, hi) { return lo === hi ? rs(lo) : rs(lo) + ' to ' + rs(hi); };
    var tcs = function (st) { return st === 'ok' ? [(MS() ? 'Meesho\u2019s TCS' : 'The TCS ' + PF() + ' took') + ' matches the law.']
      : st === 'none' ? ['No TCS was taken. That is normal if you sell with an Enrolment ID instead of a GSTIN. If you have a GSTIN, ask ' + PF() + ' why.']
      : [(st === 'low' ? 'It is less than the law gives for these sales (' : 'It is more than the law gives for these sales (') + range(t.tcsLo, t.tcsHi) + ').', 'Claim only the TCS that shows in your GSTR-2X, and raise a ticket with ' + PF() + ' if it stays different.']; };
    var tds = function (st) { return st === 'ok' ? [(MS() ? 'Meesho\u2019s TDS' : 'The TDS ' + PF() + ' took') + ' matches the law.']
      : st === 'none' ? ['No TDS was taken. That is normal for an individual or HUF who has given a PAN and sells up to \u20b95 lakh a year on ' + (ONE() ? PN() : 'each platform') + '.']
      : st === 'nopan' ? ['This is the 5% rate ' + PF() + ' must use when ' + (ONE() ? 'it has' : 'they have') + ' no working PAN for you (section 206AA).', 'Add your PAN in the ' + (MS() ? 'Meesho supplier' : ONE() ? PN() + ' seller' : 'platforms\u2019 seller') + ' panel and link it with Aadhaar to go back to 0.1%. The TDS already taken still comes back in your income tax return.']
      : [(st === 'low' ? 'It is less than the law gives for these sales (' : 'It is more than the law gives for these sales (') + range(t.tdsLo, t.tdsHi) + ').', 'Match it with Form 26AS before you file your income tax return, and raise a ticket with ' + PF() + ' if it stays different.']; };
    return '<h3 class="small" style="margin:14px 0 4px">Did ' + PF() + ' take the right TCS and TDS?</h3>' +
      row('TCS (GST)', t.tcsState, t.tcs, ['TCS taken is ' + t.tcsPct.toFixed(2) + '% of your sales without GST (' + rs(t.taxable, true) + ').', 'The GST law rate is 0.5% (1% before 10 Jul 2024).'].concat(tcs(t.tcsState))) +
      row('TDS (income tax)', t.tdsState, t.tds, ['TDS taken is ' + t.tdsPct.toFixed(2) + '% of your sale value (' + rs(t.base, true) + ').', 'The income tax rate is 0.1% (1% before 1 Oct 2024).'].concat(tds(t.tdsState)));
  }

  // What is left to make the profit exact: the open steps as actions, the finished ones as ticks.
  function stepsHtml() {
    if (S.demo) return '';
    var R = S.R, K = R.K, w = A.W(), exp = (w.expenses || []).length > 0;
    var steps = [
      { ok: !!S.H.legs, t: MS() ? 'Add the Meesho payment report' : 'Add the payment report', why: 'Profit is worked out from it.', d: 'Payment report added', b: 'Upload', a: 'data-act="tab" data-tab="data"' },
      { ok: !R.missing.length, t: 'Add product cost for ' + pl(R.missing.length, 'SKU'), why: 'Without costs, profit looks higher than it really is.', d: 'Product costs added', b: 'Add costs', a: 'data-act="tab" data-tab="costs"' },
      { ok: !K.rdef || flag('hisaab:rv'), t: 'Check ' + pl(K.rdef, 'return') + ': resellable or not', why: 'Mark items that came back damaged, so your stock cost is right.', d: 'Returns checked', b: 'Check', a: 'data-act="rcgo" data-b="returned"' },
      { ok: exp, opt: true, t: 'Add other costs like packing, rent or staff', why: 'Costs outside ' + PF() + ', spread over the month.', d: 'Other costs added', b: 'Add', a: 'data-act="tab" data-tab="exp"' },
      { ok: !taxOff(), t: 'Check the TCS and TDS ' + PF() + ' took', why: 'It is not what the law gives for your sales. See why and what to do.', d: 'TCS and TDS checked', b: 'See', a: 'data-act="taxgo"', only: true },
      { ok: flag('hisaab:dl'), t: 'Download your P&L report', why: 'An easy summary for you, or the full report for your CA.', d: 'Report downloaded', b: 'Easy summary PDF', a: 'data-act="pdfEasy"' }
    ];
    steps = steps.filter(function (x) { return !x.only || !x.ok; });
    var done = steps.filter(function (x) { return x.ok; }), open = steps.filter(function (x) { return !x.ok; });
    if (!open.length || flag('hisaab:steps')) return '';
    var must = open.filter(function (x) { return !x.opt; }).length, C = 113.1, f = (done.length / steps.length) * C;
    var sub = must ? must + (must === 1 ? ' step left for an exact profit' : ' steps left for an exact profit') : 'You are all set. One optional step is left.';
    var first = true;
    return '<section class="sheet nx no-print" aria-label="Your next steps"><div class="nx-h">' +
      '<div class="nx-ring" role="img" aria-label="' + done.length + ' of ' + steps.length + ' done"><svg viewBox="0 0 44 44"><defs><linearGradient id="nxg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3494"/><stop offset="1" stop-color="#1faa59"/></linearGradient></defs>' +
      '<circle class="bg" cx="22" cy="22" r="18"/><circle class="fg" cx="22" cy="22" r="18" stroke-dasharray="' + f.toFixed(1) + ' ' + C + '"/></svg><b>' + done.length + '/' + steps.length + '</b></div>' +
      '<div class="nx-ht"><h2>Your next steps</h2><p>' + sub + '</p></div>' +
      '<button class="nx-x" data-act="stepsHide" aria-label="Hide next steps" title="Hide">×</button></div>' +
      '<ol class="nx-l">' + open.map(function (x) {
        var lead = first && !x.opt; if (lead) first = false;
        return '<li class="' + (lead ? 'first' : '') + '"><span class="nx-n" aria-hidden="true">' + (steps.indexOf(x) + 1) + '</span>' +
          '<div class="nx-t"><b>' + esc(x.t) + (x.opt ? '<em>Optional</em>' : '') + '</b><small>' + esc(x.why) + '</small></div>' +
          '<button class="btn sm' + (lead ? ' pri' : '') + '" ' + x.a + '>' + esc(x.b) + '</button></li>';
      }).join('') + '</ol>' +
      (done.length ? '<div class="nx-done">' + done.map(function (x) { return '<span>' + esc(x.d) + '</span>'; }).join('') + '</div>' : '') + '</section>';
  }

  // Net profit of the month before the one shown, to show the change.
  function vsPrev() {
    if (!S.MO || S.sel.mode !== 'month') return '';
    var i = -1;
    S.MO.forEach(function (m, j) { if (m.m === S.sel.m) i = j; });
    if (i < 1) return '';
    var cur = S.MO[i], prev = S.MO[i - 1], d = cur.NP - prev.NP;
    if (!d) return '<span class="vs">Same as ' + esc(E.fmtMonth(prev.m)) + '</span>';
    return '<span class="vs ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + rs(Math.abs(d), true) + (d > 0 ? ' more' : ' less') + ' than ' + esc(E.fmtMonth(prev.m)) + '</span>';
  }

  function summaryText() {
    var R = S.R, K = R.K, st = A.cfg(), RV = S.RV, top = null;
    R.skus.forEach(function (x) { if (!top || x.contrib > top.contrib) top = x; });
    function r(v) { return '₹' + Math.round(v / 100).toLocaleString('en-IN'); }
    var t = ['📊 *' + (ONE() ? PN() + ' profit and loss' : 'Profit and loss, all platforms') + ': ' + S.per.label + '*' + (st.biz ? ' (' + st.biz + ')' : ''), '',
      'Net sales: ' + r(R.NS),
      '*Real profit: ' + r(R.NP) + '*' + (R.NR ? ' (' + pct(R.margin) + ')' : ''),
      'Received from ' + PF() + ': ' + r(R.payout),
      'Orders: ' + K.sales + (RV ? ' · RTO ' + pct(RV.rtoRate) + ' · Returns ' + pct(RV.retRate) : '')];
    if (top && top.contrib > 0) t.push('Best product: ' + top.sku + ' (' + r(top.contrib) + ' profit)');
    if (R.missing.length) t.push('(Cost not added yet for ' + pl(R.missing.length, 'SKU') + ')');
    t.push('', 'Made with PakkaBill: know your real profit', 'https://pakkabill.online/#/pnl');
    return t.join('\n');
  }
  function shareSummary() {
    var text = summaryText();
    function wa() { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
    if (navigator.share) navigator.share({ text: text }).catch(function (e) { if (!e || e.name !== 'AbortError') wa(); });
    else wa();
  }
  A.summaryText = summaryText;
  A.shareSummary = shareSummary;
  A.markDl = markDl;

  // Shown in place of the full report when not logged in or not on Pro.
  function lockHtml(what) {
    var x = A.access(), trial = x.trialDays ? ' New accounts get ' + x.trialDays + ' days of Pro free.' : '';
    var items = what === 'ret'
      ? ['Returns, RTO and exchanges by size, product, state and price', 'The sizes and products that come back most', 'Money lost on every return, and what to fix']
      : what === 'rc'
      ? ['Every order with its ' + (MS() ? 'Meesho ' : ONE() ? PN() + ' ' : '') + 'payment, side by side', 'Payments overdue, recoveries and rows that do not add up', 'Mark each return or RTO as resellable or not', 'Search by order ID or SKU']
      : ['What your numbers say: one order step by step, this month against last, do ads pay', 'Profit and loss statement, line by line', 'RTO, returns and exchanges with every ' + (MS() ? 'Meesho' : ONE() ? PN() : 'platform') + ' fee', 'Profit by product and by category, with break-even price', 'Ads profit by product: which products still earn after their ads', 'GST, TCS and TDS worked out', 'Month by month', 'Download as PDF and Excel'];
    var btn = !x.login ? '<button class="btn pri" data-act="unlock" data-k="' + what + '">Log in or sign up free</button>'
      : x.play ? '<p class="small">Log in with an account that has Pro to see it here.</p>'
      : '<button class="btn pri" data-act="unlock" data-k="' + what + '">Get PakkaBill Pro</button>';
    var sk = '';
    for (var i = 0; i < 7; i++) sk += '<div class="lk-row"><i style="width:' + (38 + (i * 23) % 40) + '%"></i><i style="width:' + (14 + (i * 7) % 12) + '%"></i></div>';
    return '<section class="sheet lock" aria-label="Full report locked"><div class="lk-sk" aria-hidden="true">' + sk + '</div><div class="lk-box"><div class="lk-ic" aria-hidden="true">\ud83d\udd12</div>' +
      '<h2>' + (what === 'rc' ? 'Reconcile every order' : what === 'ret' ? 'See why orders come back' : 'See your full report') + '</h2>' +
      '<p>' + (!x.login ? 'Log in or create a free account, then ' : '') + 'get PakkaBill Pro to open ' + (what === 'rc' ? 'order-by-order reconciliation.' : what === 'ret' ? 'the full returns analysis.' : 'the complete profit and loss report.') + trial + '</p>' +
      '<ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' + btn + '</div></section>';
  }
  A.lockHtml = lockHtml;

  // The P&L in plain words, for sellers who are not accountants: what they kept from the sales,
  // where every Rs 100 went (E.hundred, the same as the PDFs), and the two or three things to act on.
  var EZC = { cogs: '#6250D6', charges: '#EB6834', gst: '#1BAF7A', ads: '#EDA100', opex: '#2A78D6', other: '#E87BA4', np: '#16A34A' };
  function per100(v) { return '\u20b9' + v.toFixed(1); }
  function easyHtml() {
    var R = S.R, HU = E.hundred(R);
    if (!(R.NS > 0)) return '';
    // whole sentences in one piece, so the Hindi switch can turn them round
    var lead = R.NP >= 0
      ? '<p class="ez-lead">From ' + rs(R.NS, true) + ' of sales you kept ' + rs(R.NP, true) + '. That is ' + per100(R.NP / R.NS * 100) + ' of every \u20b9100.</p>'
      : '<p class="ez-lead neg">You lost ' + rs(-R.NP, true) + ' on ' + rs(R.NS, true) + ' of sales. Costs were more than the sales.</p>';
    var bar = '';
    if (HU) {
      bar = '<div class="ez-bar" role="img" aria-label="Where every \u20b9100 of sales went">' + HU.segs.map(function (x) {
        return '<span style="flex:' + x.v + ';background:' + (EZC[x.k] || EZC.other) + '" title="' + esc(x.l + ' ' + per100(x.per100)) + '"></span>';
      }).join('') + '</div><ul class="ez-leg">' + HU.segs.map(function (x) {
        return '<li><i style="background:' + (EZC[x.k] || EZC.other) + '"></i><span>' + esc(x.l) + '</span><b>' + per100(x.per100) + '</b></li>';
      }).join('') + '</ul><p class="ez-sub">Where every \u20b9100 of sales went, GST included.</p>';
    }
    var tips = [];
    function tip(ic, text, btn) { tips.push('<li><span class="ez-ic" aria-hidden="true">' + ic + '</span><span class="ez-t">' + text + '</span>' + (btn || '') + '</li>'); }
    var costs = HU ? HU.segs.filter(function (x) { return x.k !== 'np' && x.k !== 'gst'; }).sort(function (p, q) { return q.v - p.v; }) : [];
    if (costs.length) tip('\ud83d\udcb8', '<span>Biggest cost:</span> <b>' + esc(costs[0].l) + '</b><span>, ' + per100(costs[0].per100) + ' of every \u20b9100 of sales.</span>');
    var back = S.RV && S.RV.done ? (S.RV.G.rto.n + S.RV.G.ret.n) / S.RV.done : 0;
    if (back >= 0.15) tip('\u21a9\ufe0f', '<span>' + Math.round(back * 100) + ' of every 100 parcels came back as RTO or a return.</span> <span>The Returns tab shows which sizes and products.</span>', '<button class="btn sm" data-act="tab" data-tab="ret">Returns</button>');
    var losers = R.skus.filter(function (x) { return x.sold >= 3 && x.contrib < 0; }).sort(function (p, q) { return p.contrib - q.contrib; });
    if (losers.length) tip('\u26a0\ufe0f', '<b>' + esc(losers[0].sku) + '</b><span>' + (losers.length > 1 ? ' and ' + (losers.length - 1) + ' more SKUs lose money.' : ' loses money.') + '</span> <span>Price check shows the price where it stops losing.</span>', '<button class="btn sm" data-act="tab" data-tab="calc">Price check</button>');
    else {
      var best = R.skus.filter(function (x) { return x.delivered > 0 && x.contrib > 0; }).sort(function (p, q) { return q.contrib - p.contrib; })[0];
      if (best && R.skus.length > 1) tip('\u2b50', '<span>Your best SKU is </span><b>' + esc(best.sku) + '</b><span>: ' + rs(best.contrib, true) + ' profit, ' + rs(best.perOrder, true) + ' on every delivered order.</span>');
    }
    return '<section class="sheet ez" aria-label="Your profit in plain words"><h2>In short</h2>' + lead + bar + (tips.length ? '<ul class="ez-tips">' + tips.join('') + '</ul>' : '') + '</section>';
  }

  /* ---------------- what the numbers say (E.insights) ----------------
     Sentences are whole pieces of text, with SKU codes in their own <b>, so the Hindi switch can
     turn each one round. */
  var INS_IC = { mom: '📅', conc: '🏆', ads: '📣', cash: '⏳', ship: '🚚', priceUp: '🏷️' };
  var INS_T = { mom: 'This month against last', conc: 'Where your profit comes from', ads: 'Do your ads pay?', cash: 'When Meesho pays you', ship: 'Shipping per order', priceUp: 'A little more on your best seller' };
  var WHY = { sales: 'Sales, after the cost of the products', charges: 'Meesho charges', credits: 'Claims and credits', ads: 'Ads', opex: 'Packaging and expenses', tax: 'TCS and TDS' };
  function insightCard(x) {
    var t = '', btn = '';
    function sp(v) { return '<span>' + v + '</span>'; }
    if (x.k === 'mom') {
      if (x.full) {
        t = sp(E.fmtMonth(x.m) + ': profit ' + rs(x.np, true) + ', ' + (x.d >= 0 ? 'up ' : 'down ') + rs(Math.abs(x.d), true) + ' from ' + E.fmtMonth(x.pm) + '.');
        if (x.main) t += ' ' + sp('Biggest reason:') + ' <b>' + esc(x.main.k === 'charges' ? PW() + ' charges' : WHY[x.main.k]) + '</b> ' + sp('(' + (x.main.v > 0 ? '+' : '−') + rs(Math.abs(x.main.v), true) + ').');
        t += ' ' + sp('Margin ' + pct(x.margin) + ', was ' + pct(x.pmargin) + '.');
      } else {
        t = sp('Profit on each kept order, before ads and monthly expenses: ' + rs(x.cpo, true) + ' in ' + E.fmtMonth(x.m) + ', ' + rs(x.pcpo, true) + ' in ' + E.fmtMonth(x.pm) + '.') +
          ' <small class="muted">' + sp('Your files do not have all of both months, so their totals are not compared.') +
          (S.per.basis !== 'order' ? ' ' + sp('Counted by payment date, a month also carries the returns of orders from the month before.') : '') + '</small>';
      }
    } else if (x.k === 'conc') {
      t = '<b>' + esc(x.skus.join(', ')) + '</b>' + sp((x.skus.length > 1 ? ' make ' : ' makes ') + pct(x.share) + ' of your product profit (' + rs(x.amt, true) + ').') + ' ' +
        sp('Keep ' + (x.skus.length > 1 ? 'them' : 'it') + ' in stock and watch the ratings: a bad week there shows in your total.');
    } else if (x.k === 'ads') {
      t = sp('Ads cost ' + rs(x.cost, true) + ', ' + pct(x.share) + ' of your sales.') + ' ' +
        sp('Each order a buyer keeps earns ' + rs(x.each, true) + ' before ads and monthly expenses, so the ads pay for themselves only if they bring ' + x.need + ' or more extra kept orders' +
          (x.perWeek >= 0.5 ? ' (about ' + Math.round(x.perWeek) + ' a week).' : '.'));
    } else if (x.k === 'cash') {
      t = sp(PAYS() + ' an order about ' + x.med + ' days after it is placed; 9 in 10 within ' + x.p90 + ' days.') + ' ' + sp('Keep money aside for this gap when you buy stock.');
    } else if (x.k === 'ship') {
      t = '<b>' + esc(x.sku) + '</b>' + sp(' pays ' + rs(x.avg) + ' shipping per order with GST, ' + rs(x.avg - x.others) + ' more than your other products: ' + rs(x.extra, true) + ' extra in this period.') + ' ' +
        sp('Check its packed weight and size: a lighter, smaller pack can move it to a lower shipping slab.');
      // only Meesho sets shipping from the photo, so the photo tool is offered for Meesho shipping only
      btn = MS() || !ONE() ? '<a class="btn sm" href="/#/lowship?tab=ship" target="_top">Low shipping image</a>' : '';
    } else if (x.k === 'priceUp') {
      t = '<b>' + esc(x.sku) + '</b>' + sp(': ' + rs(x.add, true) + ' more on the price would add about ' + rs(x.perMonth, true) + ' a month (' + rs(x.perOrder) + ' on each kept order' + (x.gst ? ', after GST' : '') + '), if orders stay the same.') + ' ' +
        sp('Price check shows what any price leaves you.');
      btn = '<button class="btn sm" data-act="tab" data-tab="calc">Price check</button>';
    }
    if (!t) return '';
    return '<li class="ins-card"><span class="ez-ic" aria-hidden="true">' + INS_IC[x.k] + '</span><div><h3>' + esc(x.k === 'cash' && !MS() ? (ONE() ? 'When ' + PN() + ' pays you' : 'When your platforms pay you') : INS_T[x.k]) + '</h3><p>' + t + '</p>' + btn + '</div></li>';
  }
  // the same sentences as plain text (English), for the Excel file and the PDFs
  function unesc(t) { return String(t).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
  A.insightsPlain = function () {
    return E.insights(S.R, S.MO, S.M, S.IX, S.per, A.cfg()).map(function (x) {
      if (x.k === 'unit') return x;
      var c = insightCard(x), m = /<h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p>/.exec(c);
      return m ? { k: x.k, title: unesc(m[1]), text: unesc(m[2]) } : null;
    }).filter(Boolean);
  };
  /* Ads profit by product (E.adsView). The payment file has the cost of each campaign and not its product, so
     the seller says once which products a campaign is for; from then on it is counted by itself. */
  function adsHtml() {
    var V2 = E.adsView(S.M, A.cfg(), S.per, S.R);
    if (!V2.campaigns.length || !V2.total) return '';
    var skus = S.R.skus.map(function (x) { return x.sku; }).filter(function (s) { return s !== '(no SKU)'; }).sort(), many = S.M.plats && S.M.plats.length > 1;
    var open = V2.campaigns.filter(function (c) { return !c.skus.length; }).length, h = '';
    h += '<div class="ad-tiles"><div><small>Ads cost</small><strong>' + rs(V2.total, true) + '</strong></div><div><small>Matched to products</small><strong>' + rs(V2.tied, true) + '</strong></div>' +
      '<div><small>Not matched yet</small><strong>' + rs(V2.untied, true) + '</strong></div></div>';
    if (V2.rows.length) {
      var tag = { ok: '<span class="tag good">Earning after ads</span>', loss: '<span class="tag bad">Ads make it a loss</span>', off: '<span class="tag bad">Loss even without ads</span>' };
      h += '<div class="tw"><table class="t"><thead><tr><th>Product</th><th class="n">Profit after ads</th><th class="n">Profit before ads</th><th class="n">Ads</th><th class="n">Kept orders</th><th class="n">Ads per kept order</th><th class="n">Orders ads must bring</th></tr></thead><tbody>' +
        V2.rows.map(function (x) {
          return '<tr><td><b>' + esc(x.sku) + '</b><div>' + tag[x.state] + '</div></td><td class="n' + (x.after < 0 ? ' neg' : '') + '"><b>' + mny(x.after) + '</b></td><td class="n' + (x.before < 0 ? ' neg' : '') + '">' + mny(x.before) + '</td>' +
            '<td class="n">' + mny(-x.ads) + '</td><td class="n">' + x.del + '</td><td class="n">' + (x.perAd == null ? '\u2013' : rs(x.perAd)) + '</td><td class="n">' + (x.need == null ? '\u2013' : x.need) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="small muted" style="margin:8px 0 0">Orders ads must bring: the kept orders needed from ads to pay for them. Fewer than that, and the product earns more without ads. Monthly expenses are not included.</p>';
    }
    var row = function (c) {
      return '<li><div class="ad-c"><b>' + (c.cid ? esc(c.cid) : 'No campaign ID') + '</b><span class="small muted">' + (many ? esc(E.platName(c.pl)) + ' \u00b7 ' : '') + rs(c.cost, true) + '</span></div><div class="ad-p">' +
        c.skus.map(function (s) { return '<span class="ad-chip">' + esc(s) + '<button data-act="adrm" data-k="' + esc(c.key) + '" data-sku="' + esc(s) + '" aria-label="Remove ' + esc(s) + '">\u00d7</button></span>'; }).join('') +
        '<select class="inp" data-ch="adadd" data-k="' + esc(c.key) + '" aria-label="Product for campaign ' + esc(c.cid) + '"><option value="">' + (c.skus.length ? 'Add another product' : 'Pick the product') + '</option>' +
        skus.filter(function (s) { return c.skus.indexOf(s) < 0; }).map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join('') + '</select></div></li>';
    };
    h += '<details class="ad-list no-print"' + (open || S.adOpen ? ' open' : '') + '><summary>Which product is each campaign for?' + (open ? ' <span class="tag warn">' + open + ' to match</span>' : '') + '</summary>' +
      '<p class="small muted">' + 'The payment file gives the cost of each campaign, but not its product. Pick it once and it is remembered. If a campaign has several products, add them all: its cost is shared by their sales.' + '</p>' +
      '<ul>' + V2.campaigns.map(row).join('') + '</ul></details>';
    return '<section class="sheet" id="ads-by-product"><h2>Ads profit by product</h2><p class="small muted" style="margin:4px 0 12px">What each product earned in this period after the ads run for it. The files do not say which orders came from ads, so all its orders are counted.</p>' + h + '</section>';
  }
  function insightsHtml() {
    var I = E.insights(S.R, S.MO, S.M, S.IX, S.per, A.cfg());
    if (!I.length) return '';
    var u = I.filter(function (x) { return x.k === 'unit'; })[0], h = '';
    if (u) {
      var scale = Math.max(u.sale, u.sale - u.profit), run = u.sale;
      var rows = '<li class="wf-row wf-sale"><span class="wf-l">What the buyer paid</span><span class="wf-t"><i style="left:0;width:' + (u.sale / scale * 100).toFixed(2) + '%"></i></span><b>' + rs(u.sale) + '</b></li>';
      u.parts.forEach(function (p) {
        var hi = run, lo = run - p.v; run = lo;
        var l = Math.max(0, lo) / scale * 100, w = (Math.min(hi, scale) - Math.max(0, lo)) / scale * 100;
        rows += '<li class="wf-row"><span class="wf-l">' + esc(p.l) + '</span><span class="wf-t"><i style="left:' + l.toFixed(2) + '%;width:' + Math.max(0.6, w).toFixed(2) + '%;background:' + (EZC[p.k] || EZC.other) + '"></i></span><b>−' + rs(p.v) + '</b></li>';
      });
      rows += '<li class="wf-row wf-np' + (u.profit < 0 ? ' neg' : '') + '"><span class="wf-l">' + (u.profit < 0 ? 'You lose' : 'You keep') + '</span><span class="wf-t"><i style="left:0;width:' + (Math.abs(u.profit) / scale * 100).toFixed(2) + '%"></i></span><b>' + rs(u.profit) + '</b></li>';
      h += '<div class="wf"><h3>One order, step by step</h3><p class="small muted">' + '<span>An average order a buyer kept (' + u.del + ' of them), with the cost of returns, RTO, ads and expenses spread over them.</span></p><ol class="wf-list">' + rows + '</ol></div>';
    }
    var cards = I.filter(function (x) { return x.k !== 'unit'; }).map(insightCard).join('');
    if (cards) h += '<ul class="ins-cards">' + cards + '</ul>';
    return '<section class="sheet ins" aria-label="What your numbers say"><h2>What your numbers say</h2>' + h + '</section>';
  }

  /* ---------------- P&L, simple view ----------------
     The first thing a seller sees: one big answer (profit or loss), how it was worked out from the
     money Meesho paid, the orders, money still to come and at most three things to do, in big plain
     words. Every number is the same one the full P&L shows (the money steps are the full report's
     "how profit ties to money received"). "See full details" opens the full P&L. */
  function modeBar(cur) {
    return '<div class="sv-top no-print"><div class="sv-mode" role="group" aria-label="How much to show">' +
      '<button data-act="plMode" data-v="simple" aria-pressed="' + (cur === 'simple') + '">Simple view</button>' +
      '<button data-act="plMode" data-v="full" aria-pressed="' + (cur === 'full') + '">Full details</button></div>' +
      '<button class="sv-link" data-act="tab" data-tab="guide">▶ How to use</button></div>';
  }
  function simpleHtml() {
    var R = S.R, K = R.K, per = S.per, loss = R.NP < 0, h = modeBar('simple') + demoBar();
    // period: All, then the months, newest first
    var chips = '<button data-act="perChip" data-v="all" aria-pressed="' + (S.sel.mode === 'all') + '">All</button>';
    S.months.slice().reverse().forEach(function (m) { chips += '<button data-act="perChip" data-v="' + m + '" aria-pressed="' + (S.sel.mode === 'month' && S.sel.m === m) + '">' + E.fmtMonth(m) + '</button>'; });
    if (S.sel.mode === 'custom') chips += '<button data-act="perChip" data-v="custom" aria-pressed="true">' + esc(per.label) + '</button>';
    h += '<div class="sv-chips no-print" role="group" aria-label="Period">' + chips + '</div>';
    if (!S.H.legs) return '<div class="sv">' + h + '<section class="sv-card sv-res"><div class="sv-ic" aria-hidden="true">📄</div><p class="sv-lead">Add the payment report to see profit. The orders report alone has no settlement amounts.</p><div class="sv-acts"><button class="sv-btn pri" data-act="tab" data-tab="data">Upload</button></div></section></div>';

    // 1. the answer
    var lead = R.NS > 0 ? (loss ? 'Your costs were more than your sales.' : 'Out of every ₹100 of sales, ' + per100(R.NP / R.NS * 100) + ' stayed with you.') : '';
    var canSay = !!window.speechSynthesis;
    h += '<section class="sv-card sv-res ' + (loss ? 'bad' : 'good') + '"><div class="sv-ic" aria-hidden="true">' + (loss ? '📉' : '💰') + '</div>' +
      '<h2 data-say>' + (loss ? 'Your loss' : 'Your profit') + '</h2><strong class="sv-big" data-say>' + rs(Math.abs(R.NP), true) + '</strong>' +
      '<p class="sv-per" data-say>' + esc(per.label) + '</p>' + (lead ? '<p class="sv-lead" data-say>' + lead + '</p>' : '') +
      '<div class="sv-acts no-print">' + (canSay ? '<button class="sv-btn" data-act="say" aria-pressed="false">🔊 Listen</button>' : '') +
      '<button class="sv-btn wa" data-act="share">Share on WhatsApp</button></div></section>';

    // 2. how it was worked out: from the money Meesho paid to the profit (the full report's bridge)
    var B = R.bridge, at = -1;
    B.forEach(function (b, i) { if (b.k === 'sub') at = i; });
    var rows = at >= 0 ? B.slice(at) : [], sum = 0, steps = '';
    rows.forEach(function (b) {
      if (b.k === 'np') return;
      sum += b.v;
      var lab, ic;
      if (b.k === 'sub') { lab = PFc() + ' paid you'; ic = '🏦'; }
      else if (/^Add back/.test(b.l)) { lab = 'Tax ' + PF() + ' cut that you get back (TCS, TDS)'; ic = '🧾'; }
      else if (/GST payable/.test(b.l)) { if (!b.v) return; lab = 'GST to pay to the government'; ic = '🏛️'; }
      else if (/GST paid to suppliers/.test(b.l)) { lab = 'GST you paid when buying stock'; ic = '🧾'; }
      else if (/cost of goods/.test(b.l)) { lab = 'Cost of your products'; ic = '📦'; }
      else if (/operating expenses/.test(b.l)) { if (!b.v) return; lab = 'Packing, rent and other costs'; ic = '🧰'; }
      else { lab = b.l; ic = '•'; }
      steps += '<li class="' + (b.k === 'sub' ? '' : b.v < 0 ? 'sv-minus' : 'sv-plus') + '"><span class="sv-i" aria-hidden="true">' + ic + '</span><span class="sv-l" data-say>' + esc(lab) + '</span>' +
        '<b class="sv-v" data-say>' + (b.k === 'sub' ? '' : b.v < 0 ? '− ' : '+ ') + rs(Math.abs(b.v), true) + '</b></li>';
    });
    if (steps && sum === R.NP) {
      steps += '<li class="sv-total' + (loss ? ' bad' : '') + '"><span class="sv-i" aria-hidden="true">' + (loss ? '📉' : '💰') + '</span><span class="sv-l" data-say>' + (loss ? 'Your loss' : 'Your profit') + '</span><b class="sv-v" data-say>' + (loss ? '− ' : '') + rs(Math.abs(R.NP), true) + '</b></li>';
      h += '<section class="sv-card"><h3 data-say>How we worked it out</h3><ol class="sv-steps">' + steps + '</ol>' +
        (per.basis !== 'order' ? '<p class="sv-note">Your bank should show the same ' + rs(R.payout, true) + ' from ' + PF() + ' for these payment dates.</p>' : '') + '</section>';
    }

    // 3. orders
    var RV = S.RV, back = RV && RV.done ? Math.round((RV.G.rto.n + RV.G.ret.n) / RV.done * 100) : null;
    h += '<section class="sv-card"><h3 data-say>Your orders</h3><div class="sv-tiles">' +
      '<div class="sv-tile"><span class="sv-ti" aria-hidden="true">📦</span><b>' + K.sales + '</b><span>Orders sold</span></div>' +
      '<div class="sv-tile"><span class="sv-ti" aria-hidden="true">✅</span><b>' + K.del + '</b><span>Kept by buyers</span></div>' +
      (back != null ? '<div class="sv-tile"><span class="sv-ti" aria-hidden="true">↩️</span><b>' + back + '%</b><span>Parcels that came back</span></div>' : '') + '</div>' +
      (K.del ? '<p class="sv-lead sv-mt" data-say>' + (loss ? 'You lose ' + rs(Math.round(-R.NP / K.del), true) + ' on each order a buyer keeps.' : 'You earn ' + rs(Math.round(R.NP / K.del), true) + ' on each order a buyer keeps.') + '</p>' : '') + '</section>';

    // 4. money still to come
    if (S.H.ordRows) {
      var w = E.onTheWay(S.REC), due = w.awaiting.n + w.overdue.n, way = '';
      if (due) way += '<p class="sv-lead" data-say>' + (due === 1 ? PFc() + ' will still pay you about ' + rs(w.due, true) + ' for ' + due + ' delivered order.' : PFc() + ' will still pay you about ' + rs(w.due, true) + ' for ' + due + ' delivered orders.') + '</p>';
      if (w.transit.n) way += '<p class="sv-note">' + (w.transit.n === 1 ? w.transit.n + ' more order is on the way to the buyer.' : w.transit.n + ' more orders are on the way to buyers.') + '</p>';
      if (way) h += '<section class="sv-card"><h3 data-say>Money still to come</h3>' + way + (due ? '<div class="sv-acts sv-left no-print"><button class="sv-btn" data-act="rcgo" data-b="awaiting">See orders</button></div>' : '') + '</section>';
    }

    // 5. what to do next: the three that matter most
    var todo = [];
    function td(ic, text, btn) { todo.push('<li><span class="sv-i" aria-hidden="true">' + ic + '</span><span class="sv-tt">' + text + '</span>' + btn + '</li>'); }
    if (R.missing.length) td('⚠️', '<span>' + (R.missing.length === 1 ? 'Add the cost of ' + R.missing.length + ' product.' : 'Add the cost of ' + R.missing.length + ' products.') + '</span> <span>Until then, profit shows more than it really is.</span>', '<button class="sv-btn pri" data-act="tab" data-tab="costs">Add costs</button>');
    var C = (A.full() || S.demo) && A.claimsData ? A.claimsData() : { list: [] };
    if (C.list.length) td('💸', '<span>' + rs(C.total, true) + ' you may get back from ' + PF() + ', on ' + C.list.length + (C.list.length === 1 ? ' order.' : ' orders.') + '</span>', '<button class="sv-btn" data-act="rcgo" data-b="claims">See</button>');
    var losers = R.skus.filter(function (x) { return x.sold >= 3 && x.contrib < 0; }).sort(function (p, q) { return p.contrib - q.contrib; });
    if (losers.length) td('🔻', '<b>' + esc(losers[0].sku) + '</b> <span>' + (losers.length > 1 ? 'and ' + (losers.length - 1) + ' more products lose money.' : 'loses money on every order.') + '</span>', '<button class="sv-btn" data-act="tab" data-tab="calc">Check price</button>');
    if (back != null && back >= 15) td('↩️', '<span>' + back + ' of every 100 parcels come back.</span> <span>See which products and sizes.</span>', '<button class="sv-btn" data-act="tab" data-tab="ret">See returns</button>');
    if (K.rdef && !flag('hisaab:rv')) td('🔍', '<span>' + (K.rdef === 1 ? 'Check ' + K.rdef + ' returned item: can it be sold again?' : 'Check ' + K.rdef + ' returned items: can they be sold again?') + '</span>', '<button class="sv-btn" data-act="rcgo" data-b="returned">Check</button>');
    h += '<section class="sv-card no-print"><h3>Do this next</h3>' + (todo.length ? '<ul class="sv-todo">' + todo.slice(0, 3).join('') + '</ul>' : '<p class="sv-ok"><span aria-hidden="true">✅</span><span>Nothing to fix right now.</span></p>') + '</section>';

    // 6. can it be trusted, and the way to everything else
    var A2 = E.accuracy((S.demo || S.real).files, S.M, S.IX, S.R, S.H, A.cfg(), new Date().toISOString().slice(0, 10));
    h += '<section class="sv-card sv-more no-print"><p class="sv-trust ' + (A2.bad ? 'bad' : 'ok') + '"><span aria-hidden="true">' + (A2.bad ? '⚠️' : '✅') + '</span><span>' +
      (A2.bad ? 'Something in your files needs checking.' : (MS() ? 'Checked with Meesho’s payments, to the paisa.' : 'Checked with the payments from ' + PF() + ', to the paisa.')) + '</span></p>' +
      '<div class="sv-acts"><button class="sv-btn pri" data-act="plMode" data-v="full">See full details</button><button class="sv-btn" data-act="pdfEasy">Easy summary PDF</button></div>' +
      '<p>For you or your CA: every fee, the full statement, returns, GST and each product.</p></section>';
    return '<div class="sv">' + h + '</div>';
  }

  /* ---------------- P&L ---------------- */
  V.pl = function () {
    if (!A.hasData()) return empty();
    if (A.plView() === 'simple') return simpleHtml();
    var R = S.R, K = R.K, st = A.cfg(), per = S.per, h = modeBar('full') + hero(false) + demoBar();
    h += stepsHtml();
    var opts = '<option value="all"' + (S.sel.mode === 'all' ? ' selected' : '') + '>All data</option>';
    S.months.forEach(function (m) { opts += '<option value="m:' + m + '"' + (S.sel.mode === 'month' && S.sel.m === m ? ' selected' : '') + '>' + E.fmtMonth(m) + '</option>'; });
    opts += '<option value="custom"' + (S.sel.mode === 'custom' ? ' selected' : '') + '>Custom dates</option>';
    h += '<section class="sheet no-print"><div class="period"><div class="stack">' +
      '<label class="f">Period<select class="inp" data-ch="per">' + opts + '</select></label>' +
      (S.sel.mode === 'custom' ? '<div class="row"><label class="f grow">From<input type="date" class="inp" data-ch="from" value="' + esc(S.sel.from) + '"></label><label class="f grow">To<input type="date" class="inp" data-ch="to" value="' + esc(S.sel.to) + '"></label></div>' : '') +
      '<div class="row"><span class="small muted">Count sales by</span><div class="seg" role="group" aria-label="Count sales by">' +
      '<button data-act="basis" data-v="pay" aria-pressed="' + (S.sel.basis === 'pay') + '">Payment date</button>' +
      '<button data-act="basis" data-v="order" aria-pressed="' + (S.sel.basis === 'order') + '">Order date</button></div></div></div>' +
      '<div class="dl"><button class="btn pri" data-act="pdfEasy">Easy summary PDF</button><button class="btn" data-act="pdf">Full report PDF (for CA)</button><button class="btn" data-act="xlsx">Excel</button><button class="btn wa" data-act="share">Share on WhatsApp</button></div>' +
      '<p class="small muted" style="margin:6px 0 0">Easy summary: your profit in plain words. Full report: the statement your accountant needs.</p></div></section>';

    if (!S.H.legs) {
      h += '<div class="note bad"><p>Add the payment report to see profit. The orders report alone has no settlement amounts.</p></div>';
    }
    h += '<div class="slip" role="group" aria-label="Summary">' +
      '<div class="np"><div><small>Net profit</small><strong class="' + (R.NP < 0 ? 'neg' : '') + '">' + rs(R.NP, true) + '</strong></div>' +
      '<span class="small muted">' + (R.NR ? pct(R.margin) + ' of net revenue' : '') + '</span></div>' +
      '<div><small>Net sales</small><strong>' + rs(R.NS, true) + '</strong></div>' +
      '<div><small>Received from ' + esc(PF()) + '</small><strong>' + rs(R.payout, true) + '</strong></div>' +
      '<div><small>Orders sold</small><strong>' + K.sales + '</strong></div>' +
      '<div><small>Kept by buyers (no return or RTO)</small><strong>' + K.del + '</strong></div>' +
      '<div><small>Profit per kept order</small><strong class="' + (R.NP < 0 ? 'neg' : '') + '">' + (K.del ? rs(Math.round(R.NP / K.del), true) : '\u2013') + '</strong></div>' +
      '<div><small>RTO \u00b7 Return \u00b7 Exchange</small><strong>' + (S.RV ? pct(S.RV.rtoRate) + ' \u00b7 ' + pct(S.RV.retRate) + ' \u00b7 ' + pct(S.RV.exchRate) : (K.parcels ? pct(R.returnRate) : '0%')) + '</strong></div></div>';

    h += easyHtml();
    h += accHtml();
    var notes = '';
    // missing costs, returns to mark, reversals not paid yet and rows that do not add up are listed
    // in the accuracy check above, with their buttons, so they are not repeated here
    if (A.full() && !S.demo) notes += claimTeaser();
    if (notes) h += '<div class="stack no-print">' + notes + '</div>';
    h += goalHtml() + wayHtml();
    // a wrong TCS or TDS is shown to everyone: it is money the seller can get back
    if (!A.full()) return '<div class="stack">' + h + (taxOff() ? '<section class="sheet" id="gst-more">' + taxCheckHtml() + '</section>' : '') + lockHtml('pl') + '</div>';

    h += insightsHtml();
    h += adsHtml();
    var lines = '';
    R.lines.forEach(function (l) {
      if (l.k === 'sec') lines += '<div class="lg-sec">' + esc(l.l) + '</div>';
      else if (l.k === 'row') lines += '<div class="lg-row"><span>' + esc(l.l) + '</span>' + amt(l.v) + '</div>';
      else lines += '<div class="lg-tot' + (l.k === 'tot' ? '' : ' ' + l.k) + '"><span>' + esc(l.l) + '</span>' + amt(l.v) + '</div>';
    });
    var foot = ['Brackets mean a cost or a deduction.'];
    if (R.REGD) foot.push('Sales and charges are shown without GST; the GST section below has the tax.');
    if (K.rlu) foot.push(pl(K.rlu, 'returned piece') + ' counted as not resellable, so their cost (' + rs(K.rlv) + ') stays in cost of goods.');
    h += '<section class="ledger" aria-label="Profit and loss statement"><div class="lg-title"><h2>Profit and loss statement</h2>' +
      '<p>' + esc((st.biz ? st.biz + ', ' : '') + per.label) + ', counted by ' + (per.basis === 'order' ? 'order date' : 'payment date') + '</p></div>' +
      '<div class="lg-head"><span>Particulars</span><span>Amount (\u20b9)</span></div>' + lines +
      '<div class="lg-foot">' + esc(foot.join(' ')) + '</div></section>';

    h += returnsHtml();
    h += categoryHtml();
    h += '<details class="sheet more" open><summary>How profit ties to money received</summary>' +
      kv(R.bridge.map(function (b) { return [b.l, b.v, !!b.k]; })) +
      '<p class="small muted" style="margin:10px 0 0">' + (MS() ? 'Money received is the sum of Final Settlement Amount plus ads, referral and compensation entries. It should match the Meesho credits in your bank for the same payment dates.' : 'Money received is the amount paid on every payment row plus ads and the money outside orders. It should match the credits from ' + esc(PF()) + ' in your bank for the same payment dates.') + '</p></details>';

    var g = R.gst, tx = '';
    if (g) {
      tx += kv(E.gstRows(g).map(function (x) { return [x[0], x[1], !!x[2]]; }));
    } else {
      tx += '<p>GST is not split out because GST registration is off in Settings. ' + esc(PW()) + ' charges and ads are counted including GST.</p>';
    }
    if (MS() || K.T || K.D) tx += '<p class="small" style="margin:10px 0 0">' + esc(PFc()) + ' deducted ' + rs(-K.T) + ' TCS (under GST) and ' + rs(-K.D) + ' TDS (income tax, section 194-O) from these payouts. ' +
      (!R.claim ? 'They are counted as an expense, as chosen in Settings.'
        : 'TDS is added back to profit: you get it back when you file your income tax return (it shows in Form 26AS). ' +
          (!R.REGD ? 'Without GST registration the TCS cannot be used, so it is not counted as profit.'
            : R.tcsLoss ? 'TCS sits in your GST cash ledger and can only pay GST. ' + rs(R.tcsLoss) + ' of it is more than the GST left to pay, so it is not counted as profit; it stays there for future GST.'
            : 'TCS sits in your GST cash ledger and can only pay GST, so it counts as profit only up to the GST you have to pay. Here all of it is used.')) + '</p>';
    if (g) tx += '<p class="small muted" style="margin:6px 0 0">' + (MS() ? 'Input credit is worked out at 18% on the columns Meesho marks as including GST. Check it against Meesho\u2019s monthly tax invoice before you file.' : 'Input credit is the GST in the charges (worked out at 18% where a report gives the charge with GST in it). Check it against ' + esc(PFs()) + ' monthly tax invoices before you file.') + '</p>';
    tx += taxCheckHtml();
    h += '<details class="sheet more" id="gst-more"' + (taxOff() ? ' open' : '') + '><summary>GST, TCS and TDS' + (taxOff() ? ' <span class="tag warn">Check</span>' : '') + '</summary>' + tx + '</details>';

    var sk = R.skus.map(function (x) {
      return '<tr><td><b>' + esc(x.sku) + '</b>' + (x.pcs > 1 ? ' <span class="tag">pack of ' + x.pcs + '</span>' : '') + (x.pn ? '<div class="small muted">' + esc(x.pn) + '</div>' : '') + '</td><td class="n">' + x.sold + '</td><td class="n">' + x.units + '</td><td class="n">' + (x.retU + x.rto) + '</td><td class="n">' + x.delivered + '</td>' +
        '<td class="n">' + mny(x.NS) + '</td><td class="n' + (x.contrib < 0 ? ' neg' : '') + '">' + mny(x.contrib) + '</td><td class="n' + (x.perOrder < 0 ? ' neg' : '') + '">' + (x.delivered ? mny(x.perOrder) : '\u2013') + '</td>' +
        '<td class="n">' + (x.sold ? rs(x.avgPrice, true) : '') + '</td><td class="n' + (x.sold && x.breakEven > x.avgPrice ? ' neg' : '') + '">' + (x.sold ? rs(x.breakEven, true) : '') + '</td></tr>';
    }).join('');
    h += '<details class="sheet more"><summary>Profit by SKU</summary><div class="tw"><table class="t"><thead><tr><th>SKU</th><th class="n">Orders</th><th class="n">Pieces</th><th class="n">Returns and RTO</th><th class="n">Delivered</th><th class="n">Net sales</th><th class="n">Profit</th><th class="n">Per delivered order</th><th class="n">Price now</th><th class="n">Break-even price</th></tr></thead><tbody>' + sk +
      '<tr class="tot"><td>Not tied to a SKU (ads, referral, account credits, expenses)</td><td></td><td></td><td></td><td></td><td></td><td class="n' + (R.unalloc < 0 ? ' neg' : '') + '">' + mny(R.unalloc) + '</td><td></td><td></td><td></td></tr>' +
      '<tr class="np"><td>Net profit</td><td class="n">' + K.sales + '</td><td class="n">' + K.fu + '</td><td></td><td class="n">' + K.del + '</td><td class="n">' + mny(R.NS) + '</td><td class="n' + (R.NP < 0 ? ' neg' : '') + '">' + mny(R.NP) + '</td><td class="n' + (R.NP < 0 ? ' neg' : '') + '">' + (K.del ? mny(Math.round(R.NP / K.del)) : '') + '</td><td></td><td></td></tr></tbody></table></div>' +
      '<p class="small muted" style="margin:8px 0 0">SKU profit is after cost of goods, ' + esc(PW()) + ' charges and packaging, before ads and other expenses. Per delivered order is that profit divided by the orders delivered and kept: returned and RTO orders are left out of the count, but the money lost on them stays in the profit. Price now is what buyers paid per order on average. Break-even price is the customer price where the SKU\u2019s profit per order would be zero, with the same returns, GST and charges; red means it is above today\u2019s price, so the SKU loses money.</p></details>';

    h += variantHtml(R);

    if (S.MO.length > 1) {
      var mo = S.MO.map(function (m) {
        return '<tr><td>' + E.fmtMonth(m.m) + '</td><td class="n">' + mny(m.NS) + '</td><td class="n">' + mny(m.GP) + '</td><td class="n">' + mny(m.MCx) + '</td><td class="n' + (m.NP < 0 ? ' neg' : '') + '"><b>' + mny(m.NP) + '</b></td><td class="n">' + mny(m.payout) + '</td></tr>';
      }).join('');
      h += '<details class="sheet more"><summary>Month by month</summary><div class="tw"><table class="t"><thead><tr><th>Month</th><th class="n">Net sales</th><th class="n">Gross profit</th><th class="n">' + esc(PW()) + ' charges</th><th class="n">Net profit</th><th class="n">Received</th></tr></thead><tbody>' + mo + '</tbody></table></div>' +
        '<p class="small muted" style="margin:8px 0 0">Counted by ' + (S.sel.basis === 'order' ? 'order date' : 'payment date') + '. Monthly expenses are included in each month.</p></details>';
    }
    return '<div class="stack">' + h + '</div>';
  };

  /* ---------------- accuracy check: what the profit rests on ---------------- */
  function accHtml() {
    var A2 = E.accuracy((S.demo || S.real).files, S.M, S.IX, S.R, S.H, A.cfg(), new Date().toISOString().slice(0, 10)), ic = { ok: '✓', warn: '!', bad: '×', info: 'i' };
    var go = { data: ['Upload', 'tab', 'data'], costs: ['Add costs', 'tab', 'costs'], returned: ['Review returns', 'rcgo', 'returned'] };
    var items = A2.checks.map(function (c) {
      var b = c.act && go[c.act] ? ' <button class="btn sm" data-act="' + go[c.act][1] + '" data-' + (go[c.act][1] === 'tab' ? 'tab' : 'b') + '="' + go[c.act][2] + '">' + go[c.act][0] + '</button>' : '';
      return '<li class="acc-' + c.lvl + '"><span class="acc-i" aria-hidden="true">' + ic[c.lvl] + '</span><div><b>' + esc(c.t) + '</b><p class="small muted">' + esc(c.d) + '</p>' + b + '</div></li>';
    }).join('');
    var head = A2.bad ? A2.bad + ' thing' + (A2.bad > 1 ? 's' : '') + ' make' + (A2.bad > 1 ? '' : 's') + ' this profit wrong' : A2.warn ? 'Matches ' + PF() + ' to the paisa. ' + A2.warn + ' thing' + (A2.warn > 1 ? 's' : '') + ' to check' : 'Matches ' + PF() + ' to the paisa';
    return '<details class="sheet more acc no-print"' + (A2.bad || A2.warn ? ' open' : '') + '><summary><span class="acc-h acc-' + (A2.bad ? 'bad' : A2.warn ? 'warn' : 'ok') + '">' + (A2.bad ? '×' : A2.warn ? '!' : '✓') + '</span> Accuracy check: ' + esc(head) + '</summary><ul class="acc-list">' + items + '</ul></details>';
  }

  /* ---------------- money on the way: delivered and shipped, not paid yet ---------------- */
  function wayHtml() {
    if (!S.H.ordRows) return '';
    var w = E.onTheWay(S.REC), due = w.awaiting.n + w.overdue.n;
    if (!due && !w.transit.n) return '';
    return '<section class="sheet way"><h3>Money on the way</h3><div class="way-g">' +
      '<div><small>Delivered, not paid yet</small><strong>' + rs(w.due, true) + '</strong><span class="small muted">' + pl(due, 'order') + ', ' + rs(w.awaiting.v + w.overdue.v, true) + ' order value</span></div>' +
      '<div><small>Still in transit</small><strong>' + rs(w.transitEst, true) + '</strong><span class="small muted">' + pl(w.transit.n, 'order') + ', if all are delivered</span></div></div>' +
      '<p class="small muted" style="margin:8px 0 0">' + (MS() ? 'After Meesho’s fees: Meesho paid you ' : 'After fees: ' + esc(PF()) + ' paid you ') + pct0(w.ratio) + ' of the order value on your settled orders.' + (w.overdue.n ? ' ' + pl(w.overdue.n, 'order') + ' are overdue.' : '') + '</p>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="rcgo" data-b="awaiting">See orders</button>' + (w.overdue.n ? '<button class="btn sm" data-act="rcgo" data-b="overdue">Overdue</button>' : '') + '</div></section>';
  }

  /* ---------------- monthly profit goal ---------------- */
  function goalHtml() {
    if (S.demo || !S.MO.length) return '';
    var g = +A.cfg().goal || 0, m = S.sel.mode === 'month' ? S.MO.filter(function (x) { return x.m === S.sel.m; })[0] : S.MO[S.MO.length - 1];
    if (!m) return '';
    if (!g || S.goalEdit) {
      return '<section class="sheet goal"><div class="row"><div class="grow"><b>' + (g ? 'Monthly profit goal' : 'Set a monthly profit goal') + '</b><p class="small muted" style="margin:0">See how close each month gets to it.</p></div>' +
        '<label class="row" style="gap:6px"><span class="small">₹</span><input class="inp" style="width:120px" inputmode="numeric" data-ch="goal" placeholder="50000" value="' + (g ? Math.round(g / 100) : '') + '" aria-label="Profit goal for each month in rupees"></label></div></section>';
    }
    var f = Math.max(0, Math.min(1, m.NP / g)), now = new Date(), cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    var dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), left = dim - now.getDate() + 1;
    var sub = m.NP >= g ? 'Goal reached. Well done!' : Math.round(f * 100) + '% reached' + (m.m === cur ? ' · ' + left + ' days left · ' + rs(Math.round((g - m.NP) / left), true) + ' a day to go' : '');
    return '<section class="sheet goal"><div class="row"><b class="grow">Goal for ' + E.fmtMonth(m.m) + '</b><button class="btn sm link" data-act="goalEdit">Change</button></div>' +
      '<div class="goal-n"><strong class="' + (m.NP < 0 ? 'neg' : m.NP >= g ? 'pos' : '') + '">' + rs(m.NP, true) + '</strong> <span class="muted">of ' + rs(g, true) + '</span></div>' +
      '<div class="bar"><i style="width:' + Math.round(f * 100) + '%"' + (m.NP >= g ? ' class="done"' : '') + '></i></div><p class="small muted" style="margin:6px 0 0">' + esc(sub) + '</p></section>';
  }

  /* ---------------- money to claim from Meesho (in Reconcile) ---------------- */
  var CLT = { damaged: 'Damaged returns', rtoDamaged: 'Damaged RTO', lost: 'Lost parcels', overdue: 'Payment overdue', recovery: 'Recoveries to check', unexplained: 'Does not add up' };
  function claimsData() { return E.claims(S.M, S.IX, S.REC, A.cfg()); }
  function claimTeaser() {
    var C = claimsData();
    if (!C.list.length) return '';
    return '<div class="note info"><p><b>' + rs(C.total, true) + ' you may get back from ' + esc(PF()) + '</b> <span>on ' + pl(C.list.length, 'order') + ', with ready-made ticket text for each one.</span></p><button class="btn sm" data-act="rcgo" data-b="claims">See what to claim</button></div>';
  }
  function claimsHtml() {
    var C = claimsData();
    var tip = '<p class="small muted" style="margin:6px 0 0">Mark returns and RTO parcels that came back damaged, used or wrong as Not resellable below; they show up here to claim.</p>';
    if (!C.list.length) return '<section class="sheet claims"><h3>Money to claim from ' + esc(PF()) + '</h3><p class="small" style="margin:4px 0 0">Nothing to claim right now: no damaged returns marked, no lost parcels without a claim, no overdue payments.</p>' + tip + '</section>';
    var t = S.rc.ct && C.by[S.rc.ct] ? S.rc.ct : '', list = C.list.filter(function (c) { return !t || c.type === t; });
    var chips = '<button class="chip" data-act="clt" data-v="" aria-pressed="' + !t + '">All<span>' + C.list.length + '</span></button>' + Object.keys(C.by).map(function (k) {
      return '<button class="chip" data-act="clt" data-v="' + k + '" aria-pressed="' + (t === k) + '">' + CLT[k] + '<span>' + C.by[k].n + '</span></button>';
    }).join('');
    var rows = list.slice(0, 40).map(function (c, i) {
      return '<div class="cl-row"><div class="grow"><b>' + esc(c.oid || c.id) + '</b> <span class="tag">' + esc(CLT[c.type]) + '</span><div class="small muted">' + (c.sku ? esc(c.sku) + ' · ' : '') + '<span>' + esc(c.why) + '</span>' + (c.od ? '<span> · ordered ' + fd(c.od) + '</span>' : '') + '</div></div>' +
        '<b class="cl-amt">' + rs(c.amt, true) + '</b><button class="btn sm" data-act="copyTicket" data-i="' + C.list.indexOf(c) + '">Copy ticket</button></div>';
    }).join('');
    return '<section class="sheet claims"><div class="row"><h3 class="grow" style="margin:0">Money to claim from ' + esc(PF()) + '</h3><b>' + rs(t ? C.by[t].amt : C.total, true) + '</b></div>' +
      '<div class="chips" role="group" aria-label="What to claim" style="margin-top:8px">' + chips + '</div>' + rows +
      (list.length > 40 ? '<p class="small muted">Showing 40 of ' + list.length + '. Copy all tickets to get every one.</p>' : '') +
      '<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="copyClaims">' + (list.length === 1 ? 'Copy ticket' : 'Copy all ' + list.length + ' tickets') + '</button></div>' +
      '<p class="small muted" style="margin:8px 0 0">' + (MS() ? 'Paste the ticket in the Meesho Supplier Panel support section.' : 'Paste the ticket in ' + esc(PFs()) + ' seller support.') + ' Claims have time limits, so raise them soon; keep photos and the unboxing video for damaged returns. Amounts are the product cost for damaged and lost parcels and the order value for overdue payments.</p>' + tip + '</section>';
  }
  A.claimsData = claimsData;

  /* ---------------- Money Meesho took back: every recovery explained, with what to do ---------------- */
  var RVV = { dispute: ['Dispute', 'bad'], ask: ['Ask Meesho', 'warn'], fair: ['Fair', 'good'], back: ['Paid back', ''] };
  var RVK = { wrong: 'Wrong product', damaged: 'Damaged or defective', missing: 'Item missing', quality: 'Quality or used', weight: 'Weight difference', penalty: 'Penalty', shipping: 'Shipping', claimBack: 'Claim taken back', none: 'No reason given', other: 'Other reasons', twice: 'Taken twice' };
  function recovData() { return E.recoveries(S.M, S.IX, S.REC, A.cfg()); }
  function recovHtml() {
    var D = recovData();
    if (!D.list.length) return '<section class="sheet recov"><h3>Money ' + PF() + ' took back</h3><p class="small" style="margin:4px 0 0">No recoveries in your files. A recovery is money ' + P1() + ' takes out of your payment, for example after a buyer complaint.</p></section>';
    var v = S.rc.rv && D.by[S.rc.rv] && D.by[S.rc.rv].n ? S.rc.rv : '', list = D.list.filter(function (it) { return !v || it.verdict === v; });
    var chips = '<button class="chip" data-act="rvf" data-v="" aria-pressed="' + !v + '">All<span>' + D.list.length + '</span></button>' + ['dispute', 'ask', 'fair', 'back'].filter(function (k) { return D.by[k].n; }).map(function (k) {
      return '<button class="chip' + (k === 'dispute' ? ' alert' : '') + '" data-act="rvf" data-v="' + k + '" aria-pressed="' + (v === k) + '">' + (k === 'ask' ? 'Ask ' + P2() : RVV[k][0]) + '<span>' + D.by[k].n + '</span></button>';
    }).join('');
    var tiles = [['dispute', 'You can dispute', 'With proof, you can get this back'], ['ask', 'Ask ' + P2() + ' about', 'No clear reason yet'], ['fair', 'Fair', 'Claims taken back'], ['back', 'Paid back', 'Taken and returned']]
      .filter(function (t) { return D.by[t[0]].n; }).map(function (t) {
        return '<div><small>' + t[1] + '</small><strong class="' + (t[0] === 'dispute' ? 'neg' : '') + '">' + rs(D.by[t[0]].amt, true) + '</strong><span class="small muted"><span>' + pl(D.by[t[0]].n, 'recovery').replace('recoverys', 'recoveries') + '</span> · <span>' + t[2] + '</span></span></div>';
      }).join('');
    // what stands out
    var notes = [], kk = Object.keys(D.kinds).sort(function (a, b) { return D.kinds[b].amt - D.kinds[a].amt; });
    if (kk.length) notes.push('<li><span>Most money went on: </span><b>' + RVK[kk[0]] + '</b><span> (' + rs(D.kinds[kk[0]].amt, true) + ', ' + pl(D.kinds[kk[0]].n, 'time') + ')</span></li>');
    if (D.skus.length && D.skus[0].n >= 2) notes.push('<li><b>' + esc(D.skus[0].sku) + '</b><span> had ' + D.skus[0].n + ' buyer complaints. Check its packing, size chart and photos.</span></li>');
    if (D.sales > 0 && D.net > 0) notes.push('<li><span>Recoveries were ' + pct(D.share) + ' of your sales.</span></li>');
    if (D.months.length > 1) notes.push('<li><span>By month: </span>' + D.months.map(function (m) { return '<span>' + E.fmtMonth(m.m) + ' ' + rs(m.amt, true) + '</span>'; }).join(' · ') + '</li>');
    if (D.noReason) notes.push('<li><span>' + pl(D.noReason, 'recovery').replace('recoverys', 'recoveries') + ' came without a reason. Ask ' + P2() + ' for the reason and the proof.</span></li>');
    var rows = list.slice(0, 40).map(function (it) {
      var i = D.list.indexOf(it), vv = RVV[it.verdict], shown = it.verdict === 'back' ? it.took : it.verdict === 'fair' ? it.net : it.amt;
      var who = it.pl ? E.platName(it.pl, S.M.pnames) : 'Meesho';
      return '<div class="rv-row"><div class="row" style="gap:8px;align-items:center"><span class="tag ' + vv[1] + '">' + (it.verdict === 'ask' ? 'Ask ' + esc(who) : vv[0]) + '</span><b class="grow">' + (it.acct ? 'Account-level' + (it.id ? ' · ' + esc(it.id) : '') : esc(it.oid || it.id)) + '</b><b class="cl-amt' + (it.verdict === 'dispute' ? ' neg' : '') + '">' + rs(shown, true) + '</b></div>' +
        '<div class="small muted">' + (it.sku ? esc(it.sku) + ' · ' : '') + (it.first ? '<span>taken on ' + fd(it.first) + '</span>' : '') + (it.amt && it.net > it.amt ? '<span> · ' + rs(it.net, true) + ' taken in all</span>' : '') + '</div>' +
        '<p class="small" style="margin:4px 0 0"><span class="muted">' + esc(who) + '’s reason: </span>' + (it.why ? '“' + esc(it.why) + '”' : '<i>none given</i>') + '</p>' +
        '<p class="small" style="margin:2px 0 0">' + esc(it.says) + '</p><p class="small" style="margin:2px 0 0"><b>What to do: </b><span>' + esc(it.todo) + '</span></p>' +
        (it.ticket ? '<button class="btn sm" style="margin-top:6px" data-act="copyRec" data-i="' + i + '">Copy ticket</button>' : '') + '</div>';
    }).join('');
    var raise = list.filter(function (it) { return it.ticket; });
    return '<section class="sheet recov"><div class="row"><h3 class="grow" style="margin:0">Money ' + PF() + ' took back</h3><b>' + rs(D.net, true) + '</b></div>' +
      '<p class="small muted" style="margin:4px 0 0">A recovery is money ' + P1() + ' takes out of your payment: mostly after a buyer complaint (wrong, damaged or missing item), for a parcel weight difference, or to take back a claim it paid before. Each one is explained below, with what to do.</p>' +
      (D.oldFiles ? '<div class="note warn" style="margin-top:8px"><p>Some payment files were added before PakkaBill read Meesho’s reasons. Upload them again to see the reason for each recovery.</p></div>' : '') +
      '<div class="way-g">' + tiles + '</div>' +
      (notes.length ? '<ul class="rv-notes">' + notes.join('') + '</ul>' : '') +
      '<div class="chips" role="group" aria-label="Recoveries" style="margin-top:10px">' + chips + '</div>' + rows +
      (list.length > 40 ? '<p class="small muted">Showing 40 of ' + list.length + '. Copy all tickets to get every one.</p>' : '') +
      (raise.length ? '<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="copyRecAll">' + (raise.length === 1 ? 'Copy ticket' : 'Copy all ' + raise.length + ' tickets') + '</button></div>' : '') +
      '<details class="more" style="margin-top:10px"><summary>How to win a recovery dispute</summary><ul class="rv-notes">' +
      '<li>Record a packing video of every order: the product, then the parcel being sealed with the shipping label in view.</li>' +
      '<li>Photograph the packed parcel on a weighing scale. It answers weight-difference recoveries.</li>' +
      '<li>Raise the ticket soon after the recovery, with the ' + (MS() ? 'sub order number' : 'order number') + ', the ticket text from here, the video and the photos.</li>' +
      '<li>If a product keeps getting complaints, fix it: clearer photos, a size chart, better packing.</li></ul></details>' +
      '<p class="small muted" style="margin:8px 0 0">Dispute and Ask ' + P2() + ' are also counted in Money to claim above. Fair and Paid back need nothing from you.</p></section>';
  }
  A.recovData = recovData;

  /* ---------------- Price check: what a product earns, from what Meesho pays per order ----------------
     The price buyers see moves with offers and delivery charges, so the check starts from the payout
     (the bank settlement Meesho shows in the Supplier Panel). */
  function pcInp(k, v, label, unit, hint) {
    return '<label class="f">' + label + '<span class="pc-in">' + (unit === '₹' ? '<i>₹</i>' : '') + '<input class="inp" inputmode="decimal" data-in="pc" data-k="' + k + '" value="' + esc(v) + '">' + (unit === '%' ? '<i>%</i>' : '') + '</span>' + (hint ? '<span class="small muted">' + hint + '</span>' : '') + '</label>';
  }
  V.calc = function () {
    var p = A.pcState(), st = A.cfg(), reg = !!st.gstReg;
    var skus = A.hasData() ? S.R.skus : [];
    var opts = '<option value="">A new product</option>' + skus.map(function (x) { return '<option value="' + esc(x.sku) + '"' + (p.sku === x.sku ? ' selected' : '') + '>' + esc(x.sku) + (x.pn ? ' · ' + esc(x.pn.slice(0, 40)) : '') + '</option>'; }).join('');
    var r = function (v) { return A.rupeeInput(v); }, q = function (v) { return String(Math.round(v * 1000) / 10); };
    var payHint = p.n ? 'Average of your ' + p.n + ' paid orders' + (p.sku ? ' of this product' : '') : MS() ? 'The bank settlement Meesho shows when you set the price' : 'What ' + P1() + ' pays you after its fees';
    var main = '<section class="sheet"><h2>Price check</h2><p class="muted" style="margin:6px 0 12px">' + (MS() ? 'Will a product make money? Enter what Meesho pays you for one order: the bank settlement shown in the Supplier Panel when you set the price.' : 'Will a product make money? Enter what ' + P1() + ' pays you for one order, after its fees.') + ' Buyer prices change with offers; your payout does not.</p>' +
      (skus.length ? '<label class="f">Product<select class="inp" data-ch="pcsku">' + opts + '</select></label>' : '') +
      '<div class="pc-g" style="margin-top:10px">' + pcInp('pay', r(p.pay), PAYS() + ' you per order', '₹', payHint) + pcInp('cost', r(p.cost), 'Your cost per piece', '₹', 'What you paid, with GST') +
      pcInp('pcs', String(p.pcs), 'Pieces in one order', '') + pcInp('pack', r(p.pack), 'Packaging per parcel', '₹') + '</div>' +
      (reg ? '<div class="pc-g" style="margin-top:10px"><label class="f">Product GST<select class="inp" data-ch="pcgst">' + [0, 3, 5, 12, 18].map(function (g) { return '<option value="' + g + '"' + (+p.gst === g ? ' selected' : '') + '>' + g + '%</option>'; }).join('') + '</select></label>' +
        '<label class="f">Your purchase bill<select class="inp" data-ch="pcbuy">' + buyOptions(String(p.buy), st) + '</select></label></div>'
        : '<p class="small muted" style="margin:10px 0 0">Not GST registered (Settings), so there is no GST to pay on sales.</p>') + '</section>';
    var tune = '<section class="sheet"><h3>Fine-tune</h3>' +
      '<div class="pc-g" style="margin-top:10px">' + pcInp('target', r(p.target), 'Profit you want per order', '₹', 'See the payout you need for it') + '</div>' +
      '<details class="more" style="margin-top:12px"' + (S.pcMore ? ' open' : '') + ' id="pc-more"><summary>Returns and RTO' + (p.own ? ' (from your files)' : '') + '</summary><div class="pc-g" style="margin-top:10px">' +
      pcInp('rto', q(p.rto), 'RTO', '%', 'Of parcels shipped') + pcInp('ret', q(p.ret), 'Customer returns', '%', 'Of orders delivered') +
      pcInp('retLoss', r(p.retLoss), KEEPS() + ' on a return', '₹', 'Shipping both ways and fees') + pcInp('rtoLoss', r(p.rtoLoss), KEEPS() + ' on an RTO', '₹', 'RTO charges') +
      pcInp('loss', q(p.loss), 'Returns that cannot be sold again', '%') + '</div></details></section>';
    return '<div class="stack">' + (A.hasData() ? demoBar() : '') + main + '<div id="pc-out">' + V.pcOut() + '</div>' + tune + '</div>';
  };
  V.pcOut = function () {
    var p = A.pcState(), st = A.cfg(), o = Object.assign({}, p, { reg: !!st.gstReg }), r = E.priceCheck(o);
    // whole rupees: profit rounded, payouts needed rounded up
    var rr = function (v) { return Math.round(v / 100) * 100 || 0; }, up = function (v) { return Math.ceil(v / 100) * 100 || 0; };
    var po = rr(r.perOrder), be = up(r.breakEven), m = r.margin, want = p.target ? up(r.payFor(p.target)) : 0;
    var tone = po < 0 ? 'loss' : m < 0.08 ? 'thin' : m < 0.2 ? 'ok' : 'good';
    var verdict = { loss: 'You lose money on this product', thin: 'Very thin profit', ok: 'Fair profit', good: 'Healthy profit' }[tone];
    // where the payout goes, per order the buyer keeps
    var sp = r.split, parts = [['goods', 'Your goods', sp.goods], ['returns', 'Returns and RTO', sp.returns], ['gst', 'GST to pay', sp.gst], ['pack', 'Packaging', sp.pack], ['profit', 'Your profit', sp.profit]];
    var shown = parts.filter(function (x) { return x[2] > 0; }), tot = shown.reduce(function (t, x) { return t + x[2]; }, 0);
    var bar = tot > 0 ? '<div class="pc-split" role="img" aria-label="Where the payout goes">' + shown.map(function (x) { return '<i class="s-' + x[0] + '" style="flex:' + x[2] + ' 1 0"></i>'; }).join('') + '</div>' : '';
    var leg = '<div class="pc-leg">' + shown.map(function (x) { return '<span><i class="s-' + x[0] + '"></i>' + x[1] + ' <b>' + rs(rr(x[2]), true) + '</b></span>'; }).join('') +
      (sp.gst < 0 ? '<span>GST credit <b>+' + rs(rr(-sp.gst), true) + '</b></span>' : '') + (sp.profit < 0 ? '<span class="neg">Short by <b>' + rs(rr(-sp.profit), true) + '</b></span>' : '') + '</div>';
    var step = Math.max(1000, Math.round(p.pay * 0.05 / 1000) * 1000);
    var rows = [-2, -1, 0, 1, 2].map(function (k) {
      var pay = p.pay + k * step; if (pay <= 0) return '';
      var x = E.priceCheck(Object.assign({}, o, { pay: pay })), v = rr(x.perOrder);
      return '<tr' + (k ? '' : ' class="tot"') + '><td>' + rs(pay, true) + '</td><td class="n' + (v < 0 ? ' neg' : '') + '">' + rs(v, true) + '</td><td class="n">' + pct(x.margin) + '</td></tr>';
    }).join('');
    var how = [[PAYS() + ' you', p.pay]];
    if (st.gstReg) { how.push(['GST on the sale (sale value about ' + rs(r.saleValue, true) + ')', -r.gstOut]); how.push(['GST in ' + PFs() + ' fees, which comes back', r.gstIn]); }
    if (r.taxBack) how.push(['TCS and TDS, which come back', r.taxBack]);
    how.push(['Your goods', -sp.goods], ['Returns and RTO, shared over the orders kept', -sp.returns], ['Packaging, shared over the orders kept', -sp.pack], ['You keep per order', sp.profit, true]);
    return '<section class="sheet pc-out"><span class="tag ' + (tone === 'loss' ? 'bad' : tone === 'thin' ? 'warn' : 'good') + '">' + verdict + '</span>' +
      '<div class="pc-big" style="margin-top:8px"><small>You keep on each order the buyer keeps</small><strong class="' + (po < 0 ? 'neg' : 'pos') + '">' + rs(po, true) + '</strong>' +
      '<span class="small muted">' + (p.pay > 0 ? pct(m) + ' of the payout. ' : '') + 'After RTO and returns: ' + rs(rr(r.perParcel), true) + ' for every parcel you ship.</span></div>' +
      (bar ? '<h3 style="margin-top:14px">Where the ' + rs(p.pay, true) + ' payout goes</h3>' + bar + leg : '') +
      '<div class="way-g" style="margin-top:12px"><div><small>Lowest payout without a loss</small><strong class="' + (be > p.pay ? 'neg' : '') + '">' + rs(be, true) + '</strong><span class="small muted">' + (be > p.pay ? 'Raise your price until ' + P1() + ' pays at least this' : 'Below this you lose money on each order') + '</span></div>' +
      (p.target ? '<div><small>Payout for ' + rs(p.target, true) + ' profit per order</small><strong>' + rs(want, true) + '</strong><span class="small muted">Set your price so the bank settlement is this</span></div>' : '') + '</div>' +
      '<div class="tw" style="margin-top:12px"><table class="t"><thead><tr><th>' + PAYS() + '</th><th class="n">You keep</th><th class="n">Margin</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<details class="more" style="margin-top:10px"><summary>How it is worked out</summary>' + kv(how) +
      '<p class="small muted" style="margin:8px 0 0">Out of every 100 parcels, ' + Math.round(r.kept * 100) + ' are kept by the buyer, ' + Math.round(r.back * 100) + ' come back as returns and ' + Math.round(r.rto * 100) + ' as RTO. ' +
      (st.gstReg ? 'The sale value is the payout × ' + (Math.round(p.q * 100) / 100) + (p.own ? ', as in your files' : '') + ': ' + (ONE() ? PN() : 'A platform') + ' adds its fees and delivery charges on top of what it pays you. ' : '') + 'Ads and monthly expenses are not included.</p></details></section>';
  };

  /* ---------------- Returns: why orders come back, cut by size, product, state, price and time ---------------- */
  var RDIM = [['size', 'Size'], ['skuSize', 'Size in product'], ['sku', 'Product'], ['state', 'State'], ['price', 'Price'], ['cat', 'Category'], ['month', 'Month'], ['days', 'Days to come back']];
  function rRates(g, max) {
    function one(cls, r) { return '<div class="rbl"><i class="' + cls + '" style="width:' + Math.max(r > 0 ? 2 : 0, Math.round(r / max * 75)) + '%"></i><span>' + pct(r) + '</span></div>'; }
    return one('s-rto', g.rtoRate) + one('s-ret', g.retRate) + one('s-exch', g.exchRate);
  }
  function rTable(rows, name, opt) {
    opt = opt || {};
    if (!rows.length) return '<p class="small muted" style="margin:10px 0 0">' + (opt.empty || 'Nothing to show for this period.') + '</p>';
    var max = Math.max(0.05, Math.max.apply(null, rows.map(function (g) { return Math.max(g.rtoRate, g.retRate, g.exchRate); })));
    var avg = opt.avg, body = rows.map(function (g) {
      var hot = avg && g.delivered >= 8 && (g.backRate >= Math.max(avg.backRate * 1.4, avg.backRate + 0.05) || g.rtoRate >= Math.max(avg.rtoRate * 1.4, avg.rtoRate + 0.05));
      return '<tr><td><b>' + esc(opt.label ? opt.label(g) : g.key) + '</b>' + (hot ? ' <span class="tag bad">High</span>' : '') + (opt.sub ? '<div class="small muted">' + opt.sub(g) + '</div>' : '') + '<div class="small muted">' + pl(g.done, 'order') + '</div></td>' +
        '<td class="rb">' + rRates(g, max) + '</td><td class="n">' + (g.loss ? rs(g.loss, true) : '-') + '</td></tr>';
    }).join('');
    return '<div class="tw" style="margin-top:10px"><table class="t rtab rtab3"><thead><tr><th>' + name + '</th><th>RTO · Returns · Exchanges</th><th class="n">Loss</th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  function rInsight(x) {
    switch (x.k) {
      case 'sizeHigh': return '<b>' + esc(x.cat) + '</b><span> in size </span><b>' + esc(x.size) + '</b><span> come back ' + pct(x.rate) + ' of the time (returns and exchanges), against ' + pct(x.avg) + ' for all their sizes. Check the size chart and fit for this size.</span>';
      case 'sizeExch': return '<b>' + esc(x.cat) + '</b><span> in size </span><b>' + esc(x.size) + '</b><span> are exchanged ' + pct(x.rate) + ' of the time: buyers want another size. Your size chart may run small or large.</span>';
      case 'skuSize': return '<b>' + esc(x.sku) + '</b><span> in size </span><b>' + esc(x.size) + '</b><span> comes back ' + pct(x.rate) + ' of ' + x.n + ' delivered orders. Check this exact size of this product.</span>';
      case 'stateRto': return '<b>' + esc(x.state) + '</b><span>: ' + pct(x.rate) + ' of parcels come back as RTO, against ' + pct(x.avg) + ' overall. Most RTO is cash-on-delivery orders refused at the door.</span>';
      case 'price': return '<span>Price matters: </span><b>' + esc(x.hi) + '</b><span> orders are returned ' + pct(x.hiRate) + ' of the time, </span><b>' + esc(x.lo) + '</b><span> orders ' + pct(x.loRate) + '.</span>';
      case 'skuLoss': return '<b>' + esc(x.sku) + '</b><span> lost you the most on returns and RTO: ' + rs(x.loss, true) + ' (' + pct(x.share) + ' of the total). Returns ' + pct(x.retRate) + ', RTO ' + pct(x.rtoRate) + '.</span>';
      case 'save': return '<span>Every 5 fewer returns out of 100 delivered orders saves you about </span><b>' + rs(x.amt, true) + ' a month</b>. <span>One return costs you about ' + rs(x.perRet, true) + ' in ' + esc(PW()) + ' charges and packing.</span>';
      case 'stock': return '<span>' + pl(x.n, 'return') + ' or RTO came back not resellable: ' + rs(x.amt, true) + ' of stock lost. Claim the damaged ones on the Reconcile tab.</span>';
      case 'marks': return '<span>' + x.n + ' returns and RTO parcels use the default condition. Mark the damaged ones on the Reconcile tab, so the stock loss is right and you can claim them.</span>';
    }
    return '';
  }
  /* ---------------- Account health (owner account only for now) ---------------- */
  var DOW = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var HM = {
    rto: ['RTO', 'of parcels shipped', function (m) { return m.of + ' of ' + m.n + ' parcels'; }],
    ret: ['Customer returns', 'of orders delivered', function (m) { return m.of + ' of ' + m.n + ' delivered'; }],
    exch: ['Exchanges', 'of orders delivered', function (m) { return m.of + ' of ' + m.n + ' delivered'; }],
    cancel: ['Cancelled', 'of orders placed', function (m) { return m.of + ' of ' + m.n + ' orders'; }],
    trend: ['Order trend', 'recent weeks against the weeks before', function (m) { return m.of + ' orders against ' + m.n; }],
    top: ['Best product’s share', 'of orders from one product', function (m) { return m.of + ' of ' + m.n + ' orders'; }]
  };
  function hmVal(m) { return m.k === 'trend' ? (m.v > 0 ? '+' : '') + Math.round(m.v * 100) + '%' : pct(m.v); }
  function hmGood(m) { return m.k === 'trend' ? 'Healthy: +' + Math.round(m.good * 100) + '% or more' : 'Healthy: under ' + Math.round(m.good * 100) + '%'; }
  function skuTxt(r) { return '<b>' + esc(r.sku) + '</b>' + (r.pn ? ' <span class="muted">' + esc(r.pn.slice(0, 40)) + '</span>' : ''); }
  function hSug(x) {
    function rows(f) { return '<ul class="hl-rows">' + x.rows.map(function (r) { return '<li>' + f(r) + '</li>'; }).join('') + '</ul>'; }
    var t = '', b = '', act = '';
    switch (x.k) {
      case 'skuSize': t = 'Fix the fit of these sizes'; b = '<span>These sizes come back far more than the rest. Measure a piece against your size chart, write the real measurements in the description and add a model photo with the size worn.</span>' + rows(function (r) { return skuTxt(r) + ' size <b>' + esc(r.size) + '</b>: ' + pct(r.rate) + ' come back (' + r.n + ' delivered)'; }); act = 'ret'; break;
      case 'sizeHigh': t = esc(x.cat) + ' in size ' + esc(x.size) + ' come back too often'; b = '<span>' + pct(x.rate) + ' returned or exchanged, against ' + pct(x.avg) + ' for the other sizes. Check the size chart for this size.</span>'; act = 'ret'; break;
      case 'sizeExch': t = 'Buyers swap ' + esc(x.cat) + ' in size ' + esc(x.size); b = '<span>' + pct(x.rate) + ' are exchanged for another size: your size chart probably runs small or large here. Correct it so buyers pick the right size the first time.</span>'; act = 'ret'; break;
      case 'retSku': t = 'Products with the most returns'; b = '<span>Make the photos match the real colour and fabric, show every side, and check quality before packing. If it still comes back, change or stop the product.</span>' + rows(function (r) { return skuTxt(r) + ': ' + pct(r.rate) + ' returned (' + r.n + ' delivered)'; }); act = 'ret'; break;
      case 'retHow': t = 'Bring returns down from ' + pct(x.rate) + ' to under ' + pct(x.good); b = '<span>Real photos in daylight, exact measurements, honest fabric and colour names, and a quality check before packing.</span>' + (x.save > 0 ? ' <span>That saves about </span><b>' + rs(x.save, true) + ' a month</b><span> in return charges, packing and stock.</span>' : ''); break;
      case 'exchHow': t = 'Exchanges are ' + pct(x.rate) + ', healthy is under ' + pct(x.good); b = '<span>Exchanges mean buyers pick the wrong size. Put a clear size chart image in the catalogue and the measurements in the description.</span>'; act = 'ret'; break;
      case 'rtoState': t = 'States with high RTO'; b = '<span>Most RTO is cash-on-delivery refused at the door. Keep the price and photos honest so buyers do not change their mind, and dispatch the same day: the longer a parcel takes, the more get refused.</span>' + rows(function (r) { return '<b>' + esc(r.state) + '</b>: ' + pct(r.rate) + ' RTO (' + r.n + ' parcels), against ' + pct(x.avg) + ' overall'; }); act = 'ret'; break;
      case 'rtoSku': t = 'Products with high RTO'; b = '<span>Buyers order these and then refuse them. Check that the price is not far above similar products and that the photos are not oversold.</span>' + rows(function (r) { return skuTxt(r) + ': ' + pct(r.rate) + ' RTO (' + r.n + ' parcels)'; }); act = 'ret'; break;
      case 'rtoHow': t = 'Bring RTO down from ' + pct(x.rate) + ' to under ' + pct(x.good); b = '<span>Dispatch within 24 hours, keep stock right so orders are not delayed, and keep photos and descriptions honest.</span>' + (x.save > 0 ? ' <span>That saves about </span><b>' + rs(x.save, true) + ' a month</b><span> in shipping, packing and lost stock.</span>' : ''); break;
      case 'cancel': t = pct(x.rate) + ' of orders are cancelled'; b = '<span>' + pl(x.n, 'order') + ' cancelled. Keep stock in the ' + (ONE() ? esc(PN()) : 'seller') + ' panel right, so you never accept an order you cannot send, and dispatch on time: late dispatch gets orders cancelled and lowers your rating.</span>'; break;
      case 'falling': t = 'Orders are down ' + Math.round(-x.growth * 100) + '% in the last ' + pl(x.weeks, 'week'); b = '<span>Check your prices against similar products' + (MS() ? ' (Meesho Lens shows competitor prices)' : '') + ', refresh the main photo, and make sure the products are in stock.</span>' + (x.rows.length ? rows(function (r) { return skuTxt(r) + ': ' + r.recent + ' orders, from ' + r.prev; }) : ''); act = 'calc'; break;
      case 'stars': t = 'Push your best products'; b = '<span>They sell well and come back less than average. Keep them in stock, add new colours or a combo, and put ads on them first.</span>' + rows(function (r) { return skuTxt(r) + ': ' + r.n + ' orders, ' + pct(r.back) + ' returned or exchanged, ' + pct(r.rto) + ' RTO'; }); break;
      case 'rising': t = 'Products picking up'; b = '<span>Orders are growing: keep more stock so you never run out while they climb.</span>' + rows(function (r) { return skuTxt(r) + ': ' + r.recent + ' orders in the last ' + pl(x.weeks, 'week') + ', from ' + r.prev; }); break;
      case 'top': t = Math.round(x.share * 100) + '% of orders come from one product'; b = '<span>If </span><b>' + esc(x.sku) + '</b><span> drops in search, orders fall with it. List new catalogues in the same style and price, so more products bring orders.</span>'; break;
      case 'band': t = 'Your safest price range: ' + esc(x.band); b = '<span>Orders at this price come back the least: ' + pct(x.ret) + ' returned, ' + pct(x.rto) + ' RTO. New products in this range keep more of what they sell.</span>'; break;
      case 'dow': t = 'Most orders come on ' + DOW[x.day]; b = '<span>' + Math.round(x.share * 100) + '% of orders. Launch new catalogues and start ads the day before.</span>'; break;
      case 'growing': t = 'Orders are up ' + Math.round(x.growth * 100) + '% in the last ' + pl(x.weeks, 'week'); b = '<span>Good. Keep stock ahead of demand and dispatch on time, so the rating stays high and ' + esc(PF()) + (ONE() ? ' keeps' : ' keep') + ' showing your products.</span>'; break;
    }
    if (!t) return '';
    var lab = { ret: 'See returns', calc: 'Price check' };
    return '<li class="hl-s"><b class="hl-t">' + t + '</b><div class="small">' + b + '</div>' + (act ? '<button class="btn sm" data-act="tab" data-tab="' + act + '" style="margin-top:6px">' + lab[act] + '</button>' : '') + '</li>';
  }
  V.health = function () {
    if (!A.owner()) return '';
    if (!A.hasData()) return empty();
    var RV = S.RV;
    if (!RV || !RV.done) return '<div class="stack">' + demoBar() + '<section class="sheet"><h2>Account health</h2><p>No delivered, returned or RTO orders in this period yet.</p></section></div>';
    var D = E.returnsDeep(RV, { catOf: A.catOf }), H = E.accountHealth(S.IX, RV, D, S.per);
    var tone = H.score == null ? '' : H.score >= 80 ? 'good' : H.score >= 60 ? 'warn' : 'bad';
    var h = '<div class="stack">' + demoBar() + '<section class="sheet"><div class="row" style="justify-content:space-between;align-items:center"><h2>Account health</h2><span class="tag">Owner preview</span></div>' +
      '<p class="muted" style="margin:6px 0 0">' + (H.orders ? '<span>' + pl(H.orders, 'order') + ' placed from ' + fd(H.first) + ' to ' + fd(H.last) + '.</span> ' : '') + '<span>Change the period on the P&L tab.</span></p>' +
      '<div class="hl-top">' + (H.score == null
        ? '<p class="small muted">Not enough orders yet for a score: it needs at least 20 delivered or shipped orders.</p>'
        : '<div class="hl-score hl-' + tone + '" role="img" aria-label="Score ' + H.score + ' out of 100"><strong>' + H.score + '</strong><span>of 100</span></div><div><span class="tag ' + tone + '">' + H.grade + '</span><p class="small" style="margin:6px 0 0">' +
          (H.cut.length || H.grow.length ? 'Below: ' + pl(H.grow.length, 'way') + ' to get more orders and ' + pl(H.cut.length, 'way') + ' to cut returns, exchanges and RTO, most useful first.' : 'Nothing needs fixing right now.') + '</p></div>') + '</div>';
    h += '<div class="way-g" style="margin-top:12px">' + H.metrics.map(function (m) {
      var L = HM[m.k];
      return '<div><small>' + L[0] + '</small><strong' + (m.status === 'bad' ? ' class="neg"' : '') + '>' + (m.ok ? hmVal(m) : '-') + '</strong>' +
        '<span class="small muted">' + (m.ok ? L[2](m) : 'Not enough orders yet') + '</span>' + (m.ok ? '<span class="small"><span class="tag ' + m.status + '">' + (m.status === 'good' ? 'Good' : m.status === 'warn' ? 'Watch' : 'Fix') + '</span> <span class="muted">' + hmGood(m) + '</span></span>' : '') + '</div>';
    }).join('') + '</div></section>';

    // the order pattern
    if (H.weeks.length) {
      var wmax = Math.max(1, Math.max.apply(null, H.weeks.map(function (w) { return w.n; })));
      h += '<section class="sheet"><h3>Orders week by week</h3><p class="small muted" style="margin:4px 0 0">' + (Math.round(H.perDay * 10) / 10) + ' orders a day on average' + (H.growth != null ? '; the last ' + pl(H.cmpWeeks, 'week') + ' are ' + (H.growth >= 0 ? 'up ' : 'down ') + Math.abs(Math.round(H.growth * 100)) + '% on the ' + pl(H.cmpWeeks, 'week') + ' before.' : '.') + '</p>' +
        '<div class="tw" style="margin-top:10px"><table class="t rtab"><thead><tr><th>Week</th><th>Orders</th></tr></thead><tbody>' + H.weeks.map(function (w) {
          return '<tr><td>' + fd(w.from) + ' to ' + fd(w.to) + '</td><td class="rb"><div class="rbl"><i class="hl-bar" style="width:' + Math.round(w.n / wmax * 75) + '%"></i><span>' + w.n + (w.cancel ? ' (' + w.cancel + ' cancelled)' : '') + '</span></div></td></tr>';
        }).join('') + '</tbody></table></div></section>';
    }
    if (H.orders >= 14) {
      var dmax = Math.max(1, Math.max.apply(null, H.dow));
      h += '<section class="sheet"><h3>Orders by day of the week</h3><div class="tw" style="margin-top:10px"><table class="t rtab"><tbody>' + H.dow.map(function (n, i) {
        return '<tr><td>' + DOW[i] + (i === H.bestDow ? ' <span class="tag good">Most</span>' : '') + '</td><td class="rb"><div class="rbl"><i class="hl-bar" style="width:' + Math.round(n / dmax * 75) + '%"></i><span>' + n + '</span></div></td></tr>';
      }).join('') + '</tbody></table></div></section>';
    }

    // what to do
    function list(xs) { var li = xs.map(hSug).filter(Boolean); return li.length ? '<ol class="hl-list">' + li.join('') + '</ol>' : ''; }
    var g = list(H.grow), c = list(H.cut);
    h += '<section class="sheet"><h3>Get more orders</h3>' + (g || '<p class="small muted" style="margin:6px 0 0">Nothing stands out yet. More weeks of orders will show which products are rising and falling.</p>') + '</section>';
    h += '<section class="sheet"><h3>Cut returns, exchanges and RTO</h3>' + (c || '<p class="small muted" style="margin:6px 0 0">Returns, exchanges and RTO are all at healthy levels.</p>') + '</section>';
    h += '<section class="sheet"><details class="more"><summary>How the score works</summary><p class="small muted" style="margin:8px 0 0">Each measure scores from 0 to 1 between a healthy level and a bad one, and the score is their weighted average out of 100: RTO 25 (healthy under 10%, bad from 25%), returns 25 (under 8%, bad from 20%), order trend 20 (up 10% or more, bad when down 25%), exchanges 10 (under 3%, bad from 10%), cancelled 10 (under 3%, bad from 10%) and the best product’s share 10 (under 35%, bad from 70%). A measure without enough orders is left out. Rates are the ones the Returns tab shows, so orders too new to have come back are not counted.</p></details></section></div>';
    return h;
  };
  V.ret = function () {
    if (!A.hasData()) return empty();
    if (!A.full()) return '<div class="stack">' + lockHtml('ret') + '</div>';
    var RV = S.RV, st = S.rt || (S.rt = { dim: '', sku: '' });
    if (!RV || !RV.done) return '<div class="stack">' + demoBar() + '<section class="sheet"><h2>Returns</h2><p>No delivered, returned or RTO orders in this period yet.</p></section></div>';
    var D = E.returnsDeep(RV, { catOf: A.catOf, all: st.all }), T = D.tot;
    var dim = st.dim || (D.hasSize ? 'size' : 'sku');
    var spn = E.dataSpan(S.M, S.per);
    var h = '<section class="sheet"><h2>Why orders come back</h2><p class="muted" style="margin:6px 0 0"><span>' + fd(spn.from) + ' to ' + fd(spn.to) + '</span><span>, counted by ' + (S.per.basis === 'order' ? 'order date' : 'payment date') + '.</span> <span>Change the period on the P&L tab.</span></p>' +
      '<div class="way-g" style="margin-top:12px">' +
      '<div><small>RTO</small><strong>' + pct(T.rtoRate) + '</strong><span class="small muted">' + (T.rto + T.lost) + ' of ' + T.done + ' parcels shipped</span></div>' +
      '<div><small>Customer returns</small><strong>' + pct(T.retRate) + '</strong><span class="small muted">' + T.ret + ' of ' + T.delivered + ' delivered</span></div>' +
      '<div><small>Exchanges</small><strong>' + pct(T.exchRate) + '</strong><span class="small muted">' + T.exch + ' of ' + T.delivered + ' delivered</span></div>' +
      '<div><small>Money lost</small><strong class="neg">' + rs(T.loss, true) + '</strong><span class="small muted">' + rs(D.perOrderLoss, true) + ' per parcel shipped</span></div></div>' +
      (D.can ? '<div class="note' + (st.all ? ' warn' : ' info') + '" style="margin-top:12px"><p>' + (st.all
        ? '<span>All orders are counted, including ' + pl(D.newer, 'order') + ' placed after ' + fd(D.cutAt) + ' that may still come back, so the rates show lower than they will be.</span>'
        : '<span>Rates count orders placed up to ' + fd(D.cutAt) + '.</span> <span>' + pl(D.newer, 'newer order') + ' are left out: they may still come back (in your files, ' + D.window + ' days covers 9 in 10 returns). Money lost counts every order.</span>') +
        '</p><button class="btn sm" data-act="rtall">' + (st.all ? 'Count only orders old enough' : 'Count all orders') + '</button></div>' : '');
    var ins = D.insights.map(rInsight).filter(Boolean);
    if (ins.length) h += '<h3 style="margin-top:16px">What stands out</h3><ul class="rv-notes">' + ins.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
    if (!D.hasSize && S.M.plats.indexOf('meesho') >= 0) h += '<div class="note info" style="margin-top:12px"><p>Upload the Meesho orders report (Orders, Download CSV) to see returns by size and by state.</p><button class="btn sm" data-act="tab" data-tab="data">Upload</button></div>';
    h += '</section>';

    // one cut at a time
    var chips = RDIM.filter(function (d) { return (d[0] !== 'size' && d[0] !== 'skuSize' && d[0] !== 'state') || (d[0] === 'state' ? D.hasState : D.hasSize); }).map(function (d) {
      return '<button class="chip" data-act="rtd" data-v="' + d[0] + '" aria-pressed="' + (dim === d[0]) + '">' + d[1] + '</button>';
    }).join('');
    var legend = '<div class="pc-leg"><span><i class="s-rto"></i>RTO, of parcels shipped</span><span><i class="s-ret"></i>Returns, of delivered</span><span><i class="s-exch"></i>Exchanges, of delivered</span></div>';
    var body = '';
    if (dim === 'size') {
      var withSize = D.bySku.filter(function (g) { return RV.items.some(function (it) { return it.sku === g.key && it.size; }); });
      var inSizes = function (blouse) { return function (g) { var ks = Object.keys(g.sizes).sort(E.sizeCmp); return blouse && (ks.length > 1 || (ks[0] && ks[0] !== g.key)) ? '<span>sizes ' + ks.map(function (k) { return k + ' (' + g.sizes[k] + ')'; }).join(', ') + '</span>' : ''; }; };
      var bnote = '<p class="small muted" style="margin:6px 0 0">Blouse sizes are read as: 26 to 30 = L, 32 to 34 = XL, 36 to 40 = XXL.</p>';
      body = '<label class="f" style="margin-top:10px">Product<select class="inp" data-ch="rtsku"><option value="">All products</option>' + withSize.map(function (g) { return '<option value="' + esc(g.key) + '"' + (st.sku === g.key ? ' selected' : '') + '>' + esc(g.key) + (g.pn ? ' · ' + esc(g.pn.slice(0, 40)) : '') + '</option>'; }).join('') + '</select></label>';
      if (st.sku) {
        var DS = E.returnsDeep({ items: RV.items.filter(function (it) { return it.sku === st.sku; }), G: RV.G, lastPd: RV.lastPd }, { catOf: A.catOf, cut: D.cut }), b1 = DS.bySizeCat[0];
        body += (b1 && b1.blouse ? bnote : '') + rTable(DS.bySize, 'Size', { avg: DS.tot, sub: inSizes(b1 && b1.blouse) });
      } else {
        body += D.bySizeCat.map(function (c) { return '<h4 style="margin:14px 0 0">' + esc(c.cat) + '</h4>' + (c.blouse ? bnote : '') + rTable(c.rows, 'Size', { avg: c.tot, sub: inSizes(c.blouse) }); }).join('');
      }
      body += '<p class="small muted" style="margin:8px 0 0">Each kind of product has its own sizes, so they are compared within it. Size problems show up as returns and exchanges; RTO happens before the buyer opens the parcel, so it rarely depends on size.</p>';
    } else if (dim === 'skuSize') {
      body = rTable(D.bySkuSize, 'Product and size', { avg: T, label: function (g) { return g.sku + ' · ' + g.size; }, empty: 'No product and size with 5 or more delivered orders yet.' }) +
        '<p class="small muted" style="margin:8px 0 0">Each size of each product with 5 or more delivered orders, most returned first.</p>';
    } else if (dim === 'sku') {
      body = rTable(D.bySku, 'Product', { avg: T, sub: function (g) { return esc((g.pn || '').slice(0, 48)); } }) + '<p class="small muted" style="margin:8px 0 0">Most money lost first.</p>';
    } else if (dim === 'state') {
      body = rTable(D.byState, 'State', { avg: T }) + '<p class="small muted" style="margin:8px 0 0">Most orders first. A state with high RTO usually means many cash-on-delivery orders refused at the door.</p>';
    } else if (dim === 'price') {
      body = rTable(D.byPrice, 'Price of the order', { avg: T });
    } else if (dim === 'cat') {
      body = rTable(D.byCat, 'Category', { avg: T });
    } else if (dim === 'month') {
      body = rTable(D.byMonth, 'Month ordered', { avg: T, label: function (g) { return E.fmtMonth(g.key); } }) + '<p class="small muted" style="margin:8px 0 0">Orders from the latest weeks can still come back, so the newest month may rise.</p>';
    } else if (dim === 'days') {
      var dmax = Math.max(1, Math.max.apply(null, D.days.map(function (b) { return Math.max(b.ret, b.rto); })));
      body = '<div class="tw" style="margin-top:10px"><table class="t rtab"><thead><tr><th>After the order</th><th>Returns · RTO</th></tr></thead><tbody>' + D.days.map(function (b) {
        return '<tr><td>' + b.key + '</td><td class="rb"><div class="rbl"><i class="s-ret" style="width:' + Math.round(b.ret / dmax * 75) + '%"></i><span>' + b.ret + '</span></div><div class="rbl"><i class="s-rto" style="width:' + Math.round(b.rto / dmax * 75) + '%"></i><span>' + b.rto + '</span></div></td></tr>';
      }).join('') + '</tbody></table></div>' +
        '<p class="small muted" style="margin:8px 0 0">' + (D.avgDays.ret ? '<span>Returns reach your payment report about ' + Math.round(D.avgDays.ret) + ' days after the order.</span> ' : '') + (D.avgDays.rto ? '<span>RTO reaches it about ' + Math.round(D.avgDays.rto) + ' days after the order.</span> ' : '') + '<span>Counted from the order date to the return entry in ' + (MS() ? 'Meesho’s payment report' : 'the payment report') + '.</span></p>';
    }
    h += '<section class="sheet"><h3>Look at it by</h3><div class="chips" role="group" aria-label="Look at returns by" style="margin-top:8px">' + chips + '</div>' + (dim === 'days' ? '<div class="pc-leg"><span><i class="s-ret"></i>Returns</span><span><i class="s-rto"></i>RTO</span></div>' : legend) + body + '</section>';

    // where the money goes on returns and RTO
    var G = RV.G, parts = [['Return shipping', G.rto.retFee + G.ret.retFee + G.exch.retFee + G.lost.retFee], ['Forward shipping not refunded', G.rto.fwdShip + G.ret.fwdShip + G.lost.fwdShip], ['Commission and fees kept', G.rto.fees + G.ret.fees + G.exch.fees + G.lost.fees],
      ['Packing', G.rto.pack + G.ret.pack + G.lost.pack], ['Stock not resellable', G.rto.stock + G.ret.stock + G.lost.stock], ['Paid back by ' + PF(), -(G.rto.back + G.ret.back + G.exch.back + G.lost.back)]].filter(function (x) { return Math.round(x[1]); });
    h += '<section class="sheet"><h3>Where the money goes</h3><p class="small muted" style="margin:4px 0 0">Everything you lose when an order comes back, with GST, as ' + esc(PF()) + (ONE() ? ' cuts' : ' cut') + ' it.</p>' +
      kv(parts.map(function (x) { return [x[0], -x[1]]; }).concat([['Total lost on returns and RTO', -RV.loss, true]])) + '</section>';

    // what helps
    var has = {}; D.insights.forEach(function (x) { has[x.k] = 1; });
    var tips = [];
    if (has.sizeHigh || has.sizeExch || has.skuSize || T.exchRate >= 0.04) tips.push('Show a size chart with body measurements in inches and centimetres, and say how it fits, for example: size up if you are between sizes.');
    tips.push('Use real photos of the product in daylight. Returns go up when the colour or fabric looks different from the photos.');
    tips.push('Put the fabric, length and what is in the pack (for example, combo of 2) in the first line of the description.');
    if (T.rtoRate >= 0.1) tips.push('RTO happens before the buyer sees the product: most are refused cash-on-delivery orders. Dispatch the same day; the longer a parcel takes, the more buyers refuse it.');
    tips.push('Pack firmly and record a packing video, so damage claims and disputes are paid.');
    h += '<section class="sheet"><h3>How to bring returns down</h3><ul class="rv-notes">' + tips.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></section>';
    return '<div class="stack">' + demoBar() + h + '</div>';
  };

  /* ---------------- Reconcile ---------------- */
  var BL = { all: 'All orders', issues: 'Needs attention', settled: 'Paid', awaiting: 'Awaiting payment', overdue: 'Payment overdue', transit: 'In transit', returned: 'Customer returns', rto: 'RTO and lost', cancelled: 'Cancelled', adjust: 'Adjustment only', older: 'Before these files', other: 'Other' };
  function bucketHelp(b) {
    var d = A.cfg().overdueDays;
    return {
      all: MS() ? 'Every sub order in your files. The amount is what Meesho paid for it, all payment rows added up.' : 'Every order in your files. The amount is what ' + PF() + ' paid for it, all payment rows added up.',
      issues: 'Recoveries, rows that do not add up, negative payouts, paid-but-cancelled orders and overdue payments.',
      settled: 'Orders with a sale settlement from ' + PF() + '.',
      awaiting: 'Delivered orders with no payment yet, still inside the normal payment window.',
      overdue: 'Delivered orders placed more than ' + d + ' days before your latest payment date, still without a payment. Raise a ticket with ' + PF() + ' if it is not in the next payout.',
      transit: 'Shipped orders not delivered yet.',
      returned: 'Customer returns. They count as back in stock; mark any that came back damaged, used or wrong as Not resellable.',
      rto: 'Parcels that came back undelivered, and lost parcels. Mark whether each item went back into stock.',
      cancelled: 'Cancelled orders.',
      adjust: 'Payment rows without a sale in these files, such as fee adjustments for orders paid earlier.',
      older: 'Orders placed well before your first payment date. Upload older payment files to settle them.',
      other: 'Orders with a status the tool could not place.'
    }[b] || '';
  }
  var FLAG = { recoveryBack: ['Recovery paid back', 'good'], recovery: ['Recovery charged', 'bad'], unexplained: ['Does not add up', 'bad'], paidCancelled: ['Paid but cancelled', 'bad'], negative: ['Negative payout', 'bad'], claim: ['Claim received', 'good'], revPending: ['Sale not reversed yet', ''], overdue: ['Payment overdue', 'bad'] };

  function ordRow(r) {
    var tags = r.flags.map(function (f) { var t = FLAG[f]; return t ? '<span class="tag' + (t[1] ? ' ' + t[1] : '') + '">' + t[0] + '</span>' : ''; }).join('');
    var cond = '';
    if (r.cond) {
      cond = '<select class="cond' + (r.condDef ? ' def' : '') + '" data-ch="cond" data-id="' + esc(r.id) + '" aria-label="Item condition for ' + esc(r.oid || r.id) + '">' +
        '<option value="ok"' + (r.cond === 'ok' ? ' selected' : '') + '>Back in stock</option><option value="loss"' + (r.cond === 'loss' ? ' selected' : '') + '>Not resellable</option></select>' +
        (r.condDef ? '<span class="small muted cond-hint">default, not checked</span>' : '');
    }
    var right = r.hasPay
      ? '<b class="amt' + (r.f < 0 ? ' neg' : '') + '">' + rs(r.f) + '</b><span class="meta">' + (r.legs > 1 ? r.legs + ' payment rows' : 'paid ' + fd(r.pd)) + '</span>'
      : (r.est ? '<b class="amt muted">' + rs(r.est) + '</b><span class="meta">order value</span>' : '<span class="meta">no payment</span>');
    var stl = r.st || !r.pl ? E.ST_LABEL[r.st] || 'No status' : ''; // ST_LABEL[''] is "No status"
    var meta = esc(stl) + (r.od ? (stl ? ', ordered ' : 'Ordered ') + fd(r.od) : '') + (r.hasPay && r.legs > 1 ? (stl || r.od ? ', last paid ' : 'Last paid ') + fd(r.pd) : '');
    var many = S.M.plats && S.M.plats.length > 1;
    return '<div class="ord"><div><div class="id">' + esc(r.oid || r.id) + (many ? '<span class="ptag">' + esc(r.pl ? E.platName(r.pl, S.M.pnames) : 'Meesho') + '</span>' : '') + '</div><div class="pn">' + esc([r.sku, r.pn].filter(Boolean).join(', ')) + '</div></div>' +
      '<div class="right">' + right + '</div><div class="meta" style="grid-column:1/-1" title="' + esc(r.stRaw) + '">' + meta + '</div>' +
      (tags || cond ? '<div class="full">' + tags + cond + '</div>' : '') + '</div>';
  }
  V.rcList = function () {
    var q = S.rc.q.trim().toUpperCase(), b = S.rc.b;
    var rows = S.REC.rows.filter(function (r) {
      if (b !== 'all' && (b === 'issues' ? !r.issue : r.b !== b)) return false;
      return !q || r.id.toUpperCase().indexOf(q) >= 0 || (r.oid || '').toUpperCase().indexOf(q) >= 0 || (r.sku || '').toUpperCase().indexOf(q) >= 0;
    });
    if (!rows.length) return '<div class="sheet small muted">No orders match.</div>';
    var sum = 0; rows.forEach(function (r) { sum += r.hasPay ? r.f : r.est; });
    var shown = rows.slice(0, S.rc.n);
    var h = '<p class="small muted" style="margin:0 0 8px">' + pl(rows.length, 'order') + ', ' + rs(sum) + (b === 'awaiting' || b === 'overdue' ? ' in order value' : '') + '</p>' +
      '<div class="olist">' + shown.map(ordRow).join('') + '</div>';
    if (rows.length > shown.length) h += '<div class="row" style="margin-top:10px"><button class="btn" data-act="rcMore">Show ' + Math.min(60, rows.length - shown.length) + ' more of ' + (rows.length - shown.length) + '</button></div>';
    return h;
  };
  V.rc = function () {
    if (!A.hasData()) return empty();
    if (!A.full()) return '<div class="stack">' + lockHtml('rc') + '</div>';
    var C = S.REC.counts, total = S.REC.rows.length;
    if (S.rc.b !== 'all' && !(C[S.rc.b] && C[S.rc.b].n)) S.rc.b = 'all';
    var keys = ['all', 'issues'].concat(E.BUCKETS);
    var chips = keys.filter(function (k) { return k === 'all' || C[k].n; }).map(function (k) {
      return '<button class="chip' + (k === 'issues' || k === 'overdue' ? ' alert' : '') + '" data-act="rcb" data-b="' + k + '" aria-pressed="' + (S.rc.b === k) + '">' + BL[k] + '<span>' + (k === 'all' ? total : C[k].n) + '</span></button>';
    }).join('');
    var h = demoBar() + claimsHtml() + recovHtml() + '<section class="stack" style="margin-top:14px"><div class="chips" role="group" aria-label="Filter orders">' + chips + '</div>' +
      '<p class="small muted" style="margin:0">' + esc(bucketHelp(S.rc.b)) + '</p>' +
      '<input class="inp" type="search" data-in="rcq" placeholder="' + (MS() ? 'Search sub order number or SKU' : 'Search order number or SKU') + '" value="' + esc(S.rc.q) + '" aria-label="Search orders">' +
      '<div id="rc-list">' + V.rcList() + '</div></section>';
    var PO = S.PO;
    if (PO.length) {
      h += '<details class="sheet more" style="margin-top:14px"><summary>Payouts by date (' + PO.length + ')</summary><div class="tw"><table class="t"><thead><tr><th>Payment date</th><th class="n">Orders</th><th class="n">Settlements</th><th class="n">Ads</th><th class="n">Other</th><th class="n">Net received</th></tr></thead><tbody>' +
        PO.map(function (p) {
          return '<tr><td>' + (p.d ? fd(p.d) : 'No date') + (p.tx.length ? '<div class="small muted">' + esc(p.tx.slice(0, 2).join(', ')) + (p.tx.length > 2 ? ' and ' + (p.tx.length - 2) + ' more' : '') + '</div>' : '') + '</td>' +
            '<td class="n">' + p.n + '</td><td class="n">' + mny(p.f) + '</td><td class="n">' + mny(p.ads) + '</td><td class="n">' + mny(p.ref + p.adj) + '</td><td class="n"><b>' + mny(p.net) + '</b></td></tr>';
        }).join('') + '</tbody></table></div><p class="small muted" style="margin:8px 0 0">' + (MS() ? 'Match each net amount with the Meesho credit in your bank statement.' : 'Match each net amount with the credit from ' + esc(PF()) + ' in your bank statement.') + ' The transaction ID helps you find it.</p></details>';
    }
    return h;
  };

  /* ---------------- Upload ---------------- */
  function step(done, title, body) { return '<li' + (done ? ' class="done"' : '') + '><span class="st">' + title + (done ? '<span class="sr"> (done)</span>' : '') + '</span><p>' + body + '</p></li>'; }
  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function fileRow(f) {
    var what = { pay: 'settlement rows', ads: 'ads deductions', ref: 'referral payments', adj: 'compensation and recovery entries', ord: 'orders',
      fkx: ['payment outside orders', 'payments outside orders'], amzv2: ['settlement line', 'settlement lines'], amzr: ['transaction', 'transactions'], shop: ['order line', 'order lines'], shoppay: ['payment fee', 'payment fees'] };
    var sh = f.sheets.map(function (s) {
      if ((s.type === 'skip' || !s.n) && s.cats) return '<li>' + esc(s.name) + ': categories for ' + s.cats + ' SKU' + (s.cats === 1 ? '' : 's') + '</li>';
      if (s.type === 'skip' || !s.n) return '<li class="muted">' + esc(s.name) + ': not used</li>';
      var wt = what[s.type] || 'rows', t = '<span class="tick" aria-hidden="true">\u2713</span> ' + esc(s.name) + ': ' + s.n + ' ' + (typeof wt === 'string' ? wt : wt[s.n === 1 ? 0 : 1]);
      if (s.type === 'pay') t += ', paid ' + fd(s.from) + ' to ' + fd(s.to) + '. ' + s.matched + ' of ' + s.n + (s.plat ? ' rows add up exactly to the amount paid' : ' rows add up exactly to Final Settlement');
      else if (s.from && s.legs) t += ', paid ' + fd(s.from) + ' to ' + fd(s.to);
      if (s.rows && s.type !== 'pay') t += '. ' + s.matched + ' of ' + s.rows + ' rows add up exactly to the total';
      if (s.type === 'ord' && s.from) t += ', ordered ' + fd(s.from) + ' to ' + fd(s.to);
      var more = [];
      if (s.reserve) more.push('Reserve held back or released (' + rs(s.reserve) + ') is left out: it is neither income nor cost.');
      if (s.deferred) more.push(pl(s.deferred, 'transaction') + ' not released by Amazon yet ' + (s.deferred === 1 ? 'is' : 'are') + ' left out.');
      if (s.transfers) more.push(pl(s.transfers, 'transfer') + ' to your bank ' + (s.transfers === 1 ? 'is' : 'are') + ' left out: ' + (s.transfers === 1 ? 'it is' : 'they are') + ' not income.');
      if (s.unpaid) more.push(pl(s.unpaid, 'unpaid order') + ' ' + (s.unpaid === 1 ? 'waits' : 'wait') + ' in Reconcile until paid.');
      if (s.cancelled) more.push(pl(s.cancelled, 'cancelled order') + ' ' + (s.cancelled === 1 ? 'is' : 'are') + ' not counted as sales.');
      return '<li>' + t + (more.length ? '<div class="small muted">' + more.join(' ') + '</div>' : '') + '</li>';
    }).join('');
    var plats = f.pls ? f.pls.map(function (k) { return E.platName(k, f.pnames); }) : (f.pay.length || f.ord.length || f.ads.length) ? ['Meesho'] : [];
    // a seller on Meesho alone needs no tag on each file
    if ((S.M.plats || []).length < 2 && plats.join() === 'Meesho') plats = [];
    var dup = S.M.dup[f.id] ? '<p class="small muted" style="margin:4px 0 0">' + pl(S.M.dup[f.id], 'row') + ' already in another file, counted once.</p>' : '';
    var when = ''; try { when = new Date(f.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { when = ''; }
    return '<div class="file"><div class="file-h"><div class="grow"><b>' + esc(f.name) + '</b>' + plats.map(function (x) { return '<span class="ptag">' + esc(x) + '</span>'; }).join('') + '<div class="small muted">' + (f.size ? kb(f.size) + ', ' : '') + 'added ' + esc(when) + '</div></div>' +
      (S.demo ? '' : '<button class="btn sm danger" data-act="rmFile" data-id="' + esc(f.id) + '" aria-label="Remove ' + esc(f.name) + '">Remove</button>') + '</div>' +
      '<ul class="sheets">' + sh + '</ul>' + dup + '</div>';
  }
  // where each platform's payment report is, in its seller panel
  function platHow(have) {
    var P = [
      ['meesho', 'Meesho', '<span data-i18n="up.pay">In the Meesho Supplier Panel, open <strong>Payments</strong> and download the payment report for the dates you want. It is an Excel file with sheets such as Order Payments and Ads Cost. Add every payment file you have; rows that repeat across files are counted once.</span>'],
      ['amazon', 'Amazon', '<span data-i18n="up.amz">In Seller Central, open <strong>Payments</strong>, then <strong>All statements</strong>, and choose <strong>Download Flat File V2</strong> for each settlement (a .txt file). The Date Range Report (Reports, Payments) and the Transaction view CSV work too. Fees, refunds, TCS, TDS and ads are all read.</span>'],
      ['flipkart', 'Flipkart', '<span data-i18n="up.fk">In Flipkart Seller Hub, open <strong>Payments</strong>, then <strong>Reports</strong>, and download <strong>Settled transactions</strong> for your dates (an Excel file). Every sheet is read: Orders, Ads, Storage, MP Fee Rebate, TDS and TCS recovery.</span>'],
      ['shopify', 'Shopify', '<span data-i18n="up.shop">In Shopify, open <strong>Orders</strong>, choose <strong>Export</strong>, <strong>All orders</strong>, as a CSV file. With Shopify Payments, also export the payout transactions (Finances, Payouts) for the exact fees; otherwise set your gateway fee and courier cost in Settings.</span>'],
      ['other', 'Any other platform', '<span data-i18n="up.other">Myntra, Ajio, JioMart, your own website: upload the settlement or payment report (Excel or CSV). PakkaBill asks once which columns hold the order number, the payment date and the amount paid, and remembers them.</span>']
    ];
    var any = Object.keys(have).length;
    return '<div class="plat-how">' + P.map(function (x) {
      var open = any ? have[x[0]] : x[0] === 'meesho';
      return '<details' + (open ? ' open' : '') + '><summary>' + x[1] + (have[x[0]] ? ' <span class="tick" aria-hidden="true">\u2713</span>' : '') + '</summary><p>' + x[2] + '</p></details>';
    }).join('') + '</div>';
  }
  V.data = function () {
    var w = A.W(), files = w.files, skus = A.skuList();
    // what the files hold, whichever platform the P&L is showing
    var MA = S.plat ? E.merge(files, { cfg: A.cfg() }) : S.M, H = S.plat ? E.health(MA) : S.H, have = {};
    (MA ? MA.plats : []).forEach(function (k) { have[E.PLATS[k] ? k : 'other'] = 1; });
    var sold = skus.filter(function (x) { return x.units > 0; });
    var costDone = sold.length > 0 && sold.every(function (x) { return E.hasCost(w.costs[x.sku]); });
    var h = (A.hasData() ? '' : hero(true)) + demoBar() + '<section class="sheet"><div class="sheet-h"><h2>Add your sales reports</h2></div><ol class="steps">' +
      step(H.legs > 0, 'Payment report', '<span>Meesho, Amazon, Flipkart, Shopify or any other platform: add the payment reports of each one you sell on. Rows that repeat across files are counted once.</span>' + platHow(have)) +
      step(H.ordRows > 0, 'Orders report (optional)', '<b>Meesho:</b> <span data-i18n="up.ord">From <strong>Orders</strong>, download the orders CSV. It adds orders that are not paid yet, so pending and overdue payments show up.</span>') +
      step(costDone, 'Product costs', 'Enter what one unit of each SKU costs you. <button class="btn link" data-act="tab" data-tab="costs">Open Costs</button>') +
      step(w.expenses.length > 0, 'Other expenses', 'Rent, packing help, internet, photoshoots. <button class="btn link" data-act="tab" data-tab="exp">Open Expenses</button>') +
      '</ol><label class="drop" id="drop"><input type="file" id="fin" class="sr" multiple accept=".xlsx,.xlsm,.xls,.csv,.txt,.tsv,.zip,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/plain,text/tab-separated-values"><b>Drop your report files here</b><span class="muted small">or tap to choose. Excel (.xlsx, .xls), CSV, text (.txt) or ZIP, many at once. ZIP files are opened for you.</span></label>' +
      '<p class="small muted" style="margin:10px 0 0">Files are read on this device and kept here for next time. Costs, expenses, return marks and settings are saved ' + (S.local ? 'in this browser.' : 'privately to your account.') + '</p>' +
      (S.real.files.length || S.demo ? '' : '<div class="row" style="margin-top:12px"><button class="btn" data-act="demo">Try with sample data</button></div>') + '</section>';
    if (files.length) {
      h += '<section class="sheet"><div class="sheet-h"><h2>' + (S.demo ? 'Sample files' : 'Uploaded files') + '</h2>' + (S.demo ? '' : '<button class="btn sm danger" data-act="clearFiles">Remove all</button>') + '</div>' + files.map(fileRow).join('') + '</section>';
      var mt = 0, nt = 0;
      files.forEach(function (f) { f.sheets.forEach(function (s) { if (s.type === 'pay') { mt += s.matched || 0; nt += s.n || 0; } }); });
      var pairs = [];
      var onlyMeesho = !MA || !MA.plats.some(function (k) { return k !== 'meesho'; });
      if (MA && !onlyMeesho) pairs.push(['Platforms', MA.plats.map(function (k) { return E.platName(k, MA.pnames); }).join(', ')]);
      if (H.legs) pairs.push(['Payment dates', fd(H.pd0) + ' to ' + fd(H.pd1)], ['Settlement rows', H.legs + ' for ' + pl(H.orders, 'order')], [onlyMeesho ? 'Rows that add up to Final Settlement' : 'Rows that add up to the amount paid', mt + ' of ' + nt]);
      else pairs.push(['Payment report', 'not added yet']);
      pairs.push(['Orders report', H.ordRows ? H.ordRows + ' orders, ' + fd(H.od0) + ' to ' + fd(H.od1) : 'not added']);
      pairs.push(['Ads deductions', String(H.ads)]);
      if (H.ref || H.adj) pairs.push([onlyMeesho ? 'Referral and compensation entries' : 'Entries outside orders', String(H.ref + H.adj)]);
      if (H.dups) pairs.push(['Repeated rows skipped', String(H.dups)]);
      h += '<section class="sheet"><h2 style="margin-bottom:10px">What your files cover</h2>' + kv(pairs) +
        '<div class="row" style="margin-top:14px"><button class="btn pri" data-act="tab" data-tab="pl">See profit and loss</button><button class="btn" data-act="tab" data-tab="costs">Enter product costs</button></div></section>';
    }
    return '<div class="stack">' + h + '</div>';
  };

  /* ---------------- Costs ---------------- */
  function costSummaryText() {
    var w = A.W(), l = A.skuList(), have = l.filter(function (x) { return E.hasCost(w.costs[x.sku]); }).length;
    return have + ' of ' + l.length + ' have a cost';
  }
  V.costSummary = function () { var el = document.getElementById('c-sum'); if (el) el.textContent = A.tr(costSummaryText()); };
  V.costInfo = function (x) {
    var c = A.W().costs[x.sku] || {}, bits = [x.units + ' sold'];
    if (x.price) bits.push('buyer pays ' + rs(x.price, true));
    if (c.c != null && x.pcs > 1) bits.push(rs(c.c * x.pcs) + ' cost per order');
    if (c.c != null && x.price) bits.push(Math.round(c.c * (x.pcs || 1) * 100 / x.price) + '% of price');
    var br = E.buyRate(c, A.W().settings);
    if (c.c != null && br) bits.push(rs(Math.round(c.c * 100 / (100 + br)), true) + ' per piece after ' + br + '% GST credit');
    return '<span class="sku">' + esc(x.sku) + '</span>' + (x.pcs > 1 ? ' <span class="tag">pack of ' + x.pcs + '</span>' : '') +
      '<div class="sub">' + bits.map(function (b) { return '<span>' + b + '</span>'; }).join(', ') + (x.pn ? '. <span data-noi18n>' + esc(x.pn) + '</span>' : '') + '</div>';
  };
  /* The sizes of one SKU: a purchase price per size. The selling price is never typed: it is what Meesho's
     reports show the buyer paid for that size. */
  function histText(rec) {
    var h = (rec && rec.h) || [];
    if (h.length < 2) return '';
    return h.slice().reverse().map(function (x, i, a) {
      var p = x.c == null ? 'no price' : rs(x.c, true);
      return x.d ? p + ' from ' + E.fmtDate(x.d) : p + ' before ' + E.fmtDate(a[i - 1] ? a[i - 1].d : '');
    }).join(', ');
  }
  /* Profit by size, under Profit by SKU: quantity, what buyers paid (from the Meesho files), what the goods cost
     on each order's date, the margin between them, and the real profit after charges and returns. */
  function variantHtml(R) {
    /* Only SKUs sold in more than one size, or with sizes the seller listed: for a one-size SKU this table
       would only repeat Profit by SKU. */
    var by = {}, w = A.W().costs, shown = [];
    (R.variants || []).forEach(function (v) { (by[v.sku] = by[v.sku] || []).push(v); });
    R.skus.forEach(function (x) {
      var vs = by[x.sku] || [], sized = vs.filter(function (v) { return v.size; });
      if (sized.length > 1 || (sized.length && E.hasVariants(w[x.sku]))) shown.push({ x: x, vs: vs });
    });
    if (!shown.length) return '';
    var body = '', notSized = 0, R0 = function (v) { return rs(v, true); };
    shown.forEach(function (g) {
      var x = g.x, q = 0, ct = 0;
      g.vs.forEach(function (v) { q += v.qty; ct += v.contrib; });
      body += '<tr class="vsku"><td title="' + esc(x.pn || '') + '" style="white-space:nowrap"><b>' + esc(x.sku) + '</b></td><td class="n"><b>' + q + '</b></td><td colspan="5"></td><td class="n' + (ct < 0 ? ' neg' : '') + '"><b>' + R0(ct) + '</b></td></tr>';
      g.vs.forEach(function (v) {
        if (!v.size) notSized += v.sold;
        var miss = v.nc ? ' <span class="tag warn" title="Some pieces have no purchase price yet">no price</span>' : '', mp = v.price ? Math.round(v.margin * 100 / v.price) : 0;
        body += '<tr><td class="vsz">' + (v.size ? esc(v.size) : '<span class="muted">Size not in the files</span>') + miss + '</td><td class="n">' + v.qty + '</td><td class="n">' + (v.qty ? R0(v.price) : '') + '</td><td class="n">' + (v.qty ? R0(v.buy) : '') + '</td>' +
          '<td class="n' + (v.margin < 0 ? ' neg' : '') + '">' + (v.qty ? R0(v.margin) + ' <span class="small muted">' + mp + '%</span>' : '') + '</td><td class="n' + (v.marginTotal < 0 ? ' neg' : '') + '">' + (v.qty ? R0(v.marginTotal) : '') + '</td>' +
          '<td class="n">' + (v.retU + v.rto) + '</td><td class="n' + (v.contrib < 0 ? ' neg' : '') + '"><b>' + R0(v.contrib) + '</b></td></tr>';
      });
    });
    return '<details class="sheet more" id="var-more" open><summary>Profit by size (variant)</summary><div class="tw"><table class="t"><thead><tr><th>Size</th><th class="n">Sold</th><th class="n">Selling price</th><th class="n">Purchase price</th><th class="n">Margin each</th><th class="n">Margin total</th><th class="n">Returns and RTO</th><th class="n">Profit</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="small muted" style="margin:8px 0 0">Selling price is the average the buyer paid for one unit of that size, read from your Meesho files; you never type it. Purchase price is what you entered for the size, at the price that applied on each order\u2019s date. Margin = selling price \u2212 purchase price. Profit is after ' + esc(PW()) + ' charges, returns and packaging, the same rule as Profit by SKU, so the sizes of a SKU add up to its profit.' +
      (notSized ? ' ' + notSized + ' order' + (notSized > 1 ? 's' : '') + ' had no size in your files (upload the Orders report to match them) and use the SKU\u2019s own price.' : '') + '</p></details>';
  }
  /* What one order of a size earns before Meesho's charges: the price the buyer paid (from the files) less
     your purchase price for the pieces in it. Shown as soon as a price is typed. */
  A.sizeLine = function (x, c, z) {
    var r = (c.v || {})[z] || {}, sg = (x.sizes || {})[z];
    if (!sg || !sg.qty) return '<span class="muted">No sales yet</span>';
    var price = Math.round(sg.sum / sg.qty), base = '<b>' + sg.qty + '</b> sold at <b>' + rs(price, true) + '</b> <span class="muted">(from Meesho)</span>';
    if (r.c == null) return base + ' <span class="vnudge">Enter your purchase price to see the margin</span>';
    var cost = r.c * (x.pcs || 1), br = E.buyRate(c, A.W().settings);
    if (br) cost = Math.round(cost * 100 / (100 + br));
    var m = price - cost, pc = price ? Math.round(m * 100 / price) : 0;
    return base + ' <span class="vmar ' + (m < 0 ? 'neg' : 'pos') + '">margin ' + rs(m, true) + ' (' + pc + '%)</span>';
  };
  V.sizeBox = function (x, c) {
    var sk = esc(x.sku), open = !!S.cf.open[x.sku], keys = Object.keys(c.v || {}), seen = Object.keys(x.sizes || {}), fresh = seen.filter(function (z) { return !(c.v && c.v[z]); });
    var head = '<button class="btn sm" type="button" data-act="vtoggle" data-sku="' + sk + '" aria-expanded="' + open + '">' + (keys.length ? 'Sizes (' + keys.length + ')' : 'Add sizes') + (open ? ' \u25b4' : ' \u25be') + '</button>';
    if (!open) return '<div class="vbox">' + head + (keys.length ? '<span class="small muted"> ' + keys.filter(function (z) { return c.v[z].c != null; }).length + ' of ' + keys.length + ' have a price</span>' : '') + '</div>';
    var rows = keys.sort(E.sizeCmp).map(function (z) {
      var r = c.v[z], sz = esc(z), ht = histText(r);
      return '<div class="vrow"><b class="vn">' + sz + '</b><label class="vp">Purchase price (\u20b9)<input class="inp money" data-ch="vcost" data-sku="' + sk + '" data-size="' + sz + '" inputmode="decimal" value="' + A.rupeeInput(r.c) + '" placeholder="' + (c.c != null ? A.rupeeInput(c.c) + ' (SKU price)' : 'Cost') + '"></label>' +
        '<span class="small vsell">' + A.sizeLine(x, c, z) + '</span>' +
        '<button class="btn sm vd" type="button" data-act="vdel" data-sku="' + sk + '" data-size="' + sz + '" aria-label="Remove size ' + sz + '">\u00d7</button>' +
        (ht ? '<span class="small muted vhist">' + esc(ht) + '</span>' : '') + '</div>';
    }).join('');
    return '<div class="vbox open">' + head + '<div class="vlist">' + rows +
      '<div class="vadd"><input class="inp" data-vnew data-sku="' + sk + '" placeholder="New size: S, M, XL, 32" aria-label="New size" maxlength="20"><button class="btn sm pri" type="button" data-act="vadd" data-sku="' + sk + '">Add size</button>' +
      (keys.some(function (z) { return c.v[z].c != null; }) && keys.some(function (z) { return c.v[z].c == null; }) ? '<button class="btn sm" type="button" data-act="vcopy" data-sku="' + sk + '">Same price for empty sizes</button>' : '') +
      (fresh.length ? '<button class="btn sm" type="button" data-act="vauto" data-sku="' + sk + '">Add from my orders: ' + esc(fresh.sort(E.sizeCmp).slice(0, 8).join(', ')) + (fresh.length > 8 ? '\u2026' : '') + '</button>' : '') + '</div>' +
      '<p class="small muted" style="margin:6px 0 0">Type only what each size costs you. Selling prices come from your Meesho files. A new price counts from ' + esc(E.fmtDate(A.priceFrom())) + ' on; earlier orders keep the old price.</p></div></div>';
  };
  V.costRows = function () {
    var w = A.W(), st = w.settings, q = S.cf.q.trim().toUpperCase();
    var list = A.skuList().filter(function (x) {
      if (S.cf.miss && E.hasCost(w.costs[x.sku])) return false;
      if (S.cf.cat && x.cat !== S.cf.cat) return false;
      return !q || x.sku.toUpperCase().indexOf(q) >= 0 || x.pn.toUpperCase().indexOf(q) >= 0;
    });
    if (!list.length) return '<p class="small muted" style="padding:10px 0">' + (A.hasData() ? 'No SKUs match.' : 'Upload a payment report to list your SKUs here.') + '</p>';
    return list.slice(0, 400).map(function (x) {
      var c = w.costs[x.sku] || {}, miss = !E.hasCost(c), sk = esc(x.sku), hv = E.hasVariants(c);
      return '<div class="crow' + (miss ? ' miss' : '') + '"><div class="info">' + V.costInfo(x) + '</div>' +
        '<label>' + (hv ? 'Other sizes' : 'Per piece') + ' (\u20b9)<input class="inp money" data-ch="cost" data-sku="' + sk + '" inputmode="decimal" value="' + A.rupeeInput(c.c) + '" placeholder="' + (hv ? 'Optional' : 'Cost') + '"></label>' +
        '<label>Pieces<input class="inp money" data-ch="cpcs" data-sku="' + sk + '" inputmode="numeric" value="' + (c.n != null ? c.n : '') + '" placeholder="' + x.auto + '"></label>' +
        '<label>Packaging (\u20b9)<input class="inp money" data-ch="cpack" data-sku="' + sk + '" inputmode="decimal" value="' + A.rupeeInput(c.p) + '" placeholder="' + A.rupeeInput(st.pack || 0) + '"></label>' +
        '<label class="cbuy">GST bill<select class="inp" data-ch="cbuy" data-sku="' + sk + '">' + buyOptions(c.b, st) + '</select></label>' +
        '<label class="ccat">Category<select class="inp" data-ch="ccat" data-sku="' + sk + '">' + catOptions(x.cat, x.autoCat) + '</select></label>' + V.sizeBox(x, c) + '</div>';
    }).join('') + (list.length > 400 ? '<p class="small muted">Showing 400 of ' + list.length + '. Search to find the rest.</p>' : '');
  };
  var BUY = [[0, 'No GST bill'], [5, '5% GST bill'], [12, '12% GST bill'], [18, '18% GST bill'], [28, '28% GST bill']];
  // for one SKU: '' follows the default in Costs
  function buyOptions(cur, st) {
    var d = +st.buyGst || 0, dl = (BUY.filter(function (o) { return o[0] === d; })[0] || BUY[0])[1];
    return '<option value=""' + (cur == null ? ' selected' : '') + '>Same as default (' + dl + ')</option>' +
      BUY.map(function (o) { return '<option value="' + o[0] + '"' + (cur != null && +cur === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
  }
  A.BUY = BUY;
  function catOptions(cur, auto) {
    return A.catList().map(function (n) { return '<option value="' + esc(n) + '"' + (n === cur ? ' selected' : '') + '>' + esc(n) + (n === auto ? ' (auto)' : '') + '</option>'; }).join('');
  }
  function catCounts() {
    var m = {}; A.skuList().forEach(function (x) { m[x.cat] = (m[x.cat] || 0) + 1; });
    return A.catList().filter(function (n) { return m[n]; }).map(function (n) { return [n, m[n]]; });
  }
  function fillHtml() {
    var mode = S.cf.mode || 'same', cats = catCounts(), total = A.skuList().length, undo = A.undoLabel();
    var modes = [['same', 'Same cost'], ['pct', '% of price'], ['similar', 'Copy similar'], ['paste', 'Paste list']];
    var group = '<select class="inp" id="fl-g" data-ch="flg" aria-label="Which SKUs" style="flex:1 1 180px"><option value="all">All SKUs (' + total + ')</option>' +
      cats.map(function (c) { return '<option value="cat:' + esc(c[0]) + '">' + esc(c[0]) + ' (' + c[1] + ')</option>'; }).join('') +
      '<option value="text">SKUs with this text\u2026</option></select>' +
      '<input class="inp" id="fl-q" placeholder="Part of SKU or product name" aria-label="Text in the SKU or product name" style="flex:1 1 160px" hidden>';
    var only = '<label class="check small" style="margin-top:8px"><input type="checkbox" id="fl-e" checked> Only SKUs that have no cost yet</label>';
    var body = '';
    if (mode === 'same') {
      body = '<p class="small muted">One cost per piece for a whole group: a category, or every SKU with the same word in it.</p><div class="row">' + group +
        '<input class="inp money" id="fl-c" inputmode="decimal" placeholder="\u20b9 per piece" aria-label="Cost per piece in rupees" style="flex:0 1 120px">' +
        '<button class="btn pri" data-act="fillSame">Fill</button></div>' + only;
    } else if (mode === 'pct') {
      body = '<p class="small muted">When different SKUs cost different amounts but your margin is similar: cost per piece = this share of what the buyer paid per order, divided by the pieces in the pack. Fine-tune any SKU afterwards.</p><div class="row">' + group +
        '<input class="inp money" id="fl-pct" inputmode="decimal" placeholder="45" aria-label="Percent of the buyer price" style="flex:0 1 80px"><span class="small">% of buyer price</span>' +
        '<button class="btn pri" data-act="fillPct">Fill</button></div>' + only;
    } else if (mode === 'similar') {
      body = '<p class="small muted">Give one size or colour a cost, and every other size and colour of it gets the same cost per piece. SKUs count as the same product when they share the product name, or only differ by size or number at the end (KURTI-RED-M and KURTI-RED-XL, BG32 and BG34). Only SKUs without a cost are filled.</p>' +
        '<div class="row"><button class="btn pri" data-act="fillSimilar">Copy costs to similar SKUs</button></div>';
    } else {
      body = '<p class="small muted">Copy two columns from Excel or your purchase register and paste them here: SKU and cost per piece. Optional third and fourth columns: pieces in the pack, packaging per parcel.</p>' +
        '<textarea class="inp" id="fl-paste" rows="6" placeholder="BPYG05\t90\nRGB12\t85\t3\nKURTI-RED-M\t240" aria-label="SKU and cost rows" style="width:100%;font-family:monospace"></textarea>' +
        '<div class="row" style="margin-top:8px"><button class="btn pri" data-act="fillPaste">Save these costs</button></div>';
    }
    return '<section class="sheet"><div class="sheet-h"><h3>Fill costs automatically</h3>' + (undo ? '<button class="btn sm" data-act="fillUndo">Undo: ' + esc(undo) + '</button>' : '') + '</div>' +
      '<div class="seg fill-seg" role="group" aria-label="How to fill" style="margin:6px 0 10px">' + modes.map(function (m) { return '<button data-act="fillMode" data-v="' + m[0] + '" aria-pressed="' + (mode === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      body + '</section>';
  }

  V.costs = function () {
    var st = A.W().settings;
    var h = demoBar() + '<section class="sheet stack"><h2>Product costs</h2>' +
      '<p class="muted" style="margin:0">Enter what one piece costs you to buy or make, in rupees. For a combo SKU the tool multiplies it by the pieces in the pack.</p>' +
      '<div class="fgrid"><label class="f">Pieces in a combo' + packSel(st) + '</label></div>' +
      '<p class="small muted" style="margin:0">' + esc(packNote(st)) + ' For any SKU that is different, type the right count under Pieces.</p>' +
      '<div class="fgrid"><label class="f">Packaging per parcel (\u20b9)<input class="inp money" data-ch="pack" inputmode="decimal" value="' + A.rupeeInput(st.pack || 0) + '"></label></div>' +
      '<p class="small muted" style="margin:0">Poly bag, label and tape for one parcel. Counted once per shipped parcel, RTO parcels included.</p>' +
      '<div class="fgrid"><label class="f">A new purchase price counts from<input class="inp" type="date" data-ch="pfrom" value="' + esc(S.cf.from || '') + '" max="2100-01-01"></label></div>' +
      '<p class="small muted" style="margin:0">Leave it empty for today. Orders placed before that day keep the price they had, so changing a price never changes your old months. Pick an earlier day to fix a price you entered wrongly.</p>' +
      '<div class="fgrid"><label class="f">Goods you buy come with<select class="inp" data-ch="set" data-k="buyGst">' +
      BUY.map(function (o) { return '<option value="' + o[0] + '"' + ((+st.buyGst || 0) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<p class="small muted" style="margin:0">' + (st.gstReg
        ? 'Enter the cost you paid, including GST. With a GST bill, the GST in it is your input credit: it lowers the GST you pay in cash, so the product costs you the price without GST. Credit beyond the GST on your sales is never paid out; it only pays future GST, so it is not counted as profit. Change it for any SKU below.'
        : 'You are not registered under GST (see Settings), so GST on purchases cannot be claimed back and the full price you paid is the cost.') + '</p></section>' + fillHtml() +
      '<section class="sheet"><div class="sheet-h"><h3>Your SKUs</h3><span class="small muted" id="c-sum">' + costSummaryText() + '</span></div>' +
      '<div class="row" style="margin-bottom:4px"><input class="inp" type="search" data-in="cq" placeholder="Search SKU" value="' + esc(S.cf.q) + '" aria-label="Search SKU" style="flex:1 1 200px">' +
      '<select class="inp" data-ch="ccatf" aria-label="Category" style="flex:0 1 190px"><option value="">All categories</option>' + catCounts().map(function (c) { return '<option value="' + esc(c[0]) + '"' + (S.cf.cat === c[0] ? ' selected' : '') + '>' + esc(c[0]) + ' (' + c[1] + ')</option>'; }).join('') + '</select>' +
      '<label class="check small"><input type="checkbox" data-ch="cmiss"' + (S.cf.miss ? ' checked' : '') + '> Only missing</label></div>' +
      '<div class="clist" id="c-list">' + V.costRows() + '</div>' +
      '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="costExport">Download cost sheet</button>' +
      '<label class="btn sm">Upload cost sheet<input type="file" class="sr" data-file="costs" accept=".csv,.xlsx,.xls"></label></div>' +
      '<p class="small muted" style="margin:8px 0 0">The cost sheet lists every SKU with its category, the buyer price, pieces and cost per piece. Fill it in Excel and upload it back; a changed category is saved too.</p></section>';
    return '<div class="stack">' + h + '</div>';
  };

  /* ---------------- Expenses ---------------- */
  function monthChoices() {
    var set = {}, now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1;
    for (var i = 0; i < 15; i++) { set[y + '-' + (m < 10 ? '0' : '') + m] = 1; m--; if (m < 1) { m = 12; y--; } }
    (S.months || []).forEach(function (x) { set[x] = 1; });
    var list = Object.keys(set).sort().reverse(), def = (S.months && S.months.length) ? S.months[S.months.length - 1] : list[0];
    return list.map(function (x) { return '<option value="' + x + '"' + (x === def ? ' selected' : '') + '>' + E.fmtMonth(x) + '</option>'; }).join('');
  }
  V.exp = function () {
    var w = A.W(), inPer = {};
    if (A.hasData()) S.R.EXL.forEach(function (x) { inPer[x.id] = x.amt; });
    var h = demoBar() + '<section class="sheet"><h2 style="margin-bottom:6px">Other business expenses</h2>' +
      '<p class="muted">' + (MS() ? 'Costs outside Meesho\u2019s report.' : 'Costs outside the platforms\u2019 reports.') + ' A monthly amount is spread by day, so half a month counts half.</p><div class="fgrid">' +
      '<label class="f">What for<input class="inp" id="ex-n" placeholder="Rent, packing help, internet" maxlength="60"></label>' +
      '<label class="f">Amount (\u20b9)<input class="inp money" id="ex-a" inputmode="decimal" placeholder="0"></label>' +
      '<label class="f">How often<select class="inp" id="ex-w" data-ch="exw"><option value="monthly">Every month</option><option value="once">One time, in one month</option></select></label>' +
      '<label class="f" id="ex-m-wrap" hidden>Month<select class="inp" id="ex-m">' + monthChoices() + '</select></label></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn pri" data-act="addExp">Add expense</button></div></section>';
    if (w.expenses.length) {
      h += '<section class="sheet"><h3 style="margin-bottom:4px">Your expenses</h3>' + w.expenses.map(function (e) {
        var p = inPer[e.id];
        return '<div class="exp"><div class="grow"><b>' + esc(e.name) + '</b><div class="small muted">' + (e.when === 'monthly' ? 'Every month' : 'One time, ' + E.fmtMonth(e.when)) +
          (A.hasData() ? ', ' + (p ? rs(p) : 'nothing') + ' in ' + esc(S.per.label) : '') + '</div></div><span class="amt">' + rs(e.amt) + '</span>' +
          '<button class="btn sm danger" data-act="rmExp" data-id="' + esc(e.id) + '" aria-label="Delete ' + esc(e.name) + '">Delete</button></div>';
      }).join('') + '</section>';
    } else h += '<p class="small muted">No expenses added yet.</p>';
    return '<div class="stack">' + h + '</div>';
  };

  /* ---------------- Settings ---------------- */
  // Shopify's costs that its export does not have, and the layouts picked for other platforms
  function otherPlats(st) {
    var h = '', shop = (S.M && S.M.plats.indexOf('shopify') >= 0) || +st.gwPct || +st.shipOwn;
    if (shop) h += '<section class="sheet stack"><h2>Shopify costs</h2><p class="small muted" style="margin:0">Shopify\u2019s orders export has no payment gateway or courier charges. Enter them and they are taken from each order. Leave the gateway fee at 0 if you upload Shopify Payments payouts, which have the exact fees.</p><div class="fgrid">' +
      '<label class="f">Payment gateway fee (% of prepaid orders)<input class="inp" data-ch="set" data-k="gwPct" inputmode="decimal" value="' + esc(+st.gwPct || 0) + '"></label>' +
      '<label class="f">Courier cost per parcel (\u20b9)<input class="inp" data-ch="set" data-k="shipOwn" inputmode="decimal" value="' + esc(+st.shipOwn || 0) + '"></label></div></section>';
    var maps = st.maps || {}, keys = Object.keys(maps);
    if (keys.length) h += '<section class="sheet stack"><h2>Other platforms\u2019 columns</h2><p class="small muted" style="margin:0">The columns you picked for these files. Forget one to pick them again when you add the file.</p><ul class="sheets">' +
      keys.map(function (k) {
        var m = maps[k] || {}, l = m.lab || {};
        return '<li><b>' + esc(m.name || 'Platform') + '</b>: <span class="small">' + [['id', 'order number'], ['pd', 'date'], ['f', 'amount paid'], ['s', 'sale']].filter(function (x) { return l[x[0]]; }).map(function (x) { return esc(x[1]) + ' \u201c' + esc(l[x[0]]) + '\u201d'; }).join(', ') + '</span> ' +
          '<button class="btn sm" data-act="forgetMap" data-k="' + esc(k) + '">Forget</button></li>';
      }).join('') + '</ul></section>';
    return h;
  }
  V.set = function () {
    var st = A.W().settings;
    function sel(k, opts) {
      return '<select class="inp" data-ch="set" data-k="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(st[k]) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
    }
    var th = document.documentElement.getAttribute('data-theme') || 'auto';
    var h = demoBar() +
      '<section class="sheet stack"><h2>Business</h2><div class="fgrid">' +
      '<label class="f">Business name<input class="inp" data-ch="set" data-k="biz" value="' + esc(st.biz) + '" maxlength="80" placeholder="Shown on the P&amp;L"></label>' +
      '<label class="f">GSTIN<input class="inp" data-ch="set" data-k="gstin" value="' + esc(st.gstin) + '" maxlength="15" placeholder="Optional" autocapitalize="characters"></label></div>' +
      '<label class="check"><input type="checkbox" data-ch="set" data-k="gstReg"' + (st.gstReg ? ' checked' : '') + '><span>I am registered under GST<br><span class="small muted">Turn this off if you sell with a Meesho Enrolment ID instead of a GSTIN. Then GST is not split out and charges count including GST.</span></span></label>' +
      '<div class="fgrid"><label class="f">TCS and TDS deducted by ' + esc(PF()) + sel('taxCredits', [['claim', 'I claim them back'], ['expense', 'Count them as an expense']]) + '</label>' +
      '<label class="f">GST rate when the file has none (%)<input class="inp" data-ch="set" data-k="defaultGst" inputmode="decimal" value="' + esc(st.defaultGst) + '"></label></div></section>' +
      '<section class="sheet stack"><h2>Returns and payments</h2><div class="fgrid">' +
      '<label class="f">Customer returns usually are' + sel('returnDefault', [['ok', 'Back in stock'], ['loss', 'Not resellable']]) + '</label>' +
      '<label class="f">RTO parcels usually are' + sel('rtoDefault', [['ok', 'Back in stock'], ['loss', 'Not resellable']]) + '</label>' +
      '<label class="f">Payment overdue after (days from order)<input class="inp" data-ch="set" data-k="overdueDays" inputmode="numeric" value="' + esc(st.overdueDays) + '"></label></div>' +
      '<p class="small muted" style="margin:0">Mark each return or RTO in Reconcile to override these.</p></section>' + otherPlats(st) +
      '<section class="sheet stack"><h2>Backup</h2><p class="muted" style="margin:0">Download your costs, expenses, return marks and settings as a file, or restore them on another device.</p>' +
      '<div class="row"><button class="btn" data-act="backup">Download backup</button><label class="btn">Restore backup<input type="file" class="sr" data-file="restore" accept=".json,application/json"></label></div></section>' +
      '<section class="sheet stack"><h2>Language</h2><p class="small muted" style="margin:0">Everything in this tool, including notes and messages, changes to the language you pick. Your choice is remembered on this device.</p>' +
      '<div class="seg" role="group" aria-label="Language of the P&L tool"><button data-act="lang" data-v="en" lang="en" aria-pressed="' + (A.lang() === 'en') + '">English</button><button data-act="lang" data-v="hi" lang="hi" aria-pressed="' + (A.lang() === 'hi') + '">\u0939\u093f\u0902\u0926\u0940</button></div></section>' +
      '<section class="sheet stack only-own"><h2>Appearance</h2><div class="seg" role="group" aria-label="Theme">' +
      [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']].map(function (t) { return '<button data-act="theme" data-v="' + t[0] + '" aria-pressed="' + (th === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div></section>' +
      '<section class="sheet stack"><h2>Remove data</h2><div class="row"><button class="btn danger" data-act="clearFiles">Remove uploaded files</button><button class="btn danger" data-act="resetAll">Erase everything</button></div></section>';
    return '<div class="stack">' + h + '</div>';
  };
}
