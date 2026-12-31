import { useEffect, useState } from 'react';
import { HeadsetIcon, LayoutGridIcon, LockIcon, MoonIcon, PlusIcon, SearchIcon, SunIcon } from 'lucide-react';
import { planLimit, useAccount } from '../lib/account';
import { classNames } from '../lib/format';
import { navLink, navigate } from '../lib/navigation';
import { useStore } from '../store/StoreProvider';
import { confirmDialog } from '../ui/confirm';
import { CommandMenu } from './CommandMenu';
import { Header } from './Header';
import { Logo } from './Logo';
import { Sidebar } from './Sidebar';
import { PAGES, isOn } from './navItems';

const FOLDED = 'pb-side-folded';
const BILLING = ['bills', 'bill', 'parties', 'items', 'reports', 'gstr1'];
// the phone's bottom bar; Profile also stands for the pages inside it
const TABS = [PAGES.home, PAGES.pnl, null, PAGES.labels, { ...PAGES.account, label: 'Profile', match: ['account', 'shop', 'shops', 'plan', 'app'] }];

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

function useFolded() {
  const [folded, setFolded] = useState(() => {
    try {
      return localStorage.getItem(FOLDED) === '1';
    } catch {
      return false;
    }
  });
  const toggle = () => {
    setFolded(!folded);
    try {
      localStorage.setItem(FOLDED, folded ? '0' : '1');
    } catch {}
  };
  return [folded, toggle];
}

export function Shell({ route, children }) {
  let { data, storage, clearAll, ready } = useStore();
  let s = route.name === 'new' || route.name === 'edit';
  let online = useOnline();
  let [folded, toggleFolded] = useFolded();
  let [searching, setSearching] = useState(false);
  let gstrLocked = !!planLimit('gstr1', useAccount());
  useEffect(() => {
    let onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearching((on) => !on);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className={classNames('app', s && 'is-focus', folded && 'is-folded')}>
      <Sidebar route={route} online={online} folded={folded} onFold={toggleFolded} />
      {searching && ready && <CommandMenu onClose={() => setSearching(false)} />}
      <div className="main">
        <Header online={online} onSearch={() => setSearching(true)} />
        <header className="topbar">
          <a className="topbar__brand" {...navLink('/dashboard')}>
            <Logo size={28} />
            <span className="spine__word">PakkaBill</span>
          </a>
          <div className="topbar__right">
            {!online && (
              <span className="net is-off" title="Everything still works and bills are saved on this device.">
                <i aria-hidden />
                Offline
              </span>
            )}
            <span
              className="pb-shopchip"
              ref={(x) => {
                if (x && window.pbShopChip) {
                  window.pbShopChip(x);
                }
              }}
            />
            <button type="button" className="topbar__shop topbar__find" aria-label="Search" title="Search" aria-haspopup="dialog" onClick={() => setSearching(true)}>
              <SearchIcon size={19} aria-hidden />
            </button>
            <a
              className={classNames('topbar__help', route.name === 'support' && 'is-on')}
              {...navLink('/support')}
              aria-label="Help and support"
              title={'Help & support'}
            >
              <HeadsetIcon size={18} aria-hidden />
              <span className="topbar__help-txt">Help</span>
            </a>
            <button
              type="button"
              className="topbar__shop pb-theme-btn"
              aria-label="Switch light or dark colours"
              title="Light or dark colours"
              onClick={() => window.pbTheme && window.pbTheme.toggle()}
            >
              <MoonIcon className="pb-moon" size={20} aria-hidden />
              <SunIcon className="pb-sun" size={20} aria-hidden />
            </button>
            <span
              className="pb-authchip"
              ref={(x) => {
                if (x && window.pbAuthChip) {
                  window.pbAuthChip(x);
                }
              }}
            />
            <button
              type="button"
              className={classNames(
                'topbar__tools',
                [
                  'pnl',
                  'labels',
                  'lens',
                  'crop',
                  'listing',
                  'shop',
                  'shops',
                  'plan',
                  'gstr1',
                  'account',
                  'app',
                ].includes(route.name) && 'is-on',
              )}
              aria-haspopup="dialog"
              aria-label="All tools"
              onClick={() => (window.pbTools ? window.pbTools() : navigate('/shop'))}
            >
              <LayoutGridIcon size={18} aria-hidden />
              <span>Tools</span>
            </button>
          </div>
        </header>
        {ready && storage === 'memory' && (
          <div className="banner banner--warn" role="alert">
            This browser isn't letting PakkaBill save here, so bills disappear when the page closes. Download a backup
            from Shop after billing, or open PakkaBill in a normal (not private) Chrome, Edge or Safari window.
          </div>
        )}
        {data.meta.sample && (
          <div className="banner">
            <span>You're looking at sample data for a made-up shop.</span>
            <button
              type="button"
              onClick={async () => {
                if (
                  await confirmDialog({
                    title: 'Clear the sample data?',
                    body: 'All sample bills, parties and items will be removed.',
                    confirm: 'Clear sample data',
                    danger: true,
                  })
                ) {
                  clearAll();
                  navigate('/');
                }
              }}
            >
              Clear it and start fresh
            </button>
          </div>
        )}
        <main className="main__body">
          {BILLING.includes(route.name) && (
            <div className="billnav-wrap">
              <nav className="billnav" aria-label="Billing">
                {[
                  ['/', 'Bills', ['bills', 'bill']],
                  ['/parties', 'Parties', ['parties']],
                  ['/items', 'Items', ['items']],
                  ['/reports', 'GST summary', ['reports']],
                  ['/gstr1', 'GSTR-1', ['gstr1']],
                ].map(([p, l, m]) => (
                  <a key={p} {...navLink(p)} aria-current={m.includes(route.name) ? 'page' : undefined}>
                    {l}
                    {p === '/gstr1' && gstrLocked && <LockIcon size={13} aria-label="Part of Pro" />}
                  </a>
                ))}
                <a className="billnav__new" {...navLink('/new')}>
                  <PlusIcon size={16} strokeWidth={2.5} />
                  New bill
                </a>
              </nav>
            </div>
          )}
          {ready ? children : <div className="loading">Opening PakkaBill</div>}
        </main>
      </div>
      {!s && (
        <nav className="tabbar" aria-label="Main">
          {TABS.map((A) =>
            A ? (
              <a key={A.path} {...navLink(A.path)} aria-current={isOn(A, route) ? 'page' : undefined}>
                <A.Icon size={20} aria-hidden />
                <span>{A.short || A.label}</span>
              </a>
            ) : (
              <a key="new" className="tabbar__new" {...navLink('/new')} aria-label="New bill">
                <span>
                  <PlusIcon size={26} strokeWidth={2.5} />
                </span>
              </a>
            ),
          )}
        </nav>
      )}
    </div>
  );
}
