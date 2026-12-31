import html2canvas from 'html2canvas';
import { billTitle } from './model';

let renderHost = null;
export let setRenderHost = (e) => {
  renderHost = e;
};
export let pdfCache = new Map();
export let pdfKey = (e, A) =>
  [e.id, e.updatedAt, A, e.template, e.accent, e.showQr, e.status, JSON.stringify(e.cols || 0)].join('|');
export async function imagesReady(e) {
  let A = Array.from(e.querySelectorAll('img'));
  await Promise.all(
    A.map((e) =>
      e.complete && e.naturalWidth
        ? null
        : new Promise((A) => {
            e.onload = e.onerror = () => A(null);
            setTimeout(() => A(null), 2500);
          }),
    ),
  );
}
let PAGE_HEIGHT = Math.round(235818 / 210);
async function sheetToPdf(e, A) {
  var t;
  let fonts = document.fonts;
  if (fonts?.ready) {
    await fonts.ready;
  }
  await imagesReady(e);
  let H2C = html2canvas;
  let a = (function (e) {
    let offsetHeight = e.offsetHeight;
    if (offsetHeight <= PAGE_HEIGHT + 2) {
      return [0];
    }
    let top = e.getBoundingClientRect().top;
    let r = new Set();
    e.querySelectorAll('[data-keep], tr').forEach((e) => {
      let A = e.getBoundingClientRect();
      r.add(Math.round(A.top - top));
      r.add(Math.round(A.bottom - top));
    });
    let n = [...r].sort((e, A) => e - A);
    let a = [0];
    let s = 0;
    for (let e = 0; e < 60; e++) {
      let e = a.length === 1;
      let t = offsetHeight - s;
      if (e ? t <= PAGE_HEIGHT : t <= PAGE_HEIGHT - 34) {
        break;
      }
      let r = s + (e ? PAGE_HEIGHT - 34 : PAGE_HEIGHT - 68);
      let i = -1;
      for (let e of n) {
        if (e > s + 60 && e <= r) {
          i = e;
        }
      }
      if (i < 0) {
        i = r;
      }
      a.push(i);
      s = i;
    }
    return a;
  })(e);
  let offsetHeightValue = e.offsetHeight;
  let i = [];
  let W = e.offsetWidth || 794;
  for (let pI = 0; pI < a.length; pI++) {
    let A = a[pI];
    let t = pI + 1 < a.length ? a[pI + 1] : offsetHeightValue;
    let o = (pI !== 0) * 34;
    let c = Math.min(t - A, PAGE_HEIGHT - o);
    let pg = null;
    for (let S of [5, 4, 3, 2]) {
      let n = null;
      let r = null;
      try {
        n = await H2C(e, {
          scale: S,
          y: A,
          height: c,
          width: W,
          backgroundColor: '#ffffff',
          logging: false,
          useCORS: false,
        });
        r = document.createElement('canvas');
        r.width = Math.round(S * 794);
        r.height = Math.round(S * PAGE_HEIGHT);
        let l = r.getContext('2d');
        if (!l) {
          throw Error('Canvas is not available');
        }
        l.fillStyle = '#ffffff';
        l.fillRect(0, 0, r.width, r.height);
        l.imageSmoothingQuality = 'high';
        l.drawImage(n, 0, 0, n.width, n.height, 0, Math.round(S * o), r.width, Math.round(S * c));
        let u = r.toDataURL('image/jpeg', 0.95);
        if (u.length < 2000) {
          throw Error('Canvas too large');
        }
        let b = atob(u.slice(u.indexOf(',') + 1));
        let j = new Uint8Array(b.length);
        for (let x = 0; x < b.length; x++) {
          j[x] = b.charCodeAt(x);
        }
        pg = {
          jpeg: j,
          w: r.width,
          h: r.height,
        };
      } catch (err) {
        if (S === 2) {
          throw err;
        }
      } finally {
        if (n) {
          n.width = n.height = 0;
        }
        if (r) {
          r.width = r.height = 0;
        }
      }
      if (pg) {
        break;
      }
    }
    i.push(pg);
  }
  return (function (e, A) {
    let t = new TextEncoder();
    let r = [];
    let n = [];
    let a = 0;
    let s = (e) => {
      let A = typeof e == 'string' ? t.encode(e) : e;
      r.push(A);
      a += A.byteLength;
    };
    let i = (e, A) => {
      n[e] = a;
      s(`${e} 0 obj
${A}
endobj
`);
    };
    s('%PDF-1.4\n%âãÏÓ\n');
    i(1, '<< /Type /Catalog /Pages 2 0 R >>');
    i(2, `<< /Type /Pages /Kids [${e.map((e, A) => `${4 + A * 3} 0 R`).join(' ')}] /Count ${e.length} >>`);
    i(
      3,
      `<< /Title ${(function (e) {
        let A = 'FEFF';
        for (let t of e) {
          let e = t.codePointAt(0) ?? 63;
          if (e > 65535) {
            let t = e - 65536;
            A += (55296 + (t >> 10)).toString(16).padStart(4, '0') + (56320 + (t & 1023)).toString(16).padStart(4, '0');
          } else {
            A += e.toString(16).padStart(4, '0');
          }
        }
        return `<${A.toUpperCase()}>`;
      })(A)} /Producer (PakkaBill) /CreationDate (${(function (e = new Date()) {
        let A = (e) => String(e).padStart(2, '0');
        return `D:${e.getFullYear()}${A(e.getMonth() + 1)}${A(e.getDate())}${A(e.getHours())}${A(e.getMinutes())}${A(e.getSeconds())}`;
      })()}) >>`,
    );
    e.forEach((e, A) => {
      let t = 4 + A * 3;
      let r = t + 1;
      let l = t + 2;
      i(
        t,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im${A} ${l} 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ${r} 0 R >>`,
      );
      let o = `q 595.28 0 0 841.89 0 0 cm /Im${A} Do Q`;
      i(
        r,
        `<< /Length ${o.length} >>
stream
${o}
endstream`,
      );
      n[l] = a;
      s(`${l} 0 obj
<< /Type /XObject /Subtype /Image /Width ${e.w} /Height ${e.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${e.jpeg.byteLength} >>
stream
`);
      s(e.jpeg);
      s('\nendstream\nendobj\n');
    });
    let l = 4 + e.length * 3;
    let o = a;
    let c = `xref
0 ${l}
0000000000 65535 f 
`;
    for (let e = 1; e < l; e++) {
      c += `${String(n[e]).padStart(10, '0')} 00000 n 
`;
    }
    s(c);
    s(`trailer
<< /Size ${l} /Root 1 0 R /Info 3 0 R >>
startxref
${o}
%%EOF
`);
    return new Blob(r, {
      type: 'application/pdf',
    });
  })(i, A);
}
let pdfQueue = Promise.resolve();
export function billPdf(e, A) {
  let t = pdfKey(e, A);
  let r = pdfCache.get(t);
  if (r) {
    return Promise.resolve(r);
  }
  let n = pdfQueue.then(async () => {
    let r = renderHost;
    if (!r) {
      throw Error('The page is still loading. Try again.');
    }
    let n = await new Promise((t) =>
      r({
        inv: e,
        copy: A,
        resolve: t,
      }),
    );
    try {
      if (!n) {
        throw Error('Could not prepare the bill for export.');
      }
      let A = await sheetToPdf(n, `${billTitle(e)} ${e.number}`);
      pdfCache.set(t, A);
      return A;
    } finally {
      r(null);
    }
  });
  pdfQueue = n.catch(() => undefined);
  return n;
}
