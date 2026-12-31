// PakkaBill offline cache: when online, load the latest version from the server (so updates show
// straight away) and keep a copy; when offline or the network is very slow, use the saved copy.
const CACHE = 'pakkabill-v115';
const PAGES = ['./', './pnl.html', './labels.html'];
const SHELL = [...PAGES, './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './fonts/figtree.woff2', './fonts/instrument-serif-italic.woff2'];
// Next.js names a page's scripts and styles by their content, so they are read from the saved pages.
const pageFiles = (c) => Promise.all(PAGES.map((p) => c.match(p).then((r) => r.text()))).then((all) => [...new Set(all.join(' ').match(/\/_next\/static\/[\w./~-]+\.(?:js|css|woff2)/g) || [])]);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => pageFiles(c)).then((files) => c.addAll(files))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// The page's own Next.js files (their names change with every version), sent by src/shell/startup.js.
self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'cache') return;
  const files = e.data.files.filter((u) => u.startsWith(`${self.location.origin}/_next/static/`));
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(files.map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => {}))))));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./'));
  const net = fetch(req).then((res) => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, 5000)).then(() => caches.match(req, { ignoreSearch: true }));
  e.respondWith(
    Promise.race([net, slow])
      .then((res) => res || net)
      .catch(() => saved()),
  );
});

// Phone notifications: support replies, the assistant's answers and payment updates.
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'PakkaBill', {
      body: d.body || 'You have a new message from PakkaBill support.',
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: d.tag || 'pakkabill',
      renotify: true,
      data: { url: d.url || '/#/support' },
    }),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/#/dashboard', self.location.origin);
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).pathname === url.pathname);
      if (open) return open.focus().then((c) => (c && c.navigate ? c.navigate(url.href).catch(() => c) : c));
      return self.clients.openWindow(url.href);
    }),
  );
});
