// PakkaBill: Meesho listing.
// Makes Meesho's bulk-upload Excel from catalogue photos and the seller's own category template.
// The app calls window.pbListingMount(el) when #/listing opens; nothing below runs until then.
// Includes JSZip 3.10.1 (MIT licence, https://stuk.github.io/jszip/) so it also works offline.
import JSZip from 'jszip';

(function () {
  var app = null;

  // JSZip, kept out of the global scope so it can't clash with anything else on the page.
  function start() {
    'use strict';
    const PBL_CSS = ".pbl { --pbl-pinked-top: polygon(0 7px, 5% 0, 10% 7px, 15% 0, 20% 7px, 25% 0, 30% 7px, 35% 0, 40% 7px, 45% 0, 50% 7px, 55% 0, 60% 7px, 65% 0, 70% 7px, 75% 0, 80% 7px, 85% 0, 90% 7px, 95% 0, 100% 7px, 100% 100%, 0 100%);\n  --pbl-pinked-bottom: polygon(0 0, 100% 0, 100% calc(100% - 7px), 97.5% 100%, 95% calc(100% - 7px), 92.5% 100%, 90% calc(100% - 7px), 87.5% 100%, 85% calc(100% - 7px), 82.5% 100%, 80% calc(100% - 7px), 77.5% 100%, 75% calc(100% - 7px), 72.5% 100%, 70% calc(100% - 7px), 67.5% 100%, 65% calc(100% - 7px), 62.5% 100%, 60% calc(100% - 7px), 57.5% 100%, 55% calc(100% - 7px), 52.5% 100%, 50% calc(100% - 7px), 47.5% 100%, 45% calc(100% - 7px), 42.5% 100%, 40% calc(100% - 7px), 37.5% 100%, 35% calc(100% - 7px), 32.5% 100%, 30% calc(100% - 7px), 27.5% 100%, 25% calc(100% - 7px), 22.5% 100%, 20% calc(100% - 7px), 17.5% 100%, 15% calc(100% - 7px), 12.5% 100%, 10% calc(100% - 7px), 7.5% 100%, 5% calc(100% - 7px), 2.5% 100%, 0 calc(100% - 7px));\n  min-width: 0; }\n.pbl .page-head { align-items: flex-end; }\n.pbl .page-head .pill { margin-bottom: 4px; }\n.pbl-sr { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n\n/* steps */\n.pbl-steps { list-style: none; display: flex; gap: 8px; margin: 0 0 14px; padding: 2px 2px 8px; overflow-x: auto; scrollbar-width: thin; }\n.pbl-steps li { flex: none; }\n.pbl-step { display: flex; align-items: center; gap: 9px; height: 46px; padding: 0 16px 0 7px; border-radius: 999px; border: 1.5px solid var(--rule); background: var(--paper); color: var(--ink-2); font-size: 14.5px; font-weight: 600; white-space: nowrap; cursor: pointer; }\n.pbl-step:hover:not(:disabled) { border-color: var(--carbon); color: var(--ink); }\n.pbl-step .n { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: var(--desk-2); color: var(--ink-2); font-size: 13.5px; font-weight: 700; flex: none; }\n.pbl-step .t { line-height: 1.1; }\n.pbl-step .s { font-size: 12.5px; font-weight: 500; color: var(--ink-3); }\n.pbl-step.is-done .n { background: var(--green-soft); color: var(--green); }\n.pbl-step.is-open .s { color: var(--red); font-weight: 600; }\n.pbl-step.is-warn .s { color: var(--amber); font-weight: 600; }\n.pbl-step[aria-current=step] { border-color: var(--carbon); background: var(--carbon-tint); color: var(--carbon); }\n.pbl-step[aria-current=step] .n { background: var(--btn-bg); color: var(--btn-fg); }\n.pbl-step:disabled { opacity: .5; cursor: not-allowed; }\n@media (width >= 1024px) { .pbl-steps { flex-wrap: wrap; overflow: visible; } .pbl-step.is-done:not([aria-current]) .s { display: none; } }\n.pbl-step:focus-visible, .pbl-slot:focus-visible, .pbl-pic:focus-visible, .pbl-x:focus-visible, .pbl-slot__x:focus-visible { outline: 2.5px solid var(--focus); outline-offset: 2px; }\n\n/* panel & text */\n.pbl-panel { padding: 22px 26px 18px; min-width: 0; }\n.pbl-panel .form-sec__title { margin-bottom: 8px; }\n.pbl-panel h2:focus { outline: none; }\n.pbl-lede { color: var(--ink-2); font-size: 15px; line-height: 1.5; max-width: 66ch; margin: 0 0 18px; }\n.pbl-h3 { font-family: var(--font-display); color: var(--ink); font-size: 24px; font-weight: 500; line-height: 1; margin: 26px 0 12px; padding-top: 4px; }\n.pbl-empty { color: var(--ink-2); padding: 14px 0; margin: 0; }\n.pbl-summary { font-family: var(--font-display); font-size: 34px; font-weight: 500; line-height: 1; color: var(--ink); margin: 6px 0 16px; padding-top: 4px; max-width: 30ch; }\n.pbl-req { color: var(--red); font-weight: 700; }\n.pbl .fine { max-width: 72ch; line-height: 1.45; }\n.pbl .banner { margin: 12px 0; font-size: 14.5px; }\n.pbl-banner.is-ok { background: var(--green-soft); }\n.pbl-banner.is-info { background: var(--carbon-tint); border: 1px solid var(--rule); }\n.pbl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(230px, 100%), 1fr)); gap: 18px 24px; }\n.pbl-field.is-wide { grid-column: 1 / -1; }\n.pbl-field .check { min-height: 30px; margin-top: 4px; }\n.pbl-ta { height: auto !important; min-height: 64px; resize: vertical; line-height: 1.4 !important; }\n.pbl-inline { display: flex; align-items: center; gap: 10px; }\n.pbl-inline > span { color: var(--ink-2); white-space: nowrap; font-size: 15px; }\n.pbl-inline .pb-input { width: 84px; }\n.pbl-more { margin-top: 26px; border-top: 1px solid var(--rule-soft); padding-top: 12px; }\n.pbl-more summary { cursor: pointer; font-family: var(--font-display); font-size: 24px; font-weight: 500; color: var(--ink); padding: 6px 0 12px; }\n.pbl-more summary .fine-inline { font-family: var(--font-text); margin-left: 6px; }\n.pbl-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 14px 0 4px; }\n.pbl-actions .pb-btn, .pbl-nav .pb-btn, .pbl-filebtn { display: inline-flex; }\n.pbl-armed { background: var(--red) !important; color: #fff !important; border-color: var(--red) !important; }\n.pbl-nav { display: flex; justify-content: space-between; gap: 12px; margin-top: 26px; padding-top: 16px; border-top: 1px solid var(--rule-soft); }\n.pbl-big { height: 52px; padding: 0 26px; font-size: 16.5px; }\n.pbl .pb-btn.is-danger:hover:not(:disabled) { background: var(--red-soft); }\n\n/* template */\n.pbl-drop { align-items: center; text-align: center; width: 100%; padding: 26px 20px; }\n.pbl-drop.is-compact { flex-direction: row; justify-content: center; flex-wrap: wrap; gap: 6px 10px; padding: 14px 18px; }\n.pbl-drop.is-compact svg { margin: 0; }\n.pbl-drop:focus-within { outline: 2.5px solid var(--focus); outline-offset: 2px; }\n.pbl-drop.is-over { border-color: var(--carbon); background: var(--carbon-soft); }\n.pbl-tpl { display: flex; gap: 18px; align-items: flex-start; padding: 16px 18px; border: 1.5px solid var(--rule); border-radius: 12px; margin-bottom: 16px; background: var(--carbon-tint); }\n.pbl-tpl__sheet { flex: none; width: 54px; height: 66px; border-radius: 6px; border: 1.5px solid var(--carbon); background: var(--paper); display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 13px repeat(2, 1fr); overflow: hidden; }\n.pbl-tpl__sheet span { border-right: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }\n.pbl-tpl__sheet span:nth-child(-n+2) { background: var(--btn-bg); border-color: var(--btn-bg); }\n.pbl-tpl__name { font-family: var(--font-display); font-size: 28px; font-weight: 500; line-height: 1; margin: 4px 0 2px; color: var(--ink); }\n.pbl-tpl__file { font-size: 13px; color: var(--ink-2); margin: 0 0 6px; word-break: break-all; }\n.pbl-facts { margin: 0; padding-left: 18px; font-size: 14.5px; color: var(--ink); list-style: disc; }\n\n/* ready-made sets */\n.pbl-presets { margin-top: 8px; padding: 4px 16px 14px; border: 1.5px solid var(--rule); border-radius: 12px; background: var(--carbon-tint); }\n.pbl-presets .pbl-h3 { margin-top: 14px; }\n.pbl-preset-list { list-style: none; padding: 0; margin: 12px 0 0; display: grid; gap: 10px; }\n.pbl-preset { display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; padding: 12px 14px; border-radius: 10px; background: var(--paper); border: 1.5px solid var(--rule-soft); }\n.pbl-preset.is-on { border-color: var(--carbon); }\n.pbl-preset__txt { display: grid; gap: 3px; min-width: 0; flex: 1 1 260px; }\n.pbl-preset__txt b { color: var(--ink); font-size: 15.5px; }\n.pbl-preset__txt span { color: var(--ink-2); font-size: 13.5px; line-height: 1.4; }\n.pbl-preset__wait { color: var(--carbon) !important; font-weight: 600; }\n.pbl-preset__btns { display: flex; gap: 8px; flex-wrap: wrap; }\n.pbl-preset__btns .pb-btn { display: inline-flex; }\n.pbl-preset-save { margin-top: 14px; }\n.pbl-grow { flex: 1 1 220px; min-width: 0; }\n\n/* sizes */\n.pbl-chips { gap: 8px; }\n.pbl-chips .chip { height: 38px; min-width: 50px; justify-content: center; font-weight: 600; font-size: 14.5px; }\n.pbl-chart th, .pbl-chart td { vertical-align: middle; }\n.pbl-chart tbody th { font-weight: 700; color: var(--ink); font-size: 15px; padding: 6px 12px 6px 8px; }\n.pbl-chart .pb-select { min-width: 90px; }\n\n/* photos: the shade card */\n.pbl-shades { display: flex; gap: 12px; overflow-x: auto; padding: 2px 2px 14px; margin: -2px 0 14px; }\n.pbl-shade { flex: none; width: 106px; display: flex; flex-direction: column; background: var(--paper); border: 1px solid var(--rule); border-radius: 3px; padding: 0 0 8px; box-shadow: var(--shadow-sheet); }\n.pbl-shade__chip { display: block; height: 78px; margin-bottom: 7px; background: var(--sw, var(--desk-2)); clip-path: var(--pbl-pinked-top); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .08); }\n.pbl-shade__chip.is-blank, .pbl-card__swatch.is-blank { background: repeating-linear-gradient(135deg, var(--desk-2) 0 7px, var(--rule) 7px 8px); }\n.pbl-shade__name { font-weight: 600; font-size: 14.5px; line-height: 1.2; padding: 0 9px; color: var(--ink); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }\n.pbl-shade__meesho { font-size: 12.5px; color: var(--ink-2); padding: 0 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.pbl-shade__meesho.is-missing { color: var(--red); font-weight: 600; }\n.pbl-selbar { position: sticky; top: calc(64px + env(safe-area-inset-top, 0px)); z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin: 14px 0; padding: 7px 7px 7px 16px; border-radius: 10px; background: var(--btn-bg); color: var(--btn-fg); font-size: 14.5px; box-shadow: var(--shadow-pop); }\n.pbl-selbar .pb-btn--ghost { color: var(--btn-fg); display: inline-flex; }\n.pbl-selbar .pb-btn--ghost:hover:not(:disabled) { background: rgba(255, 255, 255, .18); color: var(--btn-fg); }\n@media (width >= 1024px) { .pbl-selbar { top: 12px; } }\n.pbl-colours { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr)); gap: 16px; margin-top: 16px; }\n.pbl-card { border: 1.5px solid var(--rule); border-radius: 12px; background: var(--paper); overflow: hidden; min-width: 0; }\n.pbl-card__swatch { height: 22px; background: var(--sw, var(--desk-2)); clip-path: var(--pbl-pinked-bottom); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .06); }\n.pbl-card__body { padding: 8px 14px 14px; }\n.pbl-card__head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 34px; gap: 12px; align-items: end; }\n.pbl-card__cat { margin-top: 10px; }\n.pbl-x { width: 34px; height: 34px; border-radius: 50%; border: 1.5px solid var(--rule); background: var(--paper); color: var(--ink-3); font-size: 19px; line-height: 1; display: grid; place-items: center; cursor: pointer; }\n.pbl-x:hover { color: var(--red); border-color: var(--red); }\n.pbl-slots { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }\n.pbl-slot-wrap { position: relative; min-width: 0; }\n.pbl-slot { position: relative; width: 100%; aspect-ratio: 3 / 4; border: 1.5px dashed var(--rule); border-radius: 8px; background: var(--carbon-tint); display: flex; align-items: center; justify-content: center; padding: 0; overflow: hidden; cursor: pointer; color: var(--ink-3); }\n.pbl-slot.is-filled { border-style: solid; cursor: grab; background: var(--desk-2); }\n.pbl-slot img { width: 100%; height: 100%; object-fit: cover; display: block; }\n.pbl-slot__empty { font-size: 14px; font-weight: 600; }\n.pbl-slot__tag { position: absolute; left: 6px; bottom: 6px; background: rgba(20, 16, 40, .72); color: #fff; font-size: 12px; font-weight: 600; padding: 0 8px; border-radius: 999px; line-height: 20px; }\n.pbl-slot.is-target { border-color: var(--focus); border-style: dashed; color: var(--focus); }\n.pbl-slot.is-filled.is-target { border-style: solid; }\n.pbl-slot.is-selected, .pbl-pic.is-selected { outline: 3px solid var(--focus); outline-offset: 2px; }\n.pbl-slot.is-over, .pbl-tray.is-over { border-color: var(--carbon); background: var(--carbon-soft); }\n.pbl-slot.is-dragging, .pbl-pic.is-dragging { opacity: .45; }\n.pbl-slot__x { position: absolute; top: 5px; right: 5px; width: 28px; height: 28px; border-radius: 50%; border: 0; background: rgba(20, 16, 40, .7); color: #fff; font-size: 16px; line-height: 1; display: grid; place-items: center; cursor: pointer; }\n.pbl-slot__x:hover { background: var(--red); }\n.pbl-badge { position: absolute; top: 6px; left: 6px; background: var(--amber); color: #fff; font-size: 11px; font-weight: 700; padding: 0 6px; border-radius: 5px; line-height: 18px; }\n.pbl-nothumb { font-size: 12.5px; font-weight: 700; color: var(--ink-3); }\n.pbl-tray { margin-top: 20px; border: 1.5px dashed var(--rule); border-radius: 12px; padding: 12px 16px 14px; background: var(--carbon-tint); }\n.pbl-tray__head { display: flex; align-items: baseline; gap: 10px; }\n.pbl-tray__head .pbl-h3 { margin: 6px 0 0; }\n.pbl-tray__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 12px; margin-top: 8px; }\n.pbl-tphoto { min-width: 0; }\n.pbl-pic { position: relative; width: 100%; aspect-ratio: 3 / 4; border: 1px solid var(--rule); border-radius: 8px; overflow: hidden; padding: 0; background: var(--paper); cursor: pointer; display: grid; place-items: center; }\n.pbl-pic img { width: 100%; height: 100%; object-fit: cover; }\n.pbl-nm { display: block; font-size: 12px; color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 3px; }\n.pbl-cats { margin-top: 28px; border-top: 1px solid var(--rule-soft); }\n.pbl-cat { display: grid; grid-template-columns: 98px minmax(0, 1fr) auto; gap: 18px; align-items: start; padding: 14px 0; border-bottom: 1px solid var(--rule-soft); }\n.pbl-cat .pbl-grid { grid-template-columns: repeat(auto-fill, minmax(min(180px, 100%), 1fr)); gap: 12px 18px; }\n.pbl-placement { max-width: 440px; margin-top: 14px; }\n\n/* links */\n.pbl-paste .pbl-ta { min-height: 96px; border: 1.5px solid var(--rule); border-radius: var(--r-ctl); padding: 10px 12px; background: var(--paper); }\n.pbl-paste .pbl-ta:focus { border-color: var(--carbon); }\n.pbl-links td { vertical-align: middle; }\n.pbl-links .pb-input { min-width: 230px; }\n.pbl-num { color: var(--ink-3); font-weight: 700; width: 34px; }\n.pbl-st { width: 1%; }\n.pbl-ph { display: flex; align-items: center; gap: 10px; min-width: 190px; max-width: 290px; white-space: normal; }\n.pbl-ph img, .pbl-ph .pbl-nothumb { width: 40px; height: 54px; object-fit: cover; border-radius: 5px; flex: none; background: var(--desk-2); display: grid; place-items: center; }\n.pbl-ph__name { font-weight: 600; font-size: 14px; color: var(--ink); word-break: break-all; line-height: 1.25; }\n.pbl-ph__where { font-size: 12.5px; color: var(--ink-2); }\n.pbl-open { display: inline-block; margin-top: 3px; font-size: 13px; }\n.pbl-pill-order { background: var(--yellow); color: #5c3b00; }\n\n/* download */\n.pbl-issues { list-style: none; padding: 0; margin: 10px 0; display: grid; gap: 8px; }\n.pbl-issues li { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 7px 7px 7px 14px; border-radius: 10px; font-size: 14.5px; color: var(--ink); }\n.pbl-issues li.is-error { background: var(--red-soft); }\n.pbl-issues li.is-warn { background: var(--carbon-tint); border: 1px solid var(--rule); }\n.pbl-issues li.is-more { color: var(--ink-2); }\n.pbl-issues .pb-btn { flex: none; display: inline-flex; }\n.pbl-preview { max-height: 460px; overflow: auto; border: 1px solid var(--rule-soft); border-radius: 10px; }\n.pbl-preview table { min-width: 780px; }\n.pbl-preview th { position: sticky; top: 0; background: var(--paper); z-index: 1; }\n.pbl-next { margin-top: 24px; padding: 16px 18px; border-radius: 12px; background: var(--carbon-tint); }\n.pbl-next .pb-btn { display: inline-flex; }\n\n/* toasts & busy (same look as PakkaBill's own) */\n.pbl-toasts { position: fixed; left: 50%; bottom: calc(84px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); z-index: 91; pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 8px; width: min(92vw, 460px); }\n@media (width >= 1024px) { .pbl-toasts { bottom: 28px; } }\n.pbl-busy { position: fixed; inset: 0; display: none; place-items: center; background: rgba(20, 16, 40, .25); z-index: 95; }\n.pbl-busy.is-on { display: grid; }\n.pbl-busy > div { background: var(--paper); color: var(--ink); border: 1px solid var(--rule); border-radius: 12px; padding: 16px 22px; font-weight: 600; display: flex; align-items: center; gap: 12px; box-shadow: var(--shadow-pop); }\n.pbl-busy > div::before { content: \"\"; width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--rule); border-top-color: var(--btn-bg); animation: pbl-spin .8s linear infinite; }\n@keyframes pbl-spin { to { transform: rotate(360deg); } }\n\n/* phones */\n@media (width < 1024px) {\n  .pbl-step .s { display: none; }\n  .pbl-step { height: 42px; padding: 0 14px 0 6px; }\n  .pbl-step .n { width: 28px; height: 28px; }\n}\n@media (width < 720px) {\n  .pbl-panel { padding: 16px 14px 14px; }\n  .pbl-summary { font-size: 30px; }\n  .pbl-card__head { grid-template-columns: minmax(0, 1fr) 34px; }\n  .pbl-card__head > .pb-field:nth-child(2) { grid-column: 1; grid-row: 2; }\n  .pbl-cat { grid-template-columns: 84px minmax(0, 1fr); }\n  .pbl-cat > .pbl-x { grid-column: 2; justify-self: end; }\n  .pbl-links thead { display: none; }\n  .pbl-links tr { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 6px 8px; padding: 10px 4px; border-bottom: 1px solid var(--rule-soft); }\n  .pbl-links td { border: 0; padding: 0; }\n  .pbl-links td.pbl-num { grid-row: 1 / span 3; }\n  .pbl-links .pb-input { min-width: 0; }\n  .pbl-nav .pb-btn--primary { flex: 1; }\n  .pbl-big { width: 100%; }\n}\n@media (prefers-reduced-motion: reduce) { .pbl *, .pbl-busy * { animation: none !important; transition: none !important; } }\n";

/* ======================================================= engine */

/* =========================================================================
   Core engine (no UI): template reading, photo names, links, rows, writer
   ========================================================================= */

const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS_PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
const NS_XML = 'http://www.w3.org/XML/1998/namespace';

const uid = () => Math.random().toString(36).slice(2, 10);
const pad2 = n => String(n).padStart(2, '0');
const IMG_EXT = /\.(jpe?g|png|webp|heic|heif|gif|bmp|tiff?|avif)$/i;
const normKey = s => String(s || '').toLowerCase().replace(IMG_EXT, '').replace(/[^a-z0-9]+/g, '');
const alnum = s => String(s || '').replace(/[^A-Za-z0-9]+/g, '');
const natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
const VIEWS = ['front', 'back', 'side'];

function colToIdx(col) { let n = 0; for (const ch of col) n = n * 26 + (ch.charCodeAt(0) - 64); return n; }
function idxToCol(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function splitRef(ref) { const m = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(String(ref).toUpperCase()); return m ? { col: m[1], row: +m[2] } : null; }

function parseXml(str) {
  const doc = new DOMParser().parseFromString(str, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Part of this file is damaged. Download the template again from Meesho.');
  return doc;
}
function serializeXml(doc) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/, '');
}
const kids = (el, name) => { const out = []; for (const c of el.children) if (c.localName === name) out.push(c); return out; };
const kid = (el, name) => { for (const c of el.children) if (c.localName === name) return c; return null; };

function filenameFromUrl(u) {
  let s = String(u).split(/[?#]/)[0];
  s = s.substring(s.lastIndexOf('/') + 1);
  try { s = decodeURIComponent(s); } catch (e) { /* keep raw */ }
  return s;
}
function isNumericText(s) { return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(String(s).trim()); }

/* ---------------------------------------------------------------- cells */

function readSharedStrings(doc) {
  const out = [];
  for (const si of doc.getElementsByTagNameNS(NS_MAIN, 'si')) {
    let s = '';
    for (const t of si.getElementsByTagNameNS(NS_MAIN, 't')) {
      if (t.parentNode && t.parentNode.localName === 'rPh') continue;
      s += t.textContent;
    }
    out.push(s);
  }
  return out;
}

function cellText(c, sst) {
  const t = c.getAttribute('t');
  if (t === 's') { const v = kid(c, 'v'); return v ? (sst[+v.textContent] || '') : ''; }
  if (t === 'inlineStr') {
    const is = kid(c, 'is'); if (!is) return '';
    let s = ''; for (const tt of is.getElementsByTagNameNS(NS_MAIN, 't')) s += tt.textContent; return s;
  }
  const v = kid(c, 'v');
  if (!v) return '';
  const raw = v.textContent;
  if ((t === null || t === 'n') && raw !== '' && !isNaN(+raw)) return String(+(+raw).toPrecision(15));
  return raw;
}

/** Visit every cell, coping with rows/cells that leave out their "r" address. */
function forEachCell(doc, fn, opts) {
  opts = opts || {};
  const sd = doc.getElementsByTagNameNS(NS_MAIN, 'sheetData')[0];
  if (!sd) return;
  let lastRow = 0;
  for (const row of kids(sd, 'row')) {
    const r = row.hasAttribute('r') ? +row.getAttribute('r') : lastRow + 1;
    lastRow = r;
    if (opts.minRow && r < opts.minRow) continue;
    if (opts.maxRow && r > opts.maxRow) break;
    let lastCol = 0;
    for (const c of kids(row, 'c')) {
      const R = c.getAttribute('r') ? splitRef(c.getAttribute('r')) : null;
      let col;
      if (R) { col = R.col; lastCol = colToIdx(col); } else { lastCol++; col = idxToCol(lastCol); }
      fn(c, col, r);
    }
  }
}

/** { 'A1': text } for non-empty cells; opts.types gets 'n' | 's' | 'b' | 'e' per cell. */
function sheetCells(doc, sst, opts) {
  opts = opts || {};
  const map = {};
  forEachCell(doc, (c, col, r) => {
    if (opts.skipFormulas && kid(c, 'f')) return;
    const txt = cellText(c, sst);
    if (txt === '') return;
    map[col + r] = txt;
    if (opts.types) {
      const t = c.getAttribute('t');
      opts.types[col + r] = (t === 's' || t === 'inlineStr' || t === 'str') ? 's' : (t === 'b' || t === 'e') ? t : 'n';
    }
  }, opts);
  return map;
}

/* ---------------------------------------------------------------- template */

function roleFor(name) {
  const n = name.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!n) return 'skip';
  if (n.startsWith('error')) return 'skip';
  if (n === 'product name') return 'name';
  if (n === 'variation') return 'size';
  if (n === 'meesho price') return 'price';
  if (n.includes('returns price')) return 'returns';
  if (n === 'mrp') return 'mrp';
  if (n === 'color' || n === 'colour') return 'color';
  if (/^image\s*\d/.test(n)) return 'image';
  if (n.includes('style id')) return 'style';
  if (n === 'sku id' || n === 'sku') return 'sku';
  if (n === 'group id') return 'group';
  if (/ size$/.test(n)) return 'measure';
  return 'generic';
}

/**
 * Read a Meesho category template. The returned schema drives both the form
 * and the writer, so any category keeps working as long as Meesho keeps the
 * same sheet layout (field names in row 3, data from row 5).
 */
async function loadTemplate(bytes) {
  if (typeof JSZip === 'undefined') throw new Error('The Excel engine did not load. Check your internet connection and reload the page.');
  let zip;
  try { zip = await JSZip.loadAsync(bytes); } catch (e) { throw new Error('This is not an Excel (.xlsx) file.'); }
  const need = p => { const f = zip.file(p); if (!f) throw new Error('This file is not a Meesho template (missing ' + p + ').'); return f.async('string'); };
  const wb = parseXml(await need('xl/workbook.xml'));
  const rels = parseXml(await need('xl/_rels/workbook.xml.rels'));
  const relMap = {}; let sstPath = null;
  for (const r of rels.getElementsByTagNameNS(NS_PKG, 'Relationship')) {
    const target = r.getAttribute('Target') || '';
    const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
    relMap[r.getAttribute('Id')] = path;
    if (/\/sharedStrings$/.test(r.getAttribute('Type') || '')) sstPath = path;
  }
  const sheets = [];
  for (const s of wb.getElementsByTagNameNS(NS_MAIN, 'sheet')) {
    const rid = s.getAttributeNS(NS_REL, 'id') || s.getAttribute('r:id');
    sheets.push({ name: s.getAttribute('name') || '', path: relMap[rid], state: s.getAttribute('state') || 'visible' });
  }
  const sst = sstPath && zip.file(sstPath) ? readSharedStrings(parseXml(await zip.file(sstPath).async('string'))) : [];

  const fill = sheets.find(s => /fill\s*this/i.test(s.name));
  if (!fill) throw new Error('This file has no "Fill this" sheet. Download the category template again from the Meesho supplier panel.');
  const fillDoc = parseXml(await need(fill.path));

  // ---- dropdown lists
  const definedNames = {};
  for (const dn of wb.getElementsByTagNameNS(NS_MAIN, 'definedName')) definedNames[(dn.getAttribute('name') || '').toLowerCase()] = dn.textContent;
  const cache = {};
  async function sheetData(name) {
    const key = String(name).toLowerCase();
    if (cache[key]) return cache[key];
    const s = sheets.find(x => x.name.toLowerCase() === key);
    if (!s || !s.path) return null;
    const doc = s === fill ? fillDoc : parseXml(await need(s.path));
    const types = {};
    return (cache[key] = { doc, cells: sheetCells(doc, sst, { types }), types });
  }
  async function listOptions(f1) {
    let f = String(f1 || '').trim().replace(/^=/, '');
    if (!f) return null;
    if (/^".*"$/.test(f)) {
      const opts = f.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
      return { options: [...new Set(opts)], numeric: opts.length > 0 && opts.every(isNumericText) };
    }
    if (definedNames[f.toLowerCase()]) f = definedNames[f.toLowerCase()].trim().replace(/^=/, '');
    let sheetName, c1, r1, c2, r2;
    const m = /^(?:'((?:[^']|'')+)'|([^!]+))!\$?([A-Z]{1,3})\$?(\d+)(?::\$?([A-Z]{1,3})\$?(\d+))?$/.exec(f);
    if (m) { sheetName = m[1] ? m[1].replace(/''/g, "'") : m[2]; c1 = m[3]; r1 = +m[4]; c2 = m[5] || c1; r2 = m[6] ? +m[6] : r1; }
    else {
      const m2 = /^\$?([A-Z]{1,3})\$?(\d+)(?::\$?([A-Z]{1,3})\$?(\d+))?$/.exec(f);
      if (!m2) return null;
      sheetName = fill.name; c1 = m2[1]; r1 = +m2[2]; c2 = m2[3] || c1; r2 = m2[4] ? +m2[4] : r1;
    }
    const data = await sheetData(sheetName);
    if (!data) return null;
    const opts = []; let allNum = true;
    for (let ci = colToIdx(c1); ci <= colToIdx(c2); ci++) {
      for (let r = r1; r <= r2; r++) {
        const ref = idxToCol(ci) + r; const v = data.cells[ref];
        if (v == null || String(v).trim() === '') continue;
        opts.push(String(v).trim()); if (data.types[ref] !== 'n') allNum = false;
      }
    }
    return { options: [...new Set(opts)], numeric: opts.length > 0 && allNum };
  }

  const dvByCol = {}; const startCount = {}; let listEnd = Infinity;
  for (const dv of [...fillDoc.getElementsByTagNameNS('*', 'dataValidation')]) {
    const type = dv.getAttribute('type') || 'any';
    const f1El = kid(dv, 'formula1');
    const f1 = f1El ? f1El.textContent.trim() : '';
    let sq = dv.getAttribute('sqref') || '';
    if (!sq) { const s = kid(dv, 'sqref'); if (s) sq = s.textContent; }
    let info = null;
    if (type === 'list') { try { info = await listOptions(f1); } catch (e) { info = null; } }
    for (const part of sq.trim().split(/\s+/)) {
      const [a, b] = part.split(':'); const A = splitRef(a), B = splitRef(b || a);
      if (!A || !B) continue;
      startCount[A.row] = (startCount[A.row] || 0) + 1;
      if (type === 'list') listEnd = Math.min(listEnd, B.row);
      for (let c = colToIdx(A.col); c <= colToIdx(B.col); c++) {
        const col = idxToCol(c);
        if (dvByCol[col]) continue;
        const rule = { type, operator: dv.getAttribute('operator') || '', f1 };
        if (type === 'list') { rule.options = info && info.options.length ? info.options : null; rule.numericOptions = !!(info && info.numeric); }
        dvByCol[col] = rule;
      }
    }
  }
  let firstRow = 5;
  const starts = Object.entries(startCount).sort((a, b) => b[1] - a[1]);
  if (starts.length && +starts[0][0] >= 3) firstRow = +starts[0][0];
  const maxRows = Math.max(1, Math.min(300, (isFinite(listEnd) && listEnd >= firstRow ? listEnd : firstRow + 299) - firstRow + 1));

  // ---- header rows: group label (row 2), field name + help (row 3), notes (row 4)
  const head = sheetCells(fillDoc, sst, { maxRow: firstRow - 1 });
  const mergeOf = {};
  for (const mc of fillDoc.getElementsByTagNameNS(NS_MAIN, 'mergeCell')) {
    const [a, b] = (mc.getAttribute('ref') || '').split(':'); const A = splitRef(a), B = splitRef(b || a);
    if (!A || !B || A.row >= firstRow) continue;
    for (let r = A.row; r <= B.row; r++) for (let c = colToIdx(A.col); c <= colToIdx(B.col); c++) mergeOf[idxToCol(c) + r] = a;
  }
  const hv = ref => head[ref] != null ? head[ref] : (mergeOf[ref] && head[mergeOf[ref]] != null ? head[mergeOf[ref]] : '');

  const dim = fillDoc.getElementsByTagNameNS(NS_MAIN, 'dimension')[0];
  let lastCol = 0;
  if (dim) { const last = (dim.getAttribute('ref') || '').split(':').pop(); const R = splitRef(last); if (R) lastCol = colToIdx(R.col); }
  Object.keys(head).forEach(ref => { const R = splitRef(ref); if (R) lastCol = Math.max(lastCol, colToIdx(R.col)); });

  const columns = [];
  for (let i = 1; i <= lastCol; i++) {
    const col = idxToCol(i);
    const r2 = firstRow >= 4 ? hv(col + (firstRow - 3)) : '';
    const r3 = hv(col + (firstRow - 2)), r4 = head[col + (firstRow - 1)] || '';
    const lines = String(r3).split('\n').map(s => s.trim()).filter(Boolean);
    const name = lines[0] || '';
    const desc = lines.slice(1).join(' ');
    if (!name || /^fields/i.test(name) || /field names/i.test(r2)) continue;
    const system = /system generated/i.test(r4) || /system use/i.test(r3) || /filled by meesho/i.test(r2);
    const role = system ? 'skip' : roleFor(name);
    const rule = dvByCol[col] || null;
    let kind = 'text';
    if (rule) {
      if (rule.type === 'list' && rule.options) kind = 'list';
      else if (rule.type === 'whole') kind = 'int';
      else if (rule.type === 'decimal') kind = 'decimal';
      else if (rule.type === 'custom' && /MOD\(/i.test(rule.f1)) kind = 'price';
    }
    columns.push({
      col, idx: i, name, desc, required: /compulsory|mandatory/i.test(r2), system, role, kind,
      options: kind === 'list' ? rule.options : null, numericOptions: !!(rule && rule.numericOptions)
    });
  }
  const byRole = {};
  for (const c of columns) {
    if (c.role === 'image' || c.role === 'measure' || c.role === 'generic') (byRole[c.role] = byRole[c.role] || []).push(c);
    else if (c.role !== 'skip' && !byRole[c.role]) byRole[c.role] = c;
  }
  for (const r of ['name', 'size', 'price', 'mrp', 'color']) {
    if (!byRole[r]) throw new Error('This template has no "' + ({ name: 'Product Name', size: 'Variation', price: 'Meesho Price', mrp: 'MRP', color: 'Color' })[r] + '" column. Is it a Meesho category template?');
  }
  if (!byRole.image || !byRole.image.length) throw new Error('This template has no image columns.');
  byRole.generic = byRole.generic || []; byRole.measure = byRole.measure || [];

  // ---- how Meesho stores each field (number or text): its Example Sheet shows it best
  const exType = {};
  try {
    const ex = sheets.find(s => /example/i.test(s.name));
    const d = ex ? await sheetData(ex.name) : null;
    if (d) {
      let best = 0, bestRow = 0;
      for (let r = 1; r <= 8; r++) {
        let hit = 0;
        for (const c of columns) { const t = String(d.cells[c.col + r] || '').split('\n')[0].trim().toLowerCase(); if (t && t === c.name.toLowerCase()) hit++; }
        if (hit > best) { best = hit; bestRow = r; }
      }
      if (best >= Math.min(5, columns.length)) {
        const seen = {};
        for (const ref of Object.keys(d.cells)) {
          const Rf = splitRef(ref);
          if (!Rf || Rf.row <= bestRow || Rf.row < firstRow) continue;
          if (!d.cells[byRole.name.col + Rf.row]) continue;
          (seen[Rf.col] = seen[Rf.col] || new Set()).add(d.types[ref]);
        }
        for (const [col, set] of Object.entries(seen)) if (set.size === 1) exType[col] = [...set][0];
      }
    }
  } catch (e) { /* optional */ }
  const TEXT_ROLES = ['name', 'image', 'style', 'sku', 'group'];
  for (const c of columns) {
    if (exType[c.col] === 'n' || exType[c.col] === 's') c.store = exType[c.col];
    else if (TEXT_ROLES.includes(c.role)) c.store = 's';
    else if (['price', 'mrp', 'returns'].includes(c.role) || ['price', 'int', 'decimal'].includes(c.kind)) c.store = 'n';
    else if (c.kind === 'list') c.store = c.numericOptions ? 'n' : 's';
    else c.store = 's';
  }

  // ---- category name / id / version for the badge
  const info = { category: fill.name.replace(/[-\s]*fill\s*this/i, '').trim() || 'Category', title: head['A1'] || '', id: '', version: '' };
  try {
    const ins = sheets.find(s => /instruction/i.test(s.name));
    const d = ins ? await sheetData(ins.name) : null;
    if (d) {
      for (const [ref, v] of Object.entries(d.cells)) {
        if (v === 'BASE') {
          const R = splitRef(ref); const i = colToIdx(R.col);
          const a = d.cells[idxToCol(i - 2) + R.row], b = d.cells[idxToCol(i - 1) + R.row];
          if (isNumericText(a)) info.id = a; if (isNumericText(b)) info.version = b;
          break;
        }
      }
    }
  } catch (e) { /* optional */ }

  // ---- values Meesho already put in the rows (a "prefilled" template)
  const prefill = { details: {}, sizes: [], chart: {}, price: '', mrp: '', productName: '', rows: 0 };
  try {
    const pre = sheetCells(fillDoc, sst, { minRow: firstRow, maxRow: firstRow + maxRows - 1, skipFormulas: true });
    const byRow = {};
    for (const [ref, v] of Object.entries(pre)) { const Rf = splitRef(ref); if (Rf) (byRow[Rf.row] = byRow[Rf.row] || {})[Rf.col] = String(v).trim(); }
    const rowNums = Object.keys(byRow).map(Number).sort((a, b) => a - b);
    prefill.rows = rowNums.length;
    const common = col => {
      const cnt = {};
      for (const r of rowNums) { const v = byRow[r][col]; if (v) cnt[v] = (cnt[v] || 0) + 1; }
      let best = '', n = 0; for (const [k, c] of Object.entries(cnt)) if (c > n) { best = k; n = c; }
      return best;
    };
    for (const c of byRole.generic) { const v = common(c.col); if (v && (!c.options || c.options.includes(v))) prefill.details[c.name] = v; }
    const sOpts = byRole.size.options;
    for (const r of rowNums) {
      const s = byRow[r][byRole.size.col];
      if (!s || (sOpts && !sOpts.includes(s))) continue;
      if (!prefill.sizes.includes(s)) prefill.sizes.push(s);
      const ch = prefill.chart[s] = prefill.chart[s] || {};
      for (const m of byRole.measure) { const v = byRow[r][m.col]; if (v && !ch[m.name] && (!m.options || m.options.includes(v))) ch[m.name] = v; }
    }
    if (sOpts) prefill.sizes.sort((a, b) => sOpts.indexOf(a) - sOpts.indexOf(b));
    const p = common(byRole.price.col), mm = common(byRole.mrp.col);
    if (isNumericText(p)) prefill.price = p;
    if (isNumericText(mm)) prefill.mrp = mm;
    prefill.productName = common(byRole.name.col);
  } catch (e) { /* optional */ }

  const schema = { fillPath: fill.path, fillName: fill.name, sstPath, firstRow, maxRows, columns, byRole };
  return { bytes, info, schema, prefill };
}

/* ------------------------------------------------------ formula evaluation */
/* Just enough of Excel to store correct cached results for Meesho's own
   formulas, e.g. =IF(C5>31,C5-31,""), so the file reads right everywhere. */

const BLANK = Object.freeze({ blank: true });
const isErr = v => !!(v && typeof v === 'object' && v.err);
const XErr = code => ({ err: code });

function evalFormula(src, getRef) {
  const toks = []; let i = 0; const s = src;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '"') {
      let j = i + 1, str = '';
      for (;;) { if (j >= s.length) throw new Error('bad string'); if (s[j] === '"') { if (s[j + 1] === '"') { str += '"'; j += 2; continue; } break; } str += s[j++]; }
      toks.push({ t: 'str', v: str }); i = j + 1; continue;
    }
    const two = s.substr(i, 2);
    if (two === '<=' || two === '>=' || two === '<>') { toks.push({ t: 'op', v: two }); i += 2; continue; }
    if ('(),'.includes(ch)) { toks.push({ t: ch }); i++; continue; }
    if ('+-*/&=<>'.includes(ch)) { toks.push({ t: 'op', v: ch }); i++; continue; }
    const rest = s.slice(i); let m;
    if ((m = /^\d+(\.\d+)?([eE][+-]?\d+)?/.exec(rest))) { toks.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    if ((m = /^\$?([A-Za-z]{1,3})\$?(\d+)(?![A-Za-z0-9_(!])/.exec(rest))) { toks.push({ t: 'ref', v: (m[1] + m[2]).toUpperCase() }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest))) {
      const w = m[0].toUpperCase(); i += m[0].length;
      if ((w === 'TRUE' || w === 'FALSE') && s[i] !== '(') toks.push({ t: 'bool', v: w === 'TRUE' });
      else toks.push({ t: 'fn', v: w.replace(/^_XLFN\./, '') });
      continue;
    }
    throw new Error('unsupported: ' + src);
  }
  let p = 0;
  const peek = () => toks[p];
  const isOp = (...ops) => peek() && peek().t === 'op' && ops.includes(peek().v);
  const expect = t => { const x = toks[p++]; if (!x || x.t !== t) throw new Error('expected ' + t); };
  function expr() { return cmp(); }
  function cmp() { let l = cat(); while (isOp('=', '<>', '<', '>', '<=', '>=')) { const op = toks[p++].v; l = { k: 'bin', op, l, r: cat() }; } return l; }
  function cat() { let l = add(); while (isOp('&')) { p++; l = { k: 'bin', op: '&', l, r: add() }; } return l; }
  function add() { let l = mul(); while (isOp('+', '-')) { const op = toks[p++].v; l = { k: 'bin', op, l, r: mul() }; } return l; }
  function mul() { let l = una(); while (isOp('*', '/')) { const op = toks[p++].v; l = { k: 'bin', op, l, r: una() }; } return l; }
  function una() { if (isOp('-', '+')) { const op = toks[p++].v; const e = una(); return op === '-' ? { k: 'neg', e } : e; } return prim(); }
  function prim() {
    const t = toks[p++];
    if (!t) throw new Error('unexpected end');
    if (t.t === 'num' || t.t === 'str' || t.t === 'bool') return { k: 'lit', v: t.v };
    if (t.t === 'ref') return { k: 'ref', v: t.v };
    if (t.t === '(') { const e = expr(); expect(')'); return e; }
    if (t.t === 'fn') {
      expect('('); const args = [];
      if (peek() && peek().t === ')') { p++; return { k: 'fn', name: t.v, args }; }
      for (;;) { args.push(expr()); const n = toks[p++]; if (!n) throw new Error('unclosed'); if (n.t === ')') break; if (n.t !== ',') throw new Error('bad args'); }
      return { k: 'fn', name: t.v, args };
    }
    throw new Error('unexpected token');
  }
  const ast = expr();
  if (p !== toks.length) throw new Error('trailing tokens');

  const num = v => { if (isErr(v)) return v; if (v === BLANK) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; const t = String(v).trim(); return t !== '' && !isNaN(+t) ? +t : XErr('#VALUE!'); };
  const str = v => v === BLANK ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? String(+v.toPrecision(15)) : String(v);
  const truthy = v => { if (isErr(v)) return v; if (v === BLANK) return false; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; const u = String(v).toUpperCase(); if (u === 'TRUE') return true; if (u === 'FALSE') return false; return XErr('#VALUE!'); };
  const rank = v => typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2;
  function compare(op, a, b) {
    if (isErr(a)) return a; if (isErr(b)) return b;
    if (a === BLANK) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b === BLANK) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    let d;
    if (rank(a) !== rank(b)) d = rank(a) - rank(b);
    else if (typeof a === 'string') { const x = a.toLowerCase(), y = b.toLowerCase(); d = x < y ? -1 : x > y ? 1 : 0; }
    else d = (a > b) - (a < b);
    return { '=': d === 0, '<>': d !== 0, '<': d < 0, '>': d > 0, '<=': d <= 0, '>=': d >= 0 }[op];
  }
  function ev(n) {
    switch (n.k) {
      case 'lit': return n.v;
      case 'ref': return getRef(n.v);
      case 'neg': { const v = num(ev(n.e)); return isErr(v) ? v : -v; }
      case 'bin': {
        const a = ev(n.l), b = ev(n.r);
        if (n.op === '&') { if (isErr(a)) return a; if (isErr(b)) return b; return str(a) + str(b); }
        if ('+-*/'.includes(n.op)) {
          const x = num(a), y = num(b); if (isErr(x)) return x; if (isErr(y)) return y;
          if (n.op === '+') return x + y; if (n.op === '-') return x - y; if (n.op === '*') return x * y;
          return y === 0 ? XErr('#DIV/0!') : x / y;
        }
        return compare(n.op, a, b);
      }
      case 'fn': return fn(n.name, n.args);
    }
    throw new Error('bad node');
  }
  function fn(name, a) {
    switch (name) {
      case 'IF': { const c = truthy(ev(a[0])); if (isErr(c)) return c; if (c) return a.length > 1 ? ev(a[1]) : true; return a.length > 2 ? ev(a[2]) : false; }
      case 'IFERROR': { const v = ev(a[0]); return isErr(v) ? ev(a[1]) : v; }
      case 'AND': case 'OR': {
        let acc = name === 'AND';
        for (const x of a) { const t = truthy(ev(x)); if (isErr(t)) return t; acc = name === 'AND' ? acc && t : acc || t; }
        return acc;
      }
      case 'NOT': { const t = truthy(ev(a[0])); return isErr(t) ? t : !t; }
      case 'ISBLANK': return a[0].k === 'ref' ? getRef(a[0].v) === BLANK : false;
      case 'ISNUMBER': return typeof ev(a[0]) === 'number';
      case 'ISERROR': return isErr(ev(a[0]));
      case 'SUM': case 'MIN': case 'MAX': {
        const vals = a.map(ev).filter(v => typeof v === 'number');
        if (name === 'SUM') return vals.reduce((x, y) => x + y, 0);
        if (!vals.length) return 0; return name === 'MIN' ? Math.min(...vals) : Math.max(...vals);
      }
      case 'ABS': { const v = num(ev(a[0])); return isErr(v) ? v : Math.abs(v); }
      case 'ROUND': { const v = num(ev(a[0])), d = num(a[1] ? ev(a[1]) : 0); if (isErr(v)) return v; if (isErr(d)) return d; const f = Math.pow(10, d); return Math.round(v * f) / f; }
      case 'LEN': return str(ev(a[0])).length;
      case 'TRIM': return str(ev(a[0])).trim().replace(/\s+/g, ' ');
      case 'VALUE': return num(ev(a[0]));
      case 'CONCATENATE': case 'CONCAT': return a.map(x => str(ev(x))).join('');
    }
    throw new Error('unsupported function ' + name);
  }
  const out = ev(ast);
  return out === BLANK ? 0 : out;
}

/** Move the relative references of a shared formula to another cell. */
function shiftFormula(f, dRow, dCol) {
  let out = '', i = 0;
  while (i < f.length) {
    if (f[i] === '"') {
      let j = i + 1;
      while (j < f.length) { if (f[j] === '"') { if (f[j + 1] === '"') { j += 2; continue; } break; } j++; }
      out += f.slice(i, j + 1); i = j + 1; continue;
    }
    const prev = i > 0 ? f[i - 1] : '';
    const m = /^(\$?)([A-Z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/.exec(f.slice(i));
    if (m && !/[A-Za-z0-9_.]/.test(prev)) {
      const col = m[1] ? m[2] : idxToCol(colToIdx(m[2]) + dCol);
      const row = m[3] ? m[4] : String(+m[4] + dRow);
      out += m[1] + col + m[3] + row; i += m[0].length; continue;
    }
    out += f[i]; i++;
  }
  return out;
}

/* ------------------------------------------------------- colours & names */

const COLOUR_SYNONYMS = {
  wine: 'Wine', burgundy: 'Wine', maroon: 'Maroon', darkmaroon: 'Maroon', black: 'Black', white: 'White',
  grey: 'Grey', gray: 'Grey', greymelange: 'Grey Melange', beige: 'Beige', red: 'Red', cherryred: 'Red', tomatored: 'Red', carrotred: 'Red',
  pink: 'Pink', ranipink: 'Pink', rani: 'Pink', magenta: 'Magenta', fuchsia: 'Pink', fuschia: 'Pink', hotpink: 'Pink', babypink: 'Pink',
  lightpink: 'Pink', onionpink: 'Pink', dustypink: 'Pink', rosepink: 'Pink', gajri: 'Pink', gajari: 'Pink',
  bottlegreen: 'Bottle Green', darkgreen: 'Dark Green', green: 'Green', parrotgreen: 'Green', lightgreen: 'Green', emeraldgreen: 'Green',
  mintgreen: 'Mint Green', mint: 'Mint Green', pista: 'Mint Green', pistagreen: 'Mint Green', pistachio: 'Mint Green',
  sage: 'Mint Green', sagegreen: 'Mint Green', seagreen: 'Mint Green', ramagreen: 'Teal', mehendi: 'Olive', mehndi: 'Olive',
  mehendigreen: 'Olive', mehndigreen: 'Olive', olive: 'Olive', olivegreen: 'Olive',
  blue: 'Blue', royalblue: 'Blue', powderblue: 'Blue', lightblue: 'Blue', babyblue: 'Blue', navy: 'Navy Blue', navyblue: 'Navy Blue',
  darkblue: 'Navy Blue', skyblue: 'Aqua Blue', aqua: 'Aqua Blue', aquablue: 'Aqua Blue', turquoise: 'Aqua Blue', firozi: 'Aqua Blue',
  ferozi: 'Aqua Blue', teal: 'Teal', peacockblue: 'Teal', peacockgreen: 'Teal',
  purple: 'Purple', violet: 'Purple', jamuni: 'Purple', plum: 'Purple', lavender: 'Lavender', lavendar: 'Lavender', lilac: 'Lavender', mauve: 'Lavender',
  yellow: 'Yellow', lemon: 'Lemon Yellow', lemonyellow: 'Lemon Yellow', mustard: 'Mustard', mustardyellow: 'Mustard', haldi: 'Mustard',
  gold: 'Gold', golden: 'Gold', rosegold: 'Gold', orange: 'Orange', carrot: 'Orange', peach: 'Peach', coral: 'Coral', rust: 'Rust', copper: 'Rust',
  brown: 'Brown', coffee: 'Brown', chocolate: 'Brown', chiku: 'Brown', chikoo: 'Brown', cream: 'Cream', offwhite: 'Cream', ivory: 'Cream',
  khaki: 'Khaki', nude: 'Nude', silver: 'Silver', multicolor: 'Multicolor', multicolour: 'Multicolor', multi: 'Multicolor', metallic: 'Metallic'
};
const VIEW_WORDS = { front: 'front', frontview: 'front', back: 'back', backview: 'back', rear: 'back', side: 'side', sideview: 'side', left: 'side', right: 'side', profile: 'side' };
const SET_WORDS = new Set(['set', 'collage', 'combo', 'catalog', 'catalogue', 'cover', 'group', 'mix', 'all']);

/** normalised colour word -> Meesho colour ('' when Meesho has no match). */
function colourDict(options) {
  const d = {};
  const opts = options || [];
  const lower = new Map(opts.map(o => [o.toLowerCase(), o]));
  const pick = name => {
    const l = name.toLowerCase();
    if (lower.has(l)) return lower.get(l);
    if (l === 'lavender' && lower.has('lavendar')) return lower.get('lavendar');
    const last = l.split(' ').pop();
    if (last !== l && lower.has(last)) return lower.get(last);
    return '';
  };
  for (const [k, v] of Object.entries(COLOUR_SYNONYMS)) d[k] = pick(v);
  for (const o of opts) { const k = normKey(o); if (k.length >= 3) d[k] = o; }
  return d;
}

function tokenizeName(stem) {
  const toks = [];
  stem.split(/_+/).forEach((seg, si) => {
    for (const part of seg.split(/[\s\-.,()[\]+&@#]+/)) {
      if (!part) continue;
      const pieces = part.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Za-z])(\d)/g, '$1 $2').replace(/(\d)([A-Za-z])/g, '$1 $2').split(' ');
      for (const pc of pieces) if (pc) toks.push({ raw: pc, norm: pc.toLowerCase(), seg: si });
    }
  });
  return toks;
}
const titleCase = words => words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');

/** Work out what a photo shows from its file name. */
function classifyName(filename, dict) {
  const stem = String(filename).replace(/\.[^.\/]+$/, '');
  const toks = tokenizeName(stem);
  const hits = [];
  for (let i = 0; i < toks.length;) {
    let hit = null;
    for (let len = Math.min(3, toks.length - i); len >= 1; len--) {
      const key = toks.slice(i, i + len).map(t => t.norm).join('');
      if (Object.prototype.hasOwnProperty.call(dict, key)) { hit = { key, label: titleCase(toks.slice(i, i + len).map(t => t.raw)), meesho: dict[key], seg: toks[i].seg }; i += len; break; }
    }
    if (!hit) i++; else if (!hits.some(h => h.key === hit.key)) hits.push(hit);
  }
  const views = toks.map(t => VIEW_WORDS[t.norm]).filter(Boolean);
  const setWord = toks.some(t => SET_WORDS.has(t.norm));
  let colours = hits;
  const segCount = {};
  hits.forEach(h => { segCount[h.seg] = (segCount[h.seg] || 0) + 1; });
  const best = Object.entries(segCount).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] >= 2) colours = hits.filter(h => String(h.seg) === best[0]);
  if (colours.length >= 2 || (setWord && !views.length)) return { type: 'set', colours };
  if (colours.length === 1) return { type: 'colour', colour: colours[0], view: views[0] || null };
  return { type: 'unknown', view: views[0] || null };
}

/* ----------------------------------------------------------- size chart */

function sizeNumber(label) { const m = /^(\d+(?:\.\d+)?)/.exec(String(label).trim()); return m ? +m[1] : null; }
function nearestOption(options, target) {
  if (!options || target == null) return '';
  const want = String(target);
  if (options.includes(want)) return want;
  let best = '', bd = Infinity;
  for (const o of options) { if (!isNumericText(o)) continue; const d = Math.abs(+o - target); if (d < bd) { bd = d; best = o; } }
  return bd <= 1 ? best : '';
}
/** A typical readymade-blouse chart, only a starting point the seller checks. */
function typicalMeasure(measureName, sizeLabel, options) {
  const n = measureName.toLowerCase();
  const free = /(\d+)\s*-\s*(\d+)/.exec(sizeLabel);
  const s = sizeNumber(sizeLabel);
  if (/bust|chest/.test(n)) {
    if (free && /free/i.test(sizeLabel)) { const r = free[1] + '-' + free[2]; if (options.includes(r)) return r; }
    return s != null ? nearestOption(options, s) : '';
  }
  if (s == null || free) return '';
  if (/waist/.test(n)) return nearestOption(options, s - 4);
  if (/shoulder/.test(n)) return nearestOption(options, Math.round((13.5 + (s - 32) / 4) * 2) / 2);
  if (/length/.test(n)) return nearestOption(options, s <= 30 ? 13 : s <= 32 ? 13.5 : s <= 36 ? 14 : s <= 40 ? 14.5 : s <= 44 ? 15 : s <= 48 ? 15.5 : 16);
  return '';
}

function sizeCode(label) {
  const t = String(label);
  if (/free/i.test(t)) return 'FS' + alnum(t.replace(/free[- ]?size:?/i, ''));
  return alnum(t.replace(/alterable/i, 'A')).toUpperCase();
}

/* -------------------------------------------------------------- links */

function extractLinks(text) {
  const out = []; const re = /https?:\/\/[^\s"'<>,;|)\]]+/gi; let m;
  while ((m = re.exec(String(text)))) out.push(m[0].replace(/[.)\]]+$/, '').replace(/&amp;/g, '&'));
  return out;
}

/** Links in the order pasted, each with the line it came from. */
function parseLinkText(text) {
  const out = []; const seen = new Set();
  for (const line of String(text).split(/\r?\n/)) {
    const urls = extractLinks(line);
    for (const u of urls) { if (seen.has(u)) continue; seen.add(u); out.push({ url: u, line, many: urls.length > 1 }); }
  }
  return out;
}

/** Pair links with photos: file name inside the link first, then a file name written on the same line. */
function matchLinks(entries, photos) {
  const stems = photos.map(p => ({ key: p.key, stem: normKey(p.name) })).filter(p => p.stem);
  const taken = new Set(); const pairs = []; const unmatched = [];
  const longestUnique = list => {
    if (!list.length) return null;
    list.sort((a, b) => b.stem.length - a.stem.length);
    return list.length === 1 || list[0].stem.length > list[1].stem.length ? list[0] : null;
  };
  for (const e of entries) {
    const fk = normKey(filenameFromUrl(e.url));
    let m = stems.find(p => p.stem === fk && !taken.has(p.key)) || null, how = 'name';
    if (!m && fk.length >= 5) {
      m = longestUnique(stems.filter(p => !taken.has(p.key) && p.stem.length >= 4 && (fk.startsWith(p.stem) || fk.endsWith(p.stem) || p.stem.startsWith(fk) || p.stem.endsWith(fk))));
    }
    if (!m && !e.many) {
      const rest = normKey(e.line.split(e.url).join(' '));
      if (rest) { m = longestUnique(stems.filter(p => !taken.has(p.key) && p.stem.length >= 3 && rest.includes(p.stem))); how = 'line'; }
    }
    if (m) { taken.add(m.key); pairs.push({ key: m.key, url: e.url, how }); } else unmatched.push(e.url);
  }
  return { pairs, unmatched };
}

/** Turn a links spreadsheet into tab-separated text lines. */
async function xlsxToText(bytes) {
  const zip = await JSZip.loadAsync(bytes);
  const sstFile = zip.file('xl/sharedStrings.xml');
  const sst = sstFile ? readSharedStrings(parseXml(await sstFile.async('string'))) : [];
  const lines = [];
  const names = Object.keys(zip.files).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort(natural);
  for (const n of names) {
    const cells = sheetCells(parseXml(await zip.file(n).async('string')), sst);
    const rows = {};
    for (const [ref, v] of Object.entries(cells)) { const R = splitRef(ref); if (R) (rows[R.row] = rows[R.row] || []).push([colToIdx(R.col), v]); }
    for (const r of Object.keys(rows).map(Number).sort((a, b) => a - b)) lines.push(rows[r].sort((a, b) => a[0] - b[0]).map(x => x[1]).join('\t'));
  }
  return lines.join('\n');
}

/* -------------------------------------------------------- building rows */

/**
 * Turn the saved details + this batch's photos into sheet rows.
 * S = settings (details, prices, sizes, chart), W = work (images, colours, catalogues).
 * Returns { parts: [{ rows, groups, cats }], issues: [{ level, msg, where }], counts, returnsLess }.
 */
function buildPlan(tpl, S, W) {
  const sch = tpl.schema, R = sch.byRole;
  const issues = [];
  const err = (msg, where) => issues.push({ level: 'error', msg, where });
  const warn = (msg, where) => issues.push({ level: 'warn', msg, where });
  const reg = W.images || {};

  // ---- details that repeat on every row
  const details = {};
  const gen = R.generic || [];
  const country = gen.find(c => /country of origin/i.test(c.name));
  const isIndia = !!country && String(S.details[country.name] || '').trim().toLowerCase() === 'india';
  for (const c of gen) {
    let v = S.details[c.name];
    v = v == null ? '' : String(v).trim();
    if (/^importer/i.test(c.name) && isIndia) v = importerValue(c);
    if (/^packer/i.test(c.name) && S.packerSame) {
      const twin = gen.find(x => x.name.toLowerCase() === c.name.toLowerCase().replace('packer', 'manufacturer'));
      if (twin) v = String(S.details[twin.name] || '').trim();
    }
    if (c.kind === 'list' && v && c.options && !c.options.includes(v)) {
      err('"' + v + '" is not one of Meesho\'s choices for ' + c.name + '. Pick it again from the list.', 'details');
      details[c.col] = ''; continue;
    }
    if (c.kind === 'int' && v && !/^\d+$/.test(v)) err(c.name + ' must be a whole number.', 'details');
    if ((c.kind === 'decimal' || c.kind === 'price') && v && !isNumericText(v)) err(c.name + ' must be a number.', 'details');
    if (c.required && !v) err(c.name + ' is empty.', 'details');
    details[c.col] = v;
  }

  // ---- pricing
  const price = +S.price, mrp = +S.mrp;
  const less = S.returnsLess === '' || S.returnsLess == null ? 31 : +S.returnsLess;
  const checkPrice = (p, m, where, label) => {
    if (!(p > 0)) err('Meesho price is missing' + label + '.', where);
    if (!(m > 0)) err('MRP is missing' + label + '.', where);
    if (p > 0 && m > 0 && p > m) err('Meesho price can\'t be more than MRP' + label + '.', where);
    if (p > 0 && Math.abs(Math.round(p * 100) - p * 100) > 1e-6) err('Meesho price can have at most 2 decimals' + label + '.', where);
    if (R.returns && p > 0 && p - less <= 0) err('The returns price would be ₹0 or less' + label + '. Lower the ₹' + less + ' difference or raise the price.', where);
  };
  if (R.returns && !(less > 0)) err('The returns price must be at least ₹1 below the Meesho price.', 'details');
  if (!String(S.productName || '').trim()) err('Product name is empty.', 'details');

  // ---- sizes
  const sizeCol = R.size;
  const sizes = (S.sizes || []).filter(s => !sizeCol.options || sizeCol.options.includes(s));
  if (!sizes.length) err('Choose at least one size.', 'sizes');
  for (const m of R.measure || []) {
    for (const s of sizes) {
      const v = (S.chart[s] || {})[m.name];
      if (m.required && !v) err(m.name + ' for size ' + s + ' is empty.', 'sizes');
      if (v && m.options && !m.options.includes(String(v))) err(m.name + ' "' + v + '" for size ' + s + ' is not one of Meesho\'s choices.', 'sizes');
    }
  }
  if (sizes.length && S.chartTypical && !S.chartChecked && (R.measure || []).length) warn('The size chart still has typical measurements. Check them against your own chart.', 'sizes');

  // ---- catalogues and colours
  const colours = W.colours || [];
  const catsIn = W.catalogues && W.catalogues.length ? W.catalogues : [{ id: 'c1', name: '' }];
  const catIds = new Set(catsIn.map(c => c.id));
  const catOf = col => catIds.has(col.cat) ? col.cat : catsIn[0].id;
  const cats = catsIn.map(c => ({ ...c, list: colours.filter(col => catOf(col) === c.id) }));
  if (!colours.length) err('Add photos to make at least one colour.', 'photos');

  const imgCols = R.image || [];
  const colourOpts = R.color.options;
  const nameBase = String(S.productName || '').trim();
  const missingLink = new Set(); const used = new Set(); const codes = new Set(); const products = [];
  cats.forEach((cat, ci) => {
    const catRef = cat.name ? 'catalogue ' + cat.name : (cats.length > 1 ? 'catalogue ' + (ci + 1) : 'the catalogue');
    const catLabel = catRef.charAt(0).toUpperCase() + catRef.slice(1);
    if (!cat.list.length) { if (cats.length > 1) warn(catLabel + ' has no colours, so it is left out.', 'photos'); return; }
    const p = cat.price !== '' && cat.price != null ? +cat.price : price;
    const m = cat.mrp !== '' && cat.mrp != null ? +cat.mrp : mrp;
    const own = cat.price || cat.mrp;
    checkPrice(p, m, own ? 'photos' : 'details', own ? ' for ' + catRef : '');
    let code = alnum(cat.name).toUpperCase().slice(0, 10) || 'C' + pad2(ci + 1);
    while (codes.has(code)) code = code + (ci + 1);
    codes.add(code);
    const seenMeesho = {};
    for (const col of cat.list) {
      const cname = col.label || 'a colour';
      if (!String(col.label || '').trim()) err('A colour in ' + catRef + ' has no name.', 'photos');
      if (!col.meesho) err('Choose the Meesho colour for ' + cname + '.', 'photos');
      else if (colourOpts && !colourOpts.includes(col.meesho)) err('"' + col.meesho + '" is not in Meesho\'s colour list. Choose the colour for ' + cname + ' again.', 'photos');
      else if (seenMeesho[col.meesho]) warn(cname + ' and ' + seenMeesho[col.meesho] + ' are both "' + col.meesho + '" in Meesho\'s colour list.', 'photos');
      else seenMeesho[col.meesho] = cname;
      const ownImgs = VIEWS.map(k => col[k]).filter(k => k && reg[k]);
      let imgs = ownImgs;
      if (cat.cover && reg[cat.cover] && S.placement !== 'none') imgs = S.placement === 'first' ? [cat.cover, ...ownImgs] : [...ownImgs, cat.cover];
      imgs = [...new Set(imgs)];
      if (imgs.length > imgCols.length) {
        warn(cname + ': Meesho takes ' + imgCols.length + ' photos, so the last one is left out.', 'photos');
        imgs = imgs.slice(0, imgCols.length);
      }
      if (!ownImgs.length) { err(cname + ' has no photo.', 'photos'); continue; }
      if (!col.front) warn(cname + ' has no front photo, so Image 1 will be its ' + (col.back ? 'back' : 'side') + ' photo.', 'photos');
      imgs.forEach(k => { used.add(k); if (!reg[k].link) missingLink.add(k); });
      const nm = String(cat.productName || '').trim() || nameBase;
      const fullName = nm && S.addColour && col.label ? nm + ' - ' + String(col.label).trim() : nm;
      products.push({ ci, cat, catLabel, code, colour: col, name: fullName, price: p, mrp: m, imgs });
    }
  });
  if (missingLink.size) err(missingLink.size + (missingLink.size > 1 ? ' photos still need their' : ' photo still needs its') + ' Meesho link.', 'links');
  for (const k of used) {
    const im = reg[k];
    if (!im) continue;
    if (im.format && im.format !== 'jpeg') warn(im.name + ' is a ' + im.format.toUpperCase() + ' file. Meesho asks for JPEG photos.', 'photos');
    if (im.cmyk) warn(im.name + ' is saved in CMYK colours. Meesho asks for RGB photos.', 'photos');
    if (im.link && /drive\.google|docs\.google/i.test(im.link)) err('The link for ' + im.name + ' is a Google Drive link. Meesho rejects those; use the Images Bulk Upload link.', 'links');
    else if (im.link && !/^https?:\/\/\S+$/i.test(im.link)) err('The link for ' + im.name + ' is not a web link.', 'links');
  }

  // ---- rows, split into files Meesho accepts
  const prefix = alnum(S.skuPrefix).toUpperCase();
  const perCat = {};
  for (const pr of products) (perCat[pr.ci] = perCat[pr.ci] || []).push(pr);
  const parts = []; let cur = null;
  const skuSeen = new Set();
  const catOrder = Object.keys(perCat).map(Number).sort((a, b) => a - b);
  for (const ci of catOrder) {
    const list = perCat[ci];
    const rowsNeeded = list.length * sizes.length;
    if (!rowsNeeded) continue;
    if (rowsNeeded > sch.maxRows) { err(list[0].catLabel + ' needs ' + rowsNeeded + ' rows but one sheet holds ' + sch.maxRows + '. Split its colours into two catalogues.', 'photos'); continue; }
    if (!cur || cur.rows.length + rowsNeeded > sch.maxRows || cur.groups >= 30) { cur = { rows: [], groups: 0, cats: [] }; parts.push(cur); }
    cur.groups++;
    const group = 'Group ' + pad2(cur.groups);
    cur.cats.push(list[0].catLabel);
    for (const pr of list) {
      const style = [prefix, pr.code, alnum(pr.colour.label).toUpperCase().slice(0, 14)].filter(Boolean).join('-');
      for (const size of sizes) {
        const v = {};
        Object.assign(v, details);
        v[R.name.col] = pr.name;
        v[R.size.col] = size;
        v[R.price.col] = pr.price;
        v[R.mrp.col] = pr.mrp;
        v[R.color.col] = pr.colour.meesho;
        for (const mc of R.measure || []) v[mc.col] = (S.chart[size] || {})[mc.name] || '';
        imgCols.forEach((c, i) => { v[c.col] = pr.imgs[i] ? (reg[pr.imgs[i]].link || '') : ''; });
        if (R.group) v[R.group.col] = group;
        if (R.style) v[R.style.col] = style;
        const sku = style + '-' + sizeCode(size);
        if (R.sku) { if (skuSeen.has(sku)) err('Two rows would get the same SKU ' + sku + '. Give the colours different names.', 'photos'); skuSeen.add(sku); v[R.sku.col] = sku; }
        for (const c of gen) if (typeof v[c.col] === 'string' && /\{(colou?r|catalogu?e)\}/i.test(v[c.col])) v[c.col] = v[c.col].replace(/\{colou?r\}/gi, pr.colour.label).replace(/\{catalogu?e\}/gi, pr.cat.name || pr.code);
        cur.rows.push({ values: v, meta: { group, catLabel: pr.catLabel, colour: pr.colour.label, meesho: pr.colour.meesho, size, name: pr.name, price: pr.price, mrp: pr.mrp, photos: pr.imgs.length, sku } });
      }
    }
  }
  const rowCount = parts.reduce((a, p) => a + p.rows.length, 0);
  return { parts, issues, returnsLess: less, counts: { catalogues: catOrder.length, products: products.length, sizes: sizes.length, rows: rowCount, missingLinks: missingLink.size, usedImages: used.size } };
}

function importerValue(c) {
  if (c.options) { const o = c.options.find(x => /not\s*required|not\s*applicable|^n\/?a$/i.test(x)); if (o) return o; }
  return 'Not Required';
}

/* -------------------------------------------------------- Excel writer */

/**
 * Write rows into a copy of the seller's own template. Everything else in the
 * file (instructions, dropdowns, hidden sheets, formulas) is left as Meesho made it.
 */
async function writeWorkbook(tpl, rows, opts) {
  opts = opts || {};
  const sch = tpl.schema;
  const zip = await JSZip.loadAsync(tpl.bytes);
  const doc = parseXml(await zip.file(sch.fillPath).async('string'));
  const sheetData = doc.getElementsByTagNameNS(NS_MAIN, 'sheetData')[0];
  const make = (name, text) => { const e = doc.createElementNS(NS_MAIN, name); if (text != null) e.textContent = text; return e; };
  const colInfo = Object.fromEntries(sch.columns.map(c => [c.col, c]));
  const dataCols = sch.columns.filter(c => c.role !== 'skip' || /^error/i.test(c.name));

  // shared strings: text goes into Meesho's own string table, as Excel itself does
  let sDoc = null, sRoot = null, sRefs = 0; const sIndex = new Map(); const sTexts = [];
  if (sch.sstPath && zip.file(sch.sstPath)) {
    sDoc = parseXml(await zip.file(sch.sstPath).async('string')); sRoot = sDoc.documentElement;
    for (const si of kids(sRoot, 'si')) {
      let s = '';
      for (const t of si.getElementsByTagNameNS(NS_MAIN, 't')) { if (t.parentNode && t.parentNode.localName === 'rPh') continue; s += t.textContent; }
      if (!kid(si, 'r') && !sIndex.has(s)) sIndex.set(s, sTexts.length);
      sTexts.push(s);
    }
  }
  const sstId = text => {
    if (sIndex.has(text)) return sIndex.get(text);
    const si = sDoc.createElementNS(NS_MAIN, 'si'); const t = sDoc.createElementNS(NS_MAIN, 't');
    t.textContent = text; if (/^\s|\s$|\n/.test(text)) t.setAttributeNS(NS_XML, 'xml:space', 'preserve');
    si.appendChild(t); sRoot.appendChild(si);
    const id = sTexts.length; sTexts.push(text); sIndex.set(text, id); return id;
  };

  const rowEls = new Map();
  for (const r of kids(sheetData, 'row')) rowEls.set(+r.getAttribute('r'), r);
  const firstRow = sch.firstRow;
  const lastTemplateRow = Math.max(firstRow, ...rowEls.keys());

  const hasFormula = c => !!kid(c, 'f');
  const hasValue = c => !!(kid(c, 'v') || kid(c, 'is'));
  // plain input style per column, taken from an untouched data row (Meesho colours its prefilled cells)
  const styleOf = {};
  let plainRow = null;
  for (const r of [...rowEls.keys()].sort((a, b) => a - b)) {
    if (r < firstRow) continue;
    const el = rowEls.get(r);
    if (!kids(el, 'c').some(c => !hasFormula(c) && hasValue(c))) { plainRow = el; break; }
  }
  const styleRow = plainRow || rowEls.get(firstRow);
  if (styleRow) for (const c of kids(styleRow, 'c')) { const R = splitRef(c.getAttribute('r')); if (R && c.getAttribute('s') != null) styleOf[R.col] = c.getAttribute('s'); }
  const styleCount = {};
  Object.values(styleOf).forEach(s => { styleCount[s] = (styleCount[s] || 0) + 1; });
  const inputStyle = Object.entries(styleCount).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || null;

  // shared formulas: remember each master so follower cells can be evaluated
  const masters = {};
  for (const f of doc.getElementsByTagNameNS(NS_MAIN, 'f')) {
    if (f.getAttribute('t') === 'shared' && f.textContent && f.getAttribute('si') != null) {
      const R = splitRef(f.parentNode.getAttribute('r'));
      if (R) masters[f.getAttribute('si')] = { text: f.textContent, row: R.row, col: colToIdx(R.col) };
    }
  }
  const effFormula = (f, R) => {
    if (f.textContent) return f.textContent;
    if (f.getAttribute('t') === 'shared') { const m = masters[f.getAttribute('si')]; if (m) return shiftFormula(m.text, R.row - m.row, colToIdx(R.col) - m.col); }
    return '';
  };

  // returns price: keep Meesho's formula, only changing its ₹31 when the seller chose another difference
  const retCol = sch.byRole.returns ? sch.byRole.returns.col : null;
  const less = opts.returnsLess == null ? 31 : +opts.returnsLess;
  let retMode = 'keep'; // 'keep' Meesho's formula, or write plain 'numbers'
  if (retCol && less !== 31) {
    const priceCol = sch.byRole.price.col;
    const THIRTY_ONE = /(^|[^0-9.A-Za-z$])31(?![0-9.])/g;
    const fs = [...doc.getElementsByTagNameNS(NS_MAIN, 'f')].filter(f => { const R = splitRef(f.parentNode.getAttribute('r')); return R && R.col === retCol && f.textContent; });
    if (fs.length && fs.every(f => new RegExp('\\$?' + priceCol + '\\$?\\d+').test(f.textContent) && new RegExp(THIRTY_ONE.source).test(f.textContent))) {
      for (const f of fs) f.textContent = f.textContent.replace(THIRTY_ONE, '$1' + less);
      for (const m of Object.values(masters)) if (m.col === colToIdx(retCol)) m.text = m.text.replace(THIRTY_ONE, '$1' + less);
    } else retMode = 'numbers';
  }
  if (retMode === 'numbers') {
    // our rows lose their formula, so first give every cell in the column its own copy:
    // a shared formula's master may sit in one of our rows, and the rows below depend on it
    for (const f of [...doc.getElementsByTagNameNS(NS_MAIN, 'f')]) {
      if (f.getAttribute('t') !== 'shared') continue;
      const R = splitRef(f.parentNode.getAttribute('r'));
      if (!R || R.col !== retCol) continue;
      const text = effFormula(f, R);
      if (!text) continue;
      f.textContent = text; f.removeAttribute('t'); f.removeAttribute('ref'); f.removeAttribute('si');
    }
  }

  function rowEl(r) {
    let el = rowEls.get(r);
    if (el) return el;
    el = make('row'); el.setAttribute('r', String(r));
    let before = null;
    for (const [k, e] of rowEls) if (k > r && (!before || k < +before.getAttribute('r'))) before = e;
    sheetData.insertBefore(el, before);
    rowEls.set(r, el);
    return el;
  }
  function cellMap(row) { const m = new Map(); for (const c of kids(row, 'c')) { const R = splitRef(c.getAttribute('r')); if (R) m.set(R.col, c); } return m; }
  function ensureCell(row, map, col, r) {
    let c = map.get(col);
    if (c) return c;
    c = make('c'); c.setAttribute('r', col + r);
    const st = styleOf[col] || inputStyle; if (st) c.setAttribute('s', st);
    const idx = colToIdx(col); let before = null;
    for (const e of kids(row, 'c')) { const R = splitRef(e.getAttribute('r')); if (R && colToIdx(R.col) > idx) { before = e; break; } }
    row.insertBefore(c, before);
    map.set(col, c);
    return c;
  }
  const clearValue = c => { for (const ch of [...c.childNodes]) c.removeChild(ch); c.removeAttribute('t'); };
  function setText(c, text) {
    clearValue(c);
    if (sDoc) { c.setAttribute('t', 's'); c.appendChild(make('v', String(sstId(text)))); sRefs++; return; }
    c.setAttribute('t', 'inlineStr');
    const is = make('is'); const t = make('t', text);
    if (/^\s|\s$|\n/.test(text)) t.setAttributeNS(NS_XML, 'xml:space', 'preserve');
    is.appendChild(t); c.appendChild(is);
  }
  function setNumber(c, n) { clearValue(c); c.appendChild(make('v', String(+(+n).toPrecision(15)))); }
  function setCached(c, val) {
    const f = kid(c, 'f');
    for (const ch of [...c.childNodes]) if (ch !== f) c.removeChild(ch);
    c.removeAttribute('t');
    if (typeof val === 'number') c.appendChild(make('v', String(+val.toPrecision(15))));
    else if (typeof val === 'boolean') { c.setAttribute('t', 'b'); c.appendChild(make('v', val ? '1' : '0')); }
    else if (isErr(val)) { c.setAttribute('t', 'e'); c.appendChild(make('v', val.err)); }
    else { c.setAttribute('t', 'str'); c.appendChild(make('v', String(val))); }
  }
  function refreshFormulas(row, map, r) {
    const memo = {}, busy = {};
    const getRef = ref => {
      const R = splitRef(ref); if (!R || R.row !== r) throw new Error('cross-row');
      if (R.col in memo) return memo[R.col];
      const c = map.get(R.col);
      if (!c) return BLANK;
      const f = kid(c, 'f');
      if (f) {
        const text = effFormula(f, { row: r, col: R.col });
        if (!text) throw new Error('unknown formula');
        if (busy[R.col]) throw new Error('cycle');
        busy[R.col] = true;
        const v = evalFormula(text, getRef);
        busy[R.col] = false;
        return (memo[R.col] = v);
      }
      if (c.getAttribute('t') === 'inlineStr') { const t = cellText(c, []); return (memo[R.col] = t === '' ? BLANK : t); }
      const v = kid(c, 'v');
      if (!v) return (memo[R.col] = BLANK);
      const t = c.getAttribute('t');
      if (t === 's') return (memo[R.col] = sTexts[+v.textContent] != null ? sTexts[+v.textContent] : '');
      if (t === 'str') return (memo[R.col] = v.textContent);
      if (t === 'b') return (memo[R.col] = v.textContent === '1');
      if (t === 'e') return (memo[R.col] = XErr(v.textContent));
      return (memo[R.col] = +v.textContent);
    };
    let ok = true;
    for (const [col, c] of map) {
      if (!kid(c, 'f')) continue;
      try { setCached(c, getRef(col + r)); } catch (e) { ok = false; }
    }
    return ok;
  }

  let allOk = true;
  const lastRow = firstRow + rows.length - 1;
  rows.forEach((row, i) => {
    const r = firstRow + i;
    const el = rowEl(r); const map = cellMap(el);
    for (const c of dataCols) {
      const cell = ensureCell(el, map, c.col, r);
      const has = Object.prototype.hasOwnProperty.call(row.values, c.col);
      const val = has ? row.values[c.col] : '';
      const st = styleOf[c.col] || inputStyle;
      if (c.col === retCol) {
        if (hasFormula(cell) && retMode === 'keep') continue;
        const p = +row.values[sch.byRole.price.col];
        clearValue(cell);
        if (st && cell.getAttribute('s') !== st) cell.setAttribute('s', st);
        if (p - less > 0) setNumber(cell, +(p - less).toFixed(2));
        continue;
      }
      if (hasFormula(cell)) continue;
      if (st && cell.getAttribute('s') !== st) cell.setAttribute('s', st);
      if (val === '' || val == null) { if (hasValue(cell)) clearValue(cell); continue; }
      const store = colInfo[c.col] ? colInfo[c.col].store : 's';
      if (typeof val === 'number') setNumber(cell, val);
      else if (store === 'n' && isNumericText(val)) setNumber(cell, +val);
      else setText(cell, String(val));
    }
    allOk = refreshFormulas(el, map, r) && allOk;
  });
  // clear anything left below our rows (Meesho's prefilled rows, earlier drafts)
  for (let r = lastRow + 1; r <= lastTemplateRow; r++) {
    const el = rowEls.get(r); if (!el) continue;
    const map = cellMap(el); let dirty = false;
    for (const [col, c] of map) {
      if (hasFormula(c) || !hasValue(c)) continue;
      clearValue(c); dirty = true;
      const st = styleOf[col] || inputStyle; if (st) c.setAttribute('s', st);
    }
    if (dirty) allOk = refreshFormulas(el, map, r) && allOk;
  }

  zip.file(sch.fillPath, serializeXml(doc));
  if (sDoc) {
    sRoot.setAttribute('uniqueCount', String(sTexts.length));
    sRoot.setAttribute('count', String(Math.max(sTexts.length, +(sRoot.getAttribute('count') || 0) + sRefs)));
    zip.file(sch.sstPath, serializeXml(sDoc));
  }
  if (retMode === 'numbers') await dropCalcChain(zip);
  // ask Excel to recalculate on open as a safety net
  const wbXml = await zip.file('xl/workbook.xml').async('string');
  if (/<calcPr\b/.test(wbXml) && !/fullCalcOnLoad=/.test(wbXml)) zip.file('xl/workbook.xml', wbXml.replace(/<calcPr\b/, '<calcPr fullCalcOnLoad="1"'));

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  return { blob, formulasOk: allOk };
}

/** Excel rebuilds the calculation chain itself; a stale one makes it complain. */
async function dropCalcChain(zip) {
  if (!zip.file('xl/calcChain.xml')) return;
  zip.remove('xl/calcChain.xml');
  const ct = await zip.file('[Content_Types].xml').async('string');
  zip.file('[Content_Types].xml', ct.replace(/<Override[^>]*PartName="\/xl\/calcChain\.xml"[^>]*\/>/, ''));
  const rels = await zip.file('xl/_rels/workbook.xml.rels').async('string');
  zip.file('xl/_rels/workbook.xml.rels', rels.replace(/<Relationship[^>]*calcChain[^>]*\/>/, ''));
}

/* ======================================================= interface */
/* ---------------------------------------------------------------- setup */

const STEPS = [
  { id: 'template', title: 'Template' },
  { id: 'details', title: 'Details' },
  { id: 'sizes', title: 'Sizes' },
  { id: 'photos', title: 'Photos' },
  { id: 'links', title: 'Image links' },
  { id: 'download', title: 'Download' }
];
const STEP_TITLE = Object.fromEntries(STEPS.map(s => [s.id, s.title]));
const VIEW_LABEL = { front: 'Front', back: 'Back', side: 'Side' };
const LS_KEY = 'pb-listing';
const IDB_NAME = 'pakkabill-listing';
const MULTI = 'conic-gradient(from 20deg, #cf1673, #f2c611, #2d8a3e, #2a5bd6, #6b2d90, #cf1673)';
const SWATCH = {
  black: '#1d1d1f', white: '#ffffff', offwhite: '#f3eee2', cream: '#efe3c4', ivory: '#f5eed8', beige: '#d8c3a0', nude: '#e0b89c', khaki: '#b5a268',
  grey: '#8b9196', gray: '#8b9196', greymelange: '#a4a9ad', silver: '#c5c9cd', metallic: '#a8a9ad',
  red: '#c8262c', maroon: '#6c1a26', wine: '#5b1631', burgundy: '#5b1631', rust: '#a4461f', copper: '#b1643b', coral: '#ef775f', peach: '#f5b391',
  orange: '#ec7a1c', mustard: '#d2a01a', yellow: '#f2c611', lemonyellow: '#f4e04d', lemon: '#f4e04d', gold: '#c9a23c', golden: '#c9a23c',
  pink: '#e5608e', ranipink: '#cf1673', rani: '#cf1673', babypink: '#f3b5c7', hotpink: '#e3337f', magenta: '#bf1b78', fuchsia: '#c3187a', onionpink: '#e9a7b0', gajri: '#f07b8e',
  green: '#2d8a3e', darkgreen: '#1e4f2f', bottlegreen: '#0d4a34', parrotgreen: '#4caf28', olive: '#6a7a2b', mehendi: '#6a7a2b', mehndi: '#6a7a2b',
  mintgreen: '#a2dcc0', mint: '#a2dcc0', pista: '#b9d98c', teal: '#107a7b', ramagreen: '#1b7f7a',
  aquablue: '#4bc2d8', skyblue: '#7cc4ea', firozi: '#3fc0c6', blue: '#2a5bd6', royalblue: '#2748b5', navyblue: '#1c2a56', navy: '#1c2a56',
  purple: '#6b2d90', violet: '#6b2d90', lavender: '#b8a2da', lavendar: '#b8a2da', lilac: '#c7a6d8',
  brown: '#6e492e', coffee: '#5a3b26', chocolate: '#4a2b1b', multicolor: MULTI, multicolour: MULTI
};
const SVG = {
  chev: '<svg class="pb-select__chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  up: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/></svg>',
  photos: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
  dl: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>'
};

const defaultSettings = () => ({ details: {}, packerSame: true, price: '', mrp: '', returnsLess: 31, sizes: [], chart: {}, chartTypical: false, chartChecked: false, productName: '', addColour: true, skuPrefix: '', placement: 'last' });
const newCatalogue = () => ({ id: 'c' + uid(), name: '', cover: '', price: '', mrp: '', productName: '' });
const defaultWork = () => ({ images: {}, colours: [], catalogues: [newCatalogue()], pendingLinks: [] });

const state = { tpl: null, S: defaultSettings(), W: defaultWork(), step: 'template', selected: null, linkNote: null, downloaded: false, openOptional: false, shopNote: false, loaded: null };
const els = { root: null, steps: null, panel: null, pill: null, toasts: null, busy: null };

/* ------------------------------------------------------------- helpers */

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) el.style.setProperty(sk, sv); }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === true) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
function svgEl(markup) { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; }
const plural = (n, w, pl) => n + ' ' + (n === 1 ? w : (pl || w + 's'));
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('en-IN');
function btn(label, onClick, kind, attrs) {
  return h('button', Object.assign({ type: 'button', class: 'pb-btn ' + (kind || 'pb-btn--secondary'), onclick: onClick }, attrs || {}), label);
}
function banner(level, ...content) { return h('div', { class: 'banner' + (level === 'warn' ? ' banner--warn' : '') + ' pbl-banner is-' + level, role: level === 'error' ? 'alert' : null }, ...content); }
const input = attrs => h('input', Object.assign({ class: 'pb-input' }, attrs));
const textarea = attrs => h('textarea', Object.assign({ class: 'pb-input pbl-ta' }, attrs));

function selectEl(options, value, onChange, placeholder, attrs) {
  const sel = h('select', Object.assign({ class: 'pb-input' }, attrs || {}),
    placeholder != null ? h('option', { value: '' }, placeholder) : null,
    options.map(o => typeof o === 'object' ? h('option', { value: o.value }, o.label) : h('option', { value: o }, o)));
  const want = value == null ? '' : String(value);
  sel.value = want;
  if (want && sel.value !== want) {
    sel.insertBefore(h('option', { value: want }, want + ' (not in Meesho\'s list)'), sel.options[placeholder != null ? 1 : 0] || null);
    sel.value = want;
  }
  sel.addEventListener('change', () => onChange(sel.value));
  return h('div', { class: 'pb-select' }, sel, svgEl(SVG.chev));
}
function field(label, control, o) {
  o = o || {};
  const target = o.forEl || (control.matches && control.matches('input,select,textarea') ? control : control.querySelector('input,select,textarea')) || control;
  if (!target.id) target.id = 'pbl-f' + uid();
  return h('div', { class: 'pb-field pbl-field' + (o.wide ? ' is-wide' : '') },
    h('label', { class: 'pb-field__label', for: target.id }, label, o.required ? h('span', { class: 'pbl-req', title: 'Compulsory in Meesho\'s template' }, ' *') : null),
    control,
    o.hint ? h('div', { class: 'pb-field__msg' }, o.hint) : null);
}
function checkbox(label, checked, onChange) {
  return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked, onchange: e => onChange(e.target.checked) }), h('span', null, label));
}
function shortHint(desc) {
  const d = String(desc).replace(/\s+/g, ' ').trim();
  if (d.length <= 150) return d;
  const cut = d.slice(0, 150); return h('span', { title: d }, cut.slice(0, cut.lastIndexOf(' ')) + '…');
}
function dropZone(o) {
  const inp = h('input', { type: 'file', id: o.id, accept: o.accept, multiple: o.multiple || null, 'aria-label': o.title });
  inp.addEventListener('change', () => { const fs = [...inp.files]; inp.value = ''; if (fs.length) o.onFiles(fs); });
  const zone = h('label', { class: 'drop pbl-drop' + (o.compact ? ' is-compact' : '') }, svgEl(o.icon || SVG.up), h('b', null, o.title), o.sub ? h('span', null, o.sub) : null, inp);
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('is-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
  zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('is-over'); const fs = [...((e.dataTransfer && e.dataTransfer.files) || [])]; if (fs.length) o.onFiles(fs); });
  return zone;
}
function fileBtn(label, accept, onFile) {
  const id = 'pbl-fb' + uid();
  const inp = h('input', { type: 'file', id, accept, class: 'pbl-sr' });
  inp.addEventListener('change', () => { const f = inp.files[0]; inp.value = ''; if (f) onFile(f); });
  return h('label', { class: 'pb-btn pb-btn--secondary pbl-filebtn', for: id }, inp, label);
}
function confirmBtn(label, armedLabel, onConfirm, kind) {
  let armed = false, timer = null;
  const b = btn(label, () => {
    if (!armed) { armed = true; b.textContent = armedLabel; b.classList.add('pbl-armed'); timer = setTimeout(() => { armed = false; b.textContent = label; b.classList.remove('pbl-armed'); }, 4000); return; }
    clearTimeout(timer); onConfirm();
  }, kind);
  return b;
}
function toast(msg, level) {
  if (!els.toasts || !els.toasts.isConnected) { els.toasts = h('div', { class: 'pbl-toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(els.toasts); }
  const t = h('div', { class: 'pb-toast' + (level === 'error' ? ' is-error' : '') }, h('span', null, msg));
  els.toasts.append(t);
  while (els.toasts.children.length > 2) els.toasts.firstChild.remove();
  setTimeout(() => t.remove(), level === 'error' ? 6500 : 3600);
}
function setBusy(msg) {
  if (!els.busy || !els.busy.isConnected) { els.busy = h('div', { class: 'pbl-busy', 'aria-live': 'polite' }, h('div', null, h('span'))); document.body.append(els.busy); }
  if (msg) { els.busy.querySelector('span').textContent = msg; els.busy.classList.add('is-on'); } else els.busy.classList.remove('is-on');
}

/* ------------------------------------------------------------- storage */

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (s && typeof s === 'object') return Object.assign(defaultSettings(), s, { details: Object.assign({}, s.details), chart: Object.assign({}, s.chart), sizes: Array.isArray(s.sizes) ? s.sizes : [] });
  } catch (e) { /* storage off */ }
  return defaultSettings();
}
let saveTimer = null;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 350); }
function saveNow() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(LS_KEY, JSON.stringify(state.S)); } catch (e) { /* ignore */ }
  idbSet('work', state.W).catch(() => {});
}
let dbPromise = null;
function idb() {
  if (!dbPromise) {
    dbPromise = new Promise((res, rej) => {
      try {
        const rq = indexedDB.open(IDB_NAME, 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => rej(rq.error);
      } catch (e) { rej(e); }
    });
  }
  return dbPromise;
}
async function idbGet(k) { const db = await idb(); return new Promise((res, rej) => { const rq = db.transaction('kv').objectStore('kv').get(k); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); }); }
async function idbSet(k, v) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); }

function normalizeWork(w) {
  const W = defaultWork();
  W.images = w.images && typeof w.images === 'object' ? w.images : {};
  W.catalogues = Array.isArray(w.catalogues) && w.catalogues.length ? w.catalogues.map(c => Object.assign(newCatalogue(), c)) : W.catalogues;
  W.colours = Array.isArray(w.colours) ? w.colours.map(c => Object.assign({ id: uid(), key: '', label: '', meesho: '', front: '', back: '', side: '', cat: W.catalogues[0].id }, c)) : [];
  W.pendingLinks = Array.isArray(w.pendingLinks) ? w.pendingLinks : [];
  for (const c of W.colours) for (const v of VIEWS) if (c[v] && !W.images[c[v]]) c[v] = '';
  for (const c of W.catalogues) if (c.cover && !W.images[c.cover]) c.cover = '';
  return W;
}

/* ------------------------------------------------------------- template */

async function applyTemplate(bytes, name, fromStore) {
  const tpl = await loadTemplate(bytes);
  tpl.fileName = name || '';
  const S = state.S, P = tpl.prefill, R = tpl.schema.byRole, copied = { details: 0, sizes: 0 };
  for (const [k, v] of Object.entries(P.details)) if (!String(S.details[k] || '').trim()) { S.details[k] = v; copied.details++; }
  if (!S.sizes.length && P.sizes.length) { S.sizes = P.sizes.slice(); copied.sizes = P.sizes.length; }
  for (const [s, ch] of Object.entries(P.chart)) { const cur = S.chart[s] = S.chart[s] || {}; for (const [m, v] of Object.entries(ch)) if (!cur[m]) cur[m] = v; }
  if (!S.price && P.price) S.price = P.price;
  if (!S.mrp && P.mrp) S.mrp = P.mrp;
  if (!S.productName && P.productName) S.productName = P.productName;
  for (const c of R.generic) {
    if (String(S.details[c.name] || '').trim()) continue;
    if (/country of origin/i.test(c.name) && (!c.options || c.options.includes('India'))) S.details[c.name] = 'India';
    else if (c.kind === 'list' && c.options && c.options.length === 1) S.details[c.name] = c.options[0];
  }
  const sOpts = R.size.options;
  if (sOpts) S.sizes = S.sizes.filter(s => sOpts.includes(s)).sort((a, b) => sOpts.indexOf(a) - sOpts.indexOf(b));
  tpl.copied = fromStore ? null : copied;
  state.tpl = tpl;
  remapColours();
  if (!fromStore) { try { await idbSet('template', { bytes, name, savedAt: Date.now() }); } catch (e) { tpl.notSaved = true; } }
  saveNow();
}

async function onTemplateFile(file) {
  if (!file) return;
  if (!/\.xlsx$/i.test(file.name)) { toast('Choose the .xlsx file you downloaded from Meesho.', 'error'); return; }
  setBusy('Reading the template…');
  try {
    await applyTemplate(await file.arrayBuffer(), file.name, false);
    const pend = state.S.pendingPreset && allPresets().find(p => p.id === state.S.pendingPreset);
    delete state.S.pendingPreset;
    if (pend) { const r = applyPreset(pend); state.presetResult = { name: pend.name, ...r }; }
    await applyShopDefaults();
    toast(state.tpl.info.category + ' template loaded' + (pend ? ' and "' + pend.name + '" filled in.' : '.'));
  } catch (e) {
    toast(e && e.message ? e.message : 'This file could not be read.', 'error');
  } finally { setBusy(null); renderAll(); }
}

function remapColours() {
  if (!state.tpl) return;
  const opts = state.tpl.schema.byRole.color.options;
  if (!opts) return;
  const dict = colourDict(opts);
  for (const c of state.W.colours) {
    if (c.meesho && opts.includes(c.meesho)) continue;
    const k = normKey(c.label);
    c.meesho = (dict[k] || dict[k.replace(/.*?(pink|green|blue|red|yellow|grey|gray|purple|brown)$/, '$1')] || defaultMeeshoColour());
  }
}
/** A ready-made set's colour (e.g. Multicolor for mixed packs), when the template lists it. */
function defaultMeeshoColour() {
  const want = state.S.presetColour, opts = state.tpl && state.tpl.schema.byRole.color.options;
  if (!want) return '';
  if (!opts) return want;
  return matchOption(opts, want);
}

/* --------------------------------------------------------------- photos */

async function inspectImage(file) {
  const out = { format: '', cmyk: false, w: 0, h: 0, thumb: '' };
  try {
    const b = new Uint8Array(await file.slice(0, 262144).arrayBuffer());
    if (b[0] === 0xFF && b[1] === 0xD8) {
      out.format = 'jpeg';
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xFF) { i++; continue; }
        const m = b[i + 1];
        if (m === 0xFF) { i++; continue; }
        if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
        const len = (b[i + 2] << 8) | b[i + 3];
        if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { out.h = (b[i + 5] << 8) | b[i + 6]; out.w = (b[i + 7] << 8) | b[i + 8]; out.cmyk = b[i + 9] === 4; break; }
        if (m === 0xDA) break;
        i += 2 + len;
      }
    } else if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E) {
      out.format = 'png';
      out.w = ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0; out.h = ((b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23]) >>> 0;
    } else if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) out.format = 'webp';
    else if (String.fromCharCode(b[4], b[5], b[6], b[7]) === 'ftyp') out.format = /avif/.test(String.fromCharCode(...b.slice(8, 12))) ? 'avif' : 'heic';
    else out.format = (file.type.split('/')[1] || 'unknown').toLowerCase();
  } catch (e) { /* unreadable header */ }
  try { out.thumb = await makeThumb(file); } catch (e) { out.thumb = ''; }
  return out;
}
async function makeThumb(file) {
  let src, w, hgt;
  try { src = await createImageBitmap(file); w = src.width; hgt = src.height; }
  catch (e) {
    const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file); });
    src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
    w = src.naturalWidth; hgt = src.naturalHeight;
  }
  const s = Math.min(1, 300 / Math.max(w, hgt));
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(hgt * s));
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(src, 0, 0, cv.width, cv.height);
  if (src.close) src.close();
  return cv.toDataURL('image/jpeg', 0.8);
}

async function addPhotos(files, target) {
  if (!state.tpl) return;
  const list = [...files].filter(f => /^image\//i.test(f.type) || IMG_EXT.test(f.name));
  if (!list.length) { toast('Those files are not photos.', 'error'); return; }
  list.sort((a, b) => natural(a.name, b.name));
  const W = state.W; const added = [];
  setBusy('Reading ' + plural(list.length, 'photo') + '…');
  try {
    for (const f of list) {
      if (Object.values(W.images).some(im => im.name === f.name && im.size === f.size)) continue;
      let key = normKey(f.name) || 'photo';
      if (W.images[key]) { let i = 2; while (W.images[key + '_' + i]) i++; key = key + '_' + i; }
      const info = await inspectImage(f);
      W.images[key] = Object.assign({ key, name: f.name, size: f.size, link: '', how: '' }, info);
      added.push(key);
    }
  } finally { setBusy(null); }
  if (!added.length) { toast('Those photos are already here.'); return; }
  if (target && target.type !== 'tray') { placePhoto(added[0], target); autoSort(added.slice(1)); } else autoSort(added);
  commit();
  const left = added.filter(k => locate(k).type === 'tray').length;
  toast(plural(added.length, 'photo') + ' added' + (left ? ', ' + left + ' still to place' : ', all sorted'));
}

function newColour(label, meesho, key) {
  return { id: 'k' + uid(), key: key || normKey(label), label: label || '', meesho: meesho || defaultMeeshoColour(), front: '', back: '', side: '', cat: state.W.catalogues[0].id };
}
function autoSort(keys) {
  const W = state.W;
  const dict = colourDict(state.tpl.schema.byRole.color.options);
  for (const k of keys) {
    const cls = classifyName(W.images[k].name, dict);
    if (cls.type === 'colour') {
      let col = W.colours.find(c => c.key === cls.colour.key);
      if (!col) { col = newColour(cls.colour.label, cls.colour.meesho, cls.colour.key); W.colours.push(col); }
      const view = cls.view && !col[cls.view] ? cls.view : VIEWS.find(v => !col[v]);
      if (view) col[view] = k;
    } else if (cls.type === 'set') {
      const cat = W.catalogues.find(c => !c.cover);
      if (cat) cat.cover = k;
    }
  }
}
function groupInThrees(keys) {
  const W = state.W;
  const list = keys.slice().sort((a, b) => natural(W.images[a].name, W.images[b].name));
  for (let i = 0; i < list.length; i += 3) {
    const col = newColour('', '', 'g' + uid());
    list.slice(i, i + 3).forEach((k, j) => { col[VIEWS[j]] = k; });
    W.colours.push(col);
  }
  commit();
  const made = Math.ceil(list.length / 3);
  toast(made === 1 ? 'Made 1 colour. Name it and pick its Meesho colour.' : 'Made ' + made + ' colours. Name each one and pick its Meesho colour.');
}

function locate(key) {
  const W = state.W;
  for (const c of W.colours) for (const v of VIEWS) if (c[v] === key) return { type: 'slot', colourId: c.id, view: v };
  for (const cat of W.catalogues) if (cat.cover === key) return { type: 'cover', catId: cat.id };
  return { type: 'tray' };
}
function getAt(t) {
  const W = state.W;
  if (t.type === 'slot') { const c = W.colours.find(x => x.id === t.colourId); return c ? c[t.view] : ''; }
  if (t.type === 'cover') { const c = W.catalogues.find(x => x.id === t.catId); return c ? c.cover : ''; }
  return '';
}
function setAt(t, key) {
  const W = state.W;
  if (t.type === 'slot') { const c = W.colours.find(x => x.id === t.colourId); if (c) c[t.view] = key || ''; }
  else if (t.type === 'cover') { const c = W.catalogues.find(x => x.id === t.catId); if (c) c.cover = key || ''; }
}
/** Put a photo somewhere; whatever was there swaps back to where the photo came from. */
function placePhoto(key, target) {
  const from = locate(key);
  if (target.type === 'tray') { setAt(from, ''); return; }
  const occupant = getAt(target);
  if (occupant === key) return;
  setAt(target, key);
  if (from.type !== 'tray') setAt(from, occupant || '');
}
function placedSet() {
  const W = state.W; const s = new Set();
  for (const c of W.colours) for (const v of VIEWS) if (c[v]) s.add(c[v]);
  for (const cat of W.catalogues) if (cat.cover) s.add(cat.cover);
  return s;
}
function unplacedKeys() {
  const W = state.W; const placed = placedSet();
  return Object.keys(W.images).filter(k => !placed.has(k)).sort((a, b) => natural(W.images[a].name, W.images[b].name));
}
const catOf = col => state.W.catalogues.some(c => c.id === col.cat) ? col.cat : state.W.catalogues[0].id;
function usedPhotoKeys() {
  const W = state.W; const set = new Set();
  for (const c of W.colours) for (const v of VIEWS) if (c[v] && W.images[c[v]]) set.add(c[v]);
  if (state.S.placement !== 'none') for (const cat of W.catalogues) if (cat.cover && W.images[cat.cover] && W.colours.some(c => catOf(c) === cat.id)) set.add(cat.cover);
  return [...set].sort((a, b) => natural(W.images[a].name, W.images[b].name));
}
function placeOf(key) {
  const W = state.W; const at = locate(key);
  if (at.type === 'slot') { const c = W.colours.find(x => x.id === at.colourId); return (c.label || 'Unnamed colour') + ', ' + at.view; }
  if (at.type === 'cover') { const i = W.catalogues.findIndex(x => x.id === at.catId); return 'Collage, ' + catName(W.catalogues[i], i).toLowerCase(); }
  return 'Not placed';
}
const catName = (c, i) => c.name ? 'Catalogue ' + c.name : 'Catalogue ' + (i + 1);
function removeColour(id) { const W = state.W; W.colours = W.colours.filter(c => c.id !== id); commit(); }
function removePhotos(keys) {
  const W = state.W;
  for (const k of keys) { placePhoto(k, { type: 'tray' }); delete W.images[k]; }
  if (keys.includes(state.selected)) state.selected = null;
  commit(); toast(plural(keys.length, 'photo') + ' removed.');
}
function swatchOf(col) {
  const tryName = n => { const k = normKey(n); if (SWATCH[k]) return SWATCH[k]; const last = normKey(String(n || '').trim().split(/\s+/).pop()); return SWATCH[last] || ''; };
  return tryName(col.label) || tryName(col.meesho) || '';
}
function swatchStyle(col) { const c = swatchOf(col); return c ? { '--sw': c } : null; }

/* ---------------------------------------------------------------- links */

function onMatchLinks(text) {
  const entries = parseLinkText(text);
  if (!entries.length) { toast('No links found. Links start with https://', 'error'); return; }
  const W = state.W; const used = usedPhotoKeys();
  const { pairs, unmatched } = matchLinks(entries, used.map(k => ({ key: k, name: W.images[k].name })));
  for (const p of pairs) { W.images[p.key].link = p.url; W.images[p.key].how = p.how; }
  const assigned = new Set(Object.values(W.images).map(i => i.link).filter(Boolean));
  W.pendingLinks = unmatched.filter(u => !assigned.has(u));
  state.linkNote = { total: entries.length, matched: pairs.length, missing: used.filter(k => !W.images[k].link).length };
  commit();
}
function onMatchByOrder() {
  const W = state.W; const missing = usedPhotoKeys().filter(k => !W.images[k].link);
  const n = Math.min(missing.length, W.pendingLinks.length);
  for (let i = 0; i < n; i++) { const im = W.images[missing[i]]; im.link = W.pendingLinks[i]; im.how = 'order'; }
  W.pendingLinks = W.pendingLinks.slice(n);
  state.linkNote = null;
  commit();
  toast(plural(n, 'link') + ' matched by order. Check a few by opening them.');
}
async function onLinksFile(file) {
  try {
    const text = /\.xlsx$/i.test(file.name) ? await xlsxToText(await file.arrayBuffer()) : await file.text();
    const ta = els.root && els.root.querySelector('#pbl-linkPaste'); if (ta) ta.value = text.slice(0, 100000);
    onMatchLinks(text);
  } catch (e) { toast('That file could not be read.', 'error'); }
}
function clearLinks() {
  for (const im of Object.values(state.W.images)) { im.link = ''; im.how = ''; }
  state.W.pendingLinks = []; state.linkNote = null; commit();
}

/* ------------------------------------------------------------- download */

let dlPromise = null;
function downloadsCap() {
  if (!dlPromise) {
    dlPromise = window.claude && typeof window.claude.use === 'function'
      ? Promise.resolve().then(() => window.claude.use('downloads')).catch(() => null)
      : Promise.resolve(null);
  }
  return dlPromise;
}
function fileName(i, n) {
  const d = new Date();
  const stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  return 'Meesho-' + (alnum(state.tpl.info.category) || 'Bulk') + '-' + stamp + (n > 1 ? '-part' + (i + 1) : '') + '.xlsx';
}
async function saveFile(name, blob) {
  const dl = await downloadsCap();
  if (dl) {
    try { await dl.save({ filename: name, data: blob }); toast('Saved ' + name); return true; }
    catch (e) {
      const code = e && e.code;
      if (code === 'declined') return false;
      toast(code === 'rate_limited' ? 'A save prompt is already open.' : 'The file could not be saved here.' + (e && e.message ? ' ' + e.message : ''), 'error');
      return false;
    }
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: name, style: { display: 'none' } });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
    toast(window.claude ? 'If nothing downloads, open this tool from Claude and try again.' : 'Downloading ' + name);
    return true;
  } catch (e) { toast('The browser blocked the download.', 'error'); return false; }
}
async function downloadPart(plan, i) {
  setBusy('Making the Excel file…');
  let out;
  try { out = await writeWorkbook(state.tpl, plan.parts[i].rows, { returnsLess: plan.returnsLess }); }
  catch (e) { setBusy(null); toast('The file could not be made: ' + (e && e.message ? e.message : e), 'error'); return; }
  setBusy(null);
  if (await saveFile(fileName(i, plan.parts.length), out.blob)) { state.downloaded = true; renderSteps(); if (state.step === 'download') rerender(); }
}
function newBatch() {
  state.W = defaultWork(); state.selected = null; state.linkNote = null; state.downloaded = false;
  saveNow(); go('photos'); toast('New batch started. Your details and sizes are kept.');
}


/* ------------------------------------------------------- shop defaults */

/** Name and address from PakkaBill's Shop settings, for Meesho's manufacturer and packer details. */
async function readShop() {
  let biz = null;
  try {
    biz = await new Promise((res, rej) => {
      const rq = indexedDB.open('pakkabill', 1);
      rq.onupgradeneeded = () => { rq.transaction.abort(); }; // never create PakkaBill's database here
      rq.onerror = () => rej(rq.error);
      rq.onsuccess = () => {
        const db = rq.result;
        try {
          const g = db.transaction('kv').objectStore('kv').get('business');
          g.onsuccess = () => { res(g.result || null); db.close(); };
          g.onerror = () => { rej(g.error); db.close(); };
        } catch (e) { db.close(); rej(e); }
      };
    });
  } catch (e) { biz = null; }
  if (!biz) { try { biz = JSON.parse(localStorage.getItem('pakkabill:business') || 'null'); } catch (e) { biz = null; } }
  if (!biz || !String(biz.name || '').trim()) return '';
  const addr = String(biz.address || '').split(/\s*\n\s*/).map(s => s.trim()).filter(Boolean).join(', ');
  return [String(biz.name).trim(), addr].filter(Boolean).join(', ');
}
async function applyShopDefaults() {
  if (!state.tpl) return;
  const maker = state.tpl.schema.byRole.generic.find(c => /^manufacturer/i.test(c.name));
  if (!maker || String(state.S.details[maker.name] || '').trim()) return;
  const shop = await readShop();
  if (!shop) return;
  state.S.details[maker.name] = shop;
  state.shopNote = true;
  saveSoon();
}

/* -------------------------------------------------------------- render */

function currentPlan() { return state.tpl ? buildPlan(state.tpl, state.S, state.W) : null; }
let statusTimer = null;
function changed() { saveSoon(); clearTimeout(statusTimer); statusTimer = setTimeout(renderSteps, 200); }
function commit() { saveSoon(); rerender(); renderSteps(); }
function rerender() { const y = window.scrollY; renderPanel(); window.scrollTo(0, y); }
function renderAll() { renderPill(); renderSteps(); renderPanel(); }
function go(id) {
  if (id !== 'template' && !state.tpl) return;
  state.step = id; state.selected = null;
  renderAll();
  if (els.root) {
    const top = els.root.getBoundingClientRect().top + window.scrollY - 70;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top) });
    const cur = els.steps && els.steps.querySelector('[aria-current="step"]');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const h2 = els.panel && els.panel.querySelector('h2');
    if (h2) { h2.setAttribute('tabindex', '-1'); h2.focus({ preventScroll: true }); }
  }
}

function renderPill() {
  if (!els.pill) return;
  els.pill.className = 'pill ' + (state.tpl ? 'pill--est' : 'pill--void');
  els.pill.textContent = state.tpl ? state.tpl.info.category + ' template' : 'No template yet';
}
function stepStatus(plan) {
  const out = { template: state.tpl ? { cls: 'is-done', text: 'Loaded' } : { cls: 'is-open', text: 'Start here' } };
  if (!state.tpl) { for (const s of STEPS.slice(1)) out[s.id] = { cls: 'is-locked', text: '' }; return out; }
  const count = where => { const c = { error: 0, warn: 0 }; for (const i of plan.issues) if (i.where === where) c[i.level]++; return c; };
  const hasPhotos = Object.keys(state.W.images).length > 0 || state.W.colours.length > 0;
  for (const id of ['details', 'sizes', 'photos']) {
    const c = count(id);
    if (id === 'photos' && !hasPhotos) out[id] = { cls: '', text: 'Add photos' };
    else out[id] = c.error ? { cls: 'is-open', text: c.error + ' to fix' } : c.warn ? { cls: 'is-warn', text: c.warn + ' to check' } : { cls: 'is-done', text: 'Ready' };
  }
  const used = usedPhotoKeys().length, c = count('links');
  out.links = !used ? { cls: '', text: 'After photos' } : plan.counts.missingLinks ? { cls: 'is-open', text: plan.counts.missingLinks + ' missing' } : c.error ? { cls: 'is-open', text: c.error + ' to fix' } : { cls: 'is-done', text: 'Ready' };
  const errs = plan.issues.filter(i => i.level === 'error').length;
  out.download = errs ? { cls: '', text: 'Not ready yet' } : { cls: 'is-done', text: state.downloaded ? 'Downloaded' : 'Ready' };
  return out;
}
function renderSteps() {
  if (!els.steps || !els.steps.isConnected) return;
  const st = stepStatus(currentPlan());
  els.steps.replaceChildren(...STEPS.map((s, i) => {
    const x = st[s.id], cur = state.step === s.id;
    return h('li', null, h('button', {
      type: 'button', class: 'pbl-step ' + x.cls, disabled: x.cls === 'is-locked' || null, 'aria-current': cur ? 'step' : null, onclick: () => go(s.id)
    }, h('span', { class: 'n', 'aria-hidden': 'true' }, x.cls === 'is-done' && !cur ? '✓' : String(i + 1)),
      h('span', { class: 't' }, s.title), x.text ? h('span', { class: 's' }, x.text) : null));
  }));
}
function renderPanel() {
  if (!els.panel || !els.panel.isConnected) return;
  const fn = { template: renderTemplate, details: renderDetails, sizes: renderSizes, photos: renderPhotos, links: renderLinks, download: renderDownload }[state.step];
  els.panel.replaceChildren(...fn());
}
function title(text, lede) { return [h('h2', { class: 'form-sec__title' }, text), lede ? h('p', { class: 'pbl-lede' }, lede) : null]; }
function navFooter() {
  const i = STEPS.findIndex(s => s.id === state.step);
  const prev = STEPS[i - 1], next = STEPS[i + 1];
  return h('div', { class: 'pbl-nav' },
    prev ? btn('Back', () => go(prev.id), 'pb-btn--ghost') : h('span'),
    next ? btn('Next: ' + next.title, () => go(next.id), 'pb-btn--primary', { disabled: !state.tpl || null }) : null);
}

/* ------------------------------------------------------- ready-made sets */
/* Details, sizes and a size chart saved by name. They are matched to any
   template's fields by name, so one set works for every blouse template. */
const PRESET_KEY = 'pb-listing-presets';
const BUILT_IN_PRESETS = [{
  id: 'sv-lycra-blouse', builtIn: true,
  name: 'Shree Vastraa: Lycra stretchable blouse, pack of 5',
  details: {
    'Type of Closure': 'Slip-on', 'Country of Origin': 'India',
    'Manufacturer Name': 'shree vastraa', 'Manufacturer Address': 'shivpuri', 'Manufacturer Pincode': '473551',
    'Packer Name': 'shree vastraa', 'Packer Address': 'shivpuri', 'Packer Pincode': '473551',
    'Back Type': 'Round Neck', 'Fabric': 'Lycra', 'Generic Name': 'Blouses', 'Length': 'Regular',
    'Loom Type': 'Powerloom', 'Neck Type': 'Round Neck', 'Net Quantity (N)': 'Pack of 5', 'Occassion': 'Party',
    'Padding': 'Non-Padded', 'Pattern': 'Solid', 'Print or Pattern Type': 'Solid',
    'Sleeve Length': 'Three-Quarter Sleeves', 'Sleeve Styling': 'Regular', 'Stitch Type': 'Stiched', 'Type': 'Stretchable'
  },
  packerSame: true,
  colour: 'Multicolor',
  sizes: ['26', '28', '30', '32', '34', '36', '38', '40', 'Free-Size: 26-30', 'Free-Size: 30-34', 'Free-Size: 36-40', 'L', 'XL', 'XXL'],
  // bust, waist, shoulder, length (inch)
  chart: {
    '26': ['26-30', '26-30', '12.5', '14'], '28': ['26-30', '26-30', '12.5', '14'], '30': ['26-30', '26-30', '12.5', '14'],
    '32': ['30-34', '30-34', '13.5', '15'], '34': ['30-34', '30-34', '13.5', '15'],
    '36': ['36-40', '36-40', '14.5', '16'], '38': ['36-40', '36-40', '14.5', '16'], '40': ['36-40', '36-40', '14.5', '16'],
    'Free-Size: 26-30': ['26-30', '26-30', '13.5', '14'], 'Free-Size: 30-34': ['30-34', '30-34', '14.5', '15'], 'Free-Size: 36-40': ['36-40', '36-40', '15.5', '16'],
    'L': ['26-30', '26-30', '13.5', '14'], 'XL': ['30-34', '30-34', '14.5', '15'], 'XXL': ['36-40', '36-40', '15.5', '16']
  }
}];
const CHART_PARTS = ['bust', 'waist', 'shoulder', 'length'];
const presetKey = t => String(t == null ? '' : t).toLowerCase().replace(/inch(es)?|["”]/g, '').replace(/[^a-z0-9.]+/g, '');
function userPresets() {
  try { const l = JSON.parse(localStorage.getItem(PRESET_KEY) || '[]'); return Array.isArray(l) ? l.filter(p => p && p.id && p.name) : []; } catch (e) { return []; }
}
function allPresets() { return [...userPresets(), ...BUILT_IN_PRESETS]; }
function saveUserPresets(list) {
  try { localStorage.setItem(PRESET_KEY, JSON.stringify(list)); return true; } catch (e) { toast('This browser would not save it. Check that storage is allowed.', 'error'); return false; }
}
/** The template's own spelling of a value, matched loosely (case, spaces, "in"). */
function matchOption(options, v) {
  if (!options) return String(v);
  if (options.includes(String(v))) return String(v);
  const k = presetKey(v);
  const hit = options.find(o => presetKey(o) === k || presetKey(o) === k + 'in' || presetKey(o).replace(/in$/, '') === k);
  if (hit) return hit;
  if (isNumericText(String(v))) return options.find(o => isNumericText(o) && Math.abs(+o - +v) < 1e-9) || '';
  return '';
}
function chartOf(P, size) {
  const row = (P.chart || {})[size];
  if (!row) return {};
  if (Array.isArray(row)) { const o = {}; row.forEach((v, i) => { if (v !== '' && v != null) o[CHART_PARTS[i]] = v; }); return o; }
  return row;
}
/** Puts a ready-made set into the listing. Returns what was filled and what the template has no place for. */
function applyPreset(P) {
  const S = state.S, R = state.tpl.schema.byRole, gen = R.generic;
  const res = { details: 0, sizes: 0, chart: 0, missed: [] };
  for (const [name, v] of Object.entries(P.details || {})) {
    const c = gen.find(x => presetKey(x.name) === presetKey(name));
    if (!c) continue; // this category has no such field
    const val = c.kind === 'list' ? matchOption(c.options, v) : String(v);
    if (!val) { res.missed.push(c.name + ': ' + v); continue; }
    S.details[c.name] = val; res.details++;
  }
  if (P.packerSame != null) S.packerSame = !!P.packerSame;
  for (const k of ['productName', 'price', 'mrp', 'skuPrefix']) if (P[k]) S[k] = P[k];
  if (P.returnsLess != null && P.returnsLess !== '') S.returnsLess = P.returnsLess;
  if (P.addColour != null) S.addColour = !!P.addColour;
  const sOpts = R.size.options, sizes = [];
  for (const sz of P.sizes || []) {
    const t = sOpts ? matchOption(sOpts, sz) : String(sz);
    if (!t) { res.missed.push('Size ' + sz); continue; }
    if (!sizes.includes(t)) sizes.push(t);
    const want = chartOf(P, sz), ch = S.chart[t] = S.chart[t] || {};
    for (const m of R.measure) {
      const key = Object.keys(want).find(k => presetKey(m.name).startsWith(presetKey(k)) || presetKey(m.name) === presetKey(k));
      if (!key) continue;
      const val = m.options ? matchOption(m.options, want[key]) : String(want[key]);
      if (!val) { res.missed.push(m.name.replace(/\s*size$/i, '') + ' ' + want[key] + ' for size ' + sz); continue; }
      ch[m.name] = val; res.chart++;
    }
  }
  if (sizes.length) {
    S.sizes = sOpts ? sizes.sort((a, b) => sOpts.indexOf(a) - sOpts.indexOf(b)) : sizes;
    res.sizes = sizes.length; S.chartTypical = false; S.chartChecked = true;
  }
  S.presetColour = P.colour || '';
  remapColours();
  S.presetId = P.id;
  saveNow();
  return res;
}
function usePreset(P) {
  if (!state.tpl) { state.S.pendingPreset = P.id; saveNow(); toast('Choose your Meesho template: "' + P.name + '" fills in as soon as it loads.'); rerender(); return; }
  const r = applyPreset(P);
  state.presetResult = { name: P.name, ...r };
  state.shopNote = false;
  commit();
  toast('Filled ' + plural(r.details, 'detail') + ', ' + plural(r.sizes, 'size') + ' and ' + plural(r.chart, 'measurement') + '.');
}
function saveCurrentAsPreset(name) {
  const S = state.S, nm = String(name || '').trim();
  if (!nm) { toast('Give the set a name first.', 'error'); return; }
  const chart = {};
  for (const sz of S.sizes) {
    const row = {};
    for (const [m, v] of Object.entries(S.chart[sz] || {})) { const part = CHART_PARTS.find(p => presetKey(m).startsWith(p)) || m; if (v) row[part] = v; }
    chart[sz] = row;
  }
  const details = {};
  for (const [k, v] of Object.entries(S.details)) if (String(v || '').trim()) details[k] = v;
  const P = { id: 'u' + uid(), name: nm.slice(0, 80), details, packerSame: S.packerSame, sizes: S.sizes.slice(), chart,
    productName: S.productName, price: S.price, mrp: S.mrp, skuPrefix: S.skuPrefix, returnsLess: S.returnsLess, addColour: S.addColour,
    colour: S.presetColour || '', savedAt: Date.now() };
  const list = userPresets().filter(x => x.name.toLowerCase() !== P.name.toLowerCase());
  if (saveUserPresets([P, ...list].slice(0, 30))) { S.presetId = P.id; saveNow(); toast('Saved "' + P.name + '". Pick it next time to fill everything in one tap.'); rerender(); }
}
function deletePreset(id) { saveUserPresets(userPresets().filter(p => p.id !== id)); rerender(); }
function presetFacts(P) {
  const d = P.details || {}, bits = [];
  const f = k => { const e = Object.entries(d).find(([n]) => presetKey(n) === presetKey(k)); return e ? e[1] : ''; };
  if (f('Fabric')) bits.push(f('Fabric'));
  if (f('Net Quantity (N)')) bits.push(f('Net Quantity (N)'));
  if (f('Sleeve Length')) bits.push(f('Sleeve Length'));
  if (P.sizes && P.sizes.length) bits.push(plural(P.sizes.length, 'size') + ' with size chart');
  const maker = [f('Manufacturer Name'), f('Manufacturer Address'), f('Manufacturer Pincode')].filter(Boolean).join(', ');
  if (maker) bits.push('Maker: ' + maker);
  return bits.join(' · ');
}
function presetsEl(where) {
  const S = state.S, list = allPresets();
  const nameIn = input({ type: 'text', maxlength: 80, placeholder: 'For example: Cotton blouse, pack of 3', autocomplete: 'off', 'aria-label': 'Name for this set' });
  const box = h('section', { class: 'pbl-presets', 'aria-labelledby': 'pbl-pre-h' },
    h('h3', { class: 'pbl-h3', id: 'pbl-pre-h' }, 'Ready-made details'),
    h('p', { class: 'fine' }, 'One tap fills the product details, sizes and size chart. Choices this template doesn\'t have are left for you to pick.'),
    h('ul', { class: 'pbl-preset-list' }, list.map(P => h('li', { class: 'pbl-preset' + (S.presetId === P.id || S.pendingPreset === P.id ? ' is-on' : '') },
      h('div', { class: 'pbl-preset__txt' },
        h('b', null, P.name),
        h('span', null, presetFacts(P)),
        S.pendingPreset === P.id && !state.tpl ? h('span', { class: 'pbl-preset__wait' }, 'Fills in when you choose the template.') : null),
      h('div', { class: 'pbl-preset__btns' },
        btn(state.tpl ? (S.presetId === P.id ? 'Fill again' : 'Use these details') : 'Use with my template', () => usePreset(P), S.presetId === P.id ? 'pb-btn--secondary' : 'pb-btn--primary'),
        P.builtIn ? null : confirmBtn('Delete', 'Tap again to delete', () => deletePreset(P.id), 'pb-btn--ghost is-danger'))))));
  const r = state.presetResult;
  if (r && where === 'details') {
    box.append(banner(r.missed.length ? 'warn' : 'ok', 'Filled from "' + r.name + '": ' + plural(r.details, 'detail') + ', ' + plural(r.sizes, 'size') + ', ' + plural(r.chart, 'measurement') + '.' +
      (r.missed.length ? ' Not in this template\'s lists, so pick these yourself: ' + r.missed.slice(0, 6).join('; ') + (r.missed.length > 6 ? ' and ' + (r.missed.length - 6) + ' more' : '') + '.' : '')));
  }
  if (state.tpl && where === 'details') {
    box.append(h('div', { class: 'pbl-actions pbl-preset-save' }, h('div', { class: 'pbl-grow' }, nameIn), btn('Save my details as a set', () => saveCurrentAsPreset(nameIn.value))));
  }
  return box;
}

/* ---- step 1 */
function renderTemplate() {
  const t = state.tpl;
  const out = title('Meesho template', 'Start with the category template from your Meesho supplier panel. The tool reads its fields and dropdown lists, so the Excel you download matches it exactly.');
  if (t) {
    const sch = t.schema; const fields = sch.columns.filter(c => c.role !== 'skip'); const req = fields.filter(c => c.required).length;
    out.push(h('div', { class: 'pbl-tpl' },
      h('div', { class: 'pbl-tpl__sheet', 'aria-hidden': 'true' }, h('span'), h('span'), h('span'), h('span'), h('span'), h('span')),
      h('div', null,
        h('p', { class: 'pbl-tpl__name' }, t.info.category + ' template'),
        t.fileName ? h('p', { class: 'pbl-tpl__file' }, t.fileName) : null,
        h('ul', { class: 'pbl-facts' },
          t.info.id ? h('li', null, 'Category ID ' + t.info.id + (t.info.version ? ', version ' + t.info.version : '')) : null,
          h('li', null, plural(fields.length, 'field') + ', ' + req + ' compulsory'),
          h('li', null, plural(sch.byRole.image.length, 'photo column')),
          h('li', null, 'Up to ' + sch.maxRows + ' rows per file')))));
    if (t.copied && (t.copied.details || t.copied.sizes)) {
      out.push(banner('ok', 'Copied from your prefilled template: ' + [t.copied.details ? plural(t.copied.details, 'detail') : '', t.copied.sizes ? plural(t.copied.sizes, 'size') : ''].filter(Boolean).join(' and ') + '. Check them in the next steps.'));
    }
    if (t.notSaved) out.push(banner('warn', 'This browser would not keep the template, so you\'ll need to choose it again next time.'));
  }
  out.push(dropZone({ id: 'pbl-tplInput', accept: '.xlsx', title: t ? 'Replace the template' : 'Choose the template file', sub: 'or drop the .xlsx file here', compact: !!t, onFiles: fs => onTemplateFile(fs[0]) }));
  if (t) out.push(h('p', { class: 'fine' }, 'Saved on this device, so next time you can go straight to your photos.'));
  else {
    out.push(h('h3', { class: 'pbl-h3' }, 'Where to get it'), h('ol', { class: 'steps' },
      h('li', null, 'Open the Meesho supplier panel and go to Catalog Uploads.'),
      h('li', null, 'Choose to add catalogs in bulk and pick your category, for example Blouses.'),
      h('li', null, 'Download the template. A prefilled template works too; its details and sizes are copied in for you.')));
  }
  out.push(presetsEl('template'));
  out.push(navFooter());
  return out;
}

/* A Meesho-style product name from the details already filled in, e.g.
   "Women Lycra Solid Stretchable Blouse with Three-Quarter Sleeves (Pack of 5)". */
function suggestName() {
  const S = state.S, gen = state.tpl.schema.byRole.generic;
  const get = re => { const c = gen.find(x => re.test(x.name)); const v = c ? String(S.details[c.name] || '').trim() : ''; return /^(na|none|not applicable|other|others)$/i.test(v) ? '' : v; };
  const cat = state.tpl.info.category || '';
  let item = get(/^generic\s*name$/i) || cat;
  const pack = get(/net\s*quantity/i), n = +((pack.match(/(\d+)/) || [])[1] || 1);
  if (n <= 1) item = item.replace(/(ies)$/i, 'y').replace(/([^s])s$/i, '$1');
  const women = /blouse|saree|kurti|kurta set|lehenga|dupatta|legging|nighty|salwar|gown|women/i.test(cat + ' ' + item) && !/\bmen\b/i.test(cat);
  const pattern = get(/print\s*or\s*pattern\s*type/i) || get(/^pattern$/i);
  const type = get(/^type$/i), sleeve = get(/sleeve\s*length/i), fabric = get(/^fabric$/i);
  const words = [women ? 'Women' : '', fabric, pattern, type && !/regular/i.test(type) ? type : '', item].filter(Boolean);
  const seen = new Set(), dedup = words.join(' ').split(/\s+/).filter(w => { const k = w.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  let name = dedup.join(' ');
  if (sleeve && !/sleeveless/i.test(sleeve)) name += ' with ' + sleeve; else if (sleeve) name += ' ' + sleeve;
  if (n > 1) name += ' (Pack of ' + n + ')';
  return name.replace(/\s+/g, ' ').trim().slice(0, 150);
}

/* ---- step 2 */
function renderDetails() {
  const S = state.S, R = state.tpl.schema.byRole;
  const out = title('Product details', 'Fill these once. They go on every row and stay saved for your next catalogue.');
  out.push(presetsEl('details'));
  const nameEx = h('span');
  const updateName = () => { const b = String(S.productName || '').trim() || 'Women Cotton Blouse'; nameEx.textContent = S.addColour ? 'Each colour gets its name added: ' + b + ' - Wine' : 'Every colour gets exactly this name.'; };
  updateName();
  const retEx = h('span');
  const updateRet = () => { const p = +S.price, l = S.returnsLess === '' ? 31 : +S.returnsLess; retEx.textContent = p > 0 && l > 0 ? 'For a ₹' + fmt(p) + ' price that makes ₹' + fmt(p - l) + '.' : 'Meesho\'s template takes ₹31 off by default.'; };
  updateRet();
  const skuEx = h('span');
  const updateSku = () => { skuEx.textContent = 'Optional. Style IDs and SKUs are built from it, like ' + [alnum(S.skuPrefix).toUpperCase(), alnum(state.W.catalogues[0].name).toUpperCase().slice(0, 10) || 'C01', 'WINE'].filter(Boolean).join('-') + '-34.'; };
  updateSku();
  const lessIn = input({ type: 'number', inputmode: 'decimal', min: 1, step: 1, value: S.returnsLess, oninput: e => { S.returnsLess = e.target.value; changed(); updateRet(); } });
  out.push(h('h3', { class: 'pbl-h3' }, 'Name and price'), h('div', { class: 'pbl-grid' },
    field('Product name', input({ type: 'text', value: S.productName, maxlength: 200, placeholder: 'Women Cotton Striped Blouse', autocomplete: 'off', oninput: e => { S.productName = e.target.value; changed(); updateName(); } }),
      { required: true, wide: true, hint: h('span', null, nameEx, h('br'), checkbox('Add the colour name at the end', S.addColour, v => { S.addColour = v; changed(); updateName(); }),
        h('br'), btn('Suggest a name from the details', () => { const n = suggestName(); if (!n) { toast('Fill in the details below first.', 'error'); return; } S.productName = n; commit(); toast('Name suggested. Edit it if you like.'); }, 'pb-btn--ghost pb-btn--sm pbl-suggest')) }),
    field('Meesho price (₹)', input({ type: 'number', inputmode: 'decimal', min: 0, step: '0.01', value: S.price, placeholder: '349', oninput: e => { S.price = e.target.value; changed(); updateRet(); } }), { required: true }),
    field('MRP (₹)', input({ type: 'number', inputmode: 'decimal', min: 0, step: '0.01', value: S.mrp, placeholder: '999', oninput: e => { S.mrp = e.target.value; changed(); } }), { required: true }),
    R.returns ? field(R.returns.name, h('div', { class: 'pbl-inline' }, h('span', null, 'Price minus ₹'), lessIn), { forEl: lessIn, hint: retEx }) : null,
    field('SKU prefix', input({ type: 'text', value: S.skuPrefix, maxlength: 12, placeholder: 'KC', autocomplete: 'off', oninput: e => { S.skuPrefix = e.target.value; changed(); updateSku(); } }), { hint: skuEx })));
  const gen = R.generic;
  const req = gen.filter(c => c.required), opt = gen.filter(c => !c.required);
  if (req.length) out.push(h('h3', { class: 'pbl-h3' }, 'Compulsory details'), h('div', { class: 'pbl-grid' }, req.map(detailField)));
  if (opt.length) {
    const filled = opt.filter(c => String(S.details[c.name] || '').trim()).length;
    const more = h('details', { class: 'pbl-more' }, h('summary', null, 'Optional details ', h('span', { class: 'fine-inline' }, filled ? filled + ' of ' + opt.length + ' filled' : plural(opt.length, 'field'))), h('div', { class: 'pbl-grid' }, opt.map(detailField)));
    if (state.openOptional) more.open = true;
    more.addEventListener('toggle', () => { state.openOptional = more.open; });
    out.push(more);
  }
  out.push(h('p', { class: 'fine' }, h('span', { class: 'pbl-req' }, '*'), ' Compulsory in Meesho\'s template. In text fields, {colour} becomes each colour\'s name and {catalogue} the catalogue\'s name.'));
  out.push(navFooter());
  return out;
}
function detailField(c) {
  const S = state.S, gen = state.tpl.schema.byRole.generic;
  const country = gen.find(x => /country of origin/i.test(x.name));
  const isIndia = !!country && String(S.details[country.name] || '').trim().toLowerCase() === 'india';
  const set = v => { S.details[c.name] = v; changed(); };
  const wide = /description/i.test(c.name);
  if (/^importer/i.test(c.name) && isIndia) {
    return field(c.name, input({ type: 'text', value: importerValue(c), disabled: true }), { required: c.required, hint: 'Filled in for you because the country of origin is India.' });
  }
  const makerOf = /^packer/i.test(c.name) ? gen.find(x => x.name.toLowerCase() === c.name.toLowerCase().replace('packer', 'manufacturer')) : null;
  if (makerOf) {
    const box = textarea({ rows: 2, 'data-packer': '1', value: S.packerSame ? (S.details[makerOf.name] || '') : (S.details[c.name] || ''), disabled: S.packerSame || null, oninput: e => set(e.target.value) });
    return field(c.name, box, { required: c.required, hint: checkbox('Same as ' + makerOf.name.toLowerCase(), S.packerSame, v => { S.packerSame = v; changed(); rerender(); }) });
  }
  const val = S.details[c.name] || '';
  const isMaker = /^manufacturer/i.test(c.name);
  let control;
  if (c.kind === 'list') control = selectEl(c.options, val, v => { set(v); if (c === country) rerender(); }, 'Choose');
  else if (c.kind === 'int') control = input({ type: 'number', inputmode: 'numeric', min: 0, step: 1, value: val, oninput: e => set(e.target.value) });
  else if (c.kind === 'decimal' || c.kind === 'price') control = input({ type: 'number', inputmode: 'decimal', min: 0, step: 'any', value: val, oninput: e => set(e.target.value) });
  else if (wide || /manufacturer|packer|importer|address/i.test(c.name)) {
    control = textarea({ rows: wide ? 4 : 2, value: val, oninput: e => { set(e.target.value); if (isMaker && S.packerSame) { const p = els.root && els.root.querySelector('[data-packer]'); if (p) p.value = e.target.value; } } });
  } else control = input({ type: 'text', value: val, autocomplete: 'off', oninput: e => set(e.target.value) });
  const hint = isMaker && state.shopNote ? 'Filled in from your Shop settings. Change it if the maker is someone else.' : (c.desc ? shortHint(c.desc) : null);
  return field(c.name, control, { required: c.required, wide, hint });
}

/* ---- step 3 */
function sortedSizes() {
  const S = state.S, opts = state.tpl.schema.byRole.size.options;
  return opts ? S.sizes.filter(s => opts.includes(s)).sort((a, b) => opts.indexOf(a) - opts.indexOf(b)) : S.sizes.slice();
}
function renderSizes() {
  const S = state.S, R = state.tpl.schema.byRole, opts = R.size.options;
  const out = title('Sizes', 'Every colour is listed in the sizes you pick. Measurements use Meesho\'s own dropdown values.');
  if (opts) {
    out.push(h('div', { class: 'chips pbl-chips', role: 'group', 'aria-label': 'Sizes' }, opts.map(o => {
      const on = S.sizes.includes(o);
      return h('button', { type: 'button', class: 'chip' + (on ? ' is-on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: () => {
        S.sizes = on ? S.sizes.filter(x => x !== o) : [...S.sizes, o];
        S.sizes.sort((a, b) => opts.indexOf(a) - opts.indexOf(b));
        commit();
      } }, o);
    })));
  } else {
    out.push(field('Sizes', input({ type: 'text', value: S.sizes.join(', '), placeholder: '32, 34, 36, 38, 40', oninput: e => { S.sizes = e.target.value.split(',').map(s => s.trim()).filter(Boolean); changed(); } }), { hint: 'Type the sizes exactly as Meesho writes them, separated by commas.' }));
  }
  const sel = sortedSizes(), ms = R.measure;
  if (!sel.length) out.push(h('p', { class: 'pbl-empty' }, 'Pick the sizes you sell.'));
  else if (!ms.length) out.push(h('p', { class: 'fine' }, 'This template has no measurement columns.'));
  else {
    out.push(h('h3', { class: 'pbl-h3' }, 'Measurements'), h('div', { class: 'table-wrap' }, h('table', { class: 'rtable pbl-chart' },
      h('thead', null, h('tr', null, h('th', { class: 'l', scope: 'col' }, 'Size'), ms.map(m => h('th', { class: 'l', scope: 'col' }, m.name.replace(/\s*size$/i, ''), m.required ? h('span', { class: 'pbl-req' }, ' *') : null)))),
      h('tbody', null, sel.map(s => h('tr', null, h('th', { class: 'l', scope: 'row' }, s), ms.map(m => h('td', { class: 'l' }, measureControl(s, m)))))))));
    // typical measurements are a blouse chart: other products (kurtis, jeans, kids...) type their own
    if (isBlouseTemplate()) out.push(h('div', { class: 'pbl-actions' }, btn('Fill empty cells with typical blouse measurements', fillTypical)));
    out.push(checkbox('I\'ve checked these against my own size chart', S.chartChecked, v => { S.chartChecked = v; changed(); }));
  }
  out.push(navFooter());
  return out;
}
function measureControl(size, m) {
  const S = state.S; const cur = (S.chart[size] || {})[m.name] || '';
  const set = v => { (S.chart[size] = S.chart[size] || {})[m.name] = v; changed(); };
  const label = m.name + ' for size ' + size;
  if (m.options) return selectEl(m.options, cur, set, '–', { 'aria-label': label });
  return input({ type: 'number', inputmode: 'decimal', step: 'any', value: cur, 'aria-label': label, oninput: e => set(e.target.value) });
}
function isBlouseTemplate() { return /blouse/i.test(String((state.tpl && state.tpl.info && state.tpl.info.category) || '')); }
function fillTypical() {
  if (!isBlouseTemplate()) return;
  const S = state.S; let n = 0;
  for (const s of sortedSizes()) {
    for (const m of state.tpl.schema.byRole.measure) {
      const ch = S.chart[s] = S.chart[s] || {};
      if (ch[m.name]) continue;
      const v = typicalMeasure(m.name, s, m.options || []);
      if (v) { ch[m.name] = v; n++; }
    }
  }
  if (n) { S.chartTypical = true; S.chartChecked = false; }
  commit();
  toast(n ? 'Filled ' + plural(n, 'cell') + '. Check them against your chart.' : 'Nothing to fill: every cell has a value.');
}

/* ---- step 4 */
function renderPhotos() {
  const W = state.W;
  const out = title('Photos and colours', 'Add the front, back and side photo of every colour. Photos named like "Wine front.jpg" sort themselves. To move a photo, tap it, then tap its new place.');
  if (W.colours.length) out.push(shadeCard());
  out.push(dropZone({ id: 'pbl-photoInput', accept: 'image/*', multiple: true, icon: SVG.photos, title: 'Add photos', sub: 'or drop them here. JPEG works best; pick many at once.', compact: W.colours.length > 0, onFiles: fs => addPhotos(fs) }));
  const selIm = state.selected && W.images[state.selected];
  if (selIm) out.push(h('div', { class: 'pbl-selbar', role: 'status' }, h('span', null, 'Moving ', h('b', null, selIm.name), '. Tap a photo spot to put it there.'), btn('Cancel', () => { state.selected = null; rerender(); }, 'pb-btn--ghost pb-btn--sm')));
  if (W.colours.length) out.push(h('div', { class: 'pbl-colours' }, W.colours.map(colourCard)));
  const tray = unplacedKeys();
  if (tray.length) out.push(trayEl(tray));
  out.push(h('div', { class: 'pbl-actions' }, btn('Add a colour by hand', () => { W.colours.push(newColour('', '', 'm' + uid())); commit(); }),
    Object.keys(W.images).length ? confirmBtn('Clear all photos', 'Tap again to clear all photos', newBatch, 'pb-btn--ghost is-danger') : null));
  out.push(cataloguesEl());
  out.push(navFooter());
  return out;
}
function shadeCard() {
  return h('div', { class: 'pbl-shades', role: 'list', 'aria-label': 'Colours in this batch' }, state.W.colours.map(col => h('div', { class: 'pbl-shade', role: 'listitem', 'data-shade': col.id },
    h('span', { class: 'pbl-shade__chip' + (swatchOf(col) ? '' : ' is-blank'), style: swatchStyle(col) }),
    h('span', { class: 'pbl-shade__name' }, col.label || 'No name yet'),
    h('span', { class: 'pbl-shade__meesho' + (col.meesho ? '' : ' is-missing') }, col.meesho || 'Meesho colour?'))));
}
function updateColourBits(col) {
  if (!els.root) return;
  const sw = swatchOf(col);
  els.root.querySelectorAll('[data-swatch="' + col.id + '"], [data-shade="' + col.id + '"] .pbl-shade__chip').forEach(el => { if (sw) el.style.setProperty('--sw', sw); else el.style.removeProperty('--sw'); el.classList.toggle('is-blank', !sw); });
  const sh = els.root.querySelector('[data-shade="' + col.id + '"]');
  if (sh) {
    sh.querySelector('.pbl-shade__name').textContent = col.label || 'No name yet';
    const m = sh.querySelector('.pbl-shade__meesho'); m.textContent = col.meesho || 'Meesho colour?'; m.classList.toggle('is-missing', !col.meesho);
  }
}
function colourCard(col) {
  const W = state.W, opts = state.tpl.schema.byRole.color.options;
  const lblId = 'pbl-lbl-' + col.id, msId = 'pbl-ms-' + col.id;
  const labelIn = input({ type: 'text', id: lblId, value: col.label, maxlength: 40, placeholder: 'Wine', autocomplete: 'off', oninput: e => {
    col.label = e.target.value;
    if (!col.meesho && opts) { const d = colourDict(opts); const guess = d[normKey(col.label)]; if (guess) { col.meesho = guess; const s = els.root.querySelector('#' + msId); if (s) s.value = guess; } }
    changed(); updateColourBits(col);
  } });
  const meeshoIn = opts
    ? selectEl(opts, col.meesho, v => { col.meesho = v; changed(); updateColourBits(col); }, 'Choose', { id: msId })
    : input({ type: 'text', id: msId, value: col.meesho, oninput: e => { col.meesho = e.target.value; changed(); updateColourBits(col); } });
  const cats = W.catalogues;
  return h('article', { class: 'pbl-card', 'aria-label': (col.label || 'Unnamed') + ' colour' },
    h('div', { class: 'pbl-card__swatch' + (swatchOf(col) ? '' : ' is-blank'), 'data-swatch': col.id, style: swatchStyle(col) }),
    h('div', { class: 'pbl-card__body' },
      h('div', { class: 'pbl-card__head' },
        h('div', { class: 'pb-field' }, h('label', { class: 'pb-field__label', for: lblId }, 'Colour name'), labelIn),
        h('div', { class: 'pb-field' }, h('label', { class: 'pb-field__label', for: msId }, 'Meesho colour'), meeshoIn),
        h('button', { type: 'button', class: 'pbl-x', 'aria-label': 'Remove ' + (col.label || 'this colour'), title: 'Remove colour (its photos go back to the tray)', onclick: () => removeColour(col.id) }, '×')),
      cats.length > 1 ? h('div', { class: 'pb-field pbl-card__cat' }, h('label', { class: 'pb-field__label', for: 'pbl-cat-' + col.id }, 'Catalogue'),
        selectEl(cats.map((c, i) => ({ value: c.id, label: catName(c, i) })), catOf(col), v => { col.cat = v; commit(); }, null, { id: 'pbl-cat-' + col.id })) : null,
      h('div', { class: 'pbl-slots' }, VIEWS.map(v => slotEl(col[v], { type: 'slot', colourId: col.id, view: v }, VIEW_LABEL[v])))));
}
function photoImg(im) { return im.thumb ? h('img', { src: im.thumb, alt: '', draggable: 'false' }) : h('span', { class: 'pbl-nothumb' }, (im.format || 'photo').toUpperCase()); }
function issueBadge(im) {
  if (im.format && im.format !== 'jpeg') return h('span', { class: 'pbl-badge', title: 'Meesho asks for JPEG photos' }, im.format.toUpperCase());
  if (im.cmyk) return h('span', { class: 'pbl-badge', title: 'Saved in CMYK colours; Meesho asks for RGB' }, 'CMYK');
  return null;
}
function dragSource(el, key) {
  el.draggable = true;
  el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', 'photo:' + key); e.dataTransfer.effectAllowed = 'move'; el.classList.add('is-dragging'); });
  el.addEventListener('dragend', () => el.classList.remove('is-dragging'));
}
function dropTarget(el, target) {
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('is-over'); });
  el.addEventListener('dragleave', () => el.classList.remove('is-over'));
  el.addEventListener('drop', e => {
    e.preventDefault(); e.stopPropagation(); el.classList.remove('is-over');
    const data = e.dataTransfer.getData('text/plain') || '';
    if (data.startsWith('photo:')) { placePhoto(data.slice(6), target); state.selected = null; commit(); }
    else if (e.dataTransfer.files && e.dataTransfer.files.length) addPhotos([...e.dataTransfer.files], target);
  });
}
function onSpotClick(key, target) {
  const sel = state.selected;
  if (sel && sel !== key) { placePhoto(sel, target); state.selected = null; commit(); return; }
  if (key) { state.selected = sel === key ? null : key; rerender(); return; }
  toast('Tap a photo first, then tap this spot.');
}
function slotEl(key, target, label) {
  const im = key && state.W.images[key] ? state.W.images[key] : null;
  const sel = state.selected, isSel = !!im && sel === key;
  const b = h('button', {
    type: 'button', class: 'pbl-slot' + (im ? ' is-filled' : '') + (isSel ? ' is-selected' : '') + (sel && !isSel ? ' is-target' : ''),
    'aria-label': label + (im ? ': ' + im.name + (isSel ? ', selected' : '') : ', empty'), onclick: () => onSpotClick(key, target)
  }, im ? photoImg(im) : h('span', { class: 'pbl-slot__empty' }, sel ? 'Put here' : label), im ? h('span', { class: 'pbl-slot__tag' }, label) : null, im ? issueBadge(im) : null);
  dropTarget(b, target);
  if (im) dragSource(b, key);
  const wrap = h('div', { class: 'pbl-slot-wrap' }, b);
  if (im) wrap.append(h('button', { type: 'button', class: 'pbl-slot__x', 'aria-label': 'Take ' + im.name + ' out', title: 'Take out', onclick: () => { placePhoto(key, { type: 'tray' }); if (state.selected === key) state.selected = null; commit(); } }, '×'));
  return wrap;
}
function trayEl(keys) {
  const W = state.W;
  const tray = h('div', { class: 'pbl-tray' },
    h('div', { class: 'pbl-tray__head' }, h('h3', { class: 'pbl-h3' }, 'Not placed yet'), h('span', { class: 'fine-inline' }, plural(keys.length, 'photo'))),
    h('p', { class: 'fine' }, 'These names didn\'t say which colour they are. Tap one, then tap its spot, or turn them into colours three at a time in name order.'),
    h('div', { class: 'pbl-tray__grid' }, keys.map(k => {
      const im = W.images[k], isSel = state.selected === k;
      const b = h('button', { type: 'button', class: 'pbl-pic' + (isSel ? ' is-selected' : ''), 'aria-pressed': isSel ? 'true' : 'false', 'aria-label': im.name, onclick: () => { state.selected = isSel ? null : k; rerender(); } }, photoImg(im), issueBadge(im));
      dragSource(b, k);
      return h('div', { class: 'pbl-tphoto' }, b, h('span', { class: 'pbl-nm', title: im.name }, im.name));
    })),
    h('div', { class: 'pbl-actions' },
      btn('Make colours from these (front, back, side)', () => groupInThrees(keys)),
      btn('Remove these photos', () => removePhotos(keys), 'pb-btn--ghost is-danger')));
  dropTarget(tray, { type: 'tray' });
  return tray;
}
function cataloguesEl() {
  const W = state.W, S = state.S, many = W.catalogues.length > 1;
  const wrap = h('div', { class: 'pbl-cats' }, h('h3', { class: 'pbl-h3' }, many ? 'Catalogues' : 'Catalogue'),
    h('p', { class: 'fine' }, many ? 'Each colour card says which catalogue it goes in. Every catalogue gets its own Group ID.' : 'All the colours above go into one catalogue with one Group ID. Add another catalogue to list a second design in the same file.'),
    W.catalogues.map((cat, i) => h('div', { class: 'pbl-cat' },
      h('div', { class: 'pbl-cat__cover' }, slotEl(cat.cover, { type: 'cover', catId: cat.id }, 'Collage')),
      h('div', { class: 'pbl-grid' },
        field('Name or code', input({ type: 'text', value: cat.name, maxlength: 20, placeholder: i === 0 ? 'STRIP' : 'Design ' + (i + 1), autocomplete: 'off', oninput: e => { cat.name = e.target.value; changed(); } }), { hint: 'Goes into Style IDs and SKUs.' }),
        many ? field('Product name', input({ type: 'text', value: cat.productName, maxlength: 200, placeholder: S.productName || '', oninput: e => { cat.productName = e.target.value; changed(); } }), { hint: 'Empty uses the name from Details.' }) : null,
        field('Meesho price (₹)', input({ type: 'number', inputmode: 'decimal', min: 0, step: '0.01', value: cat.price, placeholder: S.price || '', oninput: e => { cat.price = e.target.value; changed(); } }), { hint: 'Empty uses Details.' }),
        field('MRP (₹)', input({ type: 'number', inputmode: 'decimal', min: 0, step: '0.01', value: cat.mrp, placeholder: S.mrp || '', oninput: e => { cat.mrp = e.target.value; changed(); } }), { hint: 'Empty uses Details.' })),
      many ? h('button', { type: 'button', class: 'pbl-x', 'aria-label': 'Remove ' + catName(cat, i).toLowerCase(), title: 'Remove catalogue (its colours move to the first one)', onclick: () => {
        const first = W.catalogues.find(c => c.id !== cat.id);
        W.colours.forEach(c => { if (catOf(c) === cat.id) c.cat = first.id; });
        W.catalogues = W.catalogues.filter(c => c.id !== cat.id); commit();
      } }, '×') : null)),
    h('div', { class: 'pbl-actions' }, btn('Add another catalogue', () => { W.catalogues.push(newCatalogue()); commit(); })));
  if (W.catalogues.some(c => c.cover)) {
    wrap.append(h('div', { class: 'pbl-placement' }, field('Where the collage goes', selectEl([{ value: 'last', label: 'After each colour\'s own photos' }, { value: 'first', label: 'First, as Image 1' }, { value: 'none', label: 'Leave it out' }], S.placement, v => { S.placement = v; commit(); }),
      { hint: 'Meesho\'s Image 1 is the front photo, so after the colour\'s own photos is the safer spot.' })));
  }
  return wrap;
}

/* ---- step 5 */
function linkStatus(im) {
  if (!im.link) return h('span', { class: 'pill pill--due' }, 'Needs a link');
  if (im.how === 'order') return h('span', { class: 'pill pbl-pill-order' }, 'By order, check it');
  if (im.how === 'hand') return h('span', { class: 'pill pill--paid' }, 'Added by you');
  return h('span', { class: 'pill pill--paid' }, 'Matched');
}
function renderLinks() {
  const W = state.W, used = usedPhotoKeys();
  if (!used.length) return [...title('Image links', 'Meesho\'s sheet takes a web link for each photo instead of the photo itself. Place your photos first.'), navFooter()];
  const missing = used.filter(k => !W.images[k].link);
  const out = title('Image links', 'Meesho\'s sheet takes a web link for each photo, not the photo itself. Upload these ' + plural(used.length, 'photo') + ' in the supplier panel\'s Images Bulk Upload, copy the links it gives you and paste them here.');
  out.push(banner('info', 'Use the links from Images Bulk Upload. Meesho rejects Google Drive links.'));
  const ta = textarea({ id: 'pbl-linkPaste', rows: 4, placeholder: 'Paste the links here. File names on the same line help match them.', 'aria-label': 'Links from Meesho' });
  out.push(h('div', { class: 'pbl-paste' }, ta), h('div', { class: 'pbl-actions' },
    btn('Match links', () => onMatchLinks(ta.value), 'pb-btn--primary'),
    fileBtn('Use a links file', '.xlsx,.csv,.txt', onLinksFile),
    Object.values(W.images).some(i => i.link) ? confirmBtn('Clear all links', 'Tap again to clear links', clearLinks, 'pb-btn--ghost is-danger') : null));
  const n = state.linkNote;
  if (n) out.push(banner(n.missing ? 'warn' : 'ok', 'Matched ' + n.matched + ' of ' + plural(n.total, 'link') + ' by file name.' + (n.missing ? ' ' + plural(n.missing, 'photo') + ' still ' + (n.missing === 1 ? 'needs' : 'need') + ' a link.' : ' Every photo has its link.')));
  if (W.pendingLinks.length && missing.length) {
    const k = Math.min(W.pendingLinks.length, missing.length);
    out.push(banner('warn', h('span', null, plural(W.pendingLinks.length, 'link') + (W.pendingLinks.length === 1 ? ' doesn\'t' : ' don\'t') + ' name a photo. If you uploaded the photos in the order listed below (A to Z by file name), they can be matched in that order.'),
      btn('Match ' + k + ' by order', onMatchByOrder, 'pb-btn--secondary pb-btn--sm')));
  }
  out.push(h('div', { class: 'table-wrap' }, h('table', { class: 'rtable pbl-links' },
    h('thead', null, h('tr', null, h('th', { class: 'l', scope: 'col' }, '#'), h('th', { class: 'l', scope: 'col' }, 'Photo'), h('th', { class: 'l', scope: 'col' }, 'Link'), h('th', { class: 'l', scope: 'col' }, 'Status'))),
    h('tbody', null, used.map((k, i) => {
      const im = W.images[k];
      const st = h('td', { class: 'l pbl-st' }, linkStatus(im));
      return h('tr', null,
        h('td', { class: 'l pbl-num' }, String(i + 1)),
        h('td', { class: 'l' }, h('div', { class: 'pbl-ph' }, photoImg(im), h('div', null, h('div', { class: 'pbl-ph__name' }, im.name), h('div', { class: 'pbl-ph__where' }, placeOf(k))))),
        h('td', { class: 'l' }, input({ type: 'url', value: im.link || '', placeholder: 'https://', 'aria-label': 'Link for ' + im.name, oninput: e => { im.link = e.target.value.trim(); im.how = im.link ? 'hand' : ''; changed(); st.replaceChildren(linkStatus(im)); } }),
          im.link && /^https?:\/\//i.test(im.link) ? h('a', { class: 'text-link pbl-open', href: im.link, target: '_blank', rel: 'noopener noreferrer' }, 'Open to check') : null),
        st);
    })))));
  out.push(navFooter());
  return out;
}

/* ---- step 6 */
function renderDownload() {
  const plan = currentPlan(), c = plan.counts;
  const errors = plan.issues.filter(i => i.level === 'error'), warns = plan.issues.filter(i => i.level === 'warn');
  const out = [h('h2', { class: 'form-sec__title' }, 'Download Excel')];
  if (!errors.length && c.rows) {
    out.push(h('p', { class: 'pbl-summary' }, plural(c.rows, 'row') + ' ready: ' + plural(c.products, 'colour') + ' in ' + plural(c.sizes, 'size') + (c.catalogues > 1 ? ', across ' + c.catalogues + ' catalogues' : '') + '.'));
    out.push(h('div', { class: 'pbl-actions' }, plan.parts.map((p, i) => h('button', { type: 'button', class: 'pb-btn pb-btn--primary pbl-big', onclick: () => downloadPart(plan, i) }, svgEl(SVG.dl), plan.parts.length > 1 ? 'Download file ' + (i + 1) + ' of ' + plan.parts.length : 'Download Excel'))));
    out.push(h('p', { class: 'fine' }, 'Upload it on the same Meesho page where you downloaded the template. Only the rows change; the instructions, dropdowns and other sheets stay as Meesho made them.'));
  } else {
    out.push(h('p', { class: 'pbl-summary' }, errors.length ? plural(errors.length, 'thing') + ' to fix before downloading' : 'Nothing to download yet'));
  }
  const list = (items, level) => h('ul', { class: 'pbl-issues' }, items.slice(0, 14).map(i => h('li', { class: 'is-' + level }, h('span', null, i.msg), btn(STEP_TITLE[i.where], () => go(i.where), 'pb-btn--ghost pb-btn--sm'))),
    items.length > 14 ? h('li', { class: 'is-more' }, 'and ' + (items.length - 14) + ' more') : null);
  if (errors.length) out.push(list(errors, 'error'));
  if (warns.length) out.push(h('h3', { class: 'pbl-h3' }, 'Worth a look'), list(warns, 'warn'));
  if (c.rows) {
    const rows = plan.parts.flatMap(p => p.rows);
    out.push(h('h3', { class: 'pbl-h3' }, 'What goes in the sheet'), h('div', { class: 'table-wrap pbl-preview' }, h('table', { class: 'rtable' },
      h('thead', null, h('tr', null, ['Group', 'Colour', 'Meesho colour', 'Size', 'Product name'].map(t => h('th', { class: 'l', scope: 'col' }, t)), ['Price', 'MRP'].map(t => h('th', { scope: 'col' }, t)), h('th', { class: 'l', scope: 'col' }, 'SKU'), h('th', { scope: 'col' }, 'Photos'))),
      h('tbody', null, rows.slice(0, 120).map(r => { const m = r.meta; return h('tr', null, h('td', { class: 'l' }, m.group), h('td', { class: 'l' }, m.colour), h('td', { class: 'l' }, m.meesho), h('td', { class: 'l' }, m.size), h('td', { class: 'l' }, m.name), h('td', null, '₹' + fmt(m.price)), h('td', null, '₹' + fmt(m.mrp)), h('td', { class: 'l' }, m.sku), h('td', null, String(m.photos))); })))));
    if (rows.length > 120) out.push(h('p', { class: 'fine' }, 'Showing the first 120 of ' + rows.length + ' rows.'));
  }
  if (state.downloaded) out.push(h('div', { class: 'pbl-next' }, h('p', null, 'Listing another design? Start a new batch. Your template, details and sizes stay.'), confirmBtn('Start a new batch', 'Tap again to clear this batch', newBatch, 'pb-btn--primary')));
  out.push(navFooter());
  return out;
}

/* ---------------------------------------------------------------- mount */

function firstOpenStep() {
  const plan = currentPlan();
  const has = where => plan.issues.some(i => i.level === 'error' && i.where === where);
  if (has('details')) return 'details';
  if (has('sizes')) return 'sizes';
  if (!Object.keys(state.W.images).length || has('photos')) return 'photos';
  if (has('links')) return 'links';
  return 'download';
}
async function loadSaved() {
  state.S = loadSettings();
  downloadsCap();
  try {
    const w = await idbGet('work');
    if (w && typeof w === 'object') state.W = normalizeWork(w);
    const t = await idbGet('template');
    if (t && t.bytes) { await applyTemplate(t.bytes, t.name, true); state.step = firstOpenStep(); }
  } catch (e) { /* nothing saved yet, or storage is off */ }
  await applyShopDefaults();
}
/** Called by PakkaBill each time the Meesho listing page opens. */
function mount(el) {
  if (!document.getElementById('pbl-css')) document.head.append(h('style', { id: 'pbl-css' }, PBL_CSS));
  els.pill = h('span', { class: 'pill pill--void' }, 'No template yet');
  els.steps = h('ol', { class: 'pbl-steps', 'aria-label': 'Listing steps' });
  els.panel = h('section', { class: 'paper pbl-panel' });
  els.root = h('div', { class: 'pbl' },
    h('div', { class: 'page-head' },
      h('div', null, h('h1', { class: 'page-title' }, 'Meesho listing'), h('p', { class: 'page-sub' }, 'Turn catalogue photos into Meesho\'s bulk-upload Excel.')),
      els.pill),
    els.steps, els.panel);
  el.replaceChildren(els.root);
  if (!state.loaded) {
    els.panel.append(h('p', { class: 'pbl-empty' }, 'Opening your listing tool…'));
    state.loaded = loadSaved().catch(() => {});
  }
  state.loaded.then(() => { if (els.root && els.root.isConnected && els.root.parentNode === el) renderAll(); });
}

    return { mount };
  }

  window.pbListingMount = function (el) {
    if (!el || el.__pblMounted) return;
    el.__pblMounted = true;
    try {
      if (!app) app = start();
      app.mount(el);
    } catch (e) {
      var b = document.createElement('div');
      b.className = 'banner banner--warn';
      b.textContent = 'The Meesho listing tool could not start: ' + (e && e.message ? e.message : e) + '. Reload PakkaBill and try again.';
      el.replaceChildren ? el.replaceChildren(b) : (el.innerHTML = '', el.appendChild(b));
    }
  };
})();
