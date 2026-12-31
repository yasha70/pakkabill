export let OPERATOR_PAN = {
  meesho: 'AARCM9332R',
  amazon: 'AAICA3918J',
  flipkart: 'AACCF0683K',
};
export let MORE_OPERATOR_PAN = {
  myntra: 'AAECM9636P',
  ajio: 'AABCR1718E',
  jiomart: 'AABCR1718E',
  snapdeal: 'AABCJ8820B',
  nykaa: 'AAFCN5072P',
};
export let completeGstin = (e) => {
  let A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let t = 1;
  let r = 0;
  for (let n of e) {
    let e = A.indexOf(n) * t;
    r += Math.floor(e / 36) + (e % 36);
    t = t === 1 ? 2 : 1;
  }
  return e + A[(36 - (r % 36)) % 36];
};
export let SOURCE_NAMES = {
  meesho: 'Meesho',
  amazon: 'Amazon',
  flipkart: 'Flipkart',
  myntra: 'Myntra',
  ajio: 'AJIO',
  jiomart: 'JioMart',
  snapdeal: 'Snapdeal',
  nykaa: 'Nykaa',
  tatacliq: 'Tata CLiQ',
  firstcry: 'FirstCry',
  otherm: 'Other marketplace',
  website: 'Own website or shop',
  portal: 'GST portal TCS',
  carry: 'Carried from last return',
};
export const REPORT_KINDS = ['sales', 'returns', 'invoices'];
export const REPORT_NAMES = {
  sales: 'Sales',
  returns: 'Sales returns',
  invoices: 'Tax invoice details',
};
export const REPORT_FILES = {
  sales: 'tcs_sales.xlsx',
  returns: 'tcs_sales_return.xlsx',
  invoices: 'Tax_invoice_details.xlsx',
};
export const MARKETPLACES = [
  'amazon',
  'flipkart',
  'myntra',
  'ajio',
  'jiomart',
  'snapdeal',
  'nykaa',
  'tatacliq',
  'firstcry',
  'otherm',
];
export const DOC_SOURCES = [...MARKETPLACES, 'website'];
