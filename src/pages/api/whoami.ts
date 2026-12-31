// Справжня IP-адреса і геодані відвідувача з заголовків Vercel. Нічого не зберігається.
import type { APIRoute } from 'astro';

export const prerender = false;

const dec = (v: string | null): string => {
  try { return v ? decodeURIComponent(v) : ''; } catch { return v ?? ''; }
};

export const GET: APIRoute = ({ request, clientAddress }) => {
  const h = request.headers;
  const ip = (h.get('x-real-ip') || (h.get('x-forwarded-for') || '').split(',')[0] || clientAddress || '').trim();
  return new Response(JSON.stringify({
    ip,
    city: dec(h.get('x-vercel-ip-city')),
    region: dec(h.get('x-vercel-ip-country-region')),
    country: dec(h.get('x-vercel-ip-country')),
    lat: h.get('x-vercel-ip-latitude'),
    lon: h.get('x-vercel-ip-longitude'),
    tz: dec(h.get('x-vercel-ip-timezone'))
  }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
};
