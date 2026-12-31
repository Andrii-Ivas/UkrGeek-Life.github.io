// Зберегти або оновити підписку: адреса push від браузера і вибрані теми. Ні IP, ні імені, ні пошти.
import type { APIRoute } from 'astro';
import { kv, kvReady } from '../../../lib/push/kv';
import { cleanPrefs, cleanSub, preflight, reply, subId, type Rec } from '../../../lib/push/core';
export const prerender = false;
const MAX = 5000;
export const OPTIONS: APIRoute = ({ request }) => preflight(request);
export const POST: APIRoute = async ({ request }) => {
  if (!kvReady()) return reply(request, 503, { error: 'not configured' });
  if (Number(request.headers.get('content-length') || 0) > 4096) return reply(request, 413, { error: 'too big' });
  let b: { sub?: unknown; prefs?: unknown };
  try { b = JSON.parse((await request.text()).slice(0, 4096)); } catch { return reply(request, 400, { error: 'json' }); }
  const s = cleanSub(b.sub), p = cleanPrefs(b.prefs);
  if (!s || !p) return reply(request, 400, { error: 'invalid' });
  try {
    const id = await subId(s.endpoint);
    if (!p.topics.length) { await kv(['HDEL', 'push:subs', id]); return reply(request, 200, { ok: true, removed: true }); }
    const old = await kv<string | null>(['HGET', 'push:subs', id]);
    if (!old && (await kv<number>(['HLEN', 'push:subs'])) >= MAX) return reply(request, 507, { error: 'full' });
    const rec: Rec = { s, p, t: old ? (JSON.parse(old) as Rec).t : Date.now(), u: Date.now() };
    await kv(['HSET', 'push:subs', id, JSON.stringify(rec)]);
    return reply(request, 200, { ok: true });
  } catch { return reply(request, 503, { error: 'storage' }); }
};
