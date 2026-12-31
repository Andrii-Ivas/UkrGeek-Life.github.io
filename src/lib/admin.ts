// Серверні помічники адмінки. Працюють тільки на Vercel; усі секрети беруться з env, у репозиторії їх немає.
import { createHmac, scrypt as _scrypt, timingSafeEqual, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(_scrypt) as (p: string, s: Buffer, n: number, o: object) => Promise<Buffer>;

export const COOKIE = 'ug_admin';
const SESSION_HOURS = 8;
const env = (k: string) => (process.env[k] || '').trim();

/** Адмінка ввімкнена лише на Vercel і лише коли задані всі три змінні. */
export function adminConfigured(): boolean {
  return !!process.env.VERCEL && !!env('ADMIN_IPS') && env('ADMIN_SESSION_SECRET').length >= 32 && env('ADMIN_PASSWORD_HASH').startsWith('scrypt$');
}

/** IP відвідувача. Vercel сам перезаписує ці заголовки, підробити їх ззовні не можна. */
export function clientIp(req: Request, fallback = ''): string {
  const h = req.headers;
  const raw = h.get('x-real-ip') || h.get('x-vercel-forwarded-for') || (h.get('x-forwarded-for') || '').split(',')[0] || fallback;
  return raw.trim().replace(/^::ffff:/, '');
}

const v4 = (ip: string) => { const p = ip.split('.').map(Number); return p.length === 4 && p.every((x) => Number.isInteger(x) && x >= 0 && x <= 255) ? ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3] : null; };
/** ADMIN_IPS: список через кому, IPv4, IPv4/маска (CIDR) або точний IPv6. */
export function ipAllowed(ip: string): boolean {
  if (!ip) return false;
  return env('ADMIN_IPS').split(',').map((s) => s.trim()).filter(Boolean).some((rule) => {
    if (rule.includes(':')) return rule.toLowerCase() === ip.toLowerCase();
    const [base, bitsS] = rule.split('/'); const bits = bitsS === undefined ? 32 : Number(bitsS);
    const a = v4(ip), b = v4(base);
    if (a === null || b === null || !(bits >= 8 && bits <= 32)) return false;
    const mask = bits === 32 ? 0xffffffff : (~((1 << (32 - bits)) - 1)) >>> 0;
    return ((a & mask) >>> 0) === ((b & mask) >>> 0);
  });
}

const b64u = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const sign = (data: string) => createHmac('sha256', env('ADMIN_SESSION_SECRET')).update(data).digest('base64url');
const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Сесія підписана HMAC і привʼязана до IP: вкрадена кукі з іншої адреси не спрацює. */
export function makeSession(ip: string): { value: string; maxAge: number } {
  const maxAge = SESSION_HOURS * 3600;
  const body = b64u(JSON.stringify({ ip, exp: Date.now() + maxAge * 1000, n: randomBytes(8).toString('hex') }));
  return { value: `${body}.${sign(body)}`, maxAge };
}
export function checkSession(value: string | undefined, ip: string): boolean {
  if (!value || !adminConfigured()) return false;
  const [body, mac] = value.split('.');
  if (!body || !mac || !eq(sign(body), mac)) return false;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.ip === ip && typeof p.exp === 'number' && p.exp > Date.now(); } catch { return false; }
}

/** ADMIN_PASSWORD_HASH у форматі scrypt$N$salt$hash (генерує scripts/admin-hash.mjs). */
export async function checkPassword(pw: string): Promise<boolean> {
  const [alg, nS, saltS, hashS] = env('ADMIN_PASSWORD_HASH').split('$');
  if (alg !== 'scrypt' || !saltS || !hashS || typeof pw !== 'string' || pw.length < 1 || pw.length > 256) return false;
  const want = Buffer.from(hashS, 'base64url');
  const got = await scrypt(pw, Buffer.from(saltS, 'base64url'), want.length, { N: Number(nS) || 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Обмеження спроб входу: 5 невдалих за 15 хвилин з однієї адреси. */
const fails = new Map<string, { n: number; t: number }>();
export function loginBlocked(ip: string): boolean { const f = fails.get(ip); return !!f && f.n >= 5 && Date.now() - f.t < 15 * 60e3; }
export function loginFailed(ip: string): void { const f = fails.get(ip); const now = Date.now(); fails.set(ip, !f || now - f.t > 15 * 60e3 ? { n: 1, t: now } : { n: f.n + 1, t: now }); }
export function loginOk(ip: string): void { fails.delete(ip); }

/** POST/PUT/DELETE приймаємо тільки з нашого ж сайту (захист від CSRF разом із SameSite=Strict). */
export function sameOrigin(req: Request, url: URL): boolean {
  const o = req.headers.get('origin');
  return !!o && o === url.origin;
}

/* ---------- GitHub: записи блогу як файли в репозиторії ---------- */
const REPO = () => env('GITHUB_REPO') || 'Andrii-Ivas/UkrGeek-Life.github.io';
const BRANCH = () => env('GITHUB_BRANCH') || 'main';
export const POSTS_DIR = 'src/content/blog';
export const slugOk = (s: string) => /^[a-z0-9][a-z0-9-]{1,80}$/.test(s);

export async function gh(path: string, init: RequestInit = {}): Promise<Response> {
  const token = env('GITHUB_TOKEN');
  if (!token) return new Response(JSON.stringify({ message: 'GITHUB_TOKEN не задано' }), { status: 503 });
  return fetch(`https://api.github.com/repos/${REPO()}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'ukrgeek-admin', ...(init.headers || {}) },
  });
}
export const ghBranch = BRANCH;
