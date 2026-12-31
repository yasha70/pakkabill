import { useMemo, useState } from 'react';
import { PlusIcon, SearchIcon } from 'lucide-react';
import { MonthSwitch, StatusPill } from '../bills/parts';
import { summarise } from '../bills/summary';
import { MONTHS_SHORT, classNames, formatMoney, monthLabel, today } from '../lib/format';
import { navigate } from '../lib/navigation';
import { useStore } from '../store/StoreProvider';
import { Button, EmptyState, Input, Money, Segmented } from '../ui/controls';

export function BillsScreen() {
  let { data, loadSample } = useStore();
  let [month, setMonth] = useState(() => today().slice(0, 7));
  let [state, setState] = useState('all');
  let [query, setQuery] = useState('');
  let l = useMemo(() => data.invoices.filter((e) => e.date.slice(0, 7) === month), [data.invoices, month]);
  let o = useMemo(() => summarise(l), [l]);
  let c = useMemo(() => {
    let A = query.trim().toLowerCase();
    return (
      A
        ? data.invoices.filter((e) =>
            [e.number, e.buyer.name, e.buyer.gstin, e.buyer.phone].some((e) => (e || '').toLowerCase().includes(A)),
          )
        : l
    )
      .filter(
        (e) =>
          state === 'all' ||
          (state === 'estimates' ? e.docType === 'estimate' : e.docType === 'invoice' && e.status === state),
      )
      .sort((e, A) => A.date.localeCompare(e.date) || A.createdAt - e.createdAt);
  }, [data.invoices, l, query, state]);
  let u = data.invoices.length === 0;
  let f = !data.business.name || !data.business.gstin;
  if (u) {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1 className="page-title">Bills</h1>
            <p className="page-sub">GST invoices that work with or without internet, on this laptop or phone.</p>
          </div>
        </div>
        <div className="paper first-run">
          <EmptyState
            title="Your bill book is empty"
            actions={
              <>
                <Button icon={<PlusIcon size={18} />} onClick={() => navigate('/new')}>
                  New bill
                </Button>
                {f && (
                  <Button variant="secondary" onClick={() => navigate('/shop')}>
                    Add shop details first
                  </Button>
                )}
                <Button variant="ghost" onClick={loadSample}>
                  Try it with sample data
                </Button>
              </>
            }
          >
            Add your shop's name and GSTIN once and they print on every bill. Everything is saved on this device, so
            keep a backup from the Shop page now and then.
          </EmptyState>
        </div>
      </div>
    );
  } else {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1 className="page-title">Bills</h1>
            <p className="page-sub">
              {query ? `Searching all bills for "${query}"` : `${monthLabel(month)}, newest first`}
            </p>
          </div>
          <MonthSwitch value={month} onChange={setMonth} />
        </div>
        <div className="bills">
          <aside className="slip paper" aria-label={`${monthLabel(month)} totals`}>
            <div className="slip__label">
              {'Billed in '}
              {monthLabel(month)}
            </div>
            <Money value={o.total} className="slip__big" />
            <dl className="slip__rows">
              <div>
                <dt>Bills</dt>
                <dd>{o.count}</dd>
              </div>
              <div>
                <dt>Taxable value</dt>
                <dd>₹{formatMoney(o.taxable)}</dd>
              </div>
              <div>
                <dt>GST charged</dt>
                <dd>₹{formatMoney(o.tax)}</dd>
              </div>
              <div className={classNames(o.unpaid > 0 && 'is-due')}>
                <dt>Still to collect</dt>
                <dd>
                  ₹{formatMoney(o.unpaid)}
                  {o.unpaidCount > 0 && (
                    <small>
                      {' in '}
                      {o.unpaidCount} {o.unpaidCount === 1 ? 'bill' : 'bills'}
                    </small>
                  )}
                </dd>
              </div>
            </dl>
          </aside>
          <section className="bills__list">
            <div className="list-tools">
              <label className="search">
                <SearchIcon size={18} aria-hidden />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search party, number or GSTIN"
                  aria-label="Search bills"
                />
              </label>
              <Segmented
                label="Show"
                size="sm"
                value={state}
                onChange={setState}
                options={[
                  {
                    value: 'all',
                    label: 'All',
                  },
                  {
                    value: 'unpaid',
                    label: 'Unpaid',
                  },
                  {
                    value: 'paid',
                    label: 'Paid',
                  },
                  {
                    value: 'estimates',
                    label: 'Estimates',
                  },
                ]}
              />
            </div>
            {c.length === 0 ? (
              <div className="paper">
                <EmptyState
                  title={
                    query
                      ? 'No bills match that search'
                      : `No ${state === 'all' ? '' : state + ' '}bills in ${monthLabel(month)}`
                  }
                >
                  {query
                    ? 'Try a party name, part of a bill number or a GSTIN.'
                    : 'Pick another month above, or start a new bill.'}
                </EmptyState>
              </div>
            ) : (
              <div className="stubs">
                <ol className="stubs__sheet">
                  {c.map((e) => (
                    <li key={e.id}>
                      <a
                        href={`#/bill/${e.id}`}
                        className={classNames('stub', e.status === 'cancelled' && 'is-void')}
                        onClick={(A) => {
                          A.preventDefault();
                          navigate(`/bill/${e.id}`);
                        }}
                      >
                        <span className="stub__no">{e.number}</span>
                        <span className="stub__date">
                          {((e) => {
                            let [, A, t] = e.split('-').map(Number);
                            return `${t} ${MONTHS_SHORT[A - 1]}`;
                          })(e.date)}
                        </span>
                        <span className="stub__party">{e.buyer.name || 'No name'}</span>
                        <span className="stub__meta">
                          <span>{e.buyer.gstin ? e.buyer.gstin : 'Unregistered'}</span>
                          <span>
                            {e.items.filter((e) => e.name.trim()).length}
                            {' items'}
                          </span>
                        </span>
                        <Money value={e.totals.total} className="stub__amt" />
                        <span className="stub__status">
                          <StatusPill inv={e} />
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }
}
