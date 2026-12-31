import { imagesReady } from './pdf';
import { device } from '../lib/files';

let printHost = null;
export let setPrintHost = (e) => {
  printHost = e;
};
export async function printBill(e, A, t) {
  if (!printHost) {
    return;
  }
  printHost({
    inv: e,
    copies: A,
  });
  await new Promise((e) => {
    let A = (t) => (t <= 0 ? e() : requestAnimationFrame(() => A(t - 1)));
    A(2);
  });
  let fonts = document.fonts;
  if (fonts?.ready) {
    await fonts.ready;
  }
  let n = document.getElementById('print-root');
  if (n) {
    await imagesReady(n);
  }
  let a = false;
  let s = () => {
    a = true;
  };
  let i = window.matchMedia('print');
  let l = (e) => e.matches && s();
  window.addEventListener('beforeprint', s);
  i.addEventListener?.('change', l);
  window.print();
  setTimeout(() => {
    window.removeEventListener('beforeprint', s);
    i.removeEventListener?.('change', l);
    if (!a && device.framed) {
      t?.();
    }
  }, 1500);
}
