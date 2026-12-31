import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { billColumns } from './designs';
import { classNames, formatMoney, formatPercent, formatQty, round2, toNumber } from '../lib/format';
import { Input } from '../ui/controls';

function breakable(s, q) {
  if (!q) {
    return s;
  }
  let p = s.split(',');
  if (p.length < 2) {
    return s;
  } else {
    return <>{p.flatMap((t, i) => (i < p.length - 1 ? [t + ',', <wbr />] : [t]))}</>;
  }
}
export function renderBillItems(e, n, c, u, l, a, o) {
  let k =
    JSON.stringify(billColumns(e)) +
    e.template +
    (e.buyer && e.buyer.gstin) +
    e.inclusive +
    e.composition +
    c
      .map(({ it, l: lValue }) =>
        [
          it.name,
          it.desc,
          it.sku,
          it.size,
          it.color,
          it.mrp,
          it.unit,
          lValue.qty,
          lValue.unitExcl,
          lValue.discountPct,
          lValue.total,
        ].join('~'),
      )
      .join('|');
  return <BillItemsTable key={k} e={e} n={n} c={c} u={u} l={l} a={a} o={o} />;
}
function BillItemsTable({ e, n, c, u, l, a, o }) {
  let [state, setState] = useState(0);
  let [state2, setState2] = useState(0);
  let nodeRef = useRef(null);
  useLayoutEffect(() => {
    let current = nodeRef.current;
    if (!current || state >= 2) {
      return;
    }
    let parentElement = current.parentElement;
    let s = getComputedStyle(parentElement);
    let m = getComputedStyle(current);
    let w =
      parentElement.clientWidth -
      parseFloat(s.paddingLeft) -
      parseFloat(s.paddingRight) -
      parseFloat(m.marginLeft) -
      parseFloat(m.marginRight);
    if (current.offsetWidth > w + 0.5) {
      setState(state + 1);
    }
  }, [state, state2]);
  useEffect(() => {
    let t = true;
    let fonts = document.fonts;
    if (fonts && fonts.status !== 'loaded') {
      fonts.ready.then(() => {
        if (t) {
          setState(0);
          setState2((e) => e + 1);
        }
      });
    }
    return () => {
      t = false;
    };
  }, []);
  let k = billColumns(e);
  let b = !!e.buyer && !!(e.buyer.gstin || '').trim();
  let v = !!e.inclusive && !l;
  let R = (x) => breakable(formatMoney(x), state);
  let m = (x) => {
    let s = formatMoney(x);
    let i = s.lastIndexOf('.');
    if (i < 0) {
      return s;
    } else {
      return (
        <>
          <span className="sh-rs">{breakable(s.slice(0, i), state)}</span>
          <span className="sh-dot">.</span>
          <span className="sh-ps">{s.slice(i + 1)}</span>
        </>
      );
    }
  };
  let S = (x) => <span className="sh-sub">{x}</span>;
  let d = (A) => (v ? round2(A.discountAmt / (1 + A.rate / 100)) : A.discountAmt);
  let U = new Set(c.map(({ it }) => it.unit || '')).size === 1;
  let Q = formatQty(round2(c.reduce((t, { l: lValue }) => t + (+lValue.qty || 0), 0)));
  let C = [];
  let P = (h, s, cl, v, f) =>
    C.push({
      h,
      s,
      cl,
      v,
      f,
    });
  let N = () => null;
  P('#', 0, 'c-sr', (r, i) => i + 1, N);
  P(
    'Item',
    0,
    'l c-item',
    ({ it }) => (
      <>
        <span className="sh-item">{it.name || '—'}</span>
        {k.desc && (it.desc || '').trim() ? <span className="sh-desc">{it.desc.trim()}</span> : null}
      </>
    ),
    () => 'Total',
  );
  if (k.sku) {
    P('Code', 0, 'l c-nw c-code', ({ it }) => it.sku || '', N);
  }
  if (k.hsn || b) {
    P('HSN', 0, 'l c-nw', ({ it }) => it.hsn, N);
  }
  if (k.size) {
    P('Size', 0, 'l c-nw', ({ it }) => it.size || '', N);
  }
  if (k.color) {
    P('Colour', 0, 'l', ({ it }) => it.color || '', N);
  }
  if (k.mrp) {
    P('MRP', 0, '', ({ it }) => (toNumber(it.mrp) > 0 ? R(toNumber(it.mrp)) : ''), N);
  }
  P(
    'Qty',
    0,
    'c-nw',
    ({ it, l: lValue }) =>
      k.unit ? formatQty(lValue.qty) : [formatQty(lValue.qty), ' ', <span className="sh-unit">{it.unit}</span>],
    () => (U ? (k.unit ? Q : [Q, ' ', <span className="sh-unit">{c[0].it.unit}</span>]) : ''),
  );
  if (k.unit) {
    P(
      'Unit',
      0,
      'l',
      ({ it }) => it.unit,
      () => (U ? c[0].it.unit : ''),
    );
  }
  P('Rate', 0, '', ({ l: lValue }) => R(lValue.unitExcl), N);
  if (k.rinc && !l) {
    P(
      'Rate',
      S('with GST'),
      '',
      ({ it, l: lValue }) => R(v ? toNumber(it.rate) : round2(lValue.unitExcl * (1 + lValue.rate / 100))),
      N,
    );
  }
  if (u) {
    P(
      'Disc.',
      0,
      '',
      ({ l: lValue }) => (lValue.discountPct ? [formatPercent(lValue.discountPct), S(R(d(lValue)))] : ''),
      () => R(round2(c.reduce((t, { l: lValue }) => t + d(lValue), 0))),
    );
  }
  if (!l) {
    P(
      'Taxable',
      0,
      '',
      ({ l: lValue }) => R(lValue.taxable),
      () => R(n.taxable),
    );
  }
  if (!l) {
    if (k.split) {
      if (a) {
        P(
          'IGST',
          0,
          '',
          ({ l: lValue }) => [formatPercent(lValue.rate), S(R(lValue.igst))],
          () => R(n.igst),
        );
      } else {
        P(
          'CGST',
          0,
          '',
          ({ l: lValue }) => [formatPercent(lValue.rate / 2), S(R(lValue.cgst))],
          () => R(n.cgst),
        );
        P(
          o,
          0,
          '',
          ({ l: lValue }) => [formatPercent(lValue.rate / 2), S(R(lValue.sgst))],
          () => R(n.sgst),
        );
      }
    } else {
      P(
        'GST',
        0,
        '',
        ({ l: lValue }) => [formatPercent(lValue.rate), S(R(lValue.tax))],
        () => R(round2(n.cgst + n.sgst + n.igst)),
      );
    }
  }
  P(
    'Amount',
    <span className="sh-rph">
      <i>Rs.</i>
      <i>P.</i>
    </span>,
    'sh-amt',
    ({ l: lValue }) => m(lValue.total),
    () => m(round2(c.reduce((t, { l: lValue }) => t + lValue.total, 0))),
  );
  let T = (t, x, j) => (
    <td key={j} className={t.cl || undefined}>
      {x}
    </td>
  );
  return (
    <table
      ref={nodeRef}
      className={classNames(
        'sh-items',
        C.length > 11 && 'sh-items--dense',
        state > 0 && 'sh-items--squeeze',
        state > 1 && 'sh-items--squeeze2',
      )}
    >
      <thead>
        <tr>
          {C.map((t, j) => (
            <th key={j} className={t.cl || undefined}>
              {t.h}
              {t.s || null}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {c.map((r, i) => (
          <tr key={r.it.id}>{C.map((t, j) => T(t, t.v(r, i), j))}</tr>
        ))}
      </tbody>
      {c.length > 1 && (
        <tfoot>
          <tr className="sh-tot">{C.map((t, j) => T(t, t.f(), j))}</tr>
        </tfoot>
      )}
    </table>
  );
}
export function renderSavings(e, c, n) {
  if (!billColumns(e).mrp) {
    return null;
  }
  let r = c.filter(({ it, l }) => toNumber(it.mrp) > 0 && l.qty > 0);
  if (!r.length) {
    return null;
  }
  let t = round2(r.reduce((t, { it, l }) => t + round2(toNumber(it.mrp) * l.qty), 0));
  let p = r.length === c.length ? n.total : round2(r.reduce((t, { l }) => t + l.total, 0));
  let s = round2(t - p);
  if (s >= 0.01) {
    return (
      <div className="sh-save">
        MRP ₹{formatMoney(t)}, you save ₹{formatMoney(s)}
      </div>
    );
  } else {
    return null;
  }
}
export function renderItemExtras(e, N, t, k) {
  let f = [];
  let F = (c, l, cl, p, num) =>
    f.push(
      <label key={c} className={classNames('cell c-x', cl)}>
        <span className="m-label">{l}</span>
        <Input
          {...p}
          value={e[c] || ''}
          aria-label={l}
          onChange={(A) =>
            N(e.id, {
              [c]: num ? A.target.value.replace(/[^0-9.]/g, '') : A.target.value,
            })
          }
        />
      </label>,
    );
  if (k.desc) {
    F('desc', 'Description', 'c-x--wide', {
      placeholder: 'Design, fabric, colour or other details',
      maxLength: 140,
    });
  }
  if (k.sku) {
    F('sku', 'Item code', 0, {
      maxLength: 30,
    });
  }
  if (k.size) {
    F('size', 'Size', 0, {
      placeholder: 'M, L, XL, 40',
      maxLength: 20,
    });
  }
  if (k.color) {
    F('color', 'Colour', 0, {
      maxLength: 30,
    });
  }
  if (k.mrp) {
    F(
      'mrp',
      'MRP ₹',
      0,
      {
        inputMode: 'decimal',
        placeholder: '0.00',
      },
      1,
    );
  }
  if (!f.length) {
    return null;
  }
  let m = toNumber(e.mrp);
  let q = t && t.qty > 0 ? round2(t.total / t.qty) : 0;
  return (
    <div className="c-more">
      {f}
      {k.mrp && m > 0 && q > m ? (
        <p
          className="c-more__warn"
          role="alert"
        >{`₹${formatMoney(q)} a piece with GST is more than the MRP ₹${formatMoney(m)}. Selling above MRP is not allowed.`}</p>
      ) : null}
    </div>
  );
}
