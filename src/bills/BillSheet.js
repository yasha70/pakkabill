import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import qrcode from 'qrcode-generator';
import { PRO_DESIGNS } from './designs';
import { renderBillItems, renderSavings } from './itemParts';
import { billTitle, calculateBill } from './model';
import { setRenderHost } from './pdf';
import { setPrintHost } from './print';
import { amountInWords, classNames, formatDate, formatMoney, formatPercent, round2 } from '../lib/format';
import { isUnionTerritory, stateWithCode } from '../lib/states';
import { UPI_PATTERN } from '../lib/units';
import { useStore } from '../store/StoreProvider';

let qrCache = new Map();
let COPY_LABELS = {
  original: 'Original for recipient',
  duplicate: 'Duplicate for transporter',
  triplicate: 'Triplicate for supplier',
};
function BillSheet({ inv, biz, copy = null, tone = 'white' }) {
  let { calc, inter } = useMemo(() => calculateBill(inv), [inv]);
  let seller = inv.seller;
  let i = inv.docType === 'estimate';
  let composition = inv.composition;
  let o = isUnionTerritory(inv.pos) ? 'UTGST' : 'SGST';
  let c = inv.items
    .map((e, A) => ({
      it: e,
      l: calc.lines[A],
    }))
    .filter(({ it, l: lValue }) => it.name.trim() || lValue.value);
  let u = c.some(({ l: lValue }) => lValue.discountPct > 0);
  let f = inv.showQr && UPI_PATTERN.test((seller.upi || '').trim()) && calc.total > 0 && inv.status === 'unpaid';
  let d = useMemo(() => {
    var A;
    var t;
    var r;
    var a;
    if (f) {
      return (function (e, A = 6, t = 2) {
        let r = `${A}|${t}|${e}`;
        let n = qrCache.get(r);
        if (n) {
          return n;
        }
        let a = qrcode(0, 'M');
        a.addData(e);
        a.make();
        let s = a.getModuleCount();
        let i = (s + t * 2) * A;
        let l = document.createElement('canvas');
        l.width = i;
        l.height = i;
        let o = l.getContext('2d');
        if (!o) {
          return '';
        }
        o.fillStyle = '#ffffff';
        o.fillRect(0, 0, i, i);
        o.fillStyle = '#000000';
        for (let e = 0; e < s; e++) {
          for (let r = 0; r < s; r++) {
            if (a.isDark(e, r)) {
              o.fillRect((r + t) * A, (e + t) * A, A, A);
            }
          }
        }
        let c = l.toDataURL('image/png');
        if (qrCache.size > 40) {
          qrCache.clear();
        }
        qrCache.set(r, c);
        return c;
      })(
        ((A = seller.upi),
        (t = seller.name || 'Payee'),
        (r = calc.total),
        (a = `${i ? 'Estimate' : 'Bill'} ${inv.number}`),
        `upi://pay?pa=${A.trim()}&pn=${encodeURIComponent(t.trim().slice(0, 40))}&am=${r.toFixed(2)}&cu=INR&tn=${encodeURIComponent(a.slice(0, 50))}`),
        5,
        1,
      );
    } else {
      return '';
    }
  }, [f, seller.upi, seller.name, calc.total, inv.number, i]);
  let h = useMemo(() => {
    let e = new Map();
    calc.byHsnRate.forEach((A) => {
      let t = `${A.hsn}|${A.rate}`;
      let r = e.get(t) || {
        hsn: A.hsn || '—',
        rate: A.rate,
        taxable: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        tax: 0,
      };
      r.taxable = round2(r.taxable + A.taxable);
      r.cgst = round2(r.cgst + A.cgst);
      r.sgst = round2(r.sgst + A.sgst);
      r.igst = round2(r.igst + A.igst);
      r.tax = round2(r.tax + A.tax);
      e.set(t, r);
    });
    return [...e.values()];
  }, [calc]);
  let transport = inv.transport;
  let g = !!transport.mode || !!transport.vehicle || !!transport.transporter || !!transport.lr || !!transport.eway;
  let m = seller.accountNo || seller.ifsc || seller.bankName;
  let B = ((c0) => {
    let x = /^#[0-9a-f]{6}$/i.test(c0) ? parseInt(c0.slice(1), 16) : 2831508;
    let q = (k) => `rgba(${(x >> 16) & 255},${(x >> 8) & 255},${x & 255},${k})`;
    return {
      '--accent': c0,
      '--accent-soft': q(0.06),
      '--accent-mid': q(0.13),
      '--accent-line': q(0.4),
    };
  })(inv.accent || '#2B3494');
  return (
    <div
      className={`sheet sheet--${!PRO_DESIGNS.includes(inv.template) || !window.pbPro || window.pbPro() ? inv.template : 'carbon'} tone-${tone}`}
      style={B}
    >
      <div className="sh-frame">
        <header className="sh-head" data-keep>
          <div className="sh-seller">
            {biz.logo && (!window.pbPro || window.pbPro()) && <img className="sh-logo" src={biz.logo} alt="" />}
            <div className="sh-biz">{seller.name || 'Your shop name'}</div>
            {seller.address && <div className="sh-addr">{seller.address}</div>}
            <div className="sh-ids">
              {seller.gstin ? (
                <span>
                  {'GSTIN '}
                  <b>{seller.gstin}</b>
                </span>
              ) : (
                <span className="sh-missing">GSTIN not added</span>
              )}
              {seller.stateCode && (
                <span>
                  {'State '}
                  <b>{stateWithCode(seller.stateCode)}</b>
                </span>
              )}
            </div>
            {(seller.phone || seller.email) && (
              <div className="sh-contact">{[seller.phone, seller.email].filter(Boolean).join(', ')}</div>
            )}
          </div>
          <div className="sh-title">
            <div className="sh-doc">{billTitle(inv)}</div>
            {copy && !i && <div className="sh-copy">{COPY_LABELS[copy]}</div>}
            {composition && !i && (
              <div className="sh-copy">Composition taxable person, not eligible to collect tax on supplies</div>
            )}
            <dl className="sh-meta">
              <dt>{i ? 'Estimate no.' : 'Invoice no.'}</dt>
              <dd className="sh-no">{inv.number}</dd>
              <dt>Date</dt>
              <dd>{formatDate(inv.date)}</dd>
              {inv.dueDate && (
                <>
                  <dt>{i ? 'Valid till' : 'Due date'}</dt>
                  <dd>{formatDate(inv.dueDate)}</dd>
                </>
              )}
              <dt>Place of supply</dt>
              <dd>{stateWithCode(inv.pos) || '—'}</dd>
              {!i && (
                <>
                  <dt>Reverse charge</dt>
                  <dd>{inv.reverseCharge ? 'Yes' : 'No'}</dd>
                </>
              )}
            </dl>
          </div>
        </header>
        <section className="sh-parties" data-keep>
          <div className="sh-party">
            <h4>Bill to</h4>
            <div className="sh-party__name">{inv.buyer.name || '—'}</div>
            {inv.buyer.address && <div className="sh-addr">{inv.buyer.address}</div>}
            <div>
              {inv.buyer.gstin ? (
                <>
                  {'GSTIN '}
                  <b>{inv.buyer.gstin}</b>
                </>
              ) : (
                'Unregistered buyer'
              )}
            </div>
            {inv.buyer.stateCode && (
              <div>
                {'State '}
                {stateWithCode(inv.buyer.stateCode)}
              </div>
            )}
            {inv.buyer.phone && (
              <div>
                {'Phone '}
                {inv.buyer.phone}
              </div>
            )}
          </div>
          {inv.shipTo.enabled && (
            <div className="sh-party">
              <h4>Ship to</h4>
              <div className="sh-party__name">{inv.shipTo.name || inv.buyer.name}</div>
              {inv.shipTo.address && <div className="sh-addr">{inv.shipTo.address}</div>}
              {inv.shipTo.stateCode && (
                <div>
                  {'State '}
                  {stateWithCode(inv.shipTo.stateCode)}
                </div>
              )}
            </div>
          )}
          {g && (
            <div className="sh-party">
              <h4>Dispatch</h4>
              {transport.mode && (
                <div>
                  {'Mode '}
                  {transport.mode}
                </div>
              )}
              {transport.transporter && (
                <div>
                  {'Transporter '}
                  {transport.transporter}
                </div>
              )}
              {transport.vehicle && (
                <div>
                  {'Vehicle '}
                  {transport.vehicle}
                </div>
              )}
              {transport.lr && (
                <div>
                  {'LR / docket '}
                  {transport.lr}
                </div>
              )}
              {transport.eway && (
                <div>
                  {'E-way bill '}
                  <b>{transport.eway}</b>
                </div>
              )}
            </div>
          )}
        </section>
        {renderBillItems(inv, calc, c, u, composition, inter, o)}
        <section className="sh-bottom" data-keep>
          <div className="sh-bottom__left">
            {!composition && h.length > 0 && (
              <table className="sh-tax">
                <thead>
                  <tr>
                    <th className="l">HSN</th>
                    <th>Taxable</th>
                    {inter ? (
                      <>
                        <th>IGST</th>
                        <th>Amount</th>
                      </>
                    ) : (
                      <>
                        <th>CGST</th>
                        <th>Amount</th>
                        <th>{o}</th>
                        <th>Amount</th>
                      </>
                    )}
                    <th>Total tax</th>
                  </tr>
                </thead>
                <tbody>
                  {h.map((e) => (
                    <tr key={e.hsn + e.rate}>
                      <td className="l">{e.hsn}</td>
                      <td>{formatMoney(e.taxable)}</td>
                      {inter ? (
                        <>
                          <td>{formatPercent(e.rate)}</td>
                          <td>{formatMoney(e.igst)}</td>
                        </>
                      ) : (
                        <>
                          <td>{formatPercent(e.rate / 2)}</td>
                          <td>{formatMoney(e.cgst)}</td>
                          <td>{formatPercent(e.rate / 2)}</td>
                          <td>{formatMoney(e.sgst)}</td>
                        </>
                      )}
                      <td>{formatMoney(e.tax)}</td>
                    </tr>
                  ))}
                </tbody>
                {h.length > 1 && (
                  <tfoot>
                    <tr className="sh-tot">
                      <td className="l">Total</td>
                      <td>{formatMoney(calc.taxable)}</td>
                      {inter ? (
                        <>
                          <td />
                          <td>{formatMoney(calc.igst)}</td>
                        </>
                      ) : (
                        <>
                          <td />
                          <td>{formatMoney(calc.cgst)}</td>
                          <td />
                          <td>{formatMoney(calc.sgst)}</td>
                        </>
                      )}
                      <td>{formatMoney(round2(calc.cgst + calc.sgst + calc.igst))}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            )}
            <div className="sh-words">
              <span>Amount in words</span>
              <b>{amountInWords(calc.total)}</b>
            </div>
          </div>
          <div className="sh-totals">
            {!composition && (
              <div className="sh-trow">
                <span>Taxable value</span>
                <span>{formatMoney(calc.taxable)}</span>
              </div>
            )}
            {!composition && !inter && (
              <>
                <div className="sh-trow">
                  <span>CGST</span>
                  <span>{formatMoney(calc.cgst)}</span>
                </div>
                <div className="sh-trow">
                  <span>{o}</span>
                  <span>{formatMoney(calc.sgst)}</span>
                </div>
              </>
            )}
            {!composition && inter && (
              <div className="sh-trow">
                <span>IGST</span>
                <span>{formatMoney(calc.igst)}</span>
              </div>
            )}
            {inv.roundOff && calc.roundOff !== 0 && (
              <div className="sh-trow">
                <span>Round off</span>
                <span>
                  {calc.roundOff > 0 ? '+' : '−'}
                  {formatMoney(Math.abs(calc.roundOff))}
                </span>
              </div>
            )}
            <div className="sh-grand">
              <span>Total</span>
              <span>₹{formatMoney(calc.total)}</span>
            </div>
            {renderSavings(inv, c, calc)}
            {inv.status === 'paid' && !i && (
              <div className="sh-stamp sh-stamp--paid" aria-label="Paid">
                <div>Paid{inv.paidOn && <small>{formatDate(inv.paidOn)}</small>}</div>
              </div>
            )}
            {inv.status === 'cancelled' && (
              <div className="sh-stamp sh-stamp--void" aria-label="Cancelled">
                <div>Cancelled</div>
              </div>
            )}
          </div>
        </section>
        <footer className="sh-foot" data-keep>
          <div className="sh-pay">
            {d && (
              <figure className="sh-qr">
                <img src={d} alt="UPI payment QR code" />
                <figcaption>
                  Scan to pay ₹{formatMoney(calc.total)}
                  <br />
                  {seller.upi}
                </figcaption>
              </figure>
            )}
            {m ? (
              <div className="sh-bank">
                <h4>Bank details</h4>
                {seller.accountName && <div>{seller.accountName}</div>}
                {seller.accountNo && (
                  <div>
                    {'A/c '}
                    <b>{seller.accountNo}</b>
                  </div>
                )}
                {seller.ifsc && (
                  <div>
                    {'IFSC '}
                    <b>{seller.ifsc}</b>
                  </div>
                )}
                {seller.bankName && <div>{seller.bankName}</div>}
                {!d && seller.upi && (
                  <div>
                    {'UPI '}
                    {seller.upi}
                  </div>
                )}
              </div>
            ) : null}
          </div>
          <div className="sh-terms">
            {inv.notes && (
              <>
                <h4>Terms and notes</h4>
                <div className="sh-addr">{inv.notes}</div>
              </>
            )}
            {!i && (
              <p className="sh-declare">
                We declare that this invoice shows the actual price of the goods described and that all particulars are
                true and correct.
              </p>
            )}
          </div>
          <div className="sh-sign">
            <div>
              {'For '}
              {seller.name || 'your shop'}
            </div>
            <div className="sh-sign__space">
              {biz.signature && (!window.pbPro || window.pbPro()) && <img src={biz.signature} alt="" />}
            </div>
            <div className="sh-sign__line">Authorised signatory</div>
          </div>
        </footer>
        <div className="sh-fine">
          {i ? 'This estimate is not a tax invoice.' : 'This is a computer-generated invoice. E. & O.E.'}
        </div>
      </div>
    </div>
  );
}
let COPIES = ['original', 'duplicate', 'triplicate'];
let copyTone = (e) => (e === 'duplicate' ? 'pink' : e === 'triplicate' ? 'yellow' : 'white');
export function BillPreview({ inv, biz, copy, onCopy, fresh, maxScale = 1 }) {
  let nodeRef = useRef(null);
  let nodeRefValue = useRef(null);
  let [state, setState] = useState(0.4);
  let [state2, setState2] = useState(1123);
  let [state3, setState3] = useState(-1);
  let latest = useRef(copy);
  useLayoutEffect(() => {
    let e = () => {
      if (nodeRef.current && nodeRefValue.current) {
        setState(Math.max(0.2, Math.min(maxScale, (nodeRef.current.clientWidth - 22) / 794)));
        setState2(nodeRefValue.current.offsetHeight || 1123);
      }
    };
    e();
    let A = new ResizeObserver(e);
    if (nodeRef.current) {
      A.observe(nodeRef.current);
    }
    if (nodeRefValue.current) {
      A.observe(nodeRefValue.current);
    }
    return () => A.disconnect();
  }, [maxScale]);
  useEffect(() => {
    if (latest.current !== copy) {
      latest.current = copy;
      setState3((e) => e + 1);
    }
  }, [copy]);
  let p = copy !== null && inv.docType !== 'estimate';
  let g = p ? COPIES.filter((e) => e !== copy) : [];
  let m = Math.round(state * 794);
  let B = Math.round(state2 * state);
  return (
    <div
      ref={nodeRef}
      className={classNames('stack', fresh && 'is-fresh')}
      style={{
        height: B + (p ? 20 : 4),
      }}
    >
      <div
        className="stack__inner"
        style={{
          width: m,
          height: B,
        }}
      >
        {p &&
          [g[1], g[0]].map((e, A) => (
            <button
              key={e}
              type="button"
              className={`stack__back paper-${copyTone(e)} stack__back--${A}`}
              style={{
                width: m,
                height: B,
              }}
              onClick={() => onCopy?.(e)}
              aria-label={`Show the ${COPY_LABELS[e].toLowerCase()} copy`}
              tabIndex={onCopy ? 0 : -1}
            />
          ))}
        <div
          className={classNames('stack__front', state3 >= 0 && `is-flip-${state3 % 2}`)}
          style={{
            width: m,
            height: B,
          }}
        >
          <div
            ref={nodeRefValue}
            className="stack__scaler"
            style={{
              transform: `scale(${state})`,
            }}
          >
            <BillSheet inv={inv} biz={biz} copy={copy} tone={p && copy ? copyTone(copy) : 'white'} />
          </div>
        </div>
      </div>
    </div>
  );
}
export function BillHosts() {
  let { data } = useStore();
  let [state, setState] = useState(null);
  let [state2, setState2] = useState(null);
  let nodeRef = useRef(null);
  useEffect(() => {
    setPrintHost(setState);
    setRenderHost(setState2);
    let e = () => setState(null);
    window.addEventListener('afterprint', e);
    return () => {
      setPrintHost(null);
      setRenderHost(null);
      window.removeEventListener('afterprint', e);
    };
  }, []);
  useEffect(() => {
    if (!state2) {
      return;
    }
    let e = requestAnimationFrame(() => {
      e = requestAnimationFrame(() => state2.resolve(nodeRef.current?.querySelector('.sheet') ?? null));
    });
    return () => cancelAnimationFrame(e);
  }, [state2]);
  return createPortal(
    <>
      <div id="print-root" aria-hidden="true">
        {state?.copies.map((t, r) => (
          <BillSheet key={r} inv={state.inv} biz={data.business} copy={t} />
        ))}
      </div>
      <div id="export-stage" aria-hidden="true" ref={nodeRef}>
        {state2 && <BillSheet inv={state2.inv} biz={data.business} copy={state2.copy} />}
      </div>
    </>,
    document.body,
  );
}
