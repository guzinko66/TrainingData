/* Service worker: appka sa spustí aj bez internetu. Pri zmene súborov zvýš verziu V. */
const V = 'trening-supa-v2';
const FONTS = 'trening-fonts';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './config.js', './vendor/supabase.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  if (u.origin === location.origin) {
    // stránka: najprv sieť (aby prišli aktualizácie), bez siete uložená kópia
    if (r.mode === 'navigate') {
      e.respondWith(
        fetch(r).then(res => {
          const c = res.clone();
          caches.open(V).then(x => x.put('./index.html', c));
          return res;
        }).catch(() => caches.match('./index.html'))
      );
      return;
    }
    // ostatné súbory: hneď z pamäte, na pozadí sa stiahne nová verzia
    e.respondWith(caches.open(V).then(c => c.match(r).then(m => {
      const f = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => m);
      return m || f;
    })));
    return;
  }

  // písmo z Google Fonts: uložená kópia, na pozadí obnova
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(m => {
      const f = fetch(r).then(res => { c.put(r, res.clone()); return res; }).catch(() => m);
      return m || f;
    })));
  }
});
