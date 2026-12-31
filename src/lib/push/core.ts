// Спільне для сповіщень: перевірка даних з браузера, ключі VAPID, CORS, київський час, надсилання.
import { generateVAPIDKeys, sendNotification, type PushSubscription } from 'web-push';
import { kv } from './kv';

export const TOPICS = ['fx', 'grid', 'solar', 'weather', 'kp', 'silence', 'fop', 'util', 'kit'] as const;
export type Topic = typeof TOPICS[number];
export type Prefs = {
  topics: Topic[];
  fx?: { cur: '840' | '978'; dir: '>' | '<'; v: number }[];
  grid?: { file: string; name: string };
  city?: { name: string; lat: number; lon: number };
  kw?: number;
  fop?: '1' | '2' | '3';
  util?: number;
  kit?: number;
};
export type Rec = { s: PushSubscription; p: Prefs; t: number; u: number };

const ORIGINS = new Set(['https://ukrgeek-life.pp.ua', 'https://www.ukrgeek-life.pp.ua', 'https://ukr-geek-life.vercel.app']);
export function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  const h: Record<string, string> = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin' };
  if (ORIGINS.has(o)) { h['access-control-allow-origin'] = o; h['access-control-allow-methods'] = 'GET, POST, OPTIONS'; h['access-control-allow-headers'] = 'content-type'; h['access-control-max-age'] = '86400'; }
  return h;
}
export const reply = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: cors(req) });
export const preflight = (req: Request) => new Response(null, { status: 204, headers: cors(req) });

// Приймаємо лише справжні сервіси push: інакше сервер можна змусити стукати куди завгодно.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/, /^push\.api\.chrome\.google\.com$/];
const b64u = (s: unknown, min: number, max: number) => typeof s === 'string' && s.length >= min && s.length <= max && /^[A-Za-z0-9_-]+=*$/.test(s);
export function cleanSub(x: unknown): PushSubscription | null {
  const s = x as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1024) return null;
  let u: URL; try { u = new URL(s.endpoint); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || !PUSH_HOSTS.some((r) => r.test(u.hostname))) return null;
  if (!b64u(s.keys?.p256dh, 80, 100) || !b64u(s.keys?.auth, 16, 32)) return null;
  return { endpoint: u.href, keys: { p256dh: s.keys!.p256dh as string, auth: s.keys!.auth as string } };
}

const txt = (s: unknown, n: number) => typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '';
const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined;
export function cleanPrefs(x: unknown): Prefs | null {
  const p = x as Record<string, unknown>;
  if (!p || !Array.isArray(p.topics)) return null;
  const topics = [...new Set(p.topics.filter((t): t is Topic => (TOPICS as readonly string[]).includes(t as string)))];
  const out: Prefs = { topics };
  if (Array.isArray(p.fx)) out.fx = p.fx.slice(0, 6).map((t) => t as Record<string, unknown>).filter((t) => (t.cur === '840' || t.cur === '978') && (t.dir === '>' || t.dir === '<') && num(t.v, 1, 1000)).map((t) => ({ cur: t.cur as '840' | '978', dir: t.dir as '>' | '<', v: Math.round((t.v as number) * 100) / 100 }));
  const g = p.grid as Record<string, unknown> | undefined;
  if (g && typeof g.file === 'string' && /^[a-z_]{2,30}\/[\d.]{1,8}\.json$/.test(g.file)) out.grid = { file: g.file, name: txt(g.name, 60) };
  const c = p.city as Record<string, unknown> | undefined;
  if (c && num(c.lat, 44, 53) !== undefined && num(c.lon, 22, 41) !== undefined) out.city = { name: txt(c.name, 60) || 'твоє місто', lat: Math.round((c.lat as number) * 100) / 100, lon: Math.round((c.lon as number) * 100) / 100 };
  const kw = num(p.kw, 0.1, 100); if (kw) out.kw = Math.round(kw * 10) / 10;
  if (p.fop === '1' || p.fop === '2' || p.fop === '3') out.fop = p.fop;
  const ut = num(p.util, 1, 28); if (ut) out.util = Math.round(ut);
  const kit = num(p.kit, 1.6e12, Date.now() + 864e5); if (kit) out.kit = Math.round(kit);
  if (JSON.stringify(out).length > 2048) return null;
  return out;
}

export async function subId(endpoint: string) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)));
  return [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Ключі VAPID: з env, якщо задані; інакше сервер сам створює пару один раз і тримає її в сховищі.
let keys: { publicKey: string; privateKey: string } | null = null;
export async function vapid() {
  if (keys) return keys;
  const e = process.env;
  if (e.VAPID_PUBLIC_KEY && e.VAPID_PRIVATE_KEY) return (keys = { publicKey: e.VAPID_PUBLIC_KEY, privateKey: e.VAPID_PRIVATE_KEY });
  let raw = await kv<string | null>(['GET', 'push:vapid']);
  if (!raw) { await kv(['SET', 'push:vapid', JSON.stringify(generateVAPIDKeys()), 'NX']); raw = await kv<string | null>(['GET', 'push:vapid']); }
  const k = JSON.parse(raw!) as { publicKey: string; privateKey: string };
  return (keys = k);
}

export type Msg = { title: string; body: string; url: string; tag: string; ttl: number; urgency?: 'normal' | 'high' };
// Повертає HTTP-статус сервісу push або 0, якщо мережа не відповіла.
export async function push(sub: PushSubscription, m: Msg): Promise<number> {
  const k = await vapid();
  try {
    const r = await sendNotification(sub, JSON.stringify({ title: m.title, body: m.body, url: m.url, tag: m.tag }), {
      TTL: m.ttl, urgency: m.urgency || 'normal', vapidDetails: { subject: 'https://ukrgeek-life.pp.ua', publicKey: k.publicKey, privateKey: k.privateKey }
    });
    return r.statusCode;
  } catch (err) { return (err as { statusCode?: number }).statusCode || 0; }
}

// Київський час без залежностей: дата, хвилини від півночі, день тижня
export function kyiv(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  const y = +p.year, m = +p.month, day = +p.day;
  return { y, m, d: day, ymd: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
export const ymdPlus = (ymd: string, n: number) => { const t = new Date(ymd + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
