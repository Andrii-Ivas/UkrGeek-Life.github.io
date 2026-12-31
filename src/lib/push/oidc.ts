// Хто може запускати розсилку: тільки workflow з цього репозиторію (GitHub OIDC, без жодного секрету),
// або той, хто знає CRON_SECRET, якщо його задано в env (наприклад, Vercel Cron).
const ISS = 'https://token.actions.githubusercontent.com';
const REPO = 'Andrii-Ivas/UkrGeek-Life.github.io';
export const AUD = 'ukrgeek-push';
const WF = `${REPO}/.github/workflows/push-cron.yml@refs/heads/main`;

type Jwk = JsonWebKey & { kid?: string };
let jwks: { at: number; keys: Jwk[] } | null = null;
async function keys(force = false) {
  if (!force && jwks && Date.now() - jwks.at < 3600e3) return jwks.keys;
  const r = await fetch(ISS + '/.well-known/jwks', { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('jwks ' + r.status);
  jwks = { at: Date.now(), keys: ((await r.json()) as { keys: Jwk[] }).keys };
  return jwks.keys;
}
const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

async function githubOk(token: string) {
  const [h, p, sig] = token.split('.'); if (!h || !p || !sig) return false;
  const head = JSON.parse(new TextDecoder().decode(b64(h))) as { alg?: string; kid?: string };
  if (head.alg !== 'RS256' || !head.kid) return false;
  let jwk = (await keys()).find((k) => k.kid === head.kid);
  if (!jwk) jwk = (await keys(true)).find((k) => k.kid === head.kid);
  if (!jwk) return false;
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(sig), new TextEncoder().encode(`${h}.${p}`))) return false;
  const c = JSON.parse(new TextDecoder().decode(b64(p))) as Record<string, unknown>;
  const t = Date.now() / 1000;
  return c.iss === ISS && c.aud === AUD && c.repository === REPO && c.ref === 'refs/heads/main' && c.workflow_ref === WF &&
    typeof c.exp === 'number' && c.exp > t && typeof c.iat === 'number' && c.iat < t + 60 && t - c.iat < 900;
}

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

export async function cronAllowed(req: Request) {
  const auth = req.headers.get('authorization') || '';
  const tok = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!tok || tok.length > 8192) return false;
  const sec = process.env.CRON_SECRET;
  if (sec && sec.length >= 16 && same(tok, sec)) return true;
  try { return await githubOk(tok); } catch { return false; }
}
