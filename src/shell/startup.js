// Once per page load: fonts, the offline worker and lasting storage.
import { device } from '../lib/files';
import { keepStorage } from '../store/storage';

function addGoogleFonts() {
  if (!navigator.onLine || document.getElementById('pb-gfonts')) return;
  const link = document.createElement('link');
  link.id = 'pb-gfonts';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Hind:wght@400;500;600;700&family=Teko:wght@500;600&display=swap';
  document.head.appendChild(link);
}

// The built-in fonts come with the styles; Google's copy is used only when they do not load.
if (document.fonts?.load) {
  Promise.all([document.fonts.load("600 20px 'PB Teko'"), document.fonts.load("400 16px 'PB Hind'")])
    .then(([teko, hind]) => {
      if (!teko.length || !hind.length || [...teko, ...hind].some((f) => f.status !== 'loaded')) addGoogleFonts();
    })
    .catch(addGoogleFonts);
}

// Next.js names its files by their content, so sw.js cannot list them: the page tells it what it
// loaded, and the app opens offline after the very first visit.
async function startOfflineWorker() {
  await navigator.serviceWorker.register('/sw.js');
  const { active } = await navigator.serviceWorker.ready;
  const files = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(`${location.origin}/_next/static/`));
  active?.postMessage({ type: 'cache', files: [...new Set(files)] });
}

if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production' && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const start = () => startOfflineWorker().catch(() => {});
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

if (device.standalone) keepStorage();
