import { useEffect, useState } from 'react';
import { Gstr1Screen } from '../gstr1/Gstr1Screen';
import { BillFormScreen } from '../screens/BillFormScreen';
import { BillViewScreen } from '../screens/BillViewScreen';
import { BillsScreen } from '../screens/BillsScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ItemsScreen } from '../screens/ItemsScreen';
import { PartiesScreen } from '../screens/PartiesScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { ShopScreen } from '../screens/ShopScreen';
import { Shell } from './Shell';

export function Router() {
  let e;
  let { route, key } = (function () {
    let [state, setState] = useState(() => location.hash);
    useEffect(() => {
      let e = () => {
        setState(location.hash);
        window.scrollTo(0, 0);
      };
      window.addEventListener('hashchange', e);
      return () => window.removeEventListener('hashchange', e);
    }, []);
    return {
      route: (function (e) {
        let [A, t] = e.replace(/^#\/?/, '').split('?');
        let r = new URLSearchParams(t || '');
        let [n, a] = A.split('/');
        switch (n) {
          case 'new':
            return {
              name: 'new',
              params: r,
            };
          case 'edit':
            if (a) {
              return {
                name: 'edit',
                id: a,
              };
            } else {
              return {
                name: 'bills',
              };
            }
          case 'bill':
            if (a) {
              return {
                name: 'bill',
                id: a,
                fresh: r.get('fresh') === '1',
              };
            } else {
              return {
                name: 'bills',
              };
            }
          case 'parties':
          case 'items':
          case 'reports':
          case 'shop':
          case 'gstr1':
          case 'plan':
          case 'listing':
          case 'lowship':
          case 'autolist':
          case 'lens':
          case 'crop':
          case 'pnl':
          case 'labels':
          case 'support':
          case 'shops':
          case 'account':
          case 'app':
          case 'dashboard':
            return {
              name: n,
            };
          default:
            return {
              name: 'bills',
            };
        }
      })(state),
      key: state,
    };
  })();
  switch (route.name) {
    case 'new':
      e = <BillFormScreen key={key} params={route.params} />;
      break;
    case 'edit':
      e = <BillFormScreen key={key} id={route.id} />;
      break;
    case 'bill':
      e = <BillViewScreen key={route.id} id={route.id} fresh={route.fresh} />;
      break;
    case 'parties':
      e = <PartiesScreen />;
      break;
    case 'items':
      e = <ItemsScreen />;
      break;
    case 'reports':
      e = <ReportsScreen />;
      break;
    case 'shop':
      e = <ShopScreen />;
      break;
    case 'gstr1':
      e =
        !window.pbPro || window.pbPro() ? (
          <Gstr1Screen />
        ) : (
          <div
            key="pg-gstr1-locked"
            className="page"
            ref={(x) => {
              if (x && window.pbLocked) {
                window.pbLocked(x, 'gstr1');
              }
            }}
          />
        );
      break;
    case 'plan':
      e = (
        <div
          key="pg-plan"
          className="page"
          ref={(x) => {
            if (x && window.pbPlanMount) {
              window.pbPlanMount(x);
            }
          }}
        />
      );
      break;
    case 'listing':
      e = (
        <div
          key="pg-listing"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbListingMount) {
                window.pbListingMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML =
                  '<p class="fine">The Meesho listing tool is still loading. If this stays, check your internet and reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'lowship':
      e = (
        <div
          key="pg-lowship"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbLowShipMount) {
                window.pbLowShipMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML =
                  '<p class="fine">The low shipping image tool is still loading. If this stays, check your internet and reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'autolist':
      e = (
        <div
          key="pg-autolist"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbAutoListMount) {
                window.pbAutoListMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML =
                  '<p class="fine">Auto listing is still loading. If this stays, check your internet and reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'lens':
      e = (
        <div
          key="pg-lens"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbLensMount) {
                window.pbLensMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML =
                  '<p class="fine">Meesho Lens is still loading. If this stays, check your internet and reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'crop':
      e = (
        <div
          key="pg-crop"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbCropMount) {
                window.pbCropMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML =
                  '<p class="fine">The label cropper is still loading. If this stays, check your internet and reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'app':
      e = (
        <div
          key="pg-app"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbAppMount) {
                window.pbAppMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML = '<p class="fine">Loading. If this stays, reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'dashboard':
      e = <HomeScreen />;
      break;
    case 'account':
      e = (
        <div
          key="pg-account"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbAccountMount) {
                window.pbAccountMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML = '<p class="fine">My account is still loading. If this stays, reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'shops':
      e = (
        <div
          key="pg-shops"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbShopsMount) {
                window.pbShopsMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML = '<p class="fine">Shops is still loading. If this stays, reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'support':
      e = (
        <div
          key="pg-support"
          className="page"
          ref={(x) => {
            if (x) {
              if (window.pbSupportMount) {
                window.pbSupportMount(x);
              } else if (!x.childNodes.length) {
                x.innerHTML =
                  '<p class="fine">Help & support is still loading. If this stays, check your internet and reload PakkaBill.</p>';
              }
            }
          }}
        />
      );
      break;
    case 'labels':
      e = (
        <div key="pg-labels" className="page pnl-page">
          <iframe
            className="pnl-frame"
            src="labels.html?embed=1"
            title="Labels and packing chart"
            allow="web-share; clipboard-write"
          />
        </div>
      );
      break;
    case 'pnl':
      e = (
        <div key="pg-pnl" className="page pnl-page">
          <iframe
            className="pnl-frame"
            src="pnl.html?embed=1"
            title={'P&L and reconciliation'}
            allow="web-share; clipboard-write"
          />
        </div>
      );
      break;
    default:
      e = <BillsScreen />;
  }
  return <Shell route={route}>{e}</Shell>;
}
