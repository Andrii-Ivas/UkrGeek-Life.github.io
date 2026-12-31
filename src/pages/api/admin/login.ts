import type { APIRoute } from 'astro';
import { checkPassword, clientIp, loginBlocked, loginFailed, loginOk, makeSession, sameOrigin, COOKIE } from '../../../lib/admin';
export const prerender = false;
const J = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request, url, cookies }) => {
  if (!sameOrigin(request, url)) return J({ error: 'bad origin' }, 403);
  const ip = clientIp(request);
  if (loginBlocked(ip)) return J({ error: 'Забагато спроб. Зачекай 15 хвилин.' }, 429);
  let pw = '';
  try { pw = String(((await request.json()) as { password?: string }).password || ''); } catch { /* порожній пароль */ }
  const ok = await checkPassword(pw);
  await new Promise((r) => setTimeout(r, 400 + Math.random() * 300)); // однаковий час відповіді
  if (!ok) { loginFailed(ip); return J({ error: 'Невірний пароль' }, 401); }
  loginOk(ip);
  const s = makeSession(ip);
  cookies.set(COOKIE, s.value, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: s.maxAge });
  return J({ ok: true });
};
