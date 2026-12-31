import type { APIRoute } from 'astro';
import { gh, ghBranch, POSTS_DIR, sameOrigin, slugOk } from '../../../lib/admin';
export const prerender = false;
const J = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json' } });
const fail = async (r: Response) => J({ error: ((await r.json().catch(() => ({}))) as { message?: string }).message || `GitHub ${r.status}` }, r.status === 404 ? 404 : 502);

// GET /api/admin/posts → список; ?slug=x → один запис
export const GET: APIRoute = async ({ url }) => {
  const slug = url.searchParams.get('slug');
  if (slug) {
    if (!slugOk(slug)) return J({ error: 'bad slug' }, 400);
    const r = await gh(`contents/${POSTS_DIR}/${slug}.md?ref=${ghBranch()}`);
    if (!r.ok) return fail(r);
    const f = (await r.json()) as { content: string; sha: string };
    return J({ slug, sha: f.sha, text: Buffer.from(f.content, 'base64').toString('utf8') });
  }
  const r = await gh(`contents/${POSTS_DIR}?ref=${ghBranch()}`);
  if (!r.ok) return r.status === 404 ? J({ posts: [] }) : fail(r);
  const list = (await r.json()) as { name: string; sha: string }[];
  return J({ posts: list.filter((f) => f.name.endsWith('.md')).map((f) => ({ slug: f.name.replace(/\.md$/, ''), sha: f.sha })).sort((a, b) => b.slug.localeCompare(a.slug)) });
};

// PUT {slug, text, sha?} → створити або оновити (коміт у main, сайт перезбереться сам)
export const PUT: APIRoute = async ({ request, url }) => {
  if (!sameOrigin(request, url)) return J({ error: 'bad origin' }, 403);
  const b = (await request.json().catch(() => ({}))) as { slug?: string; text?: string; sha?: string };
  if (!b.slug || !slugOk(b.slug)) return J({ error: 'Назва файлу: латиниця, цифри, дефіс' }, 400);
  if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 200_000) return J({ error: 'Порожній або завеликий текст' }, 400);
  if (!/^---\n[\s\S]*?\ntitle:/.test(b.text)) return J({ error: 'Потрібен заголовок: блок --- з полем title: на початку' }, 400);
  const r = await gh(`contents/${POSTS_DIR}/${b.slug}.md`, { method: 'PUT', body: JSON.stringify({ message: `blog: ${b.sha ? 'update' : 'add'} ${b.slug} (admin)`, content: Buffer.from(b.text, 'utf8').toString('base64'), branch: ghBranch(), ...(b.sha ? { sha: b.sha } : {}) }) });
  if (!r.ok) return fail(r);
  const d = (await r.json()) as { content: { sha: string }; commit: { sha: string } };
  return J({ ok: true, sha: d.content.sha, commit: d.commit.sha.slice(0, 7) });
};

// DELETE {slug, sha}
export const DELETE: APIRoute = async ({ request, url }) => {
  if (!sameOrigin(request, url)) return J({ error: 'bad origin' }, 403);
  const b = (await request.json().catch(() => ({}))) as { slug?: string; sha?: string };
  if (!b.slug || !slugOk(b.slug) || !b.sha) return J({ error: 'bad request' }, 400);
  const r = await gh(`contents/${POSTS_DIR}/${b.slug}.md`, { method: 'DELETE', body: JSON.stringify({ message: `blog: delete ${b.slug} (admin)`, sha: b.sha, branch: ghBranch() }) });
  if (!r.ok) return fail(r);
  return J({ ok: true });
};
