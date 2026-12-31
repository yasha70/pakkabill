// The side menu on computers: shop, screens, help and the account. It folds to a strip of icons.
// On the free plan it says what each screen holds back.
import { useEffect, useRef, useState } from 'react';
import { ChevronsUpDownIcon, LockIcon, LogOutIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from 'lucide-react';
import { billsUsed, openLogin, planLimit, useAccount } from '../lib/account';
import { classNames, formatDate } from '../lib/format';
import { navLink } from '../lib/navigation';
import { useStore } from '../store/StoreProvider';
import { Logo } from './Logo';
import { ACCOUNT_ITEMS, PAGES, SIDE_GROUPS, isOn } from './navItems';

function SideLink({ page, route, folded, limit }) {
  return (
    <a
      className="side__link"
      {...navLink(page.path)}
      aria-current={isOn(page, route) ? 'page' : undefined}
      title={[folded && page.label, limit?.title].filter(Boolean).join('. ') || undefined}
    >
      <page.Icon size={18} aria-hidden />
      <span>{page.label}</span>
      {limit?.note && <small className="side__note">{limit.note}</small>}
      {limit?.lock && (
        <small className="side__lock">
          <LockIcon size={12} aria-hidden />
          Pro
        </small>
      )}
    </a>
  );
}

function ThemeChoice() {
  const [theme, setTheme] = useState(() => window.pbTheme?.get() || 'auto');
  return (
    <div className="side-menu__theme" role="group" aria-label="Colours">
      {[
        ['auto', 'Auto'],
        ['light', 'Light'],
        ['dark', 'Dark'],
      ].map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => {
            window.pbTheme?.set(value);
            setTheme(value);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function planLine(account) {
  if (!account.paid) return 'Everything is free';
  if (!account.pro) return 'Free plan';
  if (account.daysLeft >= 3650) return 'Pro';
  const until = new Date(account.user.paidUntil);
  const day = `${until.getFullYear()}-${until.getMonth() + 1}-${until.getDate()}`;
  return `${account.onTrial ? 'Pro trial' : 'Pro'} till ${formatDate(day)}`;
}

function AccountMenu({ route, online, folded }) {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const { user } = account;

  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    if (!open) return;
    const outside = (event) => !root.current.contains(event.target) && setOpen(false);
    const escape = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current.focus();
    };
    const away = () => setOpen(false); // a click inside a tool's frame
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', away);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', away);
    };
  }, [open]);

  const name = !user ? 'Not signed in' : user.phone === 'owner' ? 'Owner account' : user.shopName || '+91 ' + user.phone;
  const note = !online ? 'Offline, still working' : user ? planLine(account) : 'Saved on this device';
  const AccountIcon = PAGES.account.Icon;
  const login = (mode) => {
    setOpen(false);
    openLogin(mode, 'menu');
  };
  return (
    <div className="side__account" ref={root}>
      {open && (
        <div className="side-menu" id="side-menu">
          {!user && (
            <div className="side-menu__join">
              <p>
                {account.trialDays
                  ? `A free account backs up your bills and adds ${account.trialDays} days of Pro.`
                  : 'A free account backs up your bills and opens them on any device.'}
              </p>
              <div>
                <button type="button" className="pb-btn pb-btn--primary pb-btn--sm" onClick={() => login('signup')}>
                  Sign up free
                </button>
                <button type="button" className="pb-btn pb-btn--secondary pb-btn--sm" onClick={() => login('login')}>
                  Log in
                </button>
              </div>
            </div>
          )}
          {ACCOUNT_ITEMS.map((id) => (
            <SideLink key={id} page={PAGES[id]} route={route} />
          ))}
          <ThemeChoice />
          {user && (
            <button type="button" className="side__link side-menu__out" onClick={() => window.pbLogout?.()}>
              <LogOutIcon size={18} aria-hidden />
              <span>Log out</span>
            </button>
          )}
        </div>
      )}
      <button
        ref={button}
        type="button"
        className={classNames('side__me', ACCOUNT_ITEMS.some((id) => isOn(PAGES[id], route)) && 'is-on')}
        aria-expanded={open}
        aria-controls="side-menu"
        aria-label={`Account and settings: ${name}, ${note}`}
        title={folded ? 'Account and settings' : undefined}
        onClick={() => setOpen(!open)}
      >
        <span className="side__avatar" aria-hidden>
          <AccountIcon size={17} />
          <i className={online ? '' : 'is-off'} />
        </span>
        <span className="side__me-text">
          <b>{name}</b>
          <small>{note}</small>
        </span>
        <ChevronsUpDownIcon size={15} aria-hidden />
      </button>
    </div>
  );
}

export function Sidebar({ route, online, folded, onFold }) {
  const account = useAccount();
  const { data } = useStore();
  const used = billsUsed(data.invoices);
  const FoldIcon = folded ? PanelLeftOpenIcon : PanelLeftCloseIcon;
  return (
    <aside className="side" aria-label="Main">
      <div className="side__top">
        <a className="side__brand" {...navLink('/dashboard')} aria-label="PakkaBill home">
          <Logo size={30} />
          <span>PakkaBill</span>
        </a>
        <button
          type="button"
          className="side__fold"
          onClick={onFold}
          aria-expanded={!folded}
          aria-label={folded ? 'Open the side menu' : 'Fold the side menu'}
          title={folded ? 'Open the side menu' : 'Fold the side menu'}
        >
          <FoldIcon size={18} aria-hidden />
        </button>
      </div>
      <div className="side__shop" ref={(el) => el && window.pbShopCard?.(el)} />
      <nav className="side__nav" aria-label="Screens">
        {SIDE_GROUPS.map(({ title, items }) => (
          <div key={title || 'top'} role="group" aria-label={title}>
            {title && (
              <span className="side__title" aria-hidden>
                {title}
              </span>
            )}
            {items.map((id) => (
              <SideLink key={id} page={PAGES[id]} route={route} folded={folded} limit={planLimit(id, account, used)} />
            ))}
          </div>
        ))}
      </nav>
      <div className="side__foot">
        <SideLink page={PAGES.support} route={route} folded={folded} />
        <AccountMenu route={route} online={online} folded={folded} />
      </div>
    </aside>
  );
}
