// Service worker kuchařky: aplikace a data „nejdřív ze sítě, jinak z mezipaměti“, fotky z mezipaměti s obnovou na pozadí.
// Díky tomu jde nákupní seznam otevřít i v obchodě bez spojení s domácím PC.
const CACHE = 'kucharka-v2';
const SHELL = ['./', './index.html', './app.js', './styles.css', './data.js', './manifest.webmanifest', './ikona-192.png', './ikona-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const obrazek = /\.(jpe?g|png|svg)$/i.test(url.pathname);
  if (obrazek) {
    // z mezipaměti hned, na pozadí se stáhne čerstvá verze (vyměněné fotky se tak projeví při další návštěvě)
    const cerstva = fetch(req).then((res) => { if (res.ok) { const k = res.clone(); caches.open(CACHE).then((c) => c.put(req, k)); } return res; });
    e.respondWith(caches.match(req).then((hit) => { if (hit) { e.waitUntil(cerstva.catch(() => {})); return hit; } return cerstva; }));
    return;
  }
  e.respondWith(fetch(req).then((res) => { if (res.ok) { const k = res.clone(); caches.open(CACHE).then((c) => c.put(req, k)); } return res; }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))));
});
