// Starts the P&L once its page is on screen: the app first, then what is built on it.
import { A, startApp } from './app';
import { addExports } from './exports';
import { addGuide } from './guide';
import { addViews } from './views';

let started = false;
export async function startPnl() {
  if (started) return;
  started = true;
  startApp();
  addViews();
  addExports();
  addGuide();
  // the Hindi words are a big file: only for those who read Hindi, and before the first screen is drawn
  let hindi = false;
  try { hindi = localStorage.getItem('hisaab:lang') === 'hi'; } catch { /* no storage: English */ }
  if (hindi) await import('./hindi').catch(() => {});
  A.boot();
}
