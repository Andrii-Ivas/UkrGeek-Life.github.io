// Instagram на сайті: фото і reels Андрія через Instagram API with Instagram Login (безкоштовно).
// Env у Vercel: IG_TOKEN (довгий токен акаунта andrii_photographer), за бажанням IG_TOKEN_LIFE (другий акаунт).
// Токен живе 60 днів; сервер сам оновлює його раз на тиждень і тримає в Upstash Redis (ig:tok:<acc>).
// Картинки віддаємо через цей сервер, щоб браузер відвідувача не ходив до Meta, поки він сам не ввімкне відео.
import type { APIRoute } from 'astro';
import { kv, kvReady } from '../../lib/push/kv';
import { cors, withCors } from '../../lib/cors';

export const prerender = false;

const V = 'v26.0';
const ACC: Record<string, string> = { photo: 'IG_TOKEN', life: 'IG_TOKEN_LIFE' };
const WEEK = 7 * 864e5;
type Raw = { id: string; media_type: string; media_url?: string; thumbnail_url?: string; permalink?: string; timestamp?: string; caption?: string };
export type Item = { id: string; t: 'img' | 'video' | 'album'; ts: string; link: string; cap: string; mp4?: string };

const mem = new Map<string, { at: number; raw: Raw[] }>();
const json = (status: number, body: unknown, cache = 'no-store') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache } });

async function token(acc: string): Promise<string | null> {
  const env = process.env[ACC[acc]];
  if (!kvReady()) return env || null;
  let saved: { t: string; at: number } | null = null;
  try { saved = JSON.parse((await kv<string | null>(['GET', 'ig:tok:' + acc])) || 'null'); } catch { /* */ }
  const cur = saved?.t || env; if (!cur) return null;
  if (!saved || Date.now() - saved.at > WEEK) {
    try {
      const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(cur)}`, { signal: AbortSignal.timeout(8000) });
      const d = await r.json() as { access_token?: string };
      if (r.ok && d.access_token) { await kv(['SET', 'ig:tok:' + acc, JSON.stringify({ t: d.access_token, at: Date.now() })]); return d.access_token; }
      if (!saved) await kv(['SET', 'ig:tok:' + acc, JSON.stringify({ t: cur, at: Date.now() - WEEK + 864e5 })]); // молодий токен: спробувати завтра
    } catch { /* лишаємо поточний */ }
  }
  return cur;
}

async function media(acc: string): Promise<Raw[] | null> {
  const m = mem.get(acc); if (m && Date.now() - m.at < 15 * 6e4) return m.raw;
  if (kvReady()) { try { const c = await kv<string | null>(['GET', 'ig:media:' + acc]); if (c) { const raw = JSON.parse(c) as Raw[]; mem.set(acc, { at: Date.now(), raw }); return raw; } } catch { /* */ } }
  const t = await token(acc); if (!t) return null;
  const who = process.env[ACC[acc] + '_USER'] || 'me';
  const get = (fields: string) => fetch(`https://graph.instagram.com/${V}/${who}/media?fields=${fields}&limit=48&access_token=${encodeURIComponent(t)}`, { signal: AbortSignal.timeout(10000) });
  let r = await get('id,media_type,media_url,thumbnail_url,permalink,timestamp,caption');
  if (r.status === 400) r = await get('id,media_type,media_url,thumbnail_url,permalink,timestamp'); // підпис доступний не всім типам доступу
  if (!r.ok) return null;
  const raw = ((await r.json()) as { data?: Raw[] }).data || [];
  mem.set(acc, { at: Date.now(), raw });
  if (kvReady()) { try { await kv(['SET', 'ig:media:' + acc, JSON.stringify(raw), 'EX', 1800]); } catch { /* */ } }
  return raw;
}

const okLink = (u?: string) => !!u && /^https:\/\/www\.instagram\.com\//.test(u);
const okCdn = (u?: string) => { try { const h = new URL(u!).hostname; return u!.startsWith('https://') && (h.endsWith('.cdninstagram.com') || h.endsWith('.fbcdn.net')); } catch { return false; } };

export const OPTIONS: APIRoute = ({ request }) => new Response(null, { status: 204, headers: cors(request, 'GET, OPTIONS') });

export const GET: APIRoute = async ({ request, url }) => {
  const acc = url.searchParams.get('acc') || 'photo';
  if (!(acc in ACC)) return withCors(request, json(400, { error: 'acc' }));
  if (!process.env[ACC[acc]]) return withCors(request, json(503, { error: 'not connected' }, 'public, max-age=300'));
  const raw = await media(acc).catch(() => null);
  if (!raw) return withCors(request, json(502, { error: 'instagram unavailable' }, 'public, max-age=120'));

  // Картинка через сервер: лише для медіа з нашого списку, тож це не відкритий проксі
  const img = url.searchParams.get('img');
  if (img) {
    const it = /^\d{5,30}$/.test(img) ? raw.find((x) => x.id === img) : undefined;
    const src = it && (it.media_type === 'VIDEO' ? it.thumbnail_url : it.media_url || it.thumbnail_url);
    if (!src || !okCdn(src)) return new Response('Not found', { status: 404 });
    const r = await fetch(src, { signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!r || !r.ok || !(r.headers.get('content-type') || '').startsWith('image/')) return new Response('Bad gateway', { status: 502 });
    return new Response(r.body, { headers: { 'content-type': r.headers.get('content-type')!, 'cache-control': 'public, max-age=86400, s-maxage=86400, immutable', 'x-content-type-options': 'nosniff' } });
  }

  const items: Item[] = raw.filter((x) => okLink(x.permalink)).map((x) => ({
    id: x.id,
    t: x.media_type === 'VIDEO' ? 'video' : x.media_type === 'CAROUSEL_ALBUM' ? 'album' : 'img',
    ts: x.timestamp || '',
    link: x.permalink!,
    cap: (x.caption || '').replace(/\s+/g, ' ').trim().slice(0, 160),
    ...(x.media_type === 'VIDEO' && okCdn(x.media_url) ? { mp4: x.media_url } : {})
  }));
  return withCors(request, json(200, { acc, items }, 'public, max-age=600, s-maxage=1800, stale-while-revalidate=86400'));
};
