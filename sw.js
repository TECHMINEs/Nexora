// Network first, saved copy second. A visitor online always gets the current site;
// a visitor offline gets the pages below, plus anything else they have already opened.
const CACHE = 'nexora-v2';
const BASE = '/Nexora';
const PAGES = ['', '/design', '/rules', '/assess', '/actions', '/plan', '/weather', '/report', '/data', '/methodology'];

async function savePage(cache, path) {
  // The home page needs its slash: a redirected copy can't be served to a page load.
  const res = await fetch(BASE + (path || '/'), { cache: 'no-cache' });
  if (!res.ok || res.redirected) return;
  await cache.put(BASE + path, res.clone());
  const files = new Set((await res.text()).match(/\/Nexora\/_next\/static\/[^"'\\\s)]+/g) || []);
  await Promise.all([...files].map(async (f) => {
    if (!(await cache.match(f))) await cache.add(f).catch(() => {});
  }));
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PAGES.map((p) => savePage(c, p).catch(() => {})))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('nexora-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  const key = url.pathname.length > BASE.length + 1 ? url.pathname.replace(/\/$/, '') : BASE;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Built files carry a hash in their name, so a saved copy is always the right one.
    if (key.startsWith(BASE + '/_next/static/')) {
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    try {
      const res = await fetch(e.request);
      if (res.ok && res.type === 'basic') e.waitUntil(cache.put(key, res.clone()));
      return res;
    } catch (err) {
      const hit = await cache.match(key);
      if (hit) return hit;
      if (e.request.mode === 'navigate') {
        const home = await cache.match(BASE);
        if (home) return home;
      }
      throw err;
    }
  })());
});
