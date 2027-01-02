// Sparar sidan i enheten så att den fungerar utan internet. Nätet först, annars kopian.
const CACHE = 'giv-spel-9';
const FILER = ['./', 'index.html', 'spel.css', 'app.js', 'gemensamt.js', 'bilder.js', 'holdem.js', 'solo.js', 'sallskap.js', 'kortbord.js', 'crazy.js', 'chicago.js', 'brade.js', 'backgammon.js', 'klondike.js', 'klondike-bord.js', 'givar.js', 'mahjong.js', 'mahjong-bord.js', 'brickor.js', 'motor.js', 'ai.js', 'tips.js', 'intro.js', 'grunder.js', 'nat.js', 'koppling/', 'koppling/index.html', 'koppling/stil.css', 'koppling/app.js', 'koppling/koppling.js', 'lib/qrcode.js', 'lib/jsqr.js', 'manifest.webmanifest', 'icons/180.png', 'icons/512.png', 'fonts/familjen-grotesk-latin-wght-normal.woff2'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILER)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('giv-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const sparad = () => cache.match(e.request, { ignoreSearch: true });
    try {
      const svar = await Promise.race([fetch(e.request, { cache: 'no-cache' }), new Promise((_, nej) => setTimeout(() => nej(new Error('långsamt')), 4000))]);
      if (svar.ok) cache.put(e.request, svar.clone());
      return svar;
    } catch {
      return (await sparad()) || fetch(e.request);
    }
  })());
});
