import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, FileBracesIcon, FileSpreadsheetIcon } from 'lucide-react';
import { billTitle, calculateBill, isB2B } from '../bills/model';
import { MonthSwitch } from '../bills/parts';
import { hsnSummary, isLargeInterstateB2C, isLiveInvoice, summarise } from '../bills/summary';
import { saveFile } from '../lib/files';
import {
  financialYear,
  formatDateDashed,
  formatMoney,
  formatQty,
  monthLabel,
  round2,
  toCsv,
  today,
} from '../lib/format';
import { navigate } from '../lib/navigation';
import { stateLabel } from '../lib/states';
import { useStore } from '../store/StoreProvider';
import { IconButton, Segmented } from '../ui/controls';
import { showToast } from '../ui/toast';

export function ReportsScreen() {
  let { data } = useStore();
  let A = today();
  let [kind, setKind] = useState('month');
  let [state, setState] = useState(() => A.slice(0, 7));
  let [state2, setState2] = useState(() => financialYear(A).start);
  let [state3, setState3] = useState('B2B');
  let c = useMemo(() => {
    let A =
      kind === 'month'
        ? {
            kind,
            key: state,
          }
        : {
            kind,
            key: String(state2),
          };
    return data.invoices.filter((e) => {
      let t;
      let r;
      t = e;
      if ((r = A).kind === 'month') {
        return t.date.slice(0, 7) === r.key;
      } else {
        return String(financialYear(t.date).start) === r.key;
      }
    });
  }, [data.invoices, kind, state, state2]);
  let u = useMemo(() => summarise(c), [c]);
  let f = useMemo(
    () =>
      (function (e) {
        let A = new Map();
        for (let t of e.filter(isLiveInvoice)) {
          let { calc } = calculateBill(t);
          calc.lines.forEach((e) => {
            if (!e.qty && !e.value) {
              return;
            }
            let t = A.get(e.rate) || {
              rate: e.rate,
              taxable: 0,
              cgst: 0,
              sgst: 0,
              igst: 0,
            };
            t.taxable = round2(t.taxable + e.taxable);
            t.cgst = round2(t.cgst + e.cgst);
            t.sgst = round2(t.sgst + e.sgst);
            t.igst = round2(t.igst + e.igst);
            A.set(e.rate, t);
          });
        }
        return [...A.values()].sort((e, A) => e.rate - A.rate);
      })(c),
    [c],
  );
  let d = useMemo(() => hsnSummary(c, state3), [c, state3]);
  let h = useMemo(() => c.filter(isLiveInvoice).filter(isLargeInterstateB2C), [c]);
  let p = `${state2}-${String((state2 + 1) % 100).padStart(2, '0')}`;
  let g = kind === 'month' ? monthLabel(state) : `FY ${p}`;
  let m = kind === 'month' ? state : `FY${p}`;
  let B = c.length > 0;
  let w = async (e, A) => {
    try {
      let t = await saveFile(
        new Blob([A], {
          type: 'text/csv;charset=utf-8',
        }),
        e,
      );
      if (t === 'saved') {
        showToast(`Saved ${e}`);
      } else if (t === 'blocked') {
        showToast("This view can't save files.", {
          tone: 'error',
        });
      }
    } catch (e) {
      showToast(e.message, {
        tone: 'error',
      });
    }
  };
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">GST summary</h1>
          <p className="page-sub">Tax invoices only. Estimates and cancelled bills are left out.</p>
        </div>
        <div className="period">
          <Segmented
            size="sm"
            label="Period"
            value={kind}
            onChange={setKind}
            options={[
              {
                value: 'month',
                label: 'Month',
              },
              {
                value: 'fy',
                label: 'Financial year',
              },
            ]}
          />
          {kind === 'month' ? (
            <MonthSwitch value={state} onChange={setState} />
          ) : (
            <div className="month-switch">
              <IconButton label="Previous year" onClick={() => setState2(state2 - 1)}>
                <ChevronLeftIcon size={20} />
              </IconButton>
              <span className="month-switch__label">
                {'FY '}
                {p}
              </span>
              <IconButton
                label="Next year"
                onClick={() => setState2(state2 + 1)}
                disabled={state2 >= financialYear(A).start}
              >
                <ChevronRightIcon size={20} />
              </IconButton>
            </div>
          )}
        </div>
      </div>
      <a
        href="#/gstr1"
        className="paper gstr-link"
        onClick={(e) => {
          e.preventDefault();
          navigate('/gstr1');
        }}
      >
        <FileBracesIcon size={26} aria-hidden />
        <span>
          <b>Make your GSTR-1 JSON from your platform reports</b>
          <small>
            Add the GST reports from Meesho, Amazon, Flipkart or any other platform; get a file ready to upload on the
            GST portal.
          </small>
        </span>
      </a>
      <div className="report-grid">
        <section className="paper report-card report-card--wide">
          <h2 className="card-title">{g}</h2>
          <dl className="figures">
            <div>
              <dt>Bills</dt>
              <dd>{u.count}</dd>
            </div>
            <div>
              <dt>Taxable value</dt>
              <dd>₹{formatMoney(u.taxable)}</dd>
            </div>
            <div>
              <dt>CGST</dt>
              <dd>₹{formatMoney(u.cgst)}</dd>
            </div>
            <div>
              <dt>SGST / UTGST</dt>
              <dd>₹{formatMoney(u.sgst)}</dd>
            </div>
            <div>
              <dt>IGST</dt>
              <dd>₹{formatMoney(u.igst)}</dd>
            </div>
            <div className="is-total">
              <dt>Billed with GST</dt>
              <dd>₹{formatMoney(u.total)}</dd>
            </div>
          </dl>
          <p className="fine report-note">
            To registered buyers (B2B) ₹{formatMoney(u.b2b)}. To unregistered buyers (B2C) ₹{formatMoney(u.b2c)}.
            {u.cancelled ? ` ${u.cancelled} cancelled ${u.cancelled === 1 ? 'bill' : 'bills'} left out.` : ''}
          </p>
        </section>
        <section className="paper report-card">
          <h2 className="card-title">By tax rate</h2>
          {f.length === 0 ? (
            <p className="fine">No bills in this period.</p>
          ) : (
            <div className="table-wrap">
              <table className="rtable">
                <thead>
                  <tr>
                    <th className="l">Rate</th>
                    <th>Taxable</th>
                    <th>CGST</th>
                    <th>SGST</th>
                    <th>IGST</th>
                  </tr>
                </thead>
                <tbody>
                  {f.map((e) => (
                    <tr key={e.rate}>
                      <td className="l">{e.rate}%</td>
                      <td>{formatMoney(e.taxable)}</td>
                      <td>{formatMoney(e.cgst)}</td>
                      <td>{formatMoney(e.sgst)}</td>
                      <td>{formatMoney(e.igst)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="l">Total</td>
                    <td>{formatMoney(u.taxable)}</td>
                    <td>{formatMoney(u.cgst)}</td>
                    <td>{formatMoney(u.sgst)}</td>
                    <td>{formatMoney(u.igst)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>
        <section className="paper report-card">
          <div className="card-head">
            <h2 className="card-title">HSN summary</h2>
            <Segmented
              size="sm"
              label="Supply type"
              value={state3}
              onChange={setState3}
              options={[
                {
                  value: 'B2B',
                  label: 'B2B',
                },
                {
                  value: 'B2C',
                  label: 'B2C',
                },
              ]}
            />
          </div>
          {d.length === 0 ? (
            <p className="fine">
              {'No '}
              {state3}
              {' sales in this period.'}
            </p>
          ) : (
            <div className="table-wrap">
              <table className="rtable">
                <thead>
                  <tr>
                    <th className="l">HSN</th>
                    <th className="l">UQC</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Taxable</th>
                    <th>Tax</th>
                  </tr>
                </thead>
                <tbody>
                  {d.map((e) => (
                    <tr key={e.hsn + e.uqc + e.rate}>
                      <td className="l">{e.hsn}</td>
                      <td className="l">{e.uqc.split('-')[0]}</td>
                      <td>{formatQty(e.qty)}</td>
                      <td>{e.rate}%</td>
                      <td>{formatMoney(e.taxable)}</td>
                      <td>{formatMoney(e.igst + e.cgst + e.sgst)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="paper report-card report-card--wide">
          <h2 className="card-title">Files for GST filing</h2>
          <p className="fine">
            {'CSV files for '}
            {g}. They open in Excel, and the GSTR-1 files use the same columns as the GST offline tool, so you or your
            CA can copy them straight in.
          </p>
          <div className="export-grid">
            <button
              type="button"
              className="export"
              disabled={!B}
              onClick={() => {
                let e;
                return w(
                  `GSTR1-B2B-${m}.csv`,
                  ((e = [
                    [
                      'GSTIN/UIN of Recipient',
                      'Receiver Name',
                      'Invoice Number',
                      'Invoice date',
                      'Invoice Value',
                      'Place Of Supply',
                      'Reverse Charge',
                      'Applicable % of Tax Rate',
                      'Invoice Type',
                      'E-Commerce GSTIN',
                      'Rate',
                      'Taxable Value',
                      'Cess Amount',
                    ],
                  ]),
                  c
                    .filter(isLiveInvoice)
                    .filter(isB2B)
                    .forEach((A) => {
                      let { calc } = calculateBill(A);
                      let r = new Map();
                      calc.lines.forEach((e) => r.set(e.rate, round2((r.get(e.rate) || 0) + e.taxable)));
                      r.forEach((t, r) => {
                        if (t) {
                          e.push([
                            A.buyer.gstin.toUpperCase(),
                            A.buyer.name,
                            A.number,
                            formatDateDashed(A.date),
                            A.totals.total,
                            stateLabel(A.pos),
                            A.reverseCharge ? 'Y' : 'N',
                            '',
                            'Regular B2B',
                            '',
                            r,
                            t,
                            0,
                          ]);
                        }
                      });
                    }),
                  toCsv(e)),
                );
              }}
            >
              <FileSpreadsheetIcon size={22} aria-hidden />
              <b>GSTR-1 B2B</b>
              <span>Bills to registered buyers, one row per bill and tax rate</span>
            </button>
            <button
              type="button"
              className="export"
              disabled={!B}
              onClick={() => {
                let e;
                let A;
                return w(
                  `GSTR1-B2CS-${m}.csv`,
                  ((e = new Map()),
                  c
                    .filter(isLiveInvoice)
                    .filter((e) => !isB2B(e) && !isLargeInterstateB2C(e))
                    .forEach((A) => {
                      let { calc } = calculateBill(A);
                      calc.lines.forEach((t) => {
                        if (!t.taxable) {
                          return;
                        }
                        let r = `${A.pos}|${t.rate}`;
                        let n = e.get(r) || {
                          pos: A.pos,
                          rate: t.rate,
                          taxable: 0,
                        };
                        n.taxable = round2(n.taxable + t.taxable);
                        e.set(r, n);
                      });
                    }),
                  (A = [
                    [
                      'Type',
                      'Place Of Supply',
                      'Applicable % of Tax Rate',
                      'Rate',
                      'Taxable Value',
                      'Cess Amount',
                      'E-Commerce GSTIN',
                    ],
                  ]),
                  [...e.values()]
                    .sort((e, A) => e.pos.localeCompare(A.pos) || e.rate - A.rate)
                    .forEach((e) => A.push(['OE', stateLabel(e.pos), '', e.rate, e.taxable, 0, ''])),
                  toCsv(A)),
                );
              }}
            >
              <FileSpreadsheetIcon size={22} aria-hidden />
              <b>GSTR-1 B2C summary</b>
              <span>Sales to unregistered buyers, by state and rate</span>
            </button>
            <button
              type="button"
              className="export"
              disabled={!B}
              onClick={() => {
                let e;
                return w(
                  `HSN-summary-${m}.csv`,
                  ((e = [
                    [
                      'Supply type',
                      'HSN',
                      'Description',
                      'UQC',
                      'Total Quantity',
                      'Total Value',
                      'Rate',
                      'Taxable Value',
                      'Integrated Tax Amount',
                      'Central Tax Amount',
                      'State/UT Tax Amount',
                      'Cess Amount',
                    ],
                  ]),
                  ['B2B', 'B2C'].forEach((A) =>
                    hsnSummary(c, A).forEach((t) =>
                      e.push([
                        A,
                        t.hsn,
                        t.description,
                        t.uqc,
                        t.qty,
                        t.value,
                        t.rate,
                        t.taxable,
                        t.igst,
                        t.cgst,
                        t.sgst,
                        0,
                      ]),
                    ),
                  ),
                  toCsv(e)),
                );
              }}
            >
              <FileSpreadsheetIcon size={22} aria-hidden />
              <b>HSN summary</b>
              <span>B2B and B2C rows with UQC, quantity and tax</span>
            </button>
            <button
              type="button"
              className="export"
              disabled={!B}
              onClick={() => {
                let e;
                return w(
                  `Bill-register-${m}.csv`,
                  ((e = [
                    [
                      'Date',
                      'Number',
                      'Document',
                      'Status',
                      'Buyer',
                      'Buyer GSTIN',
                      'Place of supply',
                      'Taxable value',
                      'CGST',
                      'SGST/UTGST',
                      'IGST',
                      'Round off',
                      'Total',
                      'Paid on',
                    ],
                  ]),
                  [...c]
                    .sort((e, A) => e.date.localeCompare(A.date) || e.number.localeCompare(A.number))
                    .forEach((A) => {
                      let totals = A.totals;
                      e.push([
                        formatDateDashed(A.date),
                        A.number,
                        billTitle(A),
                        A.status,
                        A.buyer.name,
                        A.buyer.gstin,
                        stateLabel(A.pos),
                        totals.taxable,
                        totals.cgst,
                        totals.sgst,
                        totals.igst,
                        totals.roundOff,
                        totals.total,
                        A.paidOn ? formatDateDashed(A.paidOn) : '',
                      ]);
                    }),
                  toCsv(e)),
                );
              }}
            >
              <FileSpreadsheetIcon size={22} aria-hidden />
              <b>Bill register</b>
              <span>Every bill and estimate in the period, with status and totals</span>
            </button>
          </div>
          {h.length > 0 && (
            <p className="warn-line">
              {h.length}
              {' inter-state '}
              {h.length === 1 ? 'bill' : 'bills'}
              {' to unregistered buyers above ₹1,00,000 belong in the B2CL table, so '}
              {h.length === 1 ? "it's" : "they're"}
              {' left out of the B2C summary.'}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
