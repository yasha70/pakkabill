// The seller's plan at a glance, with the way to Pro: in the header on computers, on Home on phones.
import { CrownIcon } from 'lucide-react';
import { billsUsed, useAccount } from '../lib/account';
import { classNames, formatDate } from '../lib/format';
import { navLink } from '../lib/navigation';
import { useStore } from '../store/StoreProvider';

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function status(account, used) {
  if (!account.paid) return { name: 'Everything is free' };
  if (account.pro) {
    if (account.daysLeft >= 3650) return { name: 'Pro', pro: true };
    if (account.onTrial) return { name: 'Pro trial', note: `${count(account.daysLeft, 'day')} left`, pro: true, action: 'Get Pro', soon: account.daysLeft <= 3 };
    const until = new Date(account.user.paidUntil);
    const day = `${until.getFullYear()}-${until.getMonth() + 1}-${until.getDate()}`;
    const soon = account.daysLeft <= 7;
    return { name: 'Pro', note: soon ? `${count(account.daysLeft, 'day')} left` : `till ${formatDate(day)}`, pro: true, action: soon && 'Renew', soon };
  }
  const limit = account.freeBills;
  return { name: 'Free plan', note: `${Math.min(used, limit)} of ${limit} bills used`, action: 'Upgrade', soon: used >= limit * 0.8 };
}

export function PlanStatus({ className }) {
  const account = useAccount();
  const { data } = useStore();
  if (!account.user) return null;
  const now = status(account, billsUsed(data.invoices));
  const canBuy = !window.pbPnlAccess?.().play; // the Play Store app does not sell Pro
  return (
    <div className={classNames('plan-now', className)}>
      <a className={classNames('plan-now__link', now.pro && 'is-pro', now.soon && 'is-soon')} {...navLink('/plan')} title="Your plan">
        {now.pro && <CrownIcon size={15} aria-hidden />}
        <b>{now.name}</b>
        {now.note && <span>{now.note}</span>}
      </a>
      {now.action && canBuy && (
        <button type="button" className="pb-btn pb-btn--primary pb-btn--sm" onClick={() => window.pbUpgrade?.(now.action === 'Renew' ? 'renew' : 'offer')}>
          {now.action}
        </button>
      )}
    </div>
  );
}
