import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftIcon,
  BanIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FilesIcon,
  MessageCircleIcon,
  PencilIcon,
  PrinterIcon,
  ReceiptTextIcon,
  RotateCcwIcon,
  Share2Icon,
  TrashIcon,
} from 'lucide-react';
import { BillPreview } from '../bills/BillSheet';
import { ACCENTS, PRO_DESIGNS } from '../bills/designs';
import { billTitle } from '../bills/model';
import { StatusPill } from '../bills/parts';
import { billPdf, pdfCache, pdfKey } from '../bills/pdf';
import { ColumnChips, DesignPicker } from '../bills/pickers';
import { printBill } from '../bills/print';
import { safeFileName, saveFile, shareFile } from '../lib/files';
import { formatDate, formatMoney, today } from '../lib/format';
import { navigate } from '../lib/navigation';
import { UPI_PATTERN } from '../lib/units';
import { useStore } from '../store/StoreProvider';
import { confirmDialog } from '../ui/confirm';
import { Button, Money, Segmented } from '../ui/controls';
import { showToast } from '../ui/toast';

export function BillViewScreen({ id, fresh }) {
  let t;
  let r;
  let n;
  let store = useStore();
  let { data } = store;
  let i = data.invoices.find((A) => A.id === id);
  let [state, setState] = useState('original');
  let [state2, setState2] = useState('');
  let f = useMemo(
    () =>
      (function () {
        try {
          let e = new File(
            [
              new Blob(['x'], {
                type: 'application/pdf',
              }),
            ],
            'x.pdf',
            {
              type: 'application/pdf',
            },
          );
          return (
            typeof navigator.share == 'function' &&
            !!navigator.canShare?.({
              files: [e],
            })
          );
        } catch {
          return false;
        }
      })(),
    [],
  );
  let d = i?.docType === 'estimate';
  let h = d ? null : state;
  useEffect(() => {
    if (!i || !f) {
      return;
    }
    let e = setTimeout(() => {
      billPdf(i, h).catch(() => undefined);
    }, 900);
    return () => clearTimeout(e);
  }, [i, h, f]);
  if (!i) {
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
  let p = `${safeFileName(billTitle(i))}-${safeFileName(i.number)}${h && h !== 'original' ? '-' + h : ''}.pdf`;
  let g = (e) =>
    store.upsertInvoice({
      ...i,
      ...e,
    });
  let m = (e) => {
    if (e === 'saved') {
      showToast(`Saved ${p}`);
    } else if (e === 'blocked') {
      showToast("This view can't save files. Try Print instead.", {
        tone: 'error',
      });
    }
  };
  async function B() {
    if (!!window.pbGate && !window.pbGate('pdf')) {
      return;
    }
    setState2('pdf');
    try {
      m(await saveFile(await billPdf(i, h), p));
    } catch (e) {
      showToast(e.message || 'Could not make the PDF', {
        tone: 'error',
      });
    } finally {
      setState2('');
    }
  }
  async function w() {
    if (!!window.pbGate && !window.pbGate('pdf')) {
      return;
    }
    setState2('share');
    try {
      let e = pdfCache.get(pdfKey(i, h)) || (await billPdf(i, h));
      let A = await shareFile(e, p, `${billTitle(i)} ${i.number}`);
      if (A !== 'shared' && A !== 'cancelled') {
        m(A);
      }
    } catch (e) {
      showToast(e.message || 'Could not share the PDF', {
        tone: 'error',
      });
    } finally {
      setState2('');
    }
  }
  let v = (e) =>
    printBill(i, e, () =>
      showToast('Printing is blocked in this view. Use Download PDF instead.', {
        tone: 'error',
      }),
    );
  async function b() {
    if (
      await confirmDialog({
        title: `Cancel bill ${i.number}?`,
        body: 'The number stays in your series, and the bill is left out of totals and GST files. You can restore it later.',
        confirm: 'Cancel bill',
        danger: true,
      })
    ) {
      store.setStatus(i.id, 'cancelled');
      showToast('Bill cancelled');
    }
  }
  async function y() {
    if (
      await confirmDialog({
        title: `Delete ${i.number}?`,
        body: d
          ? 'This estimate will be removed from this device.'
          : 'This leaves a gap in your bill numbers. For GST records, cancelling a bill is usually better.',
        confirm: d ? 'Delete estimate' : 'Delete bill',
        danger: true,
      })
    ) {
      store.deleteInvoice(i.id);
      showToast('Deleted');
      navigate('/');
    }
  }
  return (
    <div className="page page--preview">
      <div className="preview-head">
        <a
          href="#/"
          className="back"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
        >
          <ArrowLeftIcon size={18} />
          {' Bills'}
        </a>
        <h1 className="page-title">{i.number}</h1>
        <p className="page-sub">
          <span>{i.buyer.name || 'No buyer name'}</span>
          <StatusPill inv={i} />
        </p>
      </div>
      <div className="preview">
        <div className="preview__desk">
          <div className="preview__controls">
            {!d && (
              <Segmented
                label="Copy"
                value={state}
                onChange={setState}
                options={[
                  {
                    value: 'original',
                    label: 'Original',
                  },
                  {
                    value: 'duplicate',
                    label: 'Duplicate',
                  },
                  {
                    value: 'triplicate',
                    label: 'Triplicate',
                  },
                ]}
              />
            )}
            <DesignPicker
              row
              value={i.template}
              onChange={(e) => {
                if (!PRO_DESIGNS.includes(e) || !window.pbGate || window.pbGate('design')) {
                  g({
                    template: e,
                  });
                }
              }}
            />
            {i.template !== 'ledger' && (
              <div className="swatches" role="group" aria-label="Accent colour">
                {ACCENTS.map((e) => (
                  <button
                    key={e.value}
                    type="button"
                    className="swatch"
                    style={{
                      background: e.value,
                    }}
                    aria-label={e.name}
                    aria-pressed={i.accent === e.value}
                    onClick={() =>
                      g({
                        accent: e.value,
                      })
                    }
                  />
                ))}
              </div>
            )}
            <div className="colbar colbar--preview">
              <span className="colbar__label">Columns on this bill</span>
              <ColumnChips
                value={i.cols}
                b2b={!!(i.buyer.gstin || '').trim()}
                comp={i.composition}
                onChange={(e) =>
                  g({
                    cols: e,
                  })
                }
              />
            </div>
          </div>
          <BillPreview inv={i} biz={data.business} copy={h} onCopy={setState} fresh={fresh} />
          {!d && (
            <p className="stack-caption">
              Tap a coloured sheet to switch copies. GST rules ask for an original for the buyer, a duplicate for the
              transporter and a triplicate for your own records.
            </p>
          )}
        </div>
        <aside className="preview__side">
          <div className="paper side-card">
            <div className="side-card__total">
              <span>
                {billTitle(i)}
                {' total'}
              </span>
              <Money value={i.totals.total} />
            </div>
            <dl className="kv">
              <dt>Date</dt>
              <dd>{formatDate(i.date)}</dd>
              {i.dueDate && (
                <>
                  <dt>{d ? 'Valid till' : 'Due'}</dt>
                  <dd>{formatDate(i.dueDate)}</dd>
                </>
              )}
              <dt>GST</dt>
              <dd>₹{formatMoney(i.totals.tax)}</dd>
              {i.status === 'paid' && i.paidOn && (
                <>
                  <dt>Paid on</dt>
                  <dd>{formatDate(i.paidOn)}</dd>
                </>
              )}
            </dl>
            {d ? (
              <Button icon={<ReceiptTextIcon size={18} />} onClick={() => navigate(`/new?from=${i.id}`)}>
                Turn into a bill
              </Button>
            ) : i.status === 'unpaid' ? (
              <Button
                icon={<CheckIcon size={18} />}
                onClick={() => {
                  store.setStatus(i.id, 'paid');
                  showToast('Marked as paid');
                }}
              >
                Mark as paid
              </Button>
            ) : (
              <Button
                variant="secondary"
                icon={<RotateCcwIcon size={18} />}
                onClick={() => store.setStatus(i.id, 'unpaid')}
              >
                {i.status === 'cancelled' ? 'Restore bill' : 'Mark as unpaid'}
              </Button>
            )}
          </div>
          <div className="actions">
            {f && (
              <Button variant="secondary" icon={<Share2Icon size={18} />} disabled={!!state2} onClick={w}>
                {state2 === 'share' ? 'Preparing' : 'Share PDF'}
              </Button>
            )}
            <Button variant="secondary" icon={<DownloadIcon size={18} />} disabled={!!state2} onClick={B}>
              {state2 === 'pdf' ? 'Making PDF' : 'Download PDF'}
            </Button>
            <Button variant="secondary" icon={<PrinterIcon size={18} />} onClick={() => v(d ? [null] : [state])}>
              Print
            </Button>
            {!d && (
              <Button
                variant="secondary"
                icon={<FilesIcon size={18} />}
                onClick={() => v(['original', 'duplicate', 'triplicate'])}
              >
                Print all 3 copies
              </Button>
            )}
            <a
              className="pb-btn pb-btn--secondary"
              onClick={(x) => {
                if (!!window.pbGate && !window.pbGate('share')) {
                  x.preventDefault();
                }
              }}
              href={
                ((r =
                  (t = i.buyer.phone.replace(/\D/g, '')).length === 10
                    ? '91' + t
                    : t.length === 12 && t.startsWith('91')
                      ? t
                      : ''),
                (n = [
                  `Namaste${i.buyer.name ? ' ' + i.buyer.name : ''},`,
                  `${billTitle(i)} ${i.number} dated ${formatDate(i.date)}: \u{20B9}${formatMoney(i.totals.total)}.`,
                  i.docType === 'invoice' && i.status === 'unpaid'
                    ? i.dueDate
                      ? i.dueDate < today()
                        ? `This payment was due on ${formatDate(i.dueDate)}. Kindly pay at the earliest.`
                        : `Kindly pay by ${formatDate(i.dueDate)}.`
                      : 'This payment is pending.'
                    : '',
                  i.docType === 'invoice' && i.status === 'unpaid' && UPI_PATTERN.test(i.seller.upi || '')
                    ? `You can pay by UPI to ${i.seller.upi}.`
                    : '',
                  i.docType === 'invoice' && i.status === 'unpaid' ? 'Thank you.' : '',
                  i.seller.name,
                ].filter(Boolean)),
                `https://wa.me/${r}?text=${encodeURIComponent(n.join('\n'))}`)
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircleIcon size={18} />
              <span>{i.docType === 'invoice' && i.status === 'unpaid' ? 'Payment reminder' : 'WhatsApp'}</span>
            </a>
            <Button variant="ghost" icon={<PencilIcon size={18} />} onClick={() => navigate(`/edit/${i.id}`)}>
              Edit
            </Button>
            <Button variant="ghost" icon={<CopyIcon size={18} />} onClick={() => navigate(`/new?dup=${i.id}`)}>
              Duplicate
            </Button>
            {!d && i.status !== 'cancelled' && (
              <Button variant="ghost" icon={<BanIcon size={18} />} onClick={b}>
                Cancel bill
              </Button>
            )}
            <Button variant="ghost" className="is-danger" icon={<TrashIcon size={18} />} onClick={y}>
              Delete
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
