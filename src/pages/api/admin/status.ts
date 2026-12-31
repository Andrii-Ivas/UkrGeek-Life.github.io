import type { APIRoute } from 'astro';
import { gh, ghBranch, clientIp } from '../../../lib/admin';
export const prerender = false;
export const GET: APIRoute = async ({ request }) => {
  const set = (k: string) => !!(process.env[k] || '').trim();
  let commits: { sha: string; msg: string; date: string }[] = [], pages = '—';
  try {
    const r = await gh(`commits?sha=${ghBranch()}&per_page=5`);
    if (r.ok) commits = ((await r.json()) as { sha: string; commit: { message: string; author: { date: string } } }[]).map((c) => ({ sha: c.sha.slice(0, 7), msg: c.commit.message.split('\n')[0].slice(0, 90), date: c.commit.author.date }));
    const d = await gh('deployments?environment=github-pages&per_page=1');
    if (d.ok) { const [dep] = (await d.json()) as { id: number; sha: string }[]; if (dep) { const s = await gh(`deployments/${dep.id}/statuses?per_page=1`); const [st] = s.ok ? ((await s.json()) as { state: string }[]) : []; pages = `${st?.state || '?'} · ${dep.sha.slice(0, 7)}`; } }
  } catch { /* GitHub недоступний */ }
  return new Response(JSON.stringify({ ip: clientIp(request), env: { GITHUB_TOKEN: set('GITHUB_TOKEN'), GEMINI_API_KEY: set('GEMINI_API_KEY'), ANTHROPIC_API_KEY: set('ANTHROPIC_API_KEY') }, commits, pages }), { headers: { 'Content-Type': 'application/json' } });
};
