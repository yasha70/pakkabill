import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftIcon, CheckIcon, PlusIcon, TrashIcon } from 'lucide-react';
import { BillPreview } from '../bills/BillSheet';
import { BILL_NUMBER_PATTERN } from '../bills/billNumber';
import { PRO_DESIGNS, billColumns, hasExtraColumns } from '../bills/designs';
import { renderItemExtras } from '../bills/itemParts';
import {
  ITEM_PRESETS,
  calculateBill,
  newBill,
  newId,
  newItem,
  nextBillNumber,
  sellerFrom,
  withTotals,
} from '../bills/model';
import { pdfCache } from '../bills/pdf';
import { ColumnChips, DesignPicker } from '../bills/pickers';
import { amountInWords, classNames, clone, financialYear, formatMoney, toNumber } from '../lib/format';
import { navigate, setHash, setLeaveGuard } from '../lib/navigation';
import { checkGstin, cleanGstin, isUnionTerritory, stateName } from '../lib/states';
import { GST_RATES, UNITS } from '../lib/units';
import { useStore } from '../store/StoreProvider';
import { GstLookup } from '../ui/GstLookup';
import { confirmDialog } from '../ui/confirm';
import {
  Button,
  Field,
  IconButton,
  Input,
  Money,
  Segmented,
  Select,
  StateOptions,
  Suggest,
  Switch,
  Textarea,
} from '../ui/controls';
import { showToast } from '../ui/toast';

export function BillFormScreen({ id, params }) {
  let store = useStore();
  let { data } = store;
  let business = data.business;
  let a = id ? data.invoices.find((A) => A.id === id) : undefined;
  let [state, setState] = useState(() =>
    (function (e, A, t) {
      if (A) {
        let t = e.invoices.find((e) => e.id === A);
        if (t) {
          return clone(t);
        }
      }
      let r = t || new URLSearchParams();
      let n = r.get('dup');
      let a = r.get('from');
      let s = e.invoices.find((e) => e.id === (n || a));
      if (s) {
        let A = clone(s);
        return {
          ...newBill(e, {
            docType: a ? 'invoice' : A.docType,
          }),
          buyer: A.buyer,
          partyId: A.partyId,
          shipTo: A.shipTo,
          pos: A.pos,
          inclusive: A.inclusive,
          roundOff: A.roundOff,
          items: A.items.map((e) => ({
            ...e,
            id: newId(),
          })),
          notes: a ? e.business.terms : A.notes,
          transport: A.transport,
          template: A.template,
          accent: A.accent,
          showQr: A.showQr,
          convertedFrom: a || undefined,
        };
      }
      let i = newBill(e, {
        docType: r.get('type') === 'estimate' ? 'estimate' : 'invoice',
      });
      let l = e.parties.find((e) => e.id === r.get('party'));
      if (l) {
        i.partyId = l.id;
        i.buyer = {
          name: l.name,
          gstin: l.gstin,
          stateCode: l.stateCode,
          address: l.address,
          phone: l.phone,
          email: l.email,
        };
        i.pos = l.stateCode;
      }
      return i;
    })(data, id, params),
  );
  let [state2, setState2] = useState(!!a);
  let [state3, setState3] = useState(!!a);
  let [checked, setChecked] = useState(true);
  let [checked2, setChecked2] = useState(true);
  let [checked3, setChecked3] = useState(() => Object.values(state.transport).some(Boolean));
  let [state4, setState4] = useState({});
  let [flag, setFlag] = useState(false);
  let latest = useRef(false);
  latest.current = flag;
  let C = state.docType === 'estimate';
  let x = state.pos || state.buyer.stateCode || business.stateCode;
  let E = useMemo(
    () =>
      withTotals({
        ...state,
        pos: x,
        seller: sellerFrom(business),
      }),
    [state, business, x],
  );
  let { calc, inter } = useMemo(() => calculateBill(E), [E]);
  let U = checkGstin(state.buyer.gstin);
  let T = useMemo(
    () =>
      data.products.length
        ? data.products
        : ITEM_PRESETS.map((e, A) => ({
            ...e,
            id: 'preset-' + A,
          })),
    [data.products],
  );
  useEffect(() => {
    if (!state2) {
      setState((e) => {
        let A = nextBillNumber(data.invoices, e.docType, e.date, business, e.id);
        if (A === e.number) {
          return e;
        } else {
          return {
            ...e,
            number: A,
          };
        }
      });
    }
  }, [state.docType, state.date, state2, data.invoices, business]);
  useEffect(() => {
    setLeaveGuard(
      async () =>
        !latest.current ||
        confirmDialog({
          title: 'Leave this bill without saving?',
          body: 'Your changes to this bill will be lost.',
          confirm: 'Leave without saving',
          cancel: 'Keep editing',
          danger: true,
        }),
    );
    let e = (e) => {
      if (latest.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', e);
    return () => {
      setLeaveGuard(null);
      window.removeEventListener('beforeunload', e);
    };
  }, []);
  if (id && !a) {
    return (
      <div className="page">
        <h1 className="page-title">Bill not found</h1>
        <p className="page-sub">
          {'It may have been deleted. '}
          <a href="#/" className="text-link">
            Go back to bills
          </a>
        </p>
      </div>
    );
  }
  let S = (e) => {
    setState(e);
    setFlag(true);
  };
  let k = (e) =>
    S((A) => ({
      ...A,
      ...e,
    }));
  let I = (e) =>
    S((A) => {
      let t = {
        ...A.buyer,
        ...e,
      };
      if (e.gstin !== undefined) {
        t.gstin = cleanGstin(e.gstin).slice(0, 15);
        let A = checkGstin(t.gstin);
        if (A.stateCode && (A.state === 'valid' || A.state === 'checksum')) {
          t.stateCode = A.stateCode;
        }
      }
      let n = A.partyId;
      if (e.name !== undefined && n) {
        let A = data.parties.find((e) => e.id === n);
        if (A && A.name.trim().toLowerCase() !== e.name.trim().toLowerCase()) {
          n = '';
        }
      }
      return {
        ...A,
        buyer: t,
        partyId: n,
        pos: state3 ? A.pos : t.stateCode,
      };
    });
  let N = (e, A) =>
    S((t) => ({
      ...t,
      items: t.items.map((t) =>
        t.id === e
          ? {
              ...t,
              ...A,
            }
          : t,
      ),
    }));
  let H = (e) => ({
    name: e.name,
    hsn: e.hsn,
    unit: e.unit,
    rate: e.rate ? String(e.rate) : '',
    taxMode: e.taxMode,
    gstRate: e.gstRate,
    mrp: e.mrp ? String(e.mrp) : '',
    sku: e.sku || '',
  });
  async function L() {
    if (
      !data.invoices.some((x) => x.id === state.id) &&
      window.pbCanAddBill &&
      !window.pbCanAddBill(data.invoices, state)
    ) {
      return;
    }
    let e;
    let A;
    let a;
    e = {};
    if (!state.buyer.name.trim()) {
      e.buyerName = "Add the buyer's name";
    }
    if (U.state === 'typing') {
      e.gstin = 'GSTIN is incomplete (15 characters)';
    }
    if (U.state === 'invalid') {
      e.gstin = U.message;
    }
    A = financialYear(state.date || '2000-01-01').short;
    if (BILL_NUMBER_PATTERN.test(state.number)) {
      if (
        data.invoices.some(
          (e) =>
            e.id !== state.id &&
            e.docType === state.docType &&
            financialYear(e.date).short === A &&
            e.number.trim().toUpperCase() === state.number.trim().toUpperCase(),
        )
      ) {
        e.number = 'Already used in this financial year';
      }
    } else {
      e.number = 'Use up to 16 letters, numbers, / or -';
    }
    if (!state.date) {
      e.date = 'Pick a date';
    }
    if (!(a = state.items.filter((e) => e.name.trim() || toNumber(e.rate) > 0)).length) {
      e.items = 'Add at least one item with a name and rate';
    }
    a.forEach((A) => {
      if (!A.name.trim()) {
        e[`n-${A.id}`] = 'Name this item';
      }
      if (toNumber(A.qty) <= 0) {
        e[`q-${A.id}`] = 'Qty';
      }
      let h = String(A.hsn || '').trim();
      if (
        h
          ? ![4, 6, 8].includes(h.length)
          : state.docType !== 'estimate' && !state.composition && !!state.buyer.gstin.trim()
      ) {
        e[`h-${A.id}`] = 'HSN';
      }
    });
    if (a.some((A) => e[`h-${A.id}`]) && !e.items) {
      e.items = a.some((A) => String(A.hsn || '').trim())
        ? 'HSN codes have 4, 6 or 8 digits. A bill to a GST-registered buyer needs at least 4 for every item (6 if your turnover is above ₹5 crore).'
        : 'A bill to a GST-registered buyer needs the HSN code of every item (at least 4 digits, 6 if your turnover is above ₹5 crore).';
    }
    if (!state.buyer.gstin && !!(calc.total >= 50000) && (!state.buyer.address.trim() || !state.buyer.stateCode)) {
      e.buyerAddress = 'For unregistered buyers, address and state are required on bills of ₹50,000 or more';
    }
    if (!x) {
      e.pos = 'Pick the place of supply';
    }
    let i = e;
    setState4(i);
    let l = Object.keys(i).length;
    if (l) {
      showToast(`Fix ${l === 1 ? 'the highlighted field' : `${l} highlighted fields`} to save`, {
        tone: 'error',
      });
      requestAnimationFrame(() =>
        document.querySelector('.has-error input, .has-error select, .has-error textarea')?.focus(),
      );
      return;
    }
    if (
      state.docType === 'invoice' &&
      !state.composition &&
      !String(business.gstin || '').trim() &&
      !(await confirmDialog({
        title: 'Your shop has no GSTIN',
        body: 'Only a GST-registered business can charge GST on a tax invoice. Add your GSTIN in Shop, or make this an Estimate. Save it as a tax invoice anyway?',
        confirm: 'Save anyway',
        cancel: 'Go back',
      }))
    ) {
      return;
    }
    if (
      state.docType === 'invoice' &&
      state.reverseCharge &&
      !(await confirmDialog({
        title: 'Reverse charge is set to Yes',
        body: 'Reverse charge applies only to a few notified goods and services. It does not apply to clothing and most goods. With Yes, the buyer pays the GST to the government instead of you, and the bill and GSTR-1 say so. Keep it on Yes?',
        confirm: 'Keep Yes',
        cancel: 'Go back',
      }))
    ) {
      return;
    }
    if (
      U.state === 'checksum' &&
      !(await confirmDialog({
        title: "The GSTIN's last character doesn't match",
        body: `${state.buyer.gstin} fails the GSTIN check-digit test, which usually means a typo. Save it anyway?`,
        confirm: 'Save anyway',
        cancel: 'Fix the GSTIN',
      }))
    ) {
      return;
    }
    let o = Date.now();
    let c = state.partyId;
    if (checked && state.buyer.name.trim()) {
      let e = data.parties.find((e) => e.name.trim().toLowerCase() === state.buyer.name.trim().toLowerCase());
      let A = (c && data.parties.find((e) => e.id === c)) || e;
      let n = {
        id: A ? A.id : newId(),
        createdAt: A ? A.createdAt : o,
        updatedAt: o,
        ...state.buyer,
        name: state.buyer.name.trim(),
      };
      store.upsertParty(n);
      c = n.id;
    }
    let u = state.items
      .filter((e) => e.name.trim() || toNumber(e.rate) > 0)
      .map((e) => ({
        ...e,
        name: e.name.trim(),
      }));
    if (checked2) {
      let e = new Set(data.products.map((e) => e.name.trim().toLowerCase()));
      let A = [];
      u.forEach((t) => {
        let r = t.name.toLowerCase();
        if (!e.has(r)) {
          e.add(r);
          A.push({
            id: newId(),
            name: t.name,
            hsn: t.hsn,
            unit: t.unit,
            rate: toNumber(t.rate),
            taxMode: t.taxMode,
            gstRate: t.gstRate,
            mrp: t.mrp || '',
            sku: t.sku || '',
            createdAt: o,
            updatedAt: o,
          });
        }
      });
      if (A.length) {
        store.upsertProducts(A);
      }
    }
    let d = withTotals({
      ...state,
      items: u,
      partyId: c,
      pos: x,
      number: state.number.trim(),
      seller: sellerFrom(business),
      updatedAt: o,
    });
    store.upsertInvoice(d);
    pdfCache.clear();
    setFlag(false);
    latest.current = false;
    setLeaveGuard(null);
    setHash(`/bill/${d.id}?fresh=1`);
  }
  let D =
    U.state === 'valid' ? (
      <span className="ok-line">
        <CheckIcon size={14} aria-hidden /> {U.message}
      </span>
    ) : U.state === 'empty' ? (
      'Leave empty for an unregistered buyer'
    ) : (
      U.message
    );
  let O = isUnionTerritory(x) ? 'UTGST' : 'SGST';
  let M = T.slice(0, 4);
  return (
    <div className="page page--editor">
      <div className="editor-head">
        <a
          href="#/"
          className="back"
          onClick={(e) => {
            e.preventDefault();
            navigate(a ? `/bill/${a.id}` : '/');
          }}
        >
          <ArrowLeftIcon size={18} /> {a ? 'Back to bill' : 'Bills'}
        </a>
        <h1 className="page-title">{a ? `Edit ${state.number}` : C ? 'New estimate' : 'New bill'}</h1>
      </div>
      <div className="editor">
        <div className="editor__form">
          <div className="form-sheet">
            <div className="form-top">
              <Segmented
                label="Document type"
                value={state.docType}
                onChange={(e) =>
                  k({
                    docType: e,
                  })
                }
                options={[
                  {
                    value: 'invoice',
                    label: state.composition ? 'Bill of supply' : 'Tax invoice',
                  },
                  {
                    value: 'estimate',
                    label: 'Estimate',
                  },
                ]}
              />
              <div className="form-top__no">
                <Field label="No." error={state4.number} className="serial-field">
                  <Input
                    className="serial-input"
                    value={state.number}
                    maxLength={16}
                    onChange={(e) => {
                      setState2(true);
                      k({
                        number: e.target.value.toUpperCase().replace(/\s/g, ''),
                      });
                    }}
                  />
                </Field>
                <Field label="Date" error={state4.date}>
                  <Input
                    type="date"
                    value={state.date}
                    onChange={(e) =>
                      k({
                        date: e.target.value,
                      })
                    }
                  />
                </Field>
              </div>
            </div>
            {(!business.name || !business.gstin) && (
              <p className="note-strip">
                Your shop's name and GSTIN are missing, so the bill shows placeholders.{' '}
                <a
                  href="#/shop"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/shop');
                  }}
                >
                  Add shop details
                </a>
              </p>
            )}
            <section className="form-sec" aria-labelledby="sec-buyer">
              <h2 id="sec-buyer" className="form-sec__title">
                Bill to
              </h2>
              <div className="grid-2">
                <Field label="Buyer name" error={state4.buyerName}>
                  <Suggest
                    value={state.buyer.name}
                    onChange={(e) =>
                      I({
                        name: e,
                      })
                    }
                    items={data.parties}
                    match={(e, A) =>
                      e.name.toLowerCase().includes(A) || e.gstin.toLowerCase().includes(A) || e.phone.includes(A)
                    }
                    render={(e) => (
                      <>
                        <b>{e.name}</b>
                        <span>
                          {e.gstin || 'Unregistered'}
                          {e.stateCode ? `, ${stateName(e.stateCode)}` : ''}
                        </span>
                      </>
                    )}
                    onPick={(e) =>
                      S((A) => ({
                        ...A,
                        partyId: e.id,
                        buyer: {
                          name: e.name,
                          gstin: e.gstin,
                          stateCode: e.stateCode,
                          address: e.address,
                          phone: e.phone,
                          email: e.email,
                        },
                        pos: state3 ? A.pos : e.stateCode,
                      }))
                    }
                    inputProps={{
                      placeholder: 'Type to find a saved party',
                      autoCapitalize: 'words',
                    }}
                  />
                </Field>
                <Field
                  label="GSTIN"
                  hint={D}
                  tone={U.state === 'valid' ? 'ok' : U.state === 'checksum' ? 'warn' : undefined}
                  error={state4.gstin}
                >
                  <>
                    <Input
                      value={state.buyer.gstin}
                      onChange={(e) =>
                        I({
                          gstin: e.target.value,
                        })
                      }
                      placeholder="15 characters"
                      autoCapitalize="characters"
                      spellCheck={false}
                      className="mono-ish"
                    />
                    <GstLookup
                      gstin={state.buyer.gstin}
                      ok={U.state === 'valid'}
                      onFill={(d) =>
                        I({
                          ...(state.buyer.name.trim() || !d.name
                            ? {}
                            : {
                                name: d.name,
                              }),
                          ...(d.address
                            ? {
                                address: d.address,
                              }
                            : {}),
                          ...(d.stateCode
                            ? {
                                stateCode: d.stateCode,
                              }
                            : {}),
                        })
                      }
                    />
                  </>
                </Field>
                <Field label="State">
                  <Select
                    value={state.buyer.stateCode}
                    onChange={(e) =>
                      I({
                        stateCode: e.target.value,
                      })
                    }
                    disabled={U.state === 'valid'}
                  >
                    <StateOptions placeholder="Select state" />
                  </Select>
                </Field>
                <Field label="Phone">
                  <Input
                    inputMode="tel"
                    value={state.buyer.phone}
                    onChange={(e) =>
                      I({
                        phone: e.target.value,
                      })
                    }
                    placeholder="For WhatsApp sharing"
                  />
                </Field>
                <Field label="Address" className="span-2" error={state4.buyerAddress}>
                  <Textarea
                    value={state.buyer.address}
                    onChange={(e) =>
                      I({
                        address: e.target.value,
                      })
                    }
                    rows={2}
                  />
                </Field>
              </div>
              <div className="row-tools">
                <label className="check">
                  <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
                  <span>Save buyer to parties</span>
                </label>
                <Switch
                  checked={state.shipTo.enabled}
                  onChange={(e) =>
                    k({
                      shipTo: {
                        ...state.shipTo,
                        enabled: e,
                      },
                    })
                  }
                  label="Ship to a different address"
                />
              </div>
              {state.shipTo.enabled && (
                <div className="grid-2 sub-block">
                  <Field label="Consignee name">
                    <Input
                      value={state.shipTo.name}
                      onChange={(e) =>
                        k({
                          shipTo: {
                            ...state.shipTo,
                            name: e.target.value,
                          },
                        })
                      }
                      placeholder={state.buyer.name || 'Name'}
                    />
                  </Field>
                  <Field label="State">
                    <Select
                      value={state.shipTo.stateCode}
                      onChange={(e) =>
                        k({
                          shipTo: {
                            ...state.shipTo,
                            stateCode: e.target.value,
                          },
                        })
                      }
                    >
                      <StateOptions placeholder="Select state" />
                    </Select>
                  </Field>
                  <Field label="Delivery address" className="span-2">
                    <Textarea
                      value={state.shipTo.address}
                      onChange={(e) =>
                        k({
                          shipTo: {
                            ...state.shipTo,
                            address: e.target.value,
                          },
                        })
                      }
                      rows={2}
                    />
                  </Field>
                </div>
              )}
              <div className="pos-row">
                <Field
                  label="Place of supply"
                  error={state4.pos}
                  hint="Usually the buyer's state, even when goods are shipped elsewhere on their instruction."
                >
                  <Select
                    value={state.pos || x}
                    onChange={(e) => {
                      setState3(true);
                      k({
                        pos: e.target.value,
                      });
                    }}
                  >
                    <StateOptions placeholder="Select state" />
                  </Select>
                </Field>
                <div className={classNames('tax-kind', inter ? 'is-inter' : 'is-intra')} aria-live="polite">
                  {state.composition
                    ? 'Bill of supply, no GST charged'
                    : business.stateCode
                      ? inter
                        ? 'Inter-state sale: IGST'
                        : `Same state: CGST + ${O}`
                      : 'Add your shop state to decide the tax type'}
                </div>
              </div>
            </section>
            <section className="form-sec" aria-labelledby="sec-items">
              <div className="form-sec__head">
                <h2 id="sec-items" className="form-sec__title">
                  Items
                </h2>
                <Segmented
                  size="sm"
                  label="Rates"
                  value={state.inclusive ? 'incl' : 'excl'}
                  onChange={(e) =>
                    k({
                      inclusive: e === 'incl',
                    })
                  }
                  options={[
                    {
                      value: 'excl',
                      label: 'Rates exclude GST',
                    },
                    {
                      value: 'incl',
                      label: 'Rates include GST',
                    },
                  ]}
                />
              </div>
              <div className="colbar">
                <span className="colbar__label">Columns on this bill</span>
                <ColumnChips
                  value={state.cols}
                  b2b={!!(state.buyer.gstin || '').trim()}
                  comp={state.composition}
                  onChange={(e) =>
                    k({
                      cols: e,
                    })
                  }
                />
              </div>
              <div className="items">
                <div className="items__head" aria-hidden>
                  <span />
                  <span>Item</span>
                  <span>HSN</span>
                  <span className="r">Qty</span>
                  <span>Unit</span>
                  <span className="r">Rate</span>
                  <span className="r">Disc %</span>
                  <span>GST</span>
                  <span className="r">Amount</span>
                  <span />
                </div>
                {state.items.map((e, A) => {
                  let t = calc.lines[A];
                  return (
                    <div key={e.id} className={classNames('item-row', hasExtraColumns(state) && 'has-more')}>
                      <span className="item-row__n" aria-hidden>
                        {A + 1}
                      </span>
                      <label className={classNames('cell c-name', state4[`n-${e.id}`] && 'has-error')}>
                        <span className="m-label">
                          {'Item '}
                          {A + 1}
                        </span>
                        <Suggest
                          value={e.name}
                          onChange={(A) =>
                            N(e.id, {
                              name: A,
                            })
                          }
                          items={T}
                          match={(e, A) => e.name.toLowerCase().includes(A) || e.hsn.startsWith(A)}
                          render={(e) => (
                            <>
                              <b>{e.name}</b>
                              <span>
                                {'HSN '}
                                {e.hsn || '—'}
                                {e.rate ? `, \u{20B9}${formatMoney(e.rate)}` : ''}
                                {e.taxMode === 'apparel' ? ', garment slab' : `, ${e.gstRate}%`}
                              </span>
                            </>
                          )}
                          onPick={(A) => N(e.id, H(A))}
                          inputProps={{
                            placeholder: 'Item name',
                            'aria-label': `Item ${A + 1} name`,
                          }}
                        />
                      </label>
                      <label className={classNames('cell c-hsn', state4[`h-${e.id}`] && 'has-error')}>
                        <span className="m-label">HSN</span>
                        <Input
                          value={e.hsn}
                          inputMode="numeric"
                          maxLength={8}
                          placeholder="HSN"
                          aria-label="HSN code"
                          onChange={(A) =>
                            N(e.id, {
                              hsn: A.target.value.replace(/[^0-9]/g, ''),
                            })
                          }
                        />
                      </label>
                      <label className={classNames('cell c-qty', state4[`q-${e.id}`] && 'has-error')}>
                        <span className="m-label">Qty</span>
                        <Input
                          className="r"
                          value={e.qty}
                          inputMode="decimal"
                          aria-label="Quantity"
                          onChange={(A) =>
                            N(e.id, {
                              qty: A.target.value.replace(/[^0-9.]/g, ''),
                            })
                          }
                        />
                      </label>
                      <label className="cell c-unit">
                        <span className="m-label">Unit</span>
                        <Select
                          value={e.unit}
                          aria-label="Unit"
                          onChange={(A) =>
                            N(e.id, {
                              unit: A.target.value,
                            })
                          }
                        >
                          {UNITS.map((e) => (
                            <option key={e.code} value={e.code}>
                              {e.code}
                            </option>
                          ))}
                        </Select>
                      </label>
                      <label className="cell c-rate">
                        <span className="m-label">
                          {'Rate '}
                          {state.inclusive ? 'incl. GST' : ''}
                        </span>
                        <Input
                          className="r"
                          value={e.rate}
                          inputMode="decimal"
                          placeholder="0.00"
                          aria-label="Rate per unit"
                          onChange={(A) =>
                            N(e.id, {
                              rate: A.target.value.replace(/[^0-9.]/g, ''),
                            })
                          }
                        />
                      </label>
                      <label className="cell c-disc">
                        <span className="m-label">Disc %</span>
                        <Input
                          className="r"
                          value={e.discount}
                          inputMode="decimal"
                          placeholder="0"
                          aria-label="Discount percent"
                          onChange={(A) =>
                            N(e.id, {
                              discount: A.target.value.replace(/[^0-9.]/g, ''),
                            })
                          }
                        />
                      </label>
                      <label className="cell c-gst">
                        <span className="m-label">GST</span>
                        <Select
                          value={e.taxMode === 'apparel' ? 'apparel' : String(e.gstRate)}
                          aria-label="GST rate"
                          disabled={state.composition}
                          onChange={(A) =>
                            N(
                              e.id,
                              A.target.value === 'apparel'
                                ? {
                                    taxMode: 'apparel',
                                  }
                                : {
                                    taxMode: 'fixed',
                                    gstRate: Number(A.target.value),
                                  },
                            )
                          }
                        >
                          <option value="apparel">Garment</option>
                          {GST_RATES.map((e) => (
                            <option key={e} value={String(e)}>
                              {e}%
                            </option>
                          ))}
                        </Select>
                        {e.taxMode === 'apparel' && !state.composition && (
                          <span className="c-gst__auto" title="Garments: 5% up to ₹2,500 a piece, 18% above">
                            {t ? t.rate : 5}% auto
                          </span>
                        )}
                      </label>
                      <div className="cell c-amt">
                        <span className="m-label">Amount</span>
                        <span className="amt">{formatMoney(t ? t.value : 0)}</span>
                      </div>
                      <div className="c-del">
                        <IconButton
                          label={`Remove item ${A + 1}`}
                          onClick={() => {
                            let A;
                            A = e.id;
                            return S((e) => ({
                              ...e,
                              items: e.items.length > 1 ? e.items.filter((e) => e.id !== A) : [newItem()],
                            }));
                          }}
                        >
                          <TrashIcon size={17} />
                        </IconButton>
                      </div>
                      {renderItemExtras(e, N, t, billColumns(state))}
                    </div>
                  );
                })}
              </div>
              {state4.items && <p className="err-line">{state4.items}</p>}
              <div className="row-tools">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<PlusIcon size={16} />}
                  onClick={() =>
                    S((e) => ({
                      ...e,
                      items: [...e.items, newItem()],
                    }))
                  }
                >
                  Add item
                </Button>
                {M.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    className="chip"
                    onClick={() =>
                      S((A) => {
                        let t = A.items[A.items.length - 1];
                        if (!t || t.name.trim() || toNumber(t.rate)) {
                          return {
                            ...A,
                            items: [...A.items, newItem(H(e))],
                          };
                        } else {
                          return {
                            ...A,
                            items: A.items.map((A) =>
                              A.id === t.id
                                ? {
                                    ...A,
                                    ...H(e),
                                  }
                                : A,
                            ),
                          };
                        }
                      })
                    }
                  >
                    <PlusIcon size={13} aria-hidden /> {e.name}
                  </button>
                ))}
              </div>
              <label className="check">
                <input type="checkbox" checked={checked2} onChange={(e) => setChecked2(e.target.checked)} />
                <span>Save new items to the Items list</span>
              </label>
              <div className="totals">
                {!state.composition && (
                  <>
                    <div className="totals__row">
                      <span>Taxable value</span>
                      <span>₹{formatMoney(calc.taxable)}</span>
                    </div>
                    {inter ? (
                      <div className="totals__row">
                        <span>IGST</span>
                        <span>₹{formatMoney(calc.igst)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="totals__row">
                          <span>CGST</span>
                          <span>₹{formatMoney(calc.cgst)}</span>
                        </div>
                        <div className="totals__row">
                          <span>{O}</span>
                          <span>₹{formatMoney(calc.sgst)}</span>
                        </div>
                      </>
                    )}
                  </>
                )}
                <div className="totals__row">
                  <label className="check check--inline">
                    <input
                      type="checkbox"
                      checked={state.roundOff}
                      onChange={(e) =>
                        k({
                          roundOff: e.target.checked,
                        })
                      }
                    />
                    <span>Round off</span>
                  </label>
                  <span>
                    {calc.roundOff > 0 ? '+' : calc.roundOff < 0 ? '−' : ''}₹{formatMoney(Math.abs(calc.roundOff))}
                  </span>
                </div>
                <div className="totals__grand">
                  <span>Total</span>
                  <Money value={calc.total} />
                </div>
                <div className="totals__words">{amountInWords(calc.total)}</div>
              </div>
            </section>
            <section className="form-sec" aria-labelledby="sec-details">
              <h2 id="sec-details" className="form-sec__title">
                Details
              </h2>
              <div className="grid-3">
                <Field label={C ? 'Valid till' : 'Due date'}>
                  <Input
                    type="date"
                    value={state.dueDate}
                    onChange={(e) =>
                      k({
                        dueDate: e.target.value,
                      })
                    }
                  />
                </Field>
                {!C && (
                  <Field label="Payment">
                    <Segmented
                      label="Payment"
                      size="sm"
                      value={state.status === 'paid' ? 'paid' : 'unpaid'}
                      onChange={(e) =>
                        k({
                          status: e,
                          paidOn: e === 'paid' ? state.paidOn || state.date : '',
                        })
                      }
                      options={[
                        {
                          value: 'unpaid',
                          label: 'Unpaid',
                        },
                        {
                          value: 'paid',
                          label: 'Paid',
                        },
                      ]}
                    />
                  </Field>
                )}
                {!C && (
                  <Field label="Reverse charge" hint="Only for notified goods and services">
                    <Segmented
                      label="Reverse charge"
                      size="sm"
                      value={state.reverseCharge ? 'yes' : 'no'}
                      onChange={(e) =>
                        k({
                          reverseCharge: e === 'yes',
                        })
                      }
                      options={[
                        {
                          value: 'no',
                          label: 'No',
                        },
                        {
                          value: 'yes',
                          label: 'Yes',
                        },
                      ]}
                    />
                  </Field>
                )}
              </div>
              <Switch
                checked={checked3}
                onChange={setChecked3}
                label="Add dispatch details"
                hint={
                  calc.total > 50000
                    ? 'Goods moving on a bill above ₹50,000 usually need an e-way bill number.'
                    : 'Transporter, vehicle, LR and e-way bill numbers'
                }
              />
              {checked3 && (
                <div className="grid-3 sub-block">
                  <Field label="Mode">
                    <Select
                      value={state.transport.mode}
                      onChange={(e) =>
                        k({
                          transport: {
                            ...state.transport,
                            mode: e.target.value,
                          },
                        })
                      }
                    >
                      <option value="">Select</option>
                      {['Road', 'Courier', 'Rail', 'Air', 'Hand delivery'].map((e) => (
                        <option key={e}>{e}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Transporter or courier">
                    <Input
                      value={state.transport.transporter}
                      onChange={(e) =>
                        k({
                          transport: {
                            ...state.transport,
                            transporter: e.target.value,
                          },
                        })
                      }
                    />
                  </Field>
                  <Field label="Vehicle no.">
                    <Input
                      value={state.transport.vehicle}
                      onChange={(e) =>
                        k({
                          transport: {
                            ...state.transport,
                            vehicle: e.target.value.toUpperCase(),
                          },
                        })
                      }
                    />
                  </Field>
                  <Field label="LR or docket no.">
                    <Input
                      value={state.transport.lr}
                      onChange={(e) =>
                        k({
                          transport: {
                            ...state.transport,
                            lr: e.target.value,
                          },
                        })
                      }
                    />
                  </Field>
                  <Field label="E-way bill no.">
                    <Input
                      inputMode="numeric"
                      value={state.transport.eway}
                      onChange={(e) =>
                        k({
                          transport: {
                            ...state.transport,
                            eway: e.target.value.replace(/[^0-9]/g, '').slice(0, 12),
                          },
                        })
                      }
                    />
                  </Field>
                </div>
              )}
              <Field label="Terms and notes" className="notes-field">
                <Textarea
                  value={state.notes}
                  onChange={(e) =>
                    k({
                      notes: e.target.value,
                    })
                  }
                  rows={3}
                />
              </Field>
              <div className="grid-2 look-row">
                <div className="pb-field span-2">
                  <span className="pb-field__label">Bill design</span>
                  <DesignPicker
                    value={state.template}
                    onChange={(e) => {
                      if (!PRO_DESIGNS.includes(e) || !window.pbGate || window.pbGate('design')) {
                        k({
                          template: e,
                        });
                      }
                    }}
                  />
                </div>
                <Switch
                  checked={state.showQr && !!business.upi}
                  onChange={(e) =>
                    k({
                      showQr: e,
                    })
                  }
                  label="UPI QR code on the bill"
                  hint={business.upi ? `Pays ${business.upi} the exact total` : 'Add a UPI ID in Shop to turn this on'}
                />
              </div>
            </section>
          </div>
        </div>
        <aside className="editor__side" aria-label="Live preview">
          <div className="side-sticky">
            <BillPreview inv={E} biz={business} copy={C ? null : 'original'} maxScale={0.6} />
            <div className="side-total">
              <span>Total</span>
              <Money value={calc.total} />
            </div>
            <Button className="w-full" onClick={L}>
              {C ? 'Save estimate' : 'Save bill'}
            </Button>
          </div>
        </aside>
      </div>
      <div className="savebar">
        <div className="savebar__total">
          <span>Total</span>
          <Money value={calc.total} />
        </div>
        <Button onClick={L}>{C ? 'Save estimate' : 'Save bill'}</Button>
      </div>
    </div>
  );
}
