// Service worker UkrGeekLife: сповіщення і офлайн-режим. Нічого не відстежує.
// Сторінки: спершу мережа, без неї збережена копія. Статика Astro: з кешу. Дані сервісів: мережа, а без неї останні збережені.
const V = 'ugl-v3', PAGES = V + '-pages', ASSETS = V + '-assets', DATA = V + '-data';
const PRECACHE = ['/', '/services/', '/cabinet/', '/services/energy/', '/services/safety/'];
const DATA_HOSTS = ['raw.githubusercontent.com', 'api.monobank.ua', 'api.open-meteo.com', 'services.swpc.noaa.gov', 'bank.gov.ua', 'air-quality-api.open-meteo.com'];

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(PAGES).then((c) => c.addAll(PRECACHE)).catch(() => undefined)); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (!k.startsWith(V)) await caches.delete(k);
  await self.clients.claim();
})()));

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
async function networkFirst(req, cacheName, ms) {
  const c = await caches.open(cacheName);
  try {
    // Сторінки завжди перевіряються на сервері (304, якщо не змінились), щоб після оновлення сайту не показувати стару версію
    const r = await Promise.race([fetch(req, cacheName === PAGES ? { cache: 'no-cache' } : undefined), timeout(ms)]);
    if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()).catch(() => undefined);
    return r;
  } catch (_) {
    const hit = await c.match(req, { ignoreSearch: cacheName === PAGES });
    if (hit) return hit;
    if (req.mode === 'navigate') return (await c.match('/')) || new Response('Немає звʼязку', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    throw _;
  }
}
async function cacheFirst(req) {
  const c = await caches.open(ASSETS), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => undefined); return r;
}

self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/admin')) return;
    if (u.pathname.startsWith('/_astro/') || /\.(woff2?|png|svg|ico|webp|jpg)$/.test(u.pathname)) { e.respondWith(cacheFirst(req)); return; }
    if (req.mode === 'navigate' || req.destination === 'document') { e.respondWith(networkFirst(req, PAGES, 5000)); return; }
    return;
  }
  if (u.hostname === 'cdnjs.cloudflare.com') { e.respondWith(cacheFirst(req)); return; }
  if (DATA_HOSTS.includes(u.hostname)) { e.respondWith(networkFirst(req, DATA, 7000)); return; }
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const url = typeof d.url === 'string' && d.url.startsWith('/') && !d.url.startsWith('//') ? d.url : '/services';
  e.waitUntil(self.registration.showNotification(String(d.title || 'UkrGeekLife').slice(0, 80), {
    body: String(d.body || '').slice(0, 300), icon: '/leila-eye-512.png', badge: '/favicon-48.png',
    tag: d.tag ? String(d.tag).slice(0, 40) : undefined, lang: 'uk', data: { url }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/services', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    for (const w of ws) if (w.url.startsWith(self.location.origin) && 'focus' in w) return w.navigate(url).then((x) => (x || w).focus());
    return self.clients.openWindow(url);
  }));
});
