// Checks of the Help assistant's built-in answers (api/_lib/guide.js, used by api/_lib/chat.js without
// an AI key): questions in English, Hinglish and Hindi land on the right how-to article, every tool in
// the app has an article, and every one-tap button an article offers exists in the app.
// Run: node test/guide-audit.js   (exits 1 on any failure)
'use strict';
process.env.PB_DEV_MEMORY_DB = '1';
const fs = require('fs');
const path = require('path');
const guide = require('../server/lib/guide');
const assist = require('../server/lib/assist');
const chat = require('../server/lib/chat');

let fails = 0, checks = 0;
function ok(cond, what, detail) { checks++; if (!cond) { fails++; console.log('FAIL  ' + what + (detail ? '  ' + detail : '')); } }

// [question, article it must answer with]
const QA = [
  ['How do I make a bill?', 'make_bill'], ['bill kaise banaye', 'make_bill'], ['बिल कैसे बनाएं', 'make_bill'],
  ['make a quotation', 'estimate'], ['send bill on whatsapp', 'whatsapp'], ['PDF download kaise kare', 'pdf'],
  ['print duplicate copy', 'print'], ['add my logo and signature', 'logo'], ['change bill design', 'design'],
  ['add upi qr on bill', 'upi_bank'], ['change invoice number prefix', 'numbering'], ['why igst charged', 'igst'],
  ['gst rate for clothes', 'garment'], ['gst summary for my CA', 'gst_summary'], ['take a backup', 'backup'],
  ['install the app', 'install'], ['what do I get with pro', 'pro'], ['free bill limit', 'limit'],
  ['How do I file GSTR-1 from Meesho?', 'gstr1_json'], ['meesho gst json file', 'gstr1_json'],
  ['meesho bulk upload template', 'listing'], ['How to use Meesho listing', 'listing'],
  ['meesho profit and loss', 'pnl'], ['meesho payment report profit', 'pnl'],
  ['Install Meesho Lens', 'lens'], ['competitor price check', 'lens'],
  // the Meesho tools on Home and in More tools
  ['How to sort meesho labels', 'labels'], ['label sort kaise kare', 'labels'], ['make a packing chart from the manifest', 'labels'],
  ['labels sku wise and size wise', 'labels'], ['मीशो लेबल कैसे सॉर्ट करें', 'labels'], ['blouse sizes as L XL XXL on labels', 'labels'],
  ['crop label pdf for thermal printer', 'crop'], ['label cropper', 'crop'], ['cut the white space under labels', 'crop'], ['4x4 label print', 'crop'],
  ['low shipping image', 'lowship'], ['meesho shipping charge kam kaise kare', 'lowship'], ['photo versions for lower shipping', 'lowship'], ['शिपिंग चार्ज कम कैसे करें', 'lowship'],
  ['auto listing', 'autolist'], ['fill meesho catalog form automatically', 'autolist'], ['add single catalog auto fill', 'autolist'],
];

(async () => {
// the same facts the chat gathers for a guest asking the question
const ask = async (q) => chat.builtin([{ role: 'user', text: q }], await chat.facts(null, {}, q));
for (const [q, id] of QA) {
  const r = guide.search(q, 3);
  ok(r[0] && r[0].a.id === id, `"${q}" -> ${id}`, r.map((x) => `${x.a.id}:${x.score.toFixed(2)}`).join(' '));
}

// The chat answers these straight away (sure), not "Is it one of these?"
const info = { ctx: { freeBills: 15, prices: { monthly: 99, yearly: 999 }, locked: false, pro: false } };
for (const [q, id] of QA.filter(([, id]) => ['labels', 'crop', 'lowship', 'autolist'].includes(id))) {
  const a = await ask(q);
  ok(a.sure && a.articleId === id, `chat answers "${q}" with ${id}`, `${a.kind} ${a.articleId || ''} ${String(a.text).slice(0, 60)}`);
}

// The suggestions the Help page offers (per page, and the popular ones) all get a real answer when tapped
const supSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'tools', 'support.js'), 'utf8');
const pageHelp = supSrc.slice(supSrc.indexOf('var PAGE_HELP = ['), supSrc.indexOf('];', supSrc.indexOf('var PAGE_HELP = [')));
const tapped = [...pageHelp.matchAll(/\[(\/[^,]+\/), '[^']+', \[([^\]]+)\]\]/g)].flatMap((m) => [...m[2].matchAll(/'((?:[^'\\]|\\.)+)'/g)].map((x) => x[1].replace(/\\'/g, "'")));
ok(tapped.length > 30, 'page suggestions read from support.js', String(tapped.length));
for (const q of new Set([...tapped, ...guide.POPULAR])) {
  const a = await ask(q);
  ok(a.sure !== false, `suggestion "${q}" gets an answer`, `${a.kind} ${a.articleId || ''}`);
}

// Help-page tickets: a picked problem gets its quick answer; written ones are read by their words,
// and the older answers keep the tickets they always had
const ticket = (subject, text, problem, category) => ({ id: 'x', subject, category, problem, diag: {}, messages: [{ by: 'customer', text, at: Date.now() }] });
for (const [s, tx, p, c, kb] of [
  ['Labels', 'wrong order', 'labels', 'meesho', 'labels'], ['Crop', 'label cut', 'crop', 'meesho', 'crop'], ['Shipping', 'no price', 'lowship', 'meesho', 'lowship'], ['Auto', 'not filling', 'autolist', 'meesho', 'autolist'],
  ['PDF not downloading', 'pdf nahi aa raha', null, 'bills', 'pdf'], ['Print problem', 'bill print nahi ho raha', null, 'bills', 'print'],
  ['Meesho P&L return wrong', 'rto and return numbers wrong', null, 'meesho', 'pnl'], ['GSTR-1 json', 'how to file gstr1 for amazon', null, 'gst', 'gstr1'],
  ['Lens empty', 'lens shows nothing', null, 'meesho', 'lens'], ['Listing excel', 'bulk upload template rejected', null, 'meesho', 'listing'],
  ['manifest count wrong', 'packing chart pieces wrong', null, 'meesho', 'labels'], ['labels 4x6', 'thermal printer label crop', null, 'meesho', 'crop'],
  ['shipping charge', 'low shipping image not working', null, 'meesho', 'lowship'], ['single catalog', 'auto fill not working in add single catalog', null, 'meesho', 'autolist'],
]) {
  const t = ticket(s, tx, p, c);
  const a = assist.rulesAnswer(t, await assist.investigate(t));
  ok(a && a.kb === kb, `ticket "${s} / ${tx}" -> ${kb}`, a ? a.kb : 'no answer');
}

// Every page in the app's menu has an article
const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'shell', 'navItems.js'), 'utf8');
const ROUTE_ARTICLE = { pnl: 'pnl', labels: 'labels', lowship: 'lowship', autolist: 'autolist', listing: 'listing', lens: 'lens', crop: 'crop', gstr1: 'gstr1_json', reports: 'gst_summary', shops: 'shops', items: 'items', parties: 'parties', shop: 'shop' };
const menu = [...new Set([...shell.matchAll(/path: '\/([a-z0-9-]+)',\s*label: '/g)].map((m) => m[1]))];
for (const r of menu) if (ROUTE_ARTICLE[r]) ok(!!guide.byId(ROUTE_ARTICLE[r]), `menu page #/${r} has a help article`);
ok(menu.includes('labels') && menu.includes('crop'), 'menu pages read from src/shell/navItems.js', menu.join(','));

// Every button an article offers is one the app knows (server list and support.js labels and pages)
const sup = fs.readFileSync(path.join(__dirname, '..', 'src', 'tools', 'support.js'), 'utf8');
const block = (name) => { const s = sup.indexOf('var ' + name + ' = {'); return sup.slice(s, sup.indexOf('};', s)); };
const labels = block('ACTIONS'), pages = block('PAGES');
for (const a of guide.ARTICLES) {
  const acts = typeof a.actions === 'function' ? a.actions(info.ctx) : a.actions || [];
  for (const x of acts) {
    ok(assist.ACTIONS.includes(x), `article ${a.id}: button "${x}" is allowed by the server`);
    ok(new RegExp('\\b' + x + ':\\s*\\[').test(labels), `article ${a.id}: button "${x}" has a label in support.js`);
    if (!['update', 'refresh_plan'].includes(x)) ok(new RegExp('\\b' + x + ":\\s*'#/").test(pages), `article ${a.id}: button "${x}" opens a page in support.js`);
  }
}
// and every Help page problem has a quick answer or goes to the team on purpose
for (const m of sup.matchAll(/\['([a-z_]+)', '[^']+', \[/g)) if (/^(labels|crop|lowship|autolist|listing|pnl|lens)$/.test(m[1])) ok(m[1] in assist.PROBLEM_KB, `Help page problem "${m[1]}" has a quick answer`);

console.log(`${checks - fails}/${checks} assistant checks passed`);
if (fails) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
