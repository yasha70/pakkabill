import { useEffect, useMemo, useState } from 'react';
import { CircleCheckIcon, DownloadIcon, FileUpIcon, InfoIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { buildReturn } from './buildReturn';
import { carriedInto, carryRows, periodLabel, storeCarry } from './carry';
import { pad } from './cells';
import { readReport } from './readReport';
import { documentSeries } from './series';
import {
  DOC_SOURCES,
  MARKETPLACES,
  MORE_OPERATOR_PAN,
  OPERATOR_PAN,
  REPORT_FILES,
  REPORT_KINDS,
  REPORT_NAMES,
  SOURCE_NAMES,
  completeGstin,
} from './sources';
import { saveFile } from '../lib/files';
import { addMonths, classNames, formatMoney, monthLabel, round2, today } from '../lib/format';
import { checkGstin, cleanGstin, stateName } from '../lib/states';
import { useStore } from '../store/StoreProvider';
import { Button, Field, IconButton, Input, Segmented, Select, Switch } from '../ui/controls';
import { showToast } from '../ui/toast';

let carryIndex = null;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const signedMoney = (e) => (e < 0 ? `\u{2212}\u{20B9}${formatMoney(-e)}` : `\u{20B9}${formatMoney(e)}`);
export function Gstr1Screen() {
  let e;
  let A;
  let t;
  let r;
  let { data } = useStore();
  let [files, setFiles] = useState([]);
  let [busy, setBusy] = useState(false);
  let [flag, setFlag] = useState(false);
  let [state, setState] = useState(() => data.business.gstin);
  let [month, setMonth] = useState(() => addMonths(today().slice(0, 7), -1));
  let [quarterly, setQuarterly] = useState(false);
  let [uqc, setUqc] = useState('PCS');
  let [tagEtin, setTagEtin] = useState(false);
  let [table14, setTable14] = useState(true);
  let [flag2, setFlag2] = useState(false);
  let [hsnDesc, setHsnDesc] = useState({});
  let [etinBySource, setEtinBySource] = useState({});
  let [checked, setChecked] = useState(true);
  let [state2, setState2] = useState({});
  let [flag3, setFlag3] = useState(false);
  let [pbUP, pbSetUP] = useState(false);
  let [pbCU, pbSetCU] = useState(true);
  let L = useMemo(
    () => files.flatMap((e) => e.tcs).filter((e) => checked || e.bucket !== 'cashback'),
    [files, checked],
  );
  let D = useMemo(() => [...new Set(files.map((e) => e.period).filter(Boolean))].sort().reverse(), [files]);
  useEffect(() => {
    var e;
    let A;
    e = L.map((e) => e.gstin).filter(Boolean);
    A = new Map();
    e.forEach((e) => A.set(e, (A.get(e) || 0) + 1));
    let t = [...A.entries()].sort((e, A) => A[1] - e[1])[0]?.[0] || '';
    if (t) {
      setState(t);
    }
    if (D[0]) {
      setMonth(D[0]);
    }
    let pbSt = (t || state || '').slice(0, 2);
    if (/^\d\d$/.test(pbSt)) {
      setEtinBySource((e) => {
        let A = {
          ...e,
        };
        let t = false;
        files.forEach((e) => {
          (() => {
            let P = OPERATOR_PAN[e.source] || MORE_OPERATOR_PAN[e.source];
            if (!P) {
              return;
            }
            let G = OPERATOR_PAN[e.source] ? completeGstin(pbSt + P + '1C') : '';
            let F = files
              .filter((k) => k.kind === 'portaltcs')
              .flatMap((k) => k.portal || [])
              .find((r) => r.etin && r.etin.slice(2, 12) === P && r.etin.slice(0, 2) === pbSt);
            let W = F ? F.etin : G;
            if (W && (!A[e.source] || (F && A[e.source] === G && G !== W))) {
              A[e.source] = W;
              t = true;
            }
          })();
        });
        if (t) {
          return A;
        } else {
          return e;
        }
      });
    }
    let r = files.flatMap((e) => e.docs);
    setHsnDesc((e) => {
      let A = {
        ...e,
      };
      r.forEach((e) => {
        if (e.hsn && !A[e.hsn] && e.desc) {
          A[e.hsn] = e.desc
            .replace(/["\\`]+/g, '')
            .split(/[|,(]| - /)[0]
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 30);
        }
      });
      return A;
    });
  }, [files, L, D]);
  let O = async (e) => {
    if (e.length) {
      setBusy(true);
      try {
        let A = await Promise.all((window.pbUnzipFiles ? await window.pbUnzipFiles(e) : e).map(readReport));
        A.filter((e) => !e.kind).forEach((e) =>
          showToast(`${e.name}: ${e.message}`, {
            tone: 'error',
          }),
        );
        let t = A.filter((e) => e.kind);
        setFiles((e) => [...e.filter((e) => !t.some((A) => A.id === e.id)), ...t]);
        if (t.length) {
          showToast(`Read ${t.length} ${t.length === 1 ? 'report' : 'reports'}`);
        }
      } finally {
        setBusy(false);
      }
    }
  };
  let M = quarterly
    ? ((e = +month.slice(0, 4)),
      (t = (A = +month.slice(5, 7)) - ((A - 1) % 3)),
      [0, 1, 2].map((A) => `${e}-${pad(t + A)}`))
    : [month];
  let R = (r = M[M.length - 1]) ? `${r.slice(5, 7)}${r.slice(0, 4)}` : '';
  let _ = quarterly ? `${monthLabel(M[0]).split(' ')[0]} to ${monthLabel(M[2])}` : monthLabel(month);
  let P = files.flatMap((e) => e.tcs).filter((e) => e.bucket === 'cashback' && M.includes(e.period)).length;
  let j = checkGstin(state);
  let K = cleanGstin(state);
  let G = !!data.business.gstin && cleanGstin(data.business.gstin) === K;
  let V = data.invoices.filter((e) => e.docType === 'invoice' && M.includes(e.date.slice(0, 7)));
  let z = flag2 && G;
  let W = files
    .filter((e) => e.kind === 'invoices')
    .flatMap((e) => e.docs.filter((d) => M.includes(d.date ? d.date.slice(0, 7) : e.period)));
  let X = L.filter((e) => M.includes(e.period) && e.invNo);
  let Y = DOC_SOURCES.flatMap((e) => {
    let pbC = new Set(
      files
        .filter((A) => A.source === e)
        .flatMap((A) => A.cancelled || [])
        .filter((A) => M.includes(A.period))
        .map((A) => A.invNo),
    );
    let A = [
      ...new Set([...X.filter((A) => A.source === e && A.kind === 'sales' && !A.cbType).map((e) => e.invNo), ...pbC]),
    ];
    let t = [
      ...new Set(
        X.filter((A) => A.source === e && ((A.kind === 'returns' && !A.cbType) || A.cbType === 'credit')).map(
          (e) => e.invNo,
        ),
      ),
    ].filter((e) => !A.includes(e));
    let pbDn = [...new Set(X.filter((A) => A.source === e && A.cbType === 'debit').map((e) => e.invNo))].filter(
      (e) => !A.includes(e) && !t.includes(e),
    );
    return [
      ...documentSeries(A, 1, SOURCE_NAMES[e], pbC),
      ...documentSeries(t, 5, SOURCE_NAMES[e]),
      ...documentSeries(pbDn, 4, SOURCE_NAMES[e]),
    ];
  });
  let J = [
    ...documentSeries(
      W.filter((e) => e.type === 'invoice').map((e) => e.number),
      1,
      'Meesho',
    ),
    ...documentSeries(
      W.filter((e) => e.type === 'debit').map((e) => e.number),
      4,
      'Meesho',
    ),
    ...documentSeries(
      W.filter((e) => e.type === 'credit').map((e) => e.number),
      5,
      'Meesho',
    ),
    ...Y,
    ...(z
      ? documentSeries(
          V.map((e) => e.number),
          1,
          'PakkaBill',
          new Set(V.filter((e) => e.status === 'cancelled').map((e) => e.number)),
        )
      : []),
  ].map((e) => {
    let A = state2[e.key] || {};
    let t = Math.max(1, A.count ?? e.count);
    return {
      ...e,
      count: t,
      cancel: Math.min(Math.max(0, A.cancel ?? e.cancel), t),
    };
  });
  let Z = buildReturn({
    gstin: K,
    fp: R,
    months: M,
    tcs:
      ((carryIndex = /^\d{6}$/.test(R) && K ? carriedInto(K, R, quarterly) : null),
      pbCU && carryIndex ? [...L, ...carryRows(carryIndex, M)] : L),
    carryIn: pbCU && carryIndex ? carryIndex.items : [],
    carryFrom: carryIndex ? carryIndex.from : '',
    etinBySource,
    tagEtin,
    table14,
    uqc,
    hsnDesc,
    docSeries: J,
    local: z ? data.invoices : [],
    portal: pbUP
      ? files
          .filter((e) => e.kind === 'portaltcs')
          .flatMap((e) => e.portal)
          .filter((e) => M.includes(e.period))
          .map((e) => {
            let A = Object.values(etinBySource).find((A) => A && A.slice(2, 12) === e.etin.slice(2, 12));
            if (A && A !== e.etin) {
              return {
                ...e,
                etin: A,
              };
            } else {
              return e;
            }
          })
      : null,
  });
  let q = Z.warnings.map((e) => ({
    tone: 'warn',
    text: e,
  }));
  let ee = files.some((e) => e.source === 'meesho');
  let eA = REPORT_KINDS.filter((e) => !files.some((A) => A.kind === e));
  if (ee && eA.length) {
    q.unshift({
      tone: 'warn',
      text: `Meesho reports not added yet: ${eA.map((e) => REPORT_NAMES[e]).join(', ')}.`,
    });
  }
  MARKETPLACES.forEach((e) => {
    if (files.some((A) => A.source === e) && !etinBySource[e]) {
      q.push({
        tone: 'info',
        text: `${SOURCE_NAMES[e]}'s report carries no operator GSTIN. Add it below if you report Table 14, otherwise those sales stay in Table 7 as ordinary B2C.`,
      });
    }
  });
  if (Z.ecoB2bCount) {
    q.push({
      tone: 'info',
      text: `${Z.ecoB2bCount} marketplace ${Z.ecoB2bCount === 1 ? 'invoice was' : 'invoices were'} sold to registered buyers, so they go in Table 4 with their invoice numbers rather than the B2C table.`,
    });
  }
  files
    .filter((e) => e.note)
    .forEach((e) =>
      q.push({
        tone: 'info',
        text: `${e.name}: ${e.note}`,
      }),
    );
  let et = [...new Set(L.map((e) => e.gstin))].filter((e) => e && e !== K);
  if (et.length) {
    q.unshift({
      tone: 'warn',
      text: `Some reports are for a different GSTIN (${et.join(', ')}). Only file reports that belong to ${K || 'your GSTIN'}.`,
    });
  }
  if (Z.outOfPeriod) {
    q.push({
      tone: 'info',
      text: `${Z.outOfPeriod} report rows belong to other months and are left out of ${_}.`,
    });
  }
  let er = new Set(W.filter((e) => e.type === 'invoice').map((e) => e.order));
  let en = L.filter((e) => e.kind === 'sales' && e.qty > 0 && M.includes(e.period) && er.size && !er.has(e.order));
  if (en.length) {
    q.push({
      tone: 'info',
      text: `${en.length} shipped ${en.length === 1 ? 'order has' : 'orders have'} no invoice number in the tax invoice report. Table 13 counts only the numbers in that report.`,
    });
  }
  J.filter((e) => e.missing.length).forEach((e) =>
    q.push({
      tone: 'info',
      text: `${e.label} ${e.from} to ${e.to}: ${e.rangeSize - e.count} numbers in between aren't in the report (${e.missing.slice(0, 6).join(', ')}${e.missing.length > 6 ? ', …' : ''}). If they were issued this period, raise the total in Table 13.`,
    }),
  );
  let es = Z.b2cs.length > 0 || Z.hsnB2c.length > 0 || Z.hsnB2b.length > 0;
  let el = j.state === 'valid' || j.state === 'checksum';
  let eo = es && el && /^\d{6}$/.test(R);
  let ec = `GSTR1_${K || 'GSTIN'}_${R}.json`;
  let eu = async () => {
    try {
      storeCarry(K, R, Z.carryOut);
      let e = await saveFile(
        new Blob([JSON.stringify(Z.json)], {
          type: 'application/json',
        }),
        ec,
      );
      if (e === 'saved') {
        showToast(`Saved ${ec}`);
      } else if (e === 'blocked') {
        showToast("This view can't save files. Use the offline copy of PakkaBill.", {
          tone: 'error',
        });
      }
    } catch (e) {
      showToast(e.message, {
        tone: 'error',
      });
    }
  };
  let ef = +month.slice(0, 4);
  let ed = +today().slice(0, 4);
  let eh = [...new Set(L.map((e) => e.etin).filter(Boolean))];
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">GSTR-1 JSON</h1>
          <p className="page-sub">
            Turn your sales and GST reports from Meesho, Amazon, Flipkart, Myntra, AJIO, Shopify or any other platform
            into one file you upload on the GST portal. The reports are read on this device and never sent anywhere.
          </p>
        </div>
      </div>
      <div className="gstr">
        <div className="gstr__main">
          <div
            className="g1v-top"
            ref={(x) => {
              if (x && window.pbGstr1ViewMount) {
                window.pbGstr1ViewMount(x, {
                  part: 'top',
                  files,
                  rows: L,
                  months: M,
                  gstin: K,
                  fp: R,
                  label: _,
                  quarterly,
                  Z,
                  etinBySource,
                  usePortal: pbUP,
                  setUsePortal: pbSetUP,
                  ready: eo,
                  gstinOk: el,
                  fileName: ec,
                  saveCarry: () => storeCarry(K, R, Z.carryOut),
                  save: saveFile,
                  toast: showToast,
                  docSeries: J,
                  bills: z,
                  carryOn: !!pbCU && !!carryIndex,
                  setEtin: (A, t) =>
                    setEtinBySource((e) => ({
                      ...e,
                      [A]: t,
                    })),
                  addFiles: O,
                  removeFile: (A) => setFiles((e) => e.filter((e) => e.id !== A)),
                  busy,
                });
              }
            }}
          />
          <section className="paper report-card" aria-labelledby="g-files">
            <h2 id="g-files" className="card-title">
              1 · Your marketplace reports
            </h2>
            <label
              className={classNames('drop', flag && 'is-over')}
              onDragOver={(e) => {
                e.preventDefault();
                setFlag(true);
              }}
              onDragLeave={() => setFlag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setFlag(false);
                O(Array.from(e.dataTransfer.files));
              }}
            >
              <input
                type="file"
                multiple
                accept=".xlsx,.xls,.csv,.zip"
                onChange={(e) => {
                  let A = Array.from(e.target.files || []);
                  e.target.value = '';
                  O(A);
                }}
              />
              <FileUpIcon size={26} aria-hidden />
              <b>{busy ? 'Reading reports' : 'Add your sales and GST reports'}</b>
              <span>
                Meesho, Amazon and Flipkart GST reports are read as they are. Myntra, AJIO, JioMart, Snapdeal, Nykaa,
                Shopify or any other platform's sales report: choose its columns once. Several at once, plus the GST
                portal's TCS file if you have it. Drop them here or tap to choose. For a quarterly return, add all three
                months.
              </span>
            </label>
            {files.some((e) => e.source !== 'meesho') && (
              <div className="slots">
                {files
                  .filter((e) => e.source !== 'meesho')
                  .map((e) => (
                    <div key={e.id} className="slot is-ok">
                      <div className="slot__head">
                        <CircleCheckIcon size={18} aria-hidden />
                        <b>{SOURCE_NAMES[e.source]}</b>
                      </div>
                      <div className="slot__file">
                        <span title={e.name}>{e.name}</span>
                        <small>
                          {e.tcs.length}
                          {' rows, '}
                          {e.period ? monthLabel(e.period) : 'month unknown'}
                        </small>
                        <IconButton
                          label={`Remove ${e.name}`}
                          onClick={() => setFiles((A) => A.filter((A) => A.id !== e.id))}
                        >
                          <XIcon size={16} />
                        </IconButton>
                      </div>
                    </div>
                  ))}
              </div>
            )}
            <p className="fine slots-head">
              Meesho needs its three reports. Amazon, Flipkart and every other platform each use one report.
            </p>
            <div className="slots">
              {REPORT_KINDS.map((e) => {
                let A = files.filter((A) => A.source === 'meesho' && A.kind === e);
                return (
                  <div key={e} className={classNames('slot', A.length ? 'is-ok' : 'is-empty')}>
                    <div className="slot__head">
                      {A.length ? <CircleCheckIcon size={18} aria-hidden /> : <FileUpIcon size={18} aria-hidden />}
                      <b>{REPORT_NAMES[e]}</b>
                    </div>
                    {A.length ? (
                      A.map((A) => (
                        <div key={A.id} className="slot__file">
                          <span title={A.name}>{A.name}</span>
                          <small>
                            {e === 'invoices' ? `${A.docs.length} documents` : `${A.tcs.length} rows`}
                            {', '}
                            {A.period ? monthLabel(A.period) : 'month unknown'}
                          </small>
                          <IconButton
                            label={`Remove ${A.name}`}
                            onClick={() => setFiles((e) => e.filter((e) => e.id !== A.id))}
                          >
                            <XIcon size={16} />
                          </IconButton>
                        </div>
                      ))
                    ) : (
                      <small className="slot__hint">
                        {'Usually named '}
                        {REPORT_FILES[e]}
                      </small>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
          {(() => {
            let P = files.filter((e) => e.kind === 'portaltcs');
            let R = P.flatMap((e) => e.portal);
            let pN = round2(R.reduce((e, A) => e + A.net, 0));
            let pT = round2(R.reduce((e, A) => e + A.igst + A.cgst + A.sgst, 0));
            let pO = [
              ...new Set(
                R.map((e) => {
                  let A = Object.entries(OPERATOR_PAN).find(([, A]) => e.etin.slice(2, 12) === A);
                  if (A) {
                    return SOURCE_NAMES[A[0]];
                  } else {
                    return e.etin;
                  }
                }),
              ),
            ];
            let pH = files.some((e) => e.kind !== 'portaltcs');
            return (
              <section className="paper report-card" aria-labelledby="g-portal">
                <h2 id="g-portal" className="card-title">
                  Optional · Match with the GST portal (TCS credit)
                </h2>
                <p className="fine">
                  Check your sales against what the e-commerce platforms (Meesho, Flipkart, Amazon, Myntra and others)
                  reported to GST in their GSTR-8. On gst.gov.in open Returns Dashboard, pick the month, choose TDS and
                  TCS credit received and download it. Add the file here as it is; the .zip is fine.
                </p>
                <label
                  className="pb-btn pb-btn--secondary"
                  style={{
                    display: 'inline-flex',
                    marginTop: 10,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="file"
                    accept=".zip,.xlsx,.xls"
                    hidden
                    onChange={(e) => {
                      let A = Array.from(e.target.files || []);
                      e.target.value = '';
                      O(A);
                    }}
                  />
                  {P.length ? 'Add another portal file' : "Add the portal's TCS file"}
                </label>
                {P.map((e) => (
                  <div
                    key={e.id}
                    className="slot__file"
                    style={{
                      marginTop: 10,
                    }}
                  >
                    <span title={e.name}>{e.name}</span>
                    <small>{`${e.portal.length} entries, ${e.period ? monthLabel(e.period) : 'month unknown'}`}</small>
                    <IconButton
                      label={`Remove ${e.name}`}
                      onClick={() => setFiles((A) => A.filter((A) => A.id !== e.id))}
                    >
                      <XIcon size={16} />
                    </IconButton>
                  </div>
                ))}
                {R.length > 0 && (
                  <p
                    className="fine"
                    style={{
                      marginTop: 10,
                    }}
                  >{`${pO.join(', ')} reported net sales of ${signedMoney(pN)} and collected ${signedMoney(pT)} TCS. ${pH ? 'The line-by-line comparison is further down, above Table 7.' : 'Now add your platform reports above to compare them line by line.'}`}</p>
                )}
                {R.length > 0 &&
                  pH &&
                  (() => {
                    let e = new Set(R.filter((e) => M.includes(e.period)).map((e) => e.etin));
                    let A = round2(Z.recBefore.filter((A) => e.has(A.etin)).reduce((e, A) => e + A.txval, 0));
                    let t = round2(R.filter((e) => M.includes(e.period)).reduce((e, A) => e + A.net, 0));
                    let r = round2(A - t);
                    return (
                      <div className={classNames('pb-match', pbUP && 'is-on')}>
                        <p>
                          {pbUP
                            ? `Matched. Your GSTR-1 now uses the operators' figures: Tables 7, 12 and 14 moved by ${signedMoney(Z.portalAdj)}.`
                            : Math.abs(r) < 0.01
                              ? 'Your sales already match the portal.'
                              : `Your sales ${signedMoney(A)}, portal ${signedMoney(t)}: a difference of ${signedMoney(r)}.`}
                        </p>
                        {(Math.abs(r) >= 0.01 || pbUP) && (
                          <button
                            type="button"
                            className={classNames('pb-btn', pbUP ? 'pb-btn--secondary' : 'pb-btn--primary')}
                            onClick={() => pbSetUP(!pbUP)}
                          >
                            {pbUP ? 'Undo matching' : 'Match differences with portal'}
                          </button>
                        )}
                      </div>
                    );
                  })()}
              </section>
            );
          })()}
          <section className="paper report-card" aria-labelledby="g-ret">
            <h2 id="g-ret" className="card-title">
              2 · Return details
            </h2>
            <div className="grid-2">
              <Field
                label="Your GSTIN"
                hint={j.state === 'empty' ? 'Filled in from the reports' : j.message}
                tone={j.state === 'valid' ? 'ok' : j.state === 'checksum' ? 'warn' : undefined}
              >
                <Input
                  className="mono-ish"
                  value={state}
                  onChange={(e) => setState(cleanGstin(e.target.value).slice(0, 15))}
                  spellCheck={false}
                  autoCapitalize="characters"
                />
              </Field>
              <Field label="Filing">
                <Segmented
                  label="Filing"
                  size="sm"
                  value={quarterly ? 'q' : 'm'}
                  onChange={(e) => setQuarterly(e === 'q')}
                  options={[
                    {
                      value: 'm',
                      label: 'Monthly',
                    },
                    {
                      value: 'q',
                      label: 'Quarterly (QRMP)',
                    },
                  ]}
                />
              </Field>
              <Field label={quarterly ? 'Any month of the quarter' : 'Return month'}>
                <span className="month-pick">
                  <Select
                    value={month.slice(5, 7)}
                    onChange={(e) => setMonth(`${month.slice(0, 4)}-${e.target.value}`)}
                    aria-label="Month"
                  >
                    {MONTHS.map((e, A) => (
                      <option key={e} value={String(A + 1).padStart(2, '0')}>
                        {e}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={String(ef)}
                    onChange={(e) => setMonth(`${e.target.value}-${month.slice(5, 7)}`)}
                    aria-label="Year"
                  >
                    {[ed - 2, ed - 1, ed, ed + 1].map((e) => (
                      <option key={e} value={String(e)}>
                        {e}
                      </option>
                    ))}
                  </Select>
                </span>
                {D.length > 0 && (
                  <span className="chips">
                    {D.map((e) => (
                      <button
                        key={e}
                        type="button"
                        className={classNames('chip', M.includes(e) && 'is-on')}
                        onClick={() => setMonth(e)}
                      >
                        {monthLabel(e)}
                      </button>
                    ))}
                  </span>
                )}
              </Field>
              <Field label="Unit for HSN quantities" hint="PCS suits most products">
                <Select value={uqc} onChange={(e) => setUqc(e.target.value)}>
                  {['PCS', 'NOS', 'SET', 'PRS', 'MTR', 'KGS', 'BOX', 'OTH'].map((e) => (
                    <option key={e}>{e}</option>
                  ))}
                </Select>
              </Field>
            </div>
            {MARKETPLACES.filter((e) => files.some((A) => A.source === e)).length > 0 && (
              <div className="grid-2 eco-gstins">
                {MARKETPLACES.filter((e) => files.some((A) => A.source === e)).map((e) => {
                  let A = etinBySource[e] || '';
                  let t = checkGstin(A);
                  return (
                    <Field
                      key={e}
                      label={`${SOURCE_NAMES[e]} operator GSTIN`}
                      hint={
                        A
                          ? t.message
                          : "Optional. On any invoice the operator raised for your state, or filled in from the GST portal's TCS file when you add it."
                      }
                      tone={t.state === 'valid' ? 'ok' : t.state === 'checksum' ? 'warn' : undefined}
                    >
                      <Input
                        className="mono-ish"
                        value={A}
                        spellCheck={false}
                        autoCapitalize="characters"
                        onChange={(A) =>
                          setEtinBySource((t) => ({
                            ...t,
                            [e]: cleanGstin(A.target.value).slice(0, 15),
                          }))
                        }
                      />
                    </Field>
                  );
                })}
              </div>
            )}
            <div className="switch-list">
              <Switch
                checked={tagEtin}
                onChange={setTagEtin}
                label="Mark B2C sales with the operator's GSTIN"
                hint={
                  eh.length
                    ? `Adds ${eh.join(', ')} as the e-commerce GSTIN in Table 7`
                    : 'Taken from the reports, or the fields above'
                }
              />
              <Switch
                checked={table14}
                onChange={setTable14}
                label="Fill Table 14 (supplies through e-commerce)"
                hint="Net value of sales made through operators that collect TCS on them"
              />
              {files.some((e) => e.tcs.some((e) => e.bucket === 'cashback')) && (
                <Switch
                  checked={checked}
                  onChange={setChecked}
                  label="Include cash-back credit and debit notes"
                  hint={`${P} notes from the second sheet of the Flipkart report. Leave on unless your CA files them separately.`}
                />
              )}
              <Switch
                checked={z}
                onChange={(e) => G && setFlag2(e)}
                label="Add bills made in PakkaBill"
                hint={
                  G
                    ? `${V.length} bills in ${_}. B2B bills go to Table 4, the rest to B2C.`
                    : 'Turns on when your Shop GSTIN matches the GSTIN above'
                }
              />
              {carryIndex && (
                <Switch
                  checked={pbCU}
                  onChange={pbSetCU}
                  label={'Add returns carried from ' + periodLabel(carryIndex.from)}
                  hint={`${'₹' + formatMoney(-carryIndex.items.reduce((s, c) => s + c.txval, 0))} of returns that were more than sales in ${carryIndex.items.map((c) => stateName(c.pos)).join(', ')} last time. Turn off only if you already reported them.`}
                />
              )}
            </div>
          </section>
          {es ? (
            <>
              <section className="paper report-card" aria-labelledby="g-sum">
                <h2 id="g-sum" className="card-title">
                  {'3 · Your return, ' + _}
                </h2>
                <dl className="figures">
                  <div>
                    <dt>Sales ({Z.sales.rows})</dt>
                    <dd>₹{formatMoney(Z.sales.txval)}</dd>
                  </div>
                  <div>
                    <dt>Returns ({Z.returns.rows})</dt>
                    <dd>₹{formatMoney(Z.returns.txval)}</dd>
                  </div>
                  <div className="is-total">
                    <dt>Net taxable</dt>
                    <dd className={classNames(Z.net.txval < 0 && 'neg')}>{signedMoney(Z.net.txval)}</dd>
                  </div>
                  <div>
                    <dt>IGST</dt>
                    <dd className={classNames(Z.net.iamt < 0 && 'neg')}>{signedMoney(Z.net.iamt)}</dd>
                  </div>
                  <div>
                    <dt>CGST</dt>
                    <dd className={classNames(Z.net.camt < 0 && 'neg')}>{signedMoney(Z.net.camt)}</dd>
                  </div>
                  <div>
                    <dt>SGST</dt>
                    <dd className={classNames(Z.net.samt < 0 && 'neg')}>{signedMoney(Z.net.samt)}</dd>
                  </div>
                </dl>
                {Z.sourceTotals.length > 1 && (
                  <ul className="src-totals">
                    {Z.sourceTotals.map((e) => (
                      <li key={e.source}>
                        <b>{SOURCE_NAMES[e.source]}</b>
                        <span>sales ₹{formatMoney(e.sales)}</span>
                        <span>returns ₹{formatMoney(e.returns)}</span>
                        <small>
                          {e.rows}
                          {' rows'}
                        </small>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="fine">
                  Sales and returns are taxable values before GST. Returns are counted in the month they came back, as
                  the platforms report them.{Z.b2bCount ? ` ${Z.b2bCount} PakkaBill B2B bills go in Table 4.` : ''}
                  {Z.b2clCount ? ` ${Z.b2clCount} large inter-state B2C bills go in Table 5.` : ''}
                </p>
              </section>
              {q.length > 0 && (
                <section className="paper report-card" aria-labelledby="g-notes">
                  <h2 id="g-notes" className="card-title">
                    Points to check
                  </h2>
                  <ul className="warn-list">
                    {q.map((e, A) => (
                      <li key={A} className={classNames(e.tone === 'info' && 'is-info')}>
                        {e.tone === 'warn' ? (
                          <TriangleAlertIcon size={17} aria-hidden />
                        ) : (
                          <InfoIcon size={17} aria-hidden />
                        )}
                        <span>{e.text}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {(() => {
                let P = files
                  .filter((e) => e.kind === 'portaltcs')
                  .flatMap((e) => e.portal)
                  .filter((e) => M.includes(e.period));
                if (!P.length) {
                  return null;
                }
                let t = new Map();
                let pbName = (e) => {
                  let A = Object.entries(OPERATOR_PAN).find(([, A]) => e.slice(2, 12) === A);
                  if (A) {
                    return SOURCE_NAMES[A[0]];
                  } else {
                    return e;
                  }
                };
                P.forEach((e) => {
                  let A = e.etin + '|' + e.pos;
                  let r = t.get(A) || {
                    etin: e.etin,
                    pos: e.pos,
                    stateRaw: e.stateRaw,
                    ours: 0,
                    portal: 0,
                    tcs: 0,
                  };
                  r.portal += e.net;
                  r.tcs += e.igst + e.cgst + e.sgst;
                  t.set(A, r);
                });
                let r = new Set(P.map((e) => e.etin));
                Z.recBefore
                  .filter((e) => r.has(e.etin))
                  .forEach((e) => {
                    let A = e.etin + '|' + e.pos;
                    let r = t.get(A) || {
                      etin: e.etin,
                      pos: e.pos,
                      stateRaw: '',
                      ours: 0,
                      portal: 0,
                      tcs: 0,
                    };
                    r.ours += e.txval;
                    t.set(A, r);
                  });
                let n = [...t.values()]
                  .map((e) => ({
                    ...e,
                    diff: round2(e.ours - e.portal),
                  }))
                  .sort((e, A) => e.etin.localeCompare(A.etin) || e.pos.localeCompare(A.pos));
                let s = n.filter((e) => Math.abs(e.diff) >= 0.01);
                let i = round2(n.reduce((e, A) => e + A.ours, 0));
                let l = round2(n.reduce((e, A) => e + A.portal, 0));
                let o = round2(n.reduce((e, A) => e + A.tcs, 0));
                return (
                  <section className="paper report-card" aria-labelledby="g-rec">
                    <h2 id="g-rec" className="card-title">
                      Match with GST portal (TCS credit received)
                    </h2>
                    <p className="fine">
                      {s.length
                        ? `${s.length} of ${n.length} operator and state lines differ. Your sales ${signedMoney(i)}, operators reported ${signedMoney(l)}, difference ${signedMoney(round2(i - l))}. TCS credit ${signedMoney(o)}.`
                        : `All ${n.length} operator and state lines match what the operators reported. TCS credit ${signedMoney(o)}.`}
                    </p>
                    <Switch
                      checked={pbUP}
                      onChange={pbSetUP}
                      label="Use the portal's figures in this GSTR-1"
                      hint={
                        pbUP
                          ? `Matched: Tables 7, 12 and 14 moved by ${signedMoney(Z.portalAdj)} and now equal the operators' GSTR-8.${Z.portalHsnMiss ? ` ${signedMoney(Z.portalHsnMiss)} had no HSN line at the same rate, so Table 12 differs by that amount.` : ''}`
                          : "Table 14 and the matching Table 7 lines take the operators' net values, so your return matches their GSTR-8."
                      }
                    />
                    <div className="table-wrap">
                      <table className="rtable">
                        <thead>
                          <tr>
                            <th className="l">Operator</th>
                            <th className="l">State</th>
                            <th>Your sales</th>
                            <th>Portal</th>
                            <th>Difference</th>
                            <th>TCS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {n.map((e) => (
                            <tr key={e.etin + e.pos} className={classNames(!pbUP && Math.abs(e.diff) >= 0.01 && 'neg')}>
                              <td className="l">{pbName(e.etin)}</td>
                              <td className="l">{e.pos ? `${e.pos} ${stateName(e.pos)}` : e.stateRaw || '?'}</td>
                              <td>{formatMoney(e.ours)}</td>
                              <td>{formatMoney(e.portal)}</td>
                              <td>
                                {Math.abs(e.diff) < 0.01
                                  ? '—'
                                  : pbUP
                                    ? `Matched (${signedMoney(-e.diff)})`
                                    : signedMoney(e.diff)}
                              </td>
                              <td>{formatMoney(e.tcs)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })()}
              <section className="paper report-card" aria-labelledby="g-b2cs">
                <h2 id="g-b2cs" className="card-title">
                  Table 7: B2C sales by state
                </h2>
                <div className="table-wrap">
                  <table className="rtable">
                    <thead>
                      <tr>
                        <th className="l">Place of supply</th>
                        <th>Rate</th>
                        <th>Taxable</th>
                        <th>IGST</th>
                        <th>CGST</th>
                        <th>SGST</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Z.b2cs.map((e) => (
                        <tr key={e.pos + e.rt + e.etin} className={classNames(e.txval < 0 && 'neg')}>
                          <td className="l">
                            {e.pos} {stateName(e.pos)}
                            {''}
                          </td>
                          <td>{e.rt}%</td>
                          <td>{formatMoney(e.txval)}</td>
                          <td>{e.inter ? formatMoney(e.iamt) : ''}</td>
                          <td>{e.inter ? '' : formatMoney(e.camt)}</td>
                          <td>{e.inter ? '' : formatMoney(e.samt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              {Z.nil.length > 0 && (
                <section className="paper report-card" aria-labelledby="g-nil">
                  <h2 id="g-nil" className="card-title">
                    Table 8: nil-rated and exempt sales
                  </h2>
                  <div className="table-wrap">
                    <table className="rtable">
                      <thead>
                        <tr>
                          <th className="l">Supply</th>
                          <th>Nil-rated</th>
                          <th>Exempt</th>
                          <th>Non-GST</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Z.nil.map((e) => (
                          <tr key={e.sply_ty} className={classNames((e.nil_amt < 0 || e.expt_amt < 0) && 'neg')}>
                            <td className="l">
                              {e.sply_ty === 'INTRB2C'
                                ? 'Inter-state to unregistered buyers'
                                : 'Intra-state to unregistered buyers'}
                            </td>
                            <td>{formatMoney(e.nil_amt)}</td>
                            <td>{formatMoney(e.expt_amt)}</td>
                            <td>{formatMoney(e.ngsup_amt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
              <section className="paper report-card" aria-labelledby="g-hsn">
                <h2 id="g-hsn" className="card-title">
                  Table 12: HSN summary
                </h2>
                <div className="table-wrap">
                  <table className="rtable">
                    <thead>
                      <tr>
                        <th className="l">Type</th>
                        <th className="l">HSN</th>
                        <th className="l">Description</th>
                        <th>Qty</th>
                        <th>Rate</th>
                        <th>Taxable</th>
                        <th>Tax</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ...Z.hsnB2b.map((e) => ({
                          h: e,
                          t: 'B2B',
                        })),
                        ...Z.hsnB2c.map((e) => ({
                          h: e,
                          t: 'B2C',
                        })),
                      ].map(({ h: hValue, t: tValue }) => (
                        <tr
                          key={tValue + hValue.hsn + hValue.rt}
                          className={classNames((hValue.txval < 0 || hValue.qty < 0) && 'neg')}
                        >
                          <td className="l">{tValue}</td>
                          <td className="l">{hValue.hsn}</td>
                          <td className="l">
                            <Input
                              className="desc-input"
                              value={hsnDesc[hValue.hsn] || ''}
                              maxLength={30}
                              placeholder="Short description"
                              aria-label={`Description for HSN ${hValue.hsn}`}
                              onChange={(A) =>
                                setHsnDesc((t) => ({
                                  ...t,
                                  [hValue.hsn]: A.target.value,
                                }))
                              }
                            />
                          </td>
                          <td>{hValue.qty}</td>
                          <td>{hValue.rt}%</td>
                          <td>{formatMoney(hValue.txval)}</td>
                          <td>{formatMoney(hValue.iamt + hValue.camt + hValue.samt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="paper report-card" aria-labelledby="g-docs">
                <h2 id="g-docs" className="card-title">
                  Table 13: documents issued
                </h2>
                {J.length === 0 ? (
                  <p className="fine">Add the Tax invoice details report to fill this table.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="rtable">
                      <thead>
                        <tr>
                          <th className="l">Document</th>
                          <th className="l">From</th>
                          <th className="l">To</th>
                          <th>Total</th>
                          <th>Cancelled</th>
                          <th>Net issued</th>
                        </tr>
                      </thead>
                      <tbody>
                        {J.map((e) => (
                          <tr key={e.key}>
                            <td className="l">
                              {e.label}
                              <br />
                              <small className="fine-inline">{e.source}</small>
                            </td>
                            <td className="l mono-ish">{e.from}</td>
                            <td className="l mono-ish">{e.to}</td>
                            <td>
                              <Input
                                className="num-input r"
                                inputMode="numeric"
                                value={String(e.count)}
                                aria-label={`Total ${e.label}`}
                                onChange={(A) =>
                                  setState2((t) => ({
                                    ...t,
                                    [e.key]: {
                                      ...t[e.key],
                                      count: parseInt(A.target.value.replace(/\D/g, '') || '0', 10),
                                    },
                                  }))
                                }
                              />
                            </td>
                            <td>
                              <Input
                                className="num-input r"
                                inputMode="numeric"
                                value={String(e.cancel)}
                                aria-label={`Cancelled ${e.label}`}
                                onChange={(A) =>
                                  setState2((t) => ({
                                    ...t,
                                    [e.key]: {
                                      ...t[e.key],
                                      cancel: parseInt(A.target.value.replace(/\D/g, '') || '0', 10),
                                    },
                                  }))
                                }
                              />
                            </td>
                            <td>{e.count - e.cancel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
              {table14 && Z.eco.length > 0 && (
                <section className="paper report-card" aria-labelledby="g-eco">
                  <h2 id="g-eco" className="card-title">
                    Table 14: supplies through e-commerce operators
                  </h2>
                  <div className="table-wrap">
                    <table className="rtable">
                      <thead>
                        <tr>
                          <th className="l">Operator GSTIN</th>
                          <th>Net value</th>
                          <th>IGST</th>
                          <th>CGST</th>
                          <th>SGST</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Z.eco.map((e) => (
                          <tr key={e.etin} className={classNames(e.txval < 0 && 'neg')}>
                            <td className="l mono-ish">{e.etin}</td>
                            <td>{formatMoney(e.txval)}</td>
                            <td>{formatMoney(e.iamt)}</td>
                            <td>{formatMoney(e.camt)}</td>
                            <td>{formatMoney(e.samt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          ) : (
            <section className="paper report-card">
              <p className="fine">
                {files.length
                  ? `Nothing to report for ${_}. Pick the month the reports belong to.`
                  : 'Add the reports to see your return here.'}
              </p>
            </section>
          )}
          <div
            className="g1v-foot"
            ref={(x) => {
              if (x && window.pbGstr1ViewMount) {
                window.pbGstr1ViewMount(x, {
                  part: 'foot',
                  files,
                  rows: L,
                  months: M,
                  gstin: K,
                  fp: R,
                  label: _,
                  quarterly,
                  Z,
                  etinBySource,
                  usePortal: pbUP,
                  setUsePortal: pbSetUP,
                  ready: eo,
                  gstinOk: el,
                  fileName: ec,
                  saveCarry: () => storeCarry(K, R, Z.carryOut),
                  save: saveFile,
                  toast: showToast,
                  docSeries: J,
                  bills: z,
                  carryOn: !!pbCU && !!carryIndex,
                  setEtin: (A, t) =>
                    setEtinBySource((e) => ({
                      ...e,
                      [A]: t,
                    })),
                  addFiles: O,
                  removeFile: (A) => setFiles((e) => e.filter((e) => e.id !== A)),
                  busy,
                });
              }
            }}
          />
        </div>
        <aside className="gstr__side paper" aria-label="Download">
          <span className="fine-inline">
            {'Return period '}
            {R ? `${R.slice(0, 2)}/${R.slice(2)}` : ''}
          </span>
          <div className="gstr-period">{_}</div>
          <dl className="kv">
            <dt>GSTIN</dt>
            <dd className="mono-ish">{K || '—'}</dd>
            <dt>Net taxable</dt>
            <dd className={classNames(Z.net.txval < 0 && 'neg')}>{signedMoney(Z.net.txval)}</dd>
            <dt>Net tax</dt>
            <dd className={classNames(Z.net.iamt + Z.net.camt + Z.net.samt < 0 && 'neg')}>
              {signedMoney(Z.net.iamt + Z.net.camt + Z.net.samt)}
            </dd>
          </dl>
          <Button icon={<DownloadIcon size={18} />} onClick={eu} disabled={!eo}>
            Download GSTR-1 JSON
          </Button>
          <small className="fine-inline">
            {eo ? ec : el ? 'Add reports for this period to continue' : 'Enter a valid GSTIN to continue'}
          </small>
          <ol className="steps">
            <li>On gst.gov.in, open Returns Dashboard and pick this period.</li>
            <li>In GSTR-1, choose Prepare Offline, then Upload, and select this file.</li>
            <li>Once it is processed, check the summary against this page, then file.</li>
          </ol>
          {eo && (
            <>
              <button type="button" className="text-link json-toggle" onClick={() => setFlag3((e) => !e)}>
                {flag3 ? 'Hide the JSON' : 'Show the JSON'}
              </button>
              {flag3 && <pre className="json-pre">{JSON.stringify(Z.json, null, 2)}</pre>}
            </>
          )}
        </aside>
      </div>
      <div
        className="gstr-check"
        ref={(x) => {
          if (x && window.pbGstr1CheckMount) {
            window.pbGstr1CheckMount(
              x,
              eo && Z ? Z.json : null,
              eo && Z
                ? {
                    carryOut: Z.carryOut,
                    carryIn: Z.carryIn,
                    carryFrom: carryIndex && pbCU ? carryIndex.from : '',
                    sales: Z.sales,
                    returns: Z.returns,
                    sourceTotals: Z.sourceTotals,
                    period: _,
                  }
                : null,
            );
          }
        }}
      />
    </div>
  );
}
