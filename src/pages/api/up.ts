// Тест швидкості вивантаження: читає тіло запиту і викидає його. Нічого не зберігає і не пише в журнали.
import type { APIRoute } from 'astro';
import { cors } from '../../lib/cors';
export const prerender = false;
const MAX = 4 * 1024 * 1024; // межа тіла запиту на Vercel близько 4,5 МБ
export const OPTIONS: APIRoute = ({ request }) => new Response(null, { status: 204, headers: cors(request, 'POST, OPTIONS') });
export const POST: APIRoute = async ({ request }) => {
  let n = 0;
  try {
    const r = request.body?.getReader();
    if (r) for (;;) { const { done, value } = await r.read(); if (done) break; n += value.byteLength; if (n > MAX) { await r.cancel(); break; } }
  } catch { /* клієнт обірвав з'єднання */ }
  return new Response(JSON.stringify({ bytes: n }), { headers: { ...cors(request, 'POST, OPTIONS'), 'content-type': 'application/json', 'cache-control': 'no-store', 'timing-allow-origin': '*' } });
};
