import { calculateBill, isB2B } from './model';
import { round2 } from '../lib/format';
import { unitUqc } from '../lib/units';

export let isLiveInvoice = (e) => e.docType === 'invoice' && e.status !== 'cancelled';
export function summarise(e) {
  let A = {
    count: 0,
    taxable: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    tax: 0,
    total: 0,
    unpaid: 0,
    unpaidCount: 0,
    b2b: 0,
    b2c: 0,
    cancelled: 0,
  };
  for (let t of e) {
    if (t.docType !== 'invoice') {
      continue;
    }
    if (t.status === 'cancelled') {
      A.cancelled++;
      continue;
    }
    let totals = t.totals;
    A.count++;
    A.taxable += totals.taxable;
    A.cgst += totals.cgst;
    A.sgst += totals.sgst;
    A.igst += totals.igst;
    A.tax += totals.tax;
    A.total += totals.total;
    if (t.status === 'unpaid') {
      A.unpaid += totals.total;
      A.unpaidCount++;
    }
    if (isB2B(t)) {
      A.b2b += totals.total;
    } else {
      A.b2c += totals.total;
    }
  }
  ['taxable', 'cgst', 'sgst', 'igst', 'tax', 'total', 'unpaid', 'b2b', 'b2c'].forEach((e) => (A[e] = round2(A[e])));
  return A;
}
export function hsnSummary(e, A) {
  let t = new Map();
  for (let r of e.filter(isLiveInvoice)) {
    if ((A === 'B2B') !== isB2B(r)) {
      continue;
    }
    let { calc } = calculateBill(r);
    r.items.forEach((A, r) => {
      let n = calc.lines[r];
      if (!n || (!n.qty && !n.value)) {
        return;
      }
      let a = unitUqc(A.unit);
      let s = A.hsn.trim() || '(no HSN)';
      let i = `${s}|${a}|${n.rate}`;
      let l = t.get(i) || {
        hsn: s,
        description: A.name,
        uqc: a,
        qty: 0,
        value: 0,
        rate: n.rate,
        taxable: 0,
        igst: 0,
        cgst: 0,
        sgst: 0,
      };
      l.qty = round2(l.qty + n.qty);
      l.value = round2(l.value + n.total);
      l.taxable = round2(l.taxable + n.taxable);
      l.igst = round2(l.igst + n.igst);
      l.cgst = round2(l.cgst + n.cgst);
      l.sgst = round2(l.sgst + n.sgst);
      t.set(i, l);
    });
  }
  return [...t.values()].sort((e, A) => e.hsn.localeCompare(A.hsn) || e.rate - A.rate);
}
export let isLargeInterstateB2C = (e) => !isB2B(e) && calculateBill(e).inter && e.totals.total > 100000;
