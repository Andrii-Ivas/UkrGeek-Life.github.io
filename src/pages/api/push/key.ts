// Публічний ключ VAPID для підписки в браузері. Без сховища сповіщення вимкнені.
import type { APIRoute } from 'astro';
import { kvReady } from '../../../lib/push/kv';
import { preflight, reply, vapid } from '../../../lib/push/core';
export const prerender = false;
export const OPTIONS: APIRoute = ({ request }) => preflight(request);
export const GET: APIRoute = async ({ request }) => {
  if (!kvReady()) return reply(request, 503, { error: 'not configured' });
  try { return reply(request, 200, { key: (await vapid()).publicKey }); } catch { return reply(request, 503, { error: 'storage' }); }
};
