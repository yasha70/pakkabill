// Home (#/dashboard), the app's first screen: quick actions, this month's figures, six months of
// sales, recent bills and who still has to pay. Someone new sees the steps to get started instead.
// Everything is read from this device.
import { useMemo, useState } from 'react';
import {
  ArrowRightIcon,
  CheckIcon,
  FileBracesIcon,
  FilePlusIcon,
  ImageIcon,
  IndianRupeeIcon,
  PlusIcon,
  TagsIcon,
  XIcon,
  LockIcon,
} from 'lucide-react';
import { StatusPill } from '../bills/parts';
import { isLiveInvoice, summarise } from '../bills/summary';
import { openLogin, useAccount, planLimit } from '../lib/account';
import { MONTHS_SHORT, addMonths, classNames, formatDate, monthLabel, today } from '../lib/format';
import { navLink } from '../lib/navigation';
import { PlanStatus } from '../shell/PlanStatus';
import { useStore } from '../store/StoreProvider';
import { Button, IconButton } from '../ui/controls';
import { showToast } from '../ui/toast';

const SETUP_HIDDEN = 'pb-setup-hidden';
const ACTIONS = [
  { label: 'New bill', path: '/new', Icon: PlusIcon, main: true },
  { label: 'New estimate', path: '/new?type=estimate', Icon: FilePlusIcon },
  { label: 'Check profit', path: '/pnl', Icon: IndianRupeeIcon },
  { label: 'Sort labels', path: '/labels', Icon: TagsIcon },
  { label: 'Product photos', path: '/lowship', Icon: ImageIcon },
  { label: 'GSTR-1 file', path: '/gstr1', Icon: FileBracesIcon },
];

const rupees = (value) => {
  const whole = Math.round(value) || 0;
  return (whole < 0 ? '−' : '') + '₹' + Math.abs(whole).toLocaleString('en-IN');
};
// short figures for the chart: ₹950, ₹23.8K, ₹1.2L, ₹3Cr
function shortRupees(value) {
  const cut = (n) => String(parseFloat(n.toFixed(1)));
  if (value >= 99.95e5) return `₹${cut(value / 1e7)}Cr`;
  if (value >= 99950) return `₹${cut(value / 1e5)}L`;
  if (value >= 1000) return `₹${cut(value / 1e3)}K`;
  return `₹${Math.round(value)}`;
}
const bills = (count) => `${count} ${count === 1 ? 'bill' : 'bills'}`;
const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};
function days(from, to) {
  const at = (date) => {
    const [y, m, d] = date.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((at(to) - at(from)) / 864e5);
}
function dueText(bill) {
  if (!bill.dueDate) return `Billed ${formatDate(bill.date)}`;
  const left = days(today(), bill.dueDate);
  if (left < 0) return `${-left} ${left === -1 ? 'day' : 'days'} overdue`;
  return left === 0 ? 'Due today' : left === 1 ? 'Due tomorrow' : `Due in ${left} days`;
}

function QuickActions({ account }) {
  return (
    <nav className="quick" aria-label="Quick actions">
      {ACTIONS.map(({ label, path, Icon, main }) => (
        <a key={path} className={classNames('quick__item', main && 'is-main')} {...navLink(path)}>
          <Icon size={19} aria-hidden />
          <span>{label}</span>
          {path === '/gstr1' && planLimit('gstr1', account)?.lock && <LockIcon className="quick__lock" size={13} aria-label="Part of Pro" />}
        </a>
      ))}
    </nav>
  );
}

function Stat({ label, value, note, path, tone }) {
  return (
    <a className="stats__item" {...navLink(path)}>
      <span>{label}</span>
      <b className={tone}>{value}</b>
      <small>{note}</small>
    </a>
  );
}

function Stats({ invoices, unpaid, profit }) {
  const month = today().slice(0, 7);
  const now = summarise(invoices.filter((bill) => bill.date.slice(0, 7) === month));
  const last = summarise(invoices.filter((bill) => bill.date.slice(0, 7) === addMonths(month, -1)));
  const owed = summarise(unpaid);
  const overdue = unpaid.filter((bill) => bill.dueDate && bill.dueDate < today()).length;
  return (
    <section className="paper stats" aria-label="Your numbers">
      <Stat
        label={`Billed in ${monthLabel(month).split(' ')[0]}`}
        value={rupees(now.total)}
        note={`${bills(now.count)}, ${rupees(last.total)} last month`}
        path="/bills"
      />
      <Stat
        label="To collect"
        value={rupees(owed.unpaid)}
        note={!unpaid.length ? 'All paid' : overdue ? `${overdue} of ${bills(unpaid.length)} overdue` : `${unpaid.length} unpaid`}
        path="/bills"
        tone={overdue ? 'is-bad' : undefined}
      />
      <Stat label="GST charged this month" value={rupees(now.tax)} note={`On ${rupees(now.taxable)} taxable`} path="/reports" />
      {profit ? (
        <Stat
          label={`${profit.platform ? profit.platform + ' ' : ''}${profit.amount < 0 ? 'loss' : 'profit'}`.replace(/^./, (c) => c.toUpperCase())}
          value={rupees(profit.amount)}
          note={profit.period}
          path="/pnl"
          tone={profit.amount < 0 ? 'is-bad' : 'is-good'}
        />
      ) : (
        <Stat label="Marketplace profit" value="Not checked" note="Add your platform reports" path="/pnl" tone="is-empty" />
      )}
    </section>
  );
}

function SalesChart({ invoices }) {
  const [active, setActive] = useState(null);
  const month = today().slice(0, 7);
  const rows = useMemo(
    () =>
      [-5, -4, -3, -2, -1, 0].map((step) => {
        const key = addMonths(month, step);
        const { total, count } = summarise(invoices.filter((bill) => bill.date.slice(0, 7) === key));
        return { key, total, count, name: MONTHS_SHORT[Number(key.slice(5)) - 1] };
      }),
    [invoices, month],
  );
  const top = Math.max(...rows.map((row) => row.total), 1);
  const shown = rows.find((row) => row.key === active);
  return (
    <section className="paper panel panel--chart" aria-labelledby="home-sales">
      <header className="panel__head">
        <h2 id="home-sales">Sales, last 6 months</h2>
        <p className="chart__read" aria-live="polite">
          {shown ? (
            <>
              {monthLabel(shown.key)}: <b>{rupees(shown.total)}</b> in {bills(shown.count)}
            </>
          ) : (
            <>
              Total <b>{rupees(rows.reduce((sum, row) => sum + row.total, 0))}</b>
            </>
          )}
        </p>
      </header>
      <div className="chart" role="list" onMouseLeave={() => setActive(null)}>
        {rows.map((row) => (
          <div
            key={row.key}
            role="listitem"
            tabIndex={0}
            className={classNames('chart__col', active === row.key && 'is-active')}
            aria-label={`${monthLabel(row.key)}: ${rupees(row.total)} in ${bills(row.count)}`}
            onMouseEnter={() => setActive(row.key)}
            onFocus={() => setActive(row.key)}
            onBlur={() => setActive(null)}
            onClick={() => setActive(row.key)}
          >
            <span className="chart__plot">
              {row.total > 0 && (row.total === top || row.key === month || row.key === active) && (
                <small style={{ bottom: `${(row.total / top) * 100}%` }}>{shortRupees(row.total)}</small>
              )}
              <i style={{ height: row.total ? `max(3px, ${(row.total / top) * 100}%)` : 0 }} />
            </span>
            <span className="chart__name">{row.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function RecentBills({ invoices }) {
  const recent = [...invoices].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 6);
  return (
    <section className="paper panel" aria-labelledby="home-recent">
      <header className="panel__head">
        <h2 id="home-recent">Recent bills</h2>
        <a {...navLink('/bills')}>
          All bills <ArrowRightIcon size={15} aria-hidden />
        </a>
      </header>
      <ul className="rows">
        {recent.map((bill) => (
          <li key={bill.id}>
            <a className="rows__link" {...navLink(`/bill/${bill.id}`)}>
              <span className="rows__text">
                <b>{bill.buyer.name || 'No name'}</b>
                <small>
                  {bill.number}, {formatDate(bill.date)}
                </small>
              </span>
              <StatusPill inv={bill} />
              <span className={classNames('rows__amount', bill.status === 'cancelled' && 'is-void')}>{rupees(bill.totals.total)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ToCollect({ unpaid }) {
  const { setStatus } = useStore();
  const late = (bill) => bill.dueDate && bill.dueDate < today();
  const list = [...unpaid].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || a.date.localeCompare(b.date));
  const markPaid = (bill) => {
    setStatus(bill.id, 'paid');
    showToast(`${bill.number} marked as paid`, { action: { label: 'Undo', run: () => setStatus(bill.id, 'unpaid') } });
  };
  return (
    <section className="paper panel" aria-labelledby="home-due">
      <header className="panel__head">
        <h2 id="home-due">Payments to collect</h2>
        {list.length > 5 && <a {...navLink('/bills')}>{list.length - 5} more</a>}
      </header>
      {list.length ? (
        <ul className="rows">
          {list.slice(0, 5).map((bill) => (
            <li key={bill.id} className="rows__due">
              <a className="rows__link" {...navLink(`/bill/${bill.id}`)}>
                <span className="rows__text">
                  <b>{bill.buyer.name || 'No name'}</b>
                  <small className={late(bill) ? 'is-bad' : undefined}>{dueText(bill)}</small>
                </span>
                <span className="rows__amount">{rupees(bill.totals.total)}</span>
              </a>
              <button type="button" className="rows__paid" aria-label={`Mark ${bill.number} as paid`} onClick={() => markPaid(bill)}>
                Mark paid
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="panel__none">Nobody owes you money right now. Unpaid bills show here, the oldest due date first.</p>
      )}
    </section>
  );
}

function Setup({ steps, onHide }) {
  const done = steps.filter((step) => step.done).length;
  return (
    <section className="paper panel" aria-labelledby="home-setup">
      <header className="panel__head">
        <h2 id="home-setup">Get set up</h2>
        <span className="setup__count">
          {done} of {steps.length} done
        </span>
        <IconButton label="Hide these steps" className="setup__hide" onClick={onHide}>
          <XIcon size={16} />
        </IconButton>
      </header>
      <ol className="setup">
        {steps.map((step) => {
          const inside = (
            <>
              <i aria-hidden>{step.done && <CheckIcon size={13} strokeWidth={3} />}</i>
              <span>
                <b>{step.title}</b>
                {!step.done && <small>{step.note}</small>}
              </span>
              {!step.done && <ArrowRightIcon size={16} aria-hidden />}
            </>
          );
          return (
            <li key={step.title} className={step.done ? 'is-done' : undefined}>
              {step.done ? (
                <div>
                  {inside}
                  <span className="sr">Done</span>
                </div>
              ) : step.path ? (
                <a {...navLink(step.path)}>{inside}</a>
              ) : (
                <button type="button" onClick={step.run}>
                  {inside}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Foot({ business }) {
  const phone = String(business.phone || '').trim();
  return (
    <footer className="home__foot">
      <p>
        Marketplace reports are read on this device and are not uploaded to us.
        {business.name && (
          <>
            {' '}
            PakkaBill is run by {business.name}
            {business.address && `, ${business.address}`}
            {business.email && (
              <>
                , <a href={`mailto:${business.email}`}>{business.email}</a>
              </>
            )}
            {phone && (
              <>
                , <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
              </>
            )}
            .
          </>
        )}
      </p>
      <nav aria-label="About and policies">
        <a href="#/home">About PakkaBill</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/refund">Refunds</a>
        <a href="/contact">Contact</a>
      </nav>
    </footer>
  );
}

export function HomeScreen() {
  const { data, loadSample } = useStore();
  const account = useAccount();
  const [setupHidden, setSetupHidden] = useState(() => {
    try {
      return localStorage.getItem(SETUP_HIDDEN) === '1';
    } catch {
      return false;
    }
  });
  const { invoices, business } = data;
  const unpaid = useMemo(() => invoices.filter((bill) => isLiveInvoice(bill) && bill.status === 'unpaid'), [invoices]);
  const name = (business.name || '').trim();
  const fresh = !name && !invoices.length && !account.profit;
  const steps = [
    { title: 'Add your shop details', note: 'Name, GSTIN and address, printed on every bill', done: !!name, path: '/shop' },
    { title: 'Make your first bill', note: 'A GST invoice or an estimate', done: invoices.length > 0, path: '/new' },
    { title: 'Check your real profit', note: 'From Meesho, Amazon, Flipkart or Shopify reports', done: !!account.profit, path: '/pnl' },
    {
      title: 'Create your account',
      note: account.trialDays ? `Adds ${account.trialDays} days of Pro too` : 'Your bills are on this device only',
      done: !!account.user,
      run: () => openLogin('signup', 'home-app'),
    },
  ];
  const showSetup = !setupHidden && !data.meta.sample && steps.some((step) => !step.done);
  const hideSetup = () => {
    setSetupHidden(true);
    try {
      localStorage.setItem(SETUP_HIDDEN, '1');
    } catch {}
  };
  const renew = account.user && account.paid && account.pro && account.daysLeft <= 7;

  return (
    <div className="page home">
      <header className="home__head">
        <h1 className="page-title">{fresh ? 'Welcome to PakkaBill' : name ? `${greeting()}, ${name}` : greeting()}</h1>
        <p className="page-sub">
          {fresh
            ? 'Make GST bills, find your real marketplace profit and sort shipping labels.'
            : new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </header>
      <PlanStatus className="is-phone" />
      {renew && (
        <div className="home__notice">
          <span>
            Your {account.onTrial ? 'Pro trial' : 'Pro plan'} ends in {account.daysLeft} {account.daysLeft === 1 ? 'day' : 'days'}.
          </span>
          <a {...navLink('/plan')}>{account.onTrial ? 'See Pro plans' : 'Renew Pro'}</a>
        </div>
      )}
      <QuickActions account={account} />
      {(invoices.length > 0 || account.profit) && <Stats invoices={invoices} unpaid={unpaid} profit={account.profit} />}
      {invoices.length > 0 ? (
        <div className={classNames('home__grid', !showSetup && 'is-wide')}>
          <SalesChart invoices={invoices} />
          <ToCollect unpaid={unpaid} />
          <RecentBills invoices={invoices} />
          {showSetup && <Setup steps={steps} onHide={hideSetup} />}
        </div>
      ) : (
        <div className={classNames('home__grid', showSetup ? 'is-new' : 'is-single')}>
          {showSetup && <Setup steps={steps} onHide={hideSetup} />}
          <section className="paper panel home__try">
            <h2>Your bills will show here</h2>
            <p>Monthly sales, recent bills and who still has to pay you, once you make the first one.</p>
            <Button variant="secondary" size="sm" onClick={loadSample}>
              Look around with sample data
            </Button>
          </section>
        </div>
      )}
      <Foot business={account.business} />
    </div>
  );
}
