// Builds the website's tool engines for the Android app, so the app and the website always work
// out the same numbers. Each engine (the part of a tool with no browser page in it) is taken from the
// website's own files, made ES5 with Babel (the app runs JavaScript in Rhino, which does not read
// every newer form), and written to <out>/pakkabill/tools/. Run by Gradle (:core:buildEngines).
//
//   labels.js    PBL         labels/engine.js  reading Meesho labels and the manifest, sorting, packing chart
//   g1check.js   PBG1        gstr1check.js GSTR-1 JSON checks, Excel workbook writer, document series
//   g1view.js    PBG1V       gstr1view.js  GSTR-1 statement, TCS report, summary, offline-tool workbook
//   g1build.js   PBG1B       src/gstr1/    GSTR-1: reading marketplace reports and building the return
//   g1map.js     PBG1M       gstr1map.js   GSTR-1: any other platform's sales report, read by its columns
//   lowship.js   PBShip      lowship.js    low shipping image versions
//   lenscore.js  PBLensCore  lens/core.js  Meesho Lens estimates
//   listcore.js  PBListCore  lens/listcore.js  Auto listing templates
//   listing.js   PBListing   listing.js    Meesho listing: the category template, rows and the Excel writer
//   autolist.js  PBAutoListPage  autolist.js  Auto listing starter templates
//   xmldom.js    DOMParser   @xmldom/xmldom (npm), the XML the listing engine reads and writes
//
// The GSTR-1 builder is the website's own modules; src/gstr1/engine.js lists what the app gets.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { transformSync } from '@babel/core';
import { build, buildSync } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..', '..');
const args = process.argv.slice(2);
const flag = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
const testsDir = flag('--tests');
const outDir = path.resolve(args[0] || path.join(here, '..', 'core', 'build', 'generated', 'engines'), 'pakkabill', 'tools');
const read = (f) => fs.readFileSync(path.join(site, /^(test|src)\//.test(f) ? f : 'public/' + f), 'utf8');

function es5(code, name) {
  return transformSync(code, {
    filename: name, sourceType: 'script', compact: false, comments: false, babelrc: false, configFile: false,
    presets: [['@babel/preset-env', { targets: { ie: '11' }, modules: false, exclude: ['transform-typeof-symbol'] }]],
  }).code;
}

// the part of a tool file up to and including the line with `marker`, closed again
function cut(src, marker, close, file) {
  const i = src.indexOf(marker);
  if (i < 0) throw new Error(`${file}: "${marker}" not found`);
  const j = src.indexOf('\n', i);
  return src.slice(0, j + 1) + close + '\n';
}

const plain = [
  ['labels.js', 'src/labels/engine.js', (s) => s],
  ['g1check.js', 'src/tools/gstr1check.js', (s) => cut(s, 'module.exports = root.PBG1;', '})();', 'gstr1check.js')],
  ['g1view.js', 'src/tools/gstr1view.js', (s) => cut(s, 'module.exports = root.PBG1V;', '})();', 'gstr1view.js')],
  ['g1map.js', 'src/tools/gstr1map.js', (s) => cut(s, 'module.exports = root.PBG1M;', '})();', 'gstr1map.js')],
  ['lowship.js', 'src/tools/lowship.js', (s) => cut(s, 'root.PBShip = engine;', '})();', 'lowship.js')],
  ['lenscore.js', 'lens/core.js', (s) => s],
  ['listcore.js', 'lens/listcore.js', (s) => s],
];

/* ---------------- the GSTR-1 builder (src/gstr1) ---------------- */

// Rows come in as arrays already (the app reads the spreadsheets itself), so the website's Excel reader
// and its sheet fix are not needed: parseBook gets these two instead of src/gstr1/readReport.js.
const ROWS_AS_THEY_ARE = 'export const sheetRows = (sheet) => sheet; export const fixSheetRange = (sheet) => sheet;';

async function gstr1Builder() {
  const r = await build({
    stdin: { contents: read('src/gstr1/engine.js'), resolveDir: path.join(site, 'src', 'gstr1'), sourcefile: 'engine.js', loader: 'js' },
    bundle: true, format: 'iife', globalName: 'PBG1B', write: false, platform: 'neutral', target: 'es2018', charset: 'utf8', logLevel: 'silent',
    plugins: [{
      name: 'rows-as-they-are',
      setup(b) {
        b.onResolve({ filter: /^\.\/readReport$/ }, () => ({ path: 'readReport', namespace: 'rows' }));
        b.onLoad({ filter: /.*/, namespace: 'rows' }, () => ({ contents: ROWS_AS_THEY_ARE, loader: 'js' }));
      },
    }],
  });
  return '// GSTR-1 from the website (src/gstr1), bundled by android/engines/build.mjs. Do not edit here.\n' + r.outputFiles[0].text;
}

fs.mkdirSync(outDir, { recursive: true });
for (const [name, file, pick] of plain) {
  const src = pick(read(file));
  fs.writeFileSync(path.join(outDir, name), `// ${file}, made ES5 by android/engines/build.mjs. Do not edit here.\n` + es5(src, name));
}
/* ---------------- the Meesho listing engine (listing.js "Core engine (no UI)") ---------------- */

// the page's own parts the app uses as they are, with no page around them: ready-made sets, the
// suggested product name and colour swatches. They read and change the page's `state`, which the app
// fills in before each call.
const LISTING_PAGE = ['VIEW_LABEL', 'MULTI', 'SWATCH', 'defaultSettings', 'newCatalogue', 'defaultWork', 'state', 'plural', 'fmt',
  'remapColours', 'defaultMeeshoColour', 'catOf', 'catName', 'swatchOf', 'PRESET_KEY', 'BUILT_IN_PRESETS', 'CHART_PARTS', 'presetKey',
  'userPresets', 'allPresets', 'saveUserPresets', 'matchOption', 'chartOf', 'applyPreset', 'usePreset', 'saveCurrentAsPreset',
  'deletePreset', 'presetFacts', 'suggestName'];
// what those parts call on the page, done without one: messages are kept for the app to show, and
// saved sets live in memory (the app keeps them on the phone)
const PAGE_STUBS = `var __page = { toasts: [], store: {} };
function toast(msg, level) { __page.toasts.push({ msg: String(msg), level: level || '' }); }
function saveNow() {}
function saveSoon() {}
function changed() {}
function commit() {}
function rerender() {}
function renderSteps() {}
var localStorage = {
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(__page.store, k) ? __page.store[k] : null; },
  setItem: function (k, v) { __page.store[k] = String(v); }
};
`;

function topNames(code) {
  const names = [];
  for (const n of parse(code, { sourceType: 'script' }).program.body) {
    if (n.type === 'FunctionDeclaration') names.push(n.id.name);
    else if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => d.id.type === 'Identifier' && names.push(d.id.name));
  }
  return names;
}

function listingEngine() {
  const src = read('src/tools/listing.js');
  const a = src.indexOf('const NS_MAIN = ');
  const b = src.indexOf('/* ======================================================= interface */');
  const c = src.indexOf('/* ---------------------------------------------------------------- mount */');
  if (a < 0 || b < a || c < b) throw new Error('listing.js: core engine not found');
  const body = src.slice(a, b);
  // every top-level function and constant of the engine, so the app can call them
  const names = topNames(body);
  // the page's parts named above, in the page's order
  const ui = src.slice(b, c);
  const picked = [];
  for (const n of parse(ui, { sourceType: 'script' }).program.body) {
    const own = n.type === 'FunctionDeclaration' ? [n.id.name] : n.type === 'VariableDeclaration' ? n.declarations.map((d) => d.id.name) : [];
    if (own.some((x) => LISTING_PAGE.includes(x))) picked.push({ own, code: ui.slice(n.start, n.end) });
  }
  const found = picked.flatMap((p) => p.own);
  const missing = LISTING_PAGE.filter((x) => !found.includes(x));
  if (missing.length) throw new Error('listing.js: page parts not found: ' + missing.join(', '));
  const clash = topNames(PAGE_STUBS).concat(found).filter((x) => names.includes(x));
  if (clash.length) throw new Error('listing.js: names used twice: ' + clash.join(', '));
  return '// listing.js core engine and page parts, made ES5 by android/engines/build.mjs. Do not edit here.\n' +
    'var PBListing = (function () {\n\'use strict\';\nvar JSZip = PBZip;\n' + body + '\n' + PAGE_STUBS + picked.map((p) => p.code).join('\n') + '\n' +
    'return { ' + names.concat(found, ['__page']).map((n) => n + ': ' + n).join(', ') + ' };\n})();\n';
}

// @xmldom/xmldom for Rhino: DOMParser and XMLSerializer, as the browser gives them
function xmldom() {
  const r = buildSync({
    stdin: { contents: "var x = require('@xmldom/xmldom'); globalThis.DOMParser = x.DOMParser; globalThis.XMLSerializer = x.XMLSerializer; globalThis.DOMImplementation = x.DOMImplementation;", resolveDir: here, loader: 'js' },
    bundle: true, format: 'iife', write: false, platform: 'neutral', mainFields: ['main'], target: 'es2015', logLevel: 'silent',
  });
  return '// @xmldom/xmldom 0.8.10 (MIT), bundled by android/engines/build.mjs\n' + r.outputFiles[0].text;
}

/* ---------------- Auto listing ---------------- */

// The page's starter templates and helpers (autolist.js), for the app's Auto listing page.
const AUTOLIST_PAGE = ['uid', 'nameFromFile', 'COMMON', 'sz', 'STARTERS', 'starter'];
function autolistPage() {
  const src = read('src/tools/autolist.js');
  const top = parse(src, { sourceType: 'script' }).program.body.find((n) => n.type === 'ExpressionStatement' && n.expression.type === 'CallExpression' && n.expression.callee.type === 'FunctionExpression');
  if (!top) throw new Error('autolist.js: page function not found');
  const picked = [], found = [];
  for (const n of top.expression.callee.body.body) {
    const own = n.type === 'FunctionDeclaration' ? [n.id.name] : n.type === 'VariableDeclaration' ? n.declarations.map((d) => d.id.name) : [];
    const want = own.filter((x) => AUTOLIST_PAGE.includes(x));
    if (!want.length) continue;
    if (n.type === 'VariableDeclaration' && want.length < own.length) {
      // only the declarations asked for, out of a "const a = 1, b = 2"
      n.declarations.filter((d) => want.includes(d.id.name)).forEach((d) => picked.push(`const ${src.slice(d.start, d.end)};`));
    } else picked.push(src.slice(n.start, n.end));
    found.push(...want);
  }
  const missing = AUTOLIST_PAGE.filter((x) => !found.includes(x));
  if (missing.length) throw new Error('autolist.js: not found: ' + missing.join(', '));
  return '// autolist.js starter templates, made ES5 by android/engines/build.mjs. Do not edit here.\n' +
    "var PBAutoListPage = (function () {\n'use strict';\n" + picked.join('\n') + '\nreturn { ' + AUTOLIST_PAGE.map((n) => n + ': ' + n).join(', ') + ' };\n})();\n';
}
fs.writeFileSync(path.join(outDir, 'autolist.js'), es5(autolistPage(), 'autolist.js'));

// The PakkaBill Lens extension's form filler for Meesho's supplier panel, as it is (the in-app Meesho
// view runs it, as Chrome runs the extension on a laptop), the shipping check, and the extension's version.
const webDir = path.join(outDir, '..', 'web');
fs.mkdirSync(webDir, { recursive: true });
for (const f of ['listcore.js', 'list.js']) fs.writeFileSync(path.join(webDir, f), read('lens/' + f));
// the shipping check without an extension (the website's PB Shipping bookmark, as lens/build.py puts
// it together): Meesho's real shipping for every photo version, in Meesho's own page
for (const f of ['shipcore.js', 'shiphook.js', 'shipbm.js']) fs.writeFileSync(path.join(webDir, f), read('lens/' + f));
fs.writeFileSync(path.join(webDir, 'lens-version.txt'), JSON.parse(read('lens/manifest.json')).version);

fs.writeFileSync(path.join(outDir, 'listing.js'), es5(listingEngine(), 'listing.js'));
fs.writeFileSync(path.join(outDir, 'xmldom.js'), es5(xmldom(), 'xmldom.js'));
fs.writeFileSync(path.join(outDir, 'g1build.js'), es5(await gstr1Builder(), 'g1build.js'));
// The website's own tests of these engines, made ES5 the same way, so the app's tests run them in Rhino.
if (testsDir) {
  const tdir = path.resolve(testsDir, 'pakkabill', 'audits');
  fs.mkdirSync(tdir, { recursive: true });
  for (const t of ['labels-audit.js', 'labels-platforms-audit.js', 'gstr1-audit.js', 'gstr1view-audit.js', 'gstr1map-audit.js', 'autolist-audit.js']) {
    fs.writeFileSync(path.join(tdir, t), es5(read('test/' + t), t));
  }
}
console.log(`engines: ${plain.length + 4} files in ${path.relative(process.cwd(), outDir)}, Lens form filler in ${path.relative(process.cwd(), webDir)}`);
