// Тестове сповіщення на цей пристрій, не частіше раза на хвилину.
import type { APIRoute } from 'astro';
import { kv, kvReady } from '../../../lib/push/kv';
import { preflight, push, reply, subId, type Rec } from '../../../lib/push/core';
export const prerender = false;
export const OPTIONS: APIRoute = ({ request }) => preflight(request);
export const POST: APIRoute = async ({ request }) => {
  if (!kvReady()) return reply(request, 503, { error: 'not configured' });
  let b: { endpoint?: unknown };
  try { b = JSON.parse((await request.text()).slice(0, 2048)); } catch { return reply(request, 400, { error: 'json' }); }
  if (typeof b.endpoint !== 'string' || b.endpoint.length > 1024) return reply(request, 400, { error: 'invalid' });
  try {
    const id = await subId(b.endpoint);
    const raw = await kv<string | null>(['HGET', 'push:subs', id]);
    if (!raw) return reply(request, 404, { error: 'not subscribed' });
    if (!(await kv<string | null>(['SET', `push:t:${id}`, '1', 'NX', 'EX', 60]))) return reply(request, 429, { error: 'wait' });
    const code = await push((JSON.parse(raw) as Rec).s, { title: 'UkrGeekLife: сповіщення працюють', body: 'Так виглядатимуть нагадування. Вимкнути їх можна на сторінці «Сповіщення».', url: '/services/notify', tag: 'test', ttl: 300 });
    if (code === 404 || code === 410) { await kv(['HDEL', 'push:subs', id]); return reply(request, 410, { error: 'expired' }); }
    return reply(request, code >= 200 && code < 300 ? 200 : 502, { ok: code >= 200 && code < 300, code });
  } catch { return reply(request, 503, { error: 'storage' }); }
};
