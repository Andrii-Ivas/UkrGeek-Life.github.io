// Вимкнути сповіщення і стерти все, що сервер знав про цю підписку.
import type { APIRoute } from 'astro';
import { kv, kvReady } from '../../../lib/push/kv';
import { preflight, reply, subId } from '../../../lib/push/core';
export const prerender = false;
export const OPTIONS: APIRoute = ({ request }) => preflight(request);
export const POST: APIRoute = async ({ request }) => {
  if (!kvReady()) return reply(request, 503, { error: 'not configured' });
  let b: { endpoint?: unknown };
  try { b = JSON.parse((await request.text()).slice(0, 2048)); } catch { return reply(request, 400, { error: 'json' }); }
  if (typeof b.endpoint !== 'string' || b.endpoint.length > 1024) return reply(request, 400, { error: 'invalid' });
  try {
    const id = await subId(b.endpoint);
    await kv(['HDEL', 'push:subs', id]);
    return reply(request, 200, { ok: true });
  } catch { return reply(request, 503, { error: 'storage' }); }
};
