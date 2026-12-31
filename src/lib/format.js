export let round2 = (e) => {
  let A = Math.round((e + (e >= 0 ? Number.EPSILON : -Number.EPSILON)) * 100) / 100;
  if (Object.is(A, -0)) {
    return 0;
  } else {
    return A;
  }
};
export let toNumber = (e) => {
  let A = typeof e == 'number' ? e : parseFloat(String(e ?? '').replace(/[,\s₹]/g, ''));
  if (Number.isFinite(A)) {
    return A;
  } else {
    return 0;
  }
};
let inrFormat = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export let formatMoney = (e) => inrFormat.format(round2(e) || 0);
export let formatQty = (e) => (Number.isInteger(e) ? String(e) : String(parseFloat(e.toFixed(3))));
export let formatPercent = (e) => `${parseFloat(e.toFixed(2))}%`;
let ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
let TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
let twoDigitWords = (e) => (e < 20 ? ONES[e] : TENS[Math.floor(e / 10)] + (e % 10 ? '-' + ONES[e % 10] : ''));
export function amountInWords(e) {
  let A = Math.round(Math.abs(e) * 100);
  let t = Math.floor(A / 100);
  let r = A % 100;
  let n =
    'Rupees ' +
    (function e(A) {
      var t;
      let r;
      let n;
      let a = Math.floor(Math.abs(A));
      if (a === 0) {
        return 'Zero';
      }
      let s = [];
      let i = Math.floor(a / 10000000);
      let l = Math.floor((a %= 10000000) / 100000);
      let o = Math.floor((a %= 100000) / 1000);
      a %= 1000;
      if (i) {
        s.push(e(i) + ' Crore');
      }
      if (l) {
        s.push(twoDigitWords(l) + ' Lakh');
      }
      if (o) {
        s.push(twoDigitWords(o) + ' Thousand');
      }
      if (a) {
        s.push(
          ((r = Math.floor((t = a) / 100)),
          (n = t % 100),
          [r ? ONES[r] + ' Hundred' : '', n ? twoDigitWords(n) : ''].filter(Boolean).join(' ')),
        );
      }
      return s.join(' ');
    })(t);
  if (r) {
    n += ' and ' + twoDigitWords(r) + ' Paise';
  }
  return n + ' Only';
}
let pad2 = (e) => String(e).padStart(2, '0');
export let MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
let MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
let isoDate = (e) => `${e.getFullYear()}-${pad2(e.getMonth() + 1)}-${pad2(e.getDate())}`;
export let today = () => isoDate(new Date());
export let addDays = (e, A) => {
  let [t, r, n] = e.split('-').map(Number);
  return isoDate(new Date(t, r - 1, n + A));
};
export function formatDate(e) {
  if (!e) {
    return '';
  }
  let [A, t, r] = e.split('-').map(Number);
  if (A && t && r) {
    return `${r} ${MONTHS_SHORT[t - 1]} ${A}`;
  } else {
    return e;
  }
}
export function formatDateDashed(e) {
  let [A, t, r] = e.split('-').map(Number);
  return `${pad2(r)}-${MONTHS_SHORT[t - 1]}-${A}`;
}
export function financialYear(e) {
  let [A, t] = e.split('-').map(Number);
  let r = t >= 4 ? A : A - 1;
  let n = `${pad2(r % 100)}-${pad2((r + 1) % 100)}`;
  return {
    start: r,
    short: n,
    long: `${r}-${pad2((r + 1) % 100)}`,
  };
}
export let monthLabel = (e) => {
  let [A, t] = e.split('-').map(Number);
  return `${MONTHS_LONG[t - 1]} ${A}`;
};
export let addMonths = (e, A) => {
  let [t, r] = e.split('-').map(Number);
  let n = new Date(t, r - 1 + A, 1);
  return `${n.getFullYear()}-${pad2(n.getMonth() + 1)}`;
};
export function toCsv(e) {
  let A = (e) => {
    let A = e == null ? '' : String(e);
    if (/[",\r\n]/.test(A)) {
      return '"' + A.replace(/"/g, '""') + '"';
    } else {
      return A;
    }
  };
  return '﻿' + e.map((e) => e.map(A).join(',')).join('\r\n');
}
export let classNames = (...e) => e.filter(Boolean).join(' ');
export let clone = (e) => JSON.parse(JSON.stringify(e));
