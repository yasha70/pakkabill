// Runs the home page: language, prices from /api/config, the Android app's version, buttons, and
// showing or hiding the page as the address changes.
import { setAddress } from '../lib/navigation';
export function startHomePage() {
  var d = document.documentElement,
    H = document.getElementById('pb-home');
  if (!H) return;
  var loaded = false;
  function acctIn() {
    try {
      var a = JSON.parse(localStorage.getItem('pb-acct') || 'null');
      return !!(a && a.token);
    } catch (e) {
      return false;
    }
  }
  function setLang(l) {
    d.classList.toggle('ph-hi', l === 'hi');
    H.setAttribute('lang', l === 'hi' ? 'hi' : 'en-IN');
    [].forEach.call(H.querySelectorAll('[data-lang]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l));
    });
  }
  function fill(c) {
    var m = Number(c.monthly) || 0,
      y = Number(c.yearly) || 0,
      t = Number(c.trialDays) || 0,
      v = {
        monthly: m.toLocaleString('en-IN'),
        yearly: y.toLocaleString('en-IN'),
        ym: Math.round(y / 12).toLocaleString('en-IN'),
        save: Math.max(0, m * 12 - y).toLocaleString('en-IN'),
        free: String(Number(c.freeBills) || 0),
        trial: String(t),
      };
    [].forEach.call(H.querySelectorAll('[data-v]'), function (e) {
      var k = e.getAttribute('data-v');
      if (v[k] != null) e.textContent = v[k];
    });
    H.querySelector('[data-save]').hidden = !(m * 12 > y);
    H.querySelector('[data-razorpay]').hidden = !c.razorpay;
    var z = c.biz || {};
    [].forEach.call(H.querySelectorAll('[data-biz]'), function (e) {
      var k = e.getAttribute('data-biz'),
        x = String(z[k] || '').trim();
      if (!x) return;
      e.textContent = x;
      e.hidden = false;
      if (k === 'email') e.href = 'mailto:' + x;
      if (k === 'phone') e.href = 'tel:' + x.replace(/[^\d+]/g, '');
    });
    H.classList.toggle('no-trial', !t);
    H.classList.toggle('all-free', !(c.enabled && c.enforce));
    [].forEach.call(H.querySelectorAll('[data-if=notrial]'), function (e) {
      e.hidden = !!t;
    });
  }
  function app(j) {
    if (!j || !j.version) return;
    var m = {
      version: String(j.version),
      size: j.size ? (j.size / 1e6).toFixed(1) + ' MB' : '',
      min: String(j.minAndroid || '').replace(/\.0$/, ''),
    };
    [].forEach.call(H.querySelectorAll('[data-a]'), function (e) {
      e.textContent = m[e.getAttribute('data-a')] || '';
    });
    var p = H.querySelector('[data-app]');
    if (p && m.size && m.min) p.hidden = false;
  }
  function load() {
    if (loaded) return;
    loaded = true;
    H.classList.toggle('is-in', acctIn());
    fetch('/download/app.json', { cache: 'no-store' })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(app)
      .catch(function () {});
    prices();
  }
  /* prices from admin: again when the visitor comes back to this tab, so a changed price shows */
  function prices() {
    fetch('/api/config', { cache: 'no-store' })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (c) {
        if (c) fill(c);
      })
      .catch(function () {});
  }
  function show(v) {
    var was = d.classList.contains('pb-home-on');
    d.classList.toggle('pb-home-on', v);
    if (v) {
      if (loaded) prices();
      load();
      if (!was) window.scrollTo(0, 0);
    } else if (was) {
      window.scrollTo(0, 0);
      try {
        sessionStorage.setItem('pb-started', '1');
      } catch (e) {}
    }
  }
  var L = 'en';
  try {
    L = localStorage.getItem('hisaab:lang') || (/^hi\b/i.test(navigator.language || '') ? 'hi' : 'en');
  } catch (e) {}
  setLang(L === 'hi' ? 'hi' : 'en');
  [].forEach.call(H.querySelectorAll('[data-year]'), function (e) {
    e.textContent = new Date().getFullYear();
  });
  H.querySelector('[data-if=notrial]').hidden = true;
  if (d.classList.contains('pb-home-on')) load();
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && d.classList.contains('pb-home-on')) prices();
  });
  /* the home page's address is plain / */
  function tidy() {
    if (location.hash === '#/home') setAddress('/');
  }
  tidy();
  window.addEventListener('hashchange', function () {
    var h = location.hash;
    if (h === '#/home' || !h) {
      show(true);
      tidy();
    } else if (/^#\//.test(h)) show(false);
  });
  H.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lang],[data-go],[data-auth],[data-pro],[data-cycle]');
    if (!b) return;
    if (b.hasAttribute('data-cycle')) {
      var cycle = b.getAttribute('data-cycle');
      H.classList.toggle('is-yearly', cycle === 'yearly');
      [].forEach.call(H.querySelectorAll('[data-cycle]'), function (x) {
        x.setAttribute('aria-pressed', String(x === b));
      });
      return;
    }
    if (b.hasAttribute('data-lang')) {
      var l = b.getAttribute('data-lang');
      setLang(l);
      try {
        localStorage.setItem('hisaab:lang', l);
      } catch (x) {}
      return;
    }
    if (b.hasAttribute('data-go')) {
      var t = document.getElementById(b.getAttribute('data-go'));
      if (t) {
        e.preventDefault();
        t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      return;
    }
    var pro = b.hasAttribute('data-pro');
    if (!window.pbAuth) {
      location.hash = '#/account';
      return;
    }
    window.pbAuth({
      mode: pro ? 'signup' : b.getAttribute('data-auth'),
      from: pro ? 'home-pro' : 'home',
      then: function () {
        if (pro && window.pbPro && !window.pbPro() && window.pbUpgrade) window.pbUpgrade('offer');
        else location.hash = '#/dashboard';
      },
    });
  });
  window.addEventListener('pb-account', function () {
    H.classList.toggle('is-in', acctIn());
  });
  /* parts fade up as they scroll in (not when the device asks for less motion); on a phone a
   "Check my profit" bar stays at the bottom once the hero's buttons are out of sight */
  if ('IntersectionObserver' in window) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      H.classList.add('ph-anim');
      var ro = new IntersectionObserver(
        function (es) {
          es.forEach(function (x) {
            if (x.isIntersecting) {
              x.target.classList.add('is-in');
              ro.unobserve(x.target);
            }
          });
        },
        { rootMargin: '0px 0px -8% 0px' },
      );
      [].forEach.call(H.querySelectorAll('.ph-rv'), function (e) {
        ro.observe(e);
      });
    }
    var S = H.querySelector('[data-sticky]'),
      hero = H.querySelector('[data-hero-cta]'),
      end = H.querySelector('[data-end]'),
      past = false,
      near = false;
    var upd = function () {
      S.classList.toggle('is-on', past && !near);
    };
    new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        past = !x.isIntersecting && x.boundingClientRect.top < 0;
      });
      upd();
    }).observe(hero);
    new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        near = x.isIntersecting || x.boundingClientRect.top < 0;
      });
      upd();
    }).observe(end);
  }
}
