import { billSerial, makeBillNumber } from './billNumber';
import { ACCENTS, billColumns } from './designs';
import { financialYear, round2, toNumber, today } from '../lib/format';

export let emptyBusiness = () => ({
  name: '',
  gstin: '',
  stateCode: '',
  address: '',
  phone: '',
  email: '',
  logo: '',
  signature: '',
  bankName: '',
  accountName: '',
  accountNo: '',
  ifsc: '',
  upi: '',
  prefix: 'INV',
  estPrefix: 'EST',
  terms: 'Goods once sold will not be taken back.\nPayment due within 15 days.',
  composition: false,
  roundOff: true,
  inclusive: false,
  template: 'carbon',
  accent: ACCENTS[0].value,
  showQr: true,
});
export let emptyData = () => ({
  business: emptyBusiness(),
  parties: [],
  products: [],
  invoices: [],
  meta: {
    lastBackup: '',
    sample: false,
    created: Date.now(),
  },
});
export let newId = () => {
  let crypto = globalThis.crypto;
  if (crypto && typeof crypto.randomUUID == 'function') {
    try {
      return crypto.randomUUID();
    } catch {}
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
};
export let sellerFrom = (e) => ({
  name: e.name,
  gstin: e.gstin,
  stateCode: e.stateCode,
  address: e.address,
  phone: e.phone,
  email: e.email,
  bankName: e.bankName,
  accountName: e.accountName,
  accountNo: e.accountNo,
  ifsc: e.ifsc,
  upi: e.upi,
});
export let newItem = (e = {}) => ({
  id: newId(),
  name: '',
  hsn: '',
  qty: '1',
  unit: 'PCS',
  rate: '',
  discount: '',
  taxMode: 'apparel',
  gstRate: 5,
  ...e,
});
export function nextBillNumber(e, A, t, r, n) {
  let short = financialYear(t).short;
  let s = 0;
  for (let t of e) {
    if (t.id !== n && t.docType === A && financialYear(t.date).short === short) {
      s = Math.max(s, billSerial(t.number));
    }
  }
  return makeBillNumber(A === 'estimate' ? r.estPrefix || 'EST' : r.prefix, short, s + 1);
}
export function calculateBill(e) {
  var A;
  var t;
  let r;
  let n;
  let a;
  let s;
  let i;
  let l;
  let o;
  let c;
  let u;
  let f;
  let d;
  let h;
  let p;
  r = e.seller.stateCode;
  n = e.pos;
  let g = !!r && !!n && r !== n;
  return {
    inter: g,
    calc:
      ((A = e.items),
      (t = {
        inclusive: e.inclusive,
        inter: g,
        noTax: e.composition,
        roundOff: e.roundOff,
        v2: (e.calcV || 0) >= 2,
      }),
      (a = A.map((e) => {
        var A;
        var r;
        let n;
        let a;
        let s;
        let i;
        let l;
        let o;
        let c;
        let u;
        let f;
        let d;
        let h;
        let p;
        let g;
        n = toNumber(e.qty);
        a = toNumber(e.rate);
        s = Math.min(100, Math.max(0, toNumber(e.discount)));
        i = round2(n * a);
        l = round2((i * s) / 100);
        o = round2(i - l);
        c = t.noTax
          ? 0
          : e.taxMode === 'apparel'
            ? ((A = n > 0 ? o / n : a), (r = t.inclusive), A > 0 ? (round2(r ? A / 1.05 : A) <= 2500 ? 5 : 18) : 5)
            : toNumber(e.gstRate);
        f = 0;
        d = 0;
        h = 0;
        if (t.inclusive && t.v2) {
          if (t.inter) {
            h = round2((o * c) / (100 + c));
          } else {
            d = f = round2((o * c) / (200 + c * 2));
          }
          u = round2(o - f - d - h);
        } else {
          u = t.inclusive ? round2(o / (1 + c / 100)) : o;
          if (t.inter) {
            h = round2((u * c) / 100);
          } else {
            d = f = round2((u * c) / 200);
          }
        }
        p = round2(f + d + h);
        g = t.inclusive ? round2(a / (1 + c / 100)) : a;
        return {
          qty: n,
          gross: i,
          discountPct: s,
          discountAmt: l,
          value: o,
          rate: c,
          unitExcl: g,
          taxable: u,
          cgst: f,
          sgst: d,
          igst: h,
          tax: p,
          total: round2(u + p),
        };
      })),
      (i = (s = (e) => round2(a.reduce((A, t) => A + e(t), 0)))((e) => e.taxable)),
      (l = s((e) => e.cgst)),
      (o = s((e) => e.sgst)),
      (u = round2(l + o + (c = s((e) => e.igst)))),
      (f = round2(i + u)),
      (d = t.roundOff ? round2(Math.round(f) - f) : 0),
      (h = round2(f + d)),
      (p = new Map()),
      A.forEach((e, A) => {
        let t = a[A];
        if (!t.qty && !t.value) {
          return;
        }
        let r = (e.hsn || '').trim();
        let n = e.unit || 'PCS';
        let s = `${r}|${t.rate}|${n}`;
        let i = p.get(s) || {
          key: s,
          hsn: r,
          unit: n,
          rate: t.rate,
          qty: 0,
          taxable: 0,
          cgst: 0,
          sgst: 0,
          igst: 0,
          tax: 0,
          total: 0,
          description: e.name || '',
        };
        i.qty = round2(i.qty + t.qty);
        i.taxable = round2(i.taxable + t.taxable);
        i.cgst = round2(i.cgst + t.cgst);
        i.sgst = round2(i.sgst + t.sgst);
        i.igst = round2(i.igst + t.igst);
        i.tax = round2(i.tax + t.tax);
        i.total = round2(i.total + t.total);
        p.set(s, i);
      }),
      {
        lines: a,
        qty: s((e) => e.qty),
        taxable: i,
        cgst: l,
        sgst: o,
        igst: c,
        tax: u,
        beforeRound: f,
        roundOff: d,
        total: h,
        byHsnRate: [...p.values()],
      }),
  };
}
export function withTotals(e) {
  let { calc } = calculateBill(e);
  return {
    ...e,
    totals: {
      taxable: calc.taxable,
      cgst: calc.cgst,
      sgst: calc.sgst,
      igst: calc.igst,
      tax: calc.tax,
      roundOff: calc.roundOff,
      total: calc.total,
    },
  };
}
export function newBill(e, A = {}) {
  let business = e.business;
  let r = today();
  let n = A.docType || 'invoice';
  let a = Date.now();
  return withTotals({
    id: newId(),
    docType: n,
    number: nextBillNumber(e.invoices, n, r, business),
    date: r,
    dueDate: '',
    partyId: '',
    buyer: {
      name: '',
      gstin: '',
      stateCode: '',
      address: '',
      phone: '',
      email: '',
    },
    shipTo: {
      enabled: false,
      name: '',
      address: '',
      stateCode: '',
    },
    pos: '',
    calcV: 2,
    reverseCharge: false,
    inclusive: business.inclusive,
    roundOff: business.roundOff,
    composition: business.composition,
    items: [newItem()],
    notes: business.terms,
    transport: {
      mode: '',
      vehicle: '',
      transporter: '',
      lr: '',
      eway: '',
    },
    status: 'unpaid',
    paidOn: '',
    template: business.template,
    accent: business.accent,
    showQr: business.showQr,
    cols: billColumns(business),
    seller: sellerFrom(business),
    totals: {
      taxable: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      tax: 0,
      roundOff: 0,
      total: 0,
    },
    createdAt: a,
    updatedAt: a,
    ...A,
  });
}
export let billTitle = (e) =>
  e.docType === 'estimate' ? 'Estimate' : e.composition ? 'Bill of supply' : 'Tax invoice';
export let isB2B = (e) => !!e.buyer.gstin.trim();
export let ITEM_PRESETS = [
  {
    name: 'Readymade blouse, cotton',
    hsn: '620630',
    unit: 'PCS',
    rate: 0,
    taxMode: 'apparel',
    gstRate: 5,
  },
  {
    name: 'Readymade blouse, silk',
    hsn: '620610',
    unit: 'PCS',
    rate: 0,
    taxMode: 'apparel',
    gstRate: 5,
  },
  {
    name: 'Readymade blouse, synthetic',
    hsn: '620640',
    unit: 'PCS',
    rate: 0,
    taxMode: 'apparel',
    gstRate: 5,
  },
  {
    name: 'Knitted blouse, cotton',
    hsn: '610610',
    unit: 'PCS',
    rate: 0,
    taxMode: 'apparel',
    gstRate: 5,
  },
  {
    name: 'Knitted blouse, synthetic',
    hsn: '610620',
    unit: 'PCS',
    rate: 0,
    taxMode: 'apparel',
    gstRate: 5,
  },
];
