import type { APIRoute } from 'astro';
import { sameOrigin, COOKIE } from '../../../lib/admin';
export const prerender = false;
export const POST: APIRoute = async ({ request, url, cookies }) => {
  if (!sameOrigin(request, url)) return new Response('bad origin', { status: 403 });
  cookies.delete(COOKIE, { path: '/' });
  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
};
