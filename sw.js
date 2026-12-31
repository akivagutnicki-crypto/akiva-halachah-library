/* Offline: the app shell is cached on install; every page, note file and source you open is kept for offline reading. */
const V = 'hl-v182';
const SHELL = ['./', 'index.html', 'style.css', 'style.css?v=97', 'app.js', 'app.js?v=tz5', 'sa-audio.js?v=2', 'ah-audio.js?v=3', 'harav-audio.js?v=1', 'hefont.js?v=1', 'src.js', 'tos.js', 'tos.js?v=gaps1', 'kiddushin-audio.js?v=inline1', 'kiddushin-audio.css?v=inline1', 'etb.js', 'etb.js?v=daf8', 'shiurim3.js?v=9', 'mb-audio.js?v=4', 'mb-audio.css?v=hr2', 'torahcloud-panel.js', 'data/tos/index.json', 'data/etb/index.json', 'data/toc.json', 'manifest.webmanifest', 'icons/icon-192.png?v=ayin', 'data/catalog.json', 'data/mafteach/index.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^hl-v\d+(?:-|$)/.test(k) && k !== V && !k.startsWith(V + '-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && (u.pathname.includes('/data/conn/') || u.pathname.includes('/data/tos/') || u.pathname.includes('/data/etb/') || u.pathname.includes('/data/pages/ah-') || u.pathname.includes('/data/pages/harav-'))) {
    // the links between the works, the Aruch HaShulchan "Corresponds to" notes, and the Rashi and Tosafos masechtos (rebuilt when a Word file replaces a text copy) are still being corrected: fetch them fresh, keep a copy for offline reading
    e.respondWith(caches.open(V + '-data').then(c => fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => c.match(e.request))));   // no-cache: ask the server each time, so a rebuild shows at once
    return;
  }
  if (u.origin === location.origin && u.pathname.includes('/data/') && u.pathname.endsWith('.gz')) {
    // data files never change under the same name within a version: cache first
    e.respondWith(caches.open(V + '-data').then(async c => { const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  if (u.origin === location.origin) {
    // shell: network first so updates arrive, cache when offline
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) caches.open(V).then(c => c.put(e.request, r.clone())); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
    return;
  }
  if (u.hostname === 'www.sefaria.org' && u.pathname.startsWith('/api/')) {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) caches.open(V + '-sefaria').then(c => c.put(e.request, r.clone())); return r; }).catch(() => caches.match(e.request)));
  }
});
