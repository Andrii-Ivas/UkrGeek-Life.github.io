import type { APIRoute } from 'astro';
import { gh, ghBranch, sameOrigin } from '../../../lib/admin';
export const prerender = false;
const PATH = 'src/data/flags.json';
const J = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json' } });
type Flags = { rain: boolean };

// GET → поточні перемикачі сайту з репозиторію
export const GET: APIRoute = async () => {
  const r = await gh(`contents/${PATH}?ref=${ghBranch()}`);
  if (!r.ok) return J({ error: `GitHub ${r.status}` }, 502);
  const f = (await r.json()) as { content: string; sha: string };
  let flags: Flags = { rain: true };
  try { flags = { ...flags, ...JSON.parse(Buffer.from(f.content, 'base64').toString('utf8')) }; } catch { /* залишаємо типові */ }
  return J({ flags, sha: f.sha });
};

// PUT {rain, sha} → коміт у main, сайт перезбирається сам
export const PUT: APIRoute = async ({ request, url }) => {
  if (!sameOrigin(request, url)) return J({ error: 'bad origin' }, 403);
  const b = (await request.json().catch(() => ({}))) as { rain?: unknown; sha?: string };
  if (typeof b.rain !== 'boolean' || !b.sha) return J({ error: 'bad request' }, 400);
  const text = JSON.stringify({ rain: b.rain }, null, 2) + '\n';
  const r = await gh(`contents/${PATH}`, { method: 'PUT', body: JSON.stringify({ message: `site: rain ${b.rain ? 'on' : 'off'} (admin)`, content: Buffer.from(text, 'utf8').toString('base64'), branch: ghBranch(), sha: b.sha }) });
  if (!r.ok) return J({ error: `GitHub ${r.status}` }, 502);
  return J({ ok: true });
};
