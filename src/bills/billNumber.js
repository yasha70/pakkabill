export let BILL_NUMBER_PATTERN = /^[A-Za-z0-9/-]{1,16}$/;
export let cleanPrefix = (e) =>
  (e || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 6);
export function makeBillNumber(e, A, t) {
  let r = cleanPrefix(e);
  return `${r ? r + '/' : ''}${A}/${String(t).padStart(4, '0')}`;
}
export let billSerial = (e) => {
  let A = /(\d+)\s*$/.exec(e || '');
  if (A) {
    return parseInt(A[1], 10);
  } else {
    return 0;
  }
};
