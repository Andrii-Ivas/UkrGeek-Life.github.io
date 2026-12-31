import { defineMiddleware } from 'astro:middleware';
import { adminConfigured, clientIp, ipAllowed, checkSession, COOKIE } from './lib/admin';

const HIDDEN = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
const OPEN = new Set(['/admin/login', '/api/admin/login']);

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.isPrerendered) return next();
  const p = ctx.url.pathname.replace(/\/+$/, '') || '/';
  if (!(p === '/admin' || p.startsWith('/admin/') || p.startsWith('/api/admin'))) return next();

  // 1) адмінка вимкнена, поки не задані env, і невидима з чужих IP: відповідаємо 404, наче її немає
  if (!adminConfigured()) return HIDDEN();
  const ip = clientIp(ctx.request);
  if (!ipAllowed(ip)) return HIDDEN();

  // 2) вхід за паролем, далі підписана сесія
  if (!OPEN.has(p) && !checkSession(ctx.cookies.get(COOKIE)?.value, ip)) {
    return p.startsWith('/api/') ? new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } }) : ctx.redirect('/admin/login', 302);
  }
  const res = await next();
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('X-Frame-Options', 'DENY');
  return res;
});
