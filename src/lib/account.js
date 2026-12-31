// The login kept on this device (pro.js writes it), for the React parts of the app.
import { useEffect, useState } from 'react';

export function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

function read() {
  const saved = readLocal('pb-acct');
  const config = readLocal('pb-cfg') || {};
  const user = saved && saved.token && saved.user ? saved.user : null;
  const paid = !!(config.enabled && config.enforce);
  const daysLeft = user ? Math.ceil(((user.paidUntil || 0) - Date.now()) / 864e5) : 0;
  return {
    user,
    paid, // Pro is being sold
    freeBills: Number(config.freeBills ?? 15), // bills a month on the free plan
    trialDays: paid ? Number(config.trialDays) || 0 : 0,
    pro: daysLeft > 0,
    daysLeft,
    onTrial: user?.lastPlan === 'trial',
    business: config.biz || {},
    profit: lastProfit(),
  };
}

// What Profit & Loss last showed for the seller's own files (never for its sample data). pn is the
// platform, '' for several; older saves have none and were Meesho's.
function lastProfit() {
  const p = readLocal('hisaab:last');
  if (!p || typeof p.np !== 'number' || !p.label) return null;
  return { amount: p.np, period: String(p.label), platform: typeof p.pn === 'string' ? p.pn.slice(0, 30) : 'Meesho' };
}

export function useAccount() {
  const [account, setAccount] = useState(read);
  useEffect(() => {
    const again = () => setAccount(read());
    const shown = () => !document.hidden && again();
    const events = ['pb-account', 'pb-profile', 'pb-plan', 'storage', 'hashchange', 'focus'];
    events.forEach((name) => window.addEventListener(name, again));
    document.addEventListener('visibilitychange', shown);
    return () => {
      events.forEach((name) => window.removeEventListener(name, again));
      document.removeEventListener('visibilitychange', shown);
    };
  }, []);
  return account;
}

// Bills made this month that count towards the free plan's limit. Estimates never do.
export function billsUsed(invoices) {
  const month = (t) => new Date(t).getFullYear() * 12 + new Date(t).getMonth();
  const now = month(Date.now());
  return (invoices || []).filter((bill) => bill.docType !== 'estimate' && month(bill.createdAt || Date.parse(bill.date) || 0) === now).length;
}

// What the free plan leaves out of a screen: { lock } when the whole screen needs Pro, { note } when part
// of it does. null when nothing is held back.
export function planLimit(id, account, used) {
  if (!account.user || !account.paid || account.pro) return null;
  if (id === 'gstr1') return { lock: true, title: 'Part of PakkaBill Pro' };
  if (id === 'bills') return { note: `${Math.min(used, account.freeBills)}/${account.freeBills}`, title: `${used} of ${account.freeBills} free bills used this month` };
  if (id === 'pnl') return { note: 'Summary', title: 'Free shows the profit summary. The full report is part of Pro.' };
  if (id === 'autolist') return { note: '1 template', title: 'Free has 1 template and 5 products at a time. Pro has no limit.' };
  return null;
}

export function openLogin(mode, from) {
  if (window.pbAuth) window.pbAuth({ mode, from });
}
