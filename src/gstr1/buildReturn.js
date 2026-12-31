import { calculateBill } from '../bills/model';
import { periodLabel } from './carry';
import { formatMoney, round2 } from '../lib/format';
import { stateName } from '../lib/states';

const emptyTax = () => ({
  txval: 0,
  iamt: 0,
  camt: 0,
  samt: 0,
});
const portalDate = (e) => `${e.slice(8, 10)}-${e.slice(5, 7)}-${e.slice(0, 4)}`;
export function buildReturn(e) {
  let A = e.gstin.slice(0, 2);
  let t = new Set(e.months);
  let r = new Map();
  let n = new Map();
  let a = new Map();
  let s = new Map();
  let i = {
    rows: 0,
    txval: 0,
    tax: 0,
  };
  let l = {
    rows: 0,
    txval: 0,
    tax: 0,
  };
  let o = new Set();
  let c = 0;
  let u = [];
  let f = (e, A, t, r) => {
    e.txval += A;
    if (r) {
      e.iamt += t;
    } else {
      e.camt += t / 2;
      e.samt += t / 2;
    }
  };
  let d = (e, A, t, r, n, a, s) => {
    let i = `${A}|${t}`;
    let l = e.get(i) || {
      hsn: A,
      rt: t,
      qty: 0,
      value: 0,
      desc: '',
      ...emptyTax(),
    };
    l.qty += r;
    l.value += n + a;
    f(l, n, a, s);
    e.set(i, l);
  };
  let h = emptyTax();
  let p = (e, t, n, a, s) => {
    let i = e !== A;
    f(h, a, s, i);
    let l = `${e}|${t}|${n}`;
    let o = r.get(l) || {
      pos: e,
      rt: t,
      etin: n,
      inter: i,
      ...emptyTax(),
    };
    f(o, a, s, i);
    r.set(l, o);
  };
  let g = new Map();
  let m = new Map();
  let B = 0;
  let w = 0;
  let v = 0;
  let pbNilMap = new Map();
  let pbExRows = 0;
  let pbOrdHsn = new Map();
  let pbEcoPos = new Map();
  for (let r of e.tcs) {
    if (r.hsn && r.order && !pbOrdHsn.has(r.order)) {
      pbOrdHsn.set(r.order, r.hsn);
    }
  }
  let pbNet = new Map();
  let pbCarry = new Map();
  let pbCdn = new Map();
  let pbEBS = e.etinBySource || {};
  for (let r of e.tcs) {
    if (!t.has(r.period) || !r.pos || (r.buyerGstin && r.invNo) || (!r.rate && !r.tax)) {
      continue;
    }
    let k = r.pos + '|' + r.rate;
    pbNet.set(k, (pbNet.get(k) || 0) + (r.kind === 'returns' ? -1 : 1) * r.taxable);
  }
  let pbNeg = new Set([...pbNet].filter(([k, v]) => v < -0.005).map(([k]) => k));
  let pbCO = (r, b, y, s, x) => {
    let k = r.pos + '|' + r.rate + '|' + x;
    let c = pbCarry.get(k) || {
      pos: r.pos,
      rate: r.rate,
      etin: x,
      txval: 0,
      tax: 0,
      qty: 0,
      hsn: {},
    };
    c.txval += b;
    c.tax += y;
    c.qty += s * (r.qty || 0);
    if (r.hsn) {
      let z = (c.hsn[r.hsn] ||= {
        txval: 0,
        tax: 0,
        qty: 0,
      });
      z.txval += b;
      z.tax += y;
      z.qty += s * (r.qty || 0);
    }
    pbCarry.set(k, c);
  };
  for (let r of e.tcs) {
    if (!r.hsn && !!r.order && !!pbOrdHsn.has(r.order)) {
      r = {
        ...r,
        hsn: pbOrdHsn.get(r.order),
      };
    }
    if (!t.has(r.period)) {
      c++;
      continue;
    }
    if (!r.pos) {
      o.add(r.stateRaw || '(blank)');
      continue;
    }
    let a = m.get(r.source) || {
      source: r.source,
      sales: 0,
      returns: 0,
      rows: 0,
    };
    a.rows++;
    if (r.kind === 'returns') {
      a.returns += r.taxable;
    } else {
      a.sales += r.taxable;
    }
    m.set(r.source, a);
    if (r.buyerGstin && r.invNo) {
      let pbX = r.etin || pbEBS[r.source] || '';
      if (pbX && (r.rate || r.tax)) {
        let pbU = r.kind === 'returns' ? -1 : 1;
        let pbK = pbX + '|' + r.pos;
        let pbQ = pbEcoPos.get(pbK) || {
          txval: 0,
          tax: 0,
          byRate: new Map(),
          hsnBy: new Map(),
        };
        pbQ.txval += pbU * r.taxable;
        pbQ.tax += pbU * r.tax;
        pbQ.byRate.set(r.rate, (pbQ.byRate.get(r.rate) || 0) + pbU * r.taxable);
        pbEcoPos.set(pbK, pbQ);
      }
      if (r.kind === 'returns') {
        if (!r.cnNo) {
          B++;
          continue;
        }
        let k = `${r.buyerGstin}|${r.cnNo}`;
        let N = pbCdn.get(k) || {
          ctin: r.buyerGstin,
          pos: r.pos,
          num: r.cnNo,
          dt: r.cnDate || r.invDate,
          rows: [],
        };
        N.rows.push(r);
        pbCdn.set(k, N);
        continue;
      }
      let e = `${r.buyerGstin}|${r.invNo}`;
      let A = g.get(e) || {
        ctin: r.buyerGstin,
        pos: r.pos,
        invNo: r.invNo,
        invDate: r.invDate,
        source: r.source,
        rows: [],
      };
      A.rows.push(r);
      g.set(e, A);
      continue;
    }
    let u = r.kind === 'returns' ? -1 : 1;
    let h = r.pos !== A;
    let b = u * r.taxable;
    let y = u * r.tax;
    let C = r.kind === 'returns' ? l : i;
    C.rows++;
    C.txval += r.taxable;
    C.tax += r.tax;
    let x = r.etin || e.etinBySource[r.source] || '';
    let pbNil = !r.rate && !r.tax;
    if (x && !pbNil) {
      (() => {
        let e = x + '|' + r.pos;
        let A = pbEcoPos.get(e) || {
          txval: 0,
          tax: 0,
          byRate: new Map(),
          hsnBy: new Map(),
        };
        A.txval += b;
        A.tax += y;
        A.byRate.set(r.rate, (A.byRate.get(r.rate) || 0) + b);
        let t = A.hsnBy.get(r.rate) || new Map();
        if (r.hsn) {
          t.set(r.hsn, (t.get(r.hsn) || 0) + b);
        }
        A.hsnBy.set(r.rate, t);
        pbEcoPos.set(e, A);
      })();
    }
    if (!pbNil && pbNeg.has(r.pos + '|' + r.rate)) {
      pbCO(r, b, y, u, x);
      continue;
    }
    if (pbNil) {
      let e = `${h ? 'INTRB2C' : 'INTRAB2C'}`;
      let A = pbNilMap.get(e) || {
        sply_ty: e,
        expt_amt: 0,
        nil_amt: 0,
        ngsup_amt: 0,
      };
      if (r.exempt) {
        A.expt_amt += b;
        pbExRows++;
      } else {
        A.nil_amt += b;
      }
      pbNilMap.set(e, A);
    } else {
      p(r.pos, r.rate, e.tagEtin ? x : '', b, y);
    }
    if (r.hsn) {
      d(n, r.hsn, r.rate, u * r.qty, b, y, h);
    } else {
      w += b;
      v++;
    }
    if (x && !pbNil) {
      let e = s.get(x) || {
        etin: x,
        ...emptyTax(),
      };
      f(e, b, y, h);
      s.set(x, e);
    }
  }
  let b = new Map();
  let y = new Map();
  let C = 0;
  let x = 0;
  let E = 0;
  g.forEach((t) => {
    let r = t.pos !== A;
    let n = new Map();
    let i = 0;
    t.rows.forEach((A) => {
      let t = n.get(A.rate) || emptyTax();
      t.txval += A.taxable;
      if (r) {
        t.iamt += A.tax;
      } else {
        t.camt += A.tax / 2;
        t.samt += A.tax / 2;
      }
      n.set(A.rate, t);
      f(h, A.taxable, A.tax, r);
      i += A.taxable + A.tax;
      d(a, A.hsn || '(no HSN)', A.rate, A.qty, A.taxable, A.tax, r);
      let l = A.etin || e.etinBySource[A.source] || '';
      if (l) {
        let e = s.get(l) || {
          etin: l,
          ...emptyTax(),
        };
        f(e, A.taxable, A.tax, r);
        s.set(l, e);
      }
    });
    let l = [...n.entries()].map(([e, A], t) => ({
      num: t + 1,
      itm_det: r
        ? {
            rt: e,
            txval: round2(A.txval),
            iamt: round2(A.iamt),
            csamt: 0,
          }
        : {
            rt: e,
            txval: round2(A.txval),
            camt: round2(A.camt),
            samt: round2(A.samt),
            csamt: 0,
          },
    }));
    let o = b.get(t.ctin) || [];
    o.push({
      inum: t.invNo,
      idt: t.invDate ? portalDate(t.invDate) : '',
      val: round2(i),
      pos: t.pos,
      rchrg: 'N',
      inv_typ: 'R',
      itms: l,
    });
    b.set(t.ctin, o);
    E++;
  });
  for (let i of e.local) {
    if (i.docType !== 'invoice' || i.status === 'cancelled' || !t.has(i.date.slice(0, 7))) {
      continue;
    }
    let e = i.pos || i.buyer.stateCode || A;
    let { calc } = calculateBill({
      ...i,
      pos: e,
      seller: {
        ...i.seller,
        stateCode: A,
      },
    });
    let l = e !== A;
    let o = new Map();
    i.items.forEach((e, A) => {
      let t = calc.lines[A];
      if (!t || (!t.qty && !t.value)) {
        return;
      }
      let r = o.get(t.rate) || emptyTax();
      r.txval += t.taxable;
      r.iamt += t.igst;
      r.camt += t.cgst;
      r.samt += t.sgst;
      o.set(t.rate, r);
      if (i.buyer.gstin) {
        f(h, t.taxable, t.tax, l);
      }
      d(i.buyer.gstin ? a : n, e.hsn || '(no HSN)', t.rate, t.qty, t.taxable, t.tax, l);
    });
    let c = [...o.entries()].map(([e, A], t) => ({
      num: t + 1,
      itm_det: l
        ? {
            rt: e,
            txval: round2(A.txval),
            iamt: round2(A.iamt),
            csamt: 0,
          }
        : {
            rt: e,
            txval: round2(A.txval),
            camt: round2(A.camt),
            samt: round2(A.samt),
            csamt: 0,
          },
    }));
    if (i.buyer.gstin) {
      let A = i.buyer.gstin.toUpperCase();
      let t = b.get(A) || [];
      t.push({
        inum: i.number,
        idt: portalDate(i.date),
        val: round2(calc.total),
        pos: e,
        rchrg: i.reverseCharge ? 'Y' : 'N',
        inv_typ: 'R',
        itms: c,
      });
      b.set(A, t);
      C++;
    } else if (l && calc.total > 100000) {
      let A = y.get(e) || [];
      A.push({
        inum: i.number,
        idt: portalDate(i.date),
        val: round2(calc.total),
        itms: c.map((e) => ({
          num: e.num,
          itm_det: {
            rt: e.itm_det.rt,
            txval: e.itm_det.txval,
            iamt: e.itm_det.iamt || 0,
            csamt: 0,
          },
        })),
      });
      y.set(e, A);
      x++;
    } else {
      o.forEach((A, t) => {
        let n = `${e}|${t}|`;
        let a = r.get(n) || {
          pos: e,
          rt: t,
          etin: '',
          inter: l,
          ...emptyTax(),
        };
        a.txval += A.txval;
        a.iamt += A.iamt;
        a.camt += A.camt;
        a.samt += A.samt;
        r.set(n, a);
      });
    }
  }
  let pbCdnr = new Map();
  let pbCdnN = 0;
  pbCdn.forEach((t) => {
    let r = t.pos !== A;
    let n = new Map();
    let i = 0;
    t.rows.forEach((A) => {
      let t = n.get(A.rate) || emptyTax();
      t.txval += A.taxable;
      if (r) {
        t.iamt += A.tax;
      } else {
        t.camt += A.tax / 2;
        t.samt += A.tax / 2;
      }
      n.set(A.rate, t);
      f(h, -A.taxable, -A.tax, r);
      i += A.taxable + A.tax;
      d(a, A.hsn || '(no HSN)', A.rate, -A.qty, -A.taxable, -A.tax, r);
      let l = A.etin || e.etinBySource[A.source] || '';
      if (l) {
        let e = s.get(l) || {
          etin: l,
          ...emptyTax(),
        };
        f(e, -A.taxable, -A.tax, r);
        s.set(l, e);
      }
    });
    let l = [...n.entries()].map(([e, A], t) => ({
      num: t + 1,
      itm_det: r
        ? {
            rt: e,
            txval: round2(A.txval),
            iamt: round2(A.iamt),
            csamt: 0,
          }
        : {
            rt: e,
            txval: round2(A.txval),
            camt: round2(A.camt),
            samt: round2(A.samt),
            csamt: 0,
          },
    }));
    let o = pbCdnr.get(t.ctin) || [];
    o.push({
      ntty: 'C',
      nt_num: t.num,
      nt_dt: t.dt ? portalDate(t.dt) : '',
      pos: t.pos,
      rchrg: 'N',
      inv_typ: 'R',
      val: round2(i),
      itms: l,
    });
    pbCdnr.set(t.ctin, o);
    pbCdnN++;
  });
  let pbRecBefore = [...pbEcoPos].map(([e, A]) => ({
    etin: e.slice(0, 15),
    pos: e.slice(16),
    txval: A.txval,
    tax: A.tax,
  }));
  let pbAdj = 0;
  let pbHsnMiss = 0;
  if (e.portal) {
    let t = new Map();
    let pbOps = new Set(e.portal.map((e) => e.etin));
    let pbHm = n;
    e.portal.forEach((e) => {
      let A = e.etin + '|' + e.pos;
      t.set(A, (t.get(A) || 0) + e.net);
    });
    let pbTop = (e) => {
      let A = new Map();
      pbEcoPos.forEach((t, r) => {
        if (r.startsWith(e + '|')) {
          t.byRate.forEach((e, t) => A.set(t, (A.get(t) || 0) + e));
        }
      });
      return [...A].sort((e, A) => A[1] - e[1])[0]?.[0] ?? 18;
    };
    new Set([...t.keys(), ...[...pbEcoPos.keys()].filter((e) => pbOps.has(e.slice(0, 15)))]).forEach((i) => {
      let l = i.slice(0, 15);
      let o = i.slice(16);
      let c = pbEcoPos.get(i);
      let u0 = (t.get(i) || 0) - (c ? c.txval : 0);
      if (Math.abs(u0) < 1e-9 || !o) {
        return;
      }
      let d0 = c ? [...c.byRate].filter((e) => e[1]) : [];
      if (!d0.length) {
        d0 = [[pbTop(l), 1]];
      }
      let g0 = d0.reduce((e, A) => e + Math.abs(A[1]), 0) || 1;
      let m0 = o !== A;
      d0.forEach(([t, n]) => {
        let a = (u0 * Math.abs(n)) / g0;
        let i = (a * t) / 100;
        let c = `${o}|${t}|${e.tagEtin ? l : ''}`;
        let d = r.get(c) || {
          pos: o,
          rt: t,
          etin: e.tagEtin ? l : '',
          inter: m0,
          ...emptyTax(),
        };
        f(d, a, i, m0);
        r.set(c, d);
        let g = s.get(l) || {
          etin: l,
          ...emptyTax(),
        };
        f(g, a, i, m0);
        s.set(l, g);
        f(h, a, i, m0);
        pbAdj += a;
        let pk = null;
        let pv = -Infinity;
        let pbHs = c && c.hsnBy && c.hsnBy.get(t);
        if (pbHs) {
          pbHs.forEach((e, A) => {
            if (pbHm.has(`${A}|${t}`) && e > pv) {
              pv = e;
              pk = `${A}|${t}`;
            }
          });
        }
        if (!pk) {
          pv = -Infinity;
          pbHm.forEach((e, A) => {
            if (e.rt === t && e.txval > pv) {
              pv = e.txval;
              pk = A;
            }
          });
        }
        if (pk) {
          f(pbHm.get(pk), a, i, m0);
          pbHm.get(pk).value += a + i;
        } else {
          pbHsnMiss += a;
        }
      });
    });
  }
  let F = (e) => ({
    ...e,
    txval: round2(e.txval),
    iamt: round2(e.iamt),
    camt: round2(e.camt),
    samt: round2(e.samt),
  });
  let Q = (e) => e.txval !== 0 || e.iamt !== 0 || e.camt !== 0 || e.samt !== 0;
  let U = [...r.values()]
    .map(F)
    .filter(Q)
    .sort((e, A) => e.pos.localeCompare(A.pos) || e.rt - A.rt || e.etin.localeCompare(A.etin));
  let T = (A) =>
    [...A.values()]
      .map((A) => ({
        ...F(A),
        qty: round2(A.qty),
        value: round2(A.value),
        desc: (e.hsnDesc[A.hsn] || '').trim(),
      }))
      .filter(Q)
      .sort((e, A) => e.hsn.localeCompare(A.hsn) || e.rt - A.rt);
  let S = T(n);
  let k = T(a);
  let I = [...s.values()].map(F).filter(Q);
  let N = F(h);
  let H = (A) =>
    A.map((A, t) => ({
      hsn_sc: A.hsn,
      desc: (
        (A.desc || '')
          .replace(/["\\`]+/g, '')
          .replace(/\s+/g, ' ')
          .trim() || 'Goods'
      ).slice(0, 30),
      uqc: A.hsn.startsWith('99') ? 'NA' : e.uqc,
      qty: A.hsn.startsWith('99') ? 0 : A.qty,
      rt: A.rt,
      txval: A.txval,
      iamt: A.iamt,
      camt: A.camt,
      samt: A.samt,
      csamt: 0,
      num: t + 1,
    }));
  let L = {
    gstin: e.gstin,
    fp: e.fp,
    version: 'GST3.2.4',
    hash: 'hash',
  };
  if (b.size) {
    L.b2b = [...b.entries()].map(([e, A]) => ({
      ctin: e,
      inv: A,
    }));
  }
  if (y.size) {
    L.b2cl = [...y.entries()].map(([e, A]) => ({
      pos: e,
      inv: A,
    }));
  }
  if (pbCdnr.size) {
    L.cdnr = [...pbCdnr.entries()].map(([e, A]) => ({
      ctin: e,
      nt: A,
    }));
  }
  if (pbNilMap.size) {
    L.nil = {
      inv: [...pbNilMap.values()]
        .map((e) => ({
          ...e,
          expt_amt: round2(e.expt_amt),
          nil_amt: round2(e.nil_amt),
          ngsup_amt: 0,
        }))
        .filter((e) => e.expt_amt || e.nil_amt),
    };
    if (!L.nil.inv.length) {
      delete L.nil;
    }
  }
  if (U.length) {
    L.b2cs = U.map((e) => ({
      sply_ty: e.inter ? 'INTER' : 'INTRA',
      rt: e.rt,
      typ: e.etin ? 'E' : 'OE',
      ...(e.etin
        ? {
            etin: e.etin,
          }
        : {}),
      pos: e.pos,
      txval: e.txval,
      ...(e.inter
        ? {
            iamt: e.iamt,
          }
        : {
            camt: e.camt,
            samt: e.samt,
          }),
      csamt: 0,
    }));
  }
  L.hsn = {
    hsn_b2b: H(k),
    hsn_b2c: H(S),
  };
  L.doc_issue = {
    doc_det: [...new Set(e.docSeries.map((e) => e.docNum))]
      .sort((e, A) => e - A)
      .map((A) => ({
        doc_num: A,
        doc_typ:
          {
            1: 'Invoices for outward supply',
            4: 'Debit Note',
            5: 'Credit Note',
          }[A] || 'Invoices for outward supply',
        docs: e.docSeries
          .filter((e) => e.docNum === A)
          .map((e, A) => ({
            num: A + 1,
            from: e.from,
            to: e.to,
            totnum: e.count,
            cancel: e.cancel,
            net_issue: e.count - e.cancel,
          })),
      })),
  };
  if (e.table14 && I.length) {
    L.supeco = {
      clttx: I.map((e) => ({
        etin: e.etin,
        suppval: e.txval,
        igst: e.iamt,
        cgst: e.camt,
        sgst: e.samt,
        cess: 0,
        flag: 'N',
      })),
    };
  }
  if (pbNilMap.size) {
    (() => {
      let e = [...pbNilMap.values()];
      let A = e.reduce((e, A) => e + A.expt_amt, 0);
      let t = e.reduce((e, A) => e + A.nil_amt, 0);
      u.push(
        `${'₹' + formatMoney(A + t)} of sales carry no GST (${A ? `exempt ${'₹' + formatMoney(A)}` : ''}${A && t ? ', ' : ''}${t ? `nil-rated ${'₹' + formatMoney(t)}` : ''}). They are reported in Table 8, not in B2C (Table 7) or Table 14.${pbExRows ? ` The marketplace marked ${pbExRows} ${pbExRows === 1 ? 'row' : 'rows'} as exempt through the product tax code (for example Amazon's A_GEN_EXEMPT). Most goods are taxable: if yours are, correct the product tax code in Seller Central, because GST is still payable on these sales.` : ''}`,
      );
    })();
  }
  if (o.size) {
    u.push(
      `State not recognised for: ${[...o].join(', ')}. Those rows are left out; fix the state name in the report and add it again.`,
    );
  }
  if (pbCarry.size) {
    u.push(
      `Returns were more than sales for ${[...pbCarry.values()].map((c) => stateName(c.pos) + ' ' + c.rate + '%').join(', ')}: ${'₹' + formatMoney(-[...pbCarry.values()].reduce((s, c) => s + c.txval, 0))} more returns than sales. The GST portal takes no negative values, so these are left out of Tables 7, 12 and 14 this time and carried to your next return. Downloading the JSON saves the carry; PakkaBill adds it to the next return. A credit note can be reported until 30 November after the financial year ends.`,
    );
  }
  if ((e.carryIn || []).length) {
    u.push(
      `Returns carried from ${periodLabel(e.carryFrom)} are added: ${'₹' + formatMoney(-e.carryIn.reduce((s, c) => s + c.txval, 0))} in ${e.carryIn.map((c) => stateName(c.pos) + ' ' + c.rate + '%').join(', ')}.`,
    );
  }
  let D = [...new Set(U.filter((e) => e.txval < 0).map((e) => `${stateName(e.pos)} ${e.rt}%`))];
  if (D.length) {
    u.push(
      `Returns this period are more than sales for ${D.join(', ')}, so those B2C (Table 7) rows are negative. That is how returns of earlier months get netted; check the figures with your CA before filing.`,
    );
  }
  let O = [...new Set(S.filter((e) => e.txval < 0 || e.qty < 0).map((e) => `${e.hsn} (${e.rt}%)`))];
  if (O.length) {
    u.push(
      `HSN ${O.join(', ')} ${O.length === 1 ? 'ends' : 'end'} up negative after returns. The portal may not accept a negative HSN line; ask your CA how to report it.`,
    );
  }
  if (v) {
    u.push(
      `${v} rows carry no HSN code (${'₹' + formatMoney(w)} of taxable value), usually cash-back credit and debit notes. They are counted in Tables 7 and 14 but left out of the HSN summary, so Table 12 is short by that amount.`,
    );
  }
  let M = [...S, ...k].filter((e) => !e.desc).map((e) => e.hsn);
  if (M.length) {
    u.push(`Add a short description for HSN ${[...new Set(M)].join(', ')} (otherwise "Goods" is used).`);
  }
  if (!e.docSeries.length) {
    u.push('No document series found for Table 13. Add the tax invoice or GST report that lists invoice numbers.');
  }
  if (B) {
    u.push(
      `${B} marketplace ${B === 1 ? 'return is' : 'returns are'} against a registered (B2B) buyer but the report gives no credit note number. Those need credit notes in Table 9B, so add the B2B report with the Credit Note No column, or enter them on the portal yourself.`,
    );
  }
  if (pbCdnN) {
    u.push(
      `${pbCdnN} credit ${pbCdnN === 1 ? 'note' : 'notes'} to registered buyers ${pbCdnN === 1 ? 'goes' : 'go'} in Table 9B (CDNR) with ${pbCdnN === 1 ? 'its' : 'their'} own number, and ${pbCdnN === 1 ? 'is' : 'are'} taken off the HSN B2B summary and Table 14.`,
    );
  }
  let R = e.tcs.filter((e) => t.has(e.period) && e.buyerGstin && !e.invNo).length;
  if (R) {
    u.push(
      `${R} B2B rows have a buyer GSTIN but no invoice number, so they were treated as B2C. Check them against the marketplace report.`,
    );
  }
  let _ = (e) => ({
    rows: e.rows,
    txval: round2(e.txval),
    tax: round2(e.tax),
  });
  return {
    carryOut: [...pbCarry.values()].map((c) => ({
      ...c,
      txval: round2(c.txval),
      tax: round2(c.tax),
      qty: round2(c.qty),
      hsn: Object.fromEntries(
        Object.entries(c.hsn).map(([k, v]) => [
          k,
          {
            txval: round2(v.txval),
            tax: round2(v.tax),
            qty: round2(v.qty),
          },
        ]),
      ),
    })),
    carryIn: e.carryIn || [],
    json: L,
    recBefore: pbRecBefore.map((e) => ({
      ...e,
      txval: round2(e.txval),
      tax: round2(e.tax),
    })),
    portalAdj: round2(pbAdj),
    portalHsnMiss: round2(pbHsnMiss),
    nil: L.nil ? L.nil.inv : [],
    b2cs: U,
    hsnB2c: S,
    hsnB2b: k,
    eco: I,
    b2bCount: C,
    b2clCount: x,
    ecoB2bCount: E,
    ecoB2bReturns: B,
    cdnrCount: pbCdnN,
    sourceTotals: [...m.values()].map((e) => ({
      ...e,
      sales: round2(e.sales),
      returns: round2(e.returns),
    })),
    sales: _(i),
    returns: _(l),
    net: F(N),
    outOfPeriod: c,
    unknownStates: [...o],
    warnings: u,
  };
}
