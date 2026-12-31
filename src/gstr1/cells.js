import { GSTIN_PATTERN, STATES } from '../lib/states';

export let pad = (e) => String(e).padStart(2, '0');
export let headerKey = (e) =>
  String(e ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
export let cellText = (e) => (e == null ? '' : e instanceof Date ? cellDate(e) : String(e).trim());
export let cellNumber = (e) => {
  if (typeof e == 'number') {
    if (Number.isFinite(e)) {
      return e;
    } else {
      return 0;
    }
  }
  let A = parseFloat(String(e ?? '').replace(/[,₹\s]/g, ''));
  if (Number.isFinite(A)) {
    return A;
  } else {
    return 0;
  }
};
export function cellDate(e) {
  if (e == null || e === '') {
    return '';
  }
  if (e instanceof Date) {
    if (Number.isNaN(e.getTime())) {
      return '';
    } else {
      return `${e.getFullYear()}-${pad(e.getMonth() + 1)}-${pad(e.getDate())}`;
    }
  }
  if (typeof e == 'number') {
    if (e < 20000 || e > 80000) {
      return '';
    }
    let A = new Date(Math.round((e - 25569) * 86400000));
    return `${A.getUTCFullYear()}-${pad(A.getUTCMonth() + 1)}-${pad(A.getUTCDate())}`;
  }
  let A = String(e).trim();
  let t = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(A);
  if (t) {
    return `${t[1]}-${pad(+t[2])}-${pad(+t[3])}`;
  } else if ((t = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(A))) {
    return `${t[3]}-${pad(+t[2])}-${pad(+t[1])}`;
  } else {
    return '';
  }
}
let stateKey = (e) =>
  e
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z]/g, '');
let stateCodeByName = new Map(STATES.filter((e) => e.code !== '25').map((e) => [stateKey(e.name), e.code]));
let STATE_ALIASES = {
  orissa: '21',
  pondicherry: '34',
  pondichery: '34',
  chattisgarh: '22',
  chhatisgarh: '22',
  chattishgarh: '22',
  newdelhi: '07',
  nctofdelhi: '07',
  delhinct: '07',
  nationalcapitalterritoryofdelhi: '07',
  jammukashmir: '01',
  jandk: '01',
  andamanandnicobar: '35',
  andamannicobar: '35',
  andamannicobarislands: '35',
  damananddiu: '26',
  dadraandnagarhaveli: '26',
  dadranagarhaveli: '26',
  dadranagarhavelianddamananddiu: '26',
  thedadraandnagarhavelianddamananddiu: '26',
  telengana: '36',
  uttaranchal: '05',
  uttrakhand: '05',
  uttarpardesh: '09',
  madhyapardesh: '23',
  tamilnadu: '33',
  andhrapradeshnew: '37',
  lakshadweepislands: '31',
};
export function toStateCode(e) {
  let A = (e || '').trim();
  let t = /^(\d{2})(?!\d)/.exec(A);
  if (t && STATES.some((e) => e.code === t[1])) {
    return t[1];
  }
  let r = stateKey(A);
  return stateCodeByName.get(r) || STATE_ALIASES[r] || '';
}
export let SALE_WORDS = ['shipment', 'sale', 'sales', 'shipping', 'freereplacement', 'invoice', 'order'];
export let RETURN_WORDS = ['refund', 'return', 'cancel', 'cancellation', 'creditnote', 'replacementrefund'];
let GST_SLABS = [0, 0.25, 3, 5, 12, 18, 28, 40];
export function pickRate(e, A, t) {
  let r = e.reduce((e, A) => e + A, 0);
  if (r > 0 && r <= 0.5) {
    r *= 100;
  }
  if (!r && A) {
    r = (Math.abs(t) / Math.abs(A)) * 100;
  }
  if (r) {
    return GST_SLABS.reduce((e, A) => (Math.abs(A - r) < Math.abs(e - r) ? A : e), GST_SLABS[0]);
  } else {
    return 0;
  }
}
export let pickField = (e, ...A) => {
  for (let t of A) {
    if (e[t] !== undefined && e[t] !== '') {
      return e[t];
    }
  }
  let t = Object.keys(e);
  for (let r of A) {
    let A = t.find((A) => A.startsWith(r) && e[A] !== undefined && e[A] !== '');
    if (A) {
      return e[A];
    }
  }
  return '';
};
export let cellGstin = (e) => {
  let A = cellText(e)
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '');
  if (GSTIN_PATTERN.test(A)) {
    return A;
  } else {
    return '';
  }
};
export let uniqueHeaders = (e) => {
  let A = new Map();
  e.filter(Boolean).forEach((e) => A.set(e, (A.get(e) || 0) + 1));
  return [...A.entries()].sort((e, A) => A[1] - e[1])[0]?.[0] || '';
};
