// Service worker UkrGeekLife: лише показ сповіщень. Нічого не кешує і не стежить.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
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
