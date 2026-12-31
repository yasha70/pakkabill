// Before the page is painted: without a login, the app's login page instead; its language; and the look without a header when the app shows it in a frame.
export const EMBED_SCRIPT =
  "(function () { document.documentElement.lang = 'en-IN'; try { if (/[?&]embed=1(&|$)/.test(location.search)) document.documentElement.classList.add('embed'); var a = JSON.parse(localStorage.getItem('pb-acct') || 'null'); if (!(a && a.token)) (window.top || window).location.replace('/#/' + (/labels/.test(location.pathname) ? 'labels' : 'pnl')); } catch (e) { /* ignore */ } })();";
