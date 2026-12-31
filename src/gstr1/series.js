export let DOC_NAMES = {
  1: 'Invoices for outward supply',
  4: 'Debit notes',
  5: 'Credit notes',
};
export function documentSeries(e, A, t, r = new Set()) {
  let n = new Map();
  let pbV = [...new Set(e.map((e) => e.trim()).filter(Boolean))];
  (window.PBG1
    ? window.PBG1.splitSeries(pbV)
    : pbV.map((A) => {
        let e = /^(.*?)(\d+)$/.exec(A);
        return {
          s: A,
          prefix: e ? e[1] : A,
          n: e ? parseInt(e[2], 10) : NaN,
          w: e ? e[2].length : 0,
        };
      })
  ).forEach((x) => {
    let r = n.get(x.prefix) || [];
    r.push({
      n: isNaN(x.n) ? 0 : x.n,
      s: x.s,
      w: isNaN(x.n) ? 0 : x.w,
    });
    n.set(x.prefix, r);
  });
  return [...n.entries()].map(([e, n]) => {
    n.sort((e, A) => e.n - A.n);
    let a = n[0];
    let s = n[n.length - 1];
    let i = new Set(n.map((e) => e.n));
    let l = [];
    for (let A = a.n; A <= s.n && l.length < 12; A++) {
      if (!i.has(A)) {
        l.push(e + String(A).padStart(a.w, '0'));
      }
    }
    return {
      key: `${A}|${t}|${e}`,
      docNum: A,
      label: DOC_NAMES[A] || 'Documents',
      source: t,
      prefix: e,
      from: a.s,
      to: s.s,
      count: n.length,
      cancel: n.filter((e) => r.has(e.s)).length,
      rangeSize: a.w ? s.n - a.n + 1 : n.length,
      missing: l,
    };
  });
}
