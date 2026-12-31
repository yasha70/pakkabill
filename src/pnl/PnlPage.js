'use client';

// The Profit & Loss tool: its own page (/pnl.html), shown inside the app in a frame (?embed=1).
import { useEffect } from 'react';
import { startPnl } from './start';

// React draws this frame once and never changes it; ./start fills it in and handles every tap.
export default function PnlPage() {
  useEffect(() => {
    startPnl();
  }, []);
  return (
    <>
      <header className="band">
        <div className="band-in">
          <span className="mark" lang="hi" aria-hidden="true">पक्का बिल</span>
          <div className="brand">
            <b>PakkaBill</b>
            <span>Meesho P&L and reconciliation</span>
          </div>
          <div className="band-biz" id="band-biz" />
        </div>
      </header>
      <nav className="tabs" aria-label="Sections">
        <div className="tabs-wrap">
          <div className="tabs-in" id="tabs-in" role="tablist" />
          <div className="lang-sw" id="lang-sw" role="group" aria-label="Language / भाषा">
            <button type="button" data-act="lang" data-v="en" lang="en">EN</button>
            <button type="button" data-act="lang" data-v="hi" lang="hi">हिंदी</button>
          </div>
        </div>
      </nav>
      <main id="main">
        <section className="panel" id="p-pl" role="tabpanel" aria-labelledby="t-pl" hidden />
        <section className="panel" id="p-ret" role="tabpanel" aria-labelledby="t-ret" hidden />
        <section className="panel" id="p-health" role="tabpanel" aria-labelledby="t-health" hidden />
        <section className="panel" id="p-rc" role="tabpanel" aria-labelledby="t-rc" hidden />
        <section className="panel" id="p-data" role="tabpanel" aria-labelledby="t-data" hidden />
        <section className="panel" id="p-costs" role="tabpanel" aria-labelledby="t-costs" hidden />
        <section className="panel" id="p-calc" role="tabpanel" aria-labelledby="t-calc" hidden />
        <section className="panel" id="p-exp" role="tabpanel" aria-labelledby="t-exp" hidden />
        <section className="panel" id="p-set" role="tabpanel" aria-labelledby="t-set" hidden />
        <section className="panel" id="p-guide" role="tabpanel" aria-labelledby="t-guide" hidden />
      </main>
      <div className="toast" id="toast" role="status" aria-live="polite" hidden />
      <div className="busy" id="busy" hidden>
        <div id="busy-t" role="status">Working</div>
      </div>
    </>
  );
}
