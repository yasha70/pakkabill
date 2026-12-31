import { useEffect, useRef, useState } from 'react';

export function GstLookup({ gstin, ok, onFill }) {
  let [state, setState] = useState(null);
  let [busy, sb] = useState(false);
  let init = useRef(gstin);
  let touched = useRef(false);
  let last = useRef('');
  let cur = useRef(gstin);
  let latest = useRef(onFill);
  latest.current = onFill;
  cur.current = gstin;
  let go = async (x) => {
    if (!window.pbGstFetch) {
      return;
    }
    last.current = x;
    sb(true);
    try {
      let d = await window.pbGstFetch(x);
      if (cur.current !== x) {
        return;
      }
      latest.current(d);
      setState({
        d,
      });
    } catch (e) {
      if (cur.current === x) {
        setState({
          e: (e && e.message) || 'Could not fetch the details. Try again.',
        });
      }
    } finally {
      sb(false);
    }
  };
  useEffect(() => {
    setState(null);
    if (gstin !== init.current) {
      touched.current = true;
    }
    if (ok && touched.current && last.current !== gstin) {
      go(gstin);
    }
  }, [gstin, ok]);
  let d = state && state.d;
  let act = !!d && !!/^active/i.test(d.status || '');
  let bad = !!d && !!d.status && !act;
  let on = d && d.source === 'online';
  let more = on
    ? [
        d.business && d.business.length ? 'Business: ' + d.business.join(', ') : '',
        d.centreOffice ? 'Jurisdiction: ' + d.centreOffice : '',
        d.eInvoice ? 'E-invoicing: ' + d.eInvoice : '',
        d.places && d.places.length
          ? d.places.length + ' other place' + (d.places.length === 1 ? '' : 's') + ' of business'
          : '',
        d.updated ? 'Updated ' + d.updated : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : '';
  return (
    <span className="gstf">
      <button
        type="button"
        className="gstf__btn"
        disabled={!ok || busy}
        title={ok ? 'Fill the name and address from the GST number' : 'Type the full 15-character GST number first'}
        onClick={(e) => {
          e.preventDefault();
          touched.current = true;
          go(gstin);
        }}
      >
        {busy ? 'Fetching…' : d ? 'Fetch again' : 'Fetch details'}
      </button>
      {state && (
        <span className={'gstf__msg' + (state.e || bad ? ' is-bad' : act ? ' is-ok' : '')} role="status">
          {state.e
            ? state.e
            : on
              ? [
                  act ? '✓ ' : '',
                  d.status || 'Registered',
                  d.type ? ' · ' + d.type : '',
                  d.constitution ? ' · ' + d.constitution : '',
                  d.regDate ? ' · since ' + d.regDate : '',
                  d.cancelDate ? ' · cancelled on ' + d.cancelDate : '',
                  d.legalName && d.tradeName && d.legalName.toLowerCase() !== d.tradeName.toLowerCase()
                    ? ' · Legal name: ' + d.legalName
                    : '',
                  d.fromDevice ? ' (saved on this device)' : '',
                  bad ? '. Check with the buyer before billing.' : '',
                  d.composition
                    ? '. Composition taxpayer: they pay tax at a flat rate and cannot claim input tax credit.'
                    : '',
                ].join('')
              : d.note + (d.entity ? ' Business type: ' + d.entity + '.' : '')}
          {more ? <span className="gstf__more">{more}</span> : null}
        </span>
      )}
    </span>
  );
}
