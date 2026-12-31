const CARRY_KEY = 'pb-gstr1-carry';
const readCarry = () => {
  try {
    return JSON.parse(localStorage.getItem(CARRY_KEY) || '{}') || {};
  } catch {
    return {};
  }
};
const previousPeriod = (fp, q) => {
  let m = +fp.slice(0, 2) - (q ? 3 : 1);
  let y = +fp.slice(2);
  while (m < 1) {
    m += 12;
    y--;
  }
  return String(m).padStart(2, '0') + y;
};
export const carriedInto = (g, fp, q) => {
  let a = readCarry()[g] || {};
  let p = previousPeriod(fp, q);
  let c = a[p];
  if (c && c.items && c.items.length) {
    return {
      from: p,
      items: c.items,
    };
  } else {
    return null;
  }
};
export const storeCarry = (g, fp, items) => {
  try {
    let a = readCarry();
    a[g] = a[g] || {};
    a[g][fp] = {
      items,
      at: Date.now(),
    };
    localStorage.setItem(CARRY_KEY, JSON.stringify(a));
  } catch {}
};
export const carryRows = (c, months) =>
  c
    ? c.items.flatMap((it) => {
        let base = {
          source: 'carry',
          bucket: 'main',
          buyerGstin: '',
          invNo: '',
          invDate: '',
          gstin: '',
          etin: it.etin || '',
          order: '',
          pos: it.pos,
          rate: it.rate,
          stateRaw: '',
          period: months[0],
          total: 0,
        };
        let part = (h, tx, tax, qty) => ({
          ...base,
          kind: tx < 0 ? 'returns' : 'sales',
          hsn: h,
          taxable: Math.abs(tx),
          tax: Math.abs(tax),
          qty: Math.abs(qty),
        });
        let out = [];
        let left = {
          tx: it.txval,
          tax: it.tax,
          qty: it.qty,
        };
        Object.entries(it.hsn || {}).forEach(([h, v]) => {
          if (v.txval) {
            out.push(part(h, v.txval, v.tax, v.qty));
            left.tx -= v.txval;
            left.tax -= v.tax;
            left.qty -= v.qty;
          }
        });
        if (Math.abs(left.tx) > 0.004 || Math.abs(left.tax) > 0.004) {
          out.push(part('', left.tx, left.tax, left.qty));
        }
        return out;
      })
    : [];
export const periodLabel = (fp) => (fp ? fp.slice(0, 2) + '/' + fp.slice(2) : '');
