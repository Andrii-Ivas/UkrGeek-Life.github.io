// Instagram Андрія з /api/ig: фото в Медіа → Фото, reels у вкладку відео INSTAGRAM.
// Картинки йдуть через сервер сайту; відео з серверів Instagram вантажиться лише після натискання.
import { API } from './api';
export type IgItem = { id: string; t: 'img' | 'video' | 'album'; ts: string; link: string; cap: string; mp4?: string; acc: string };
const TTL = 20 * 6e4;
export async function igList(acc: 'photo' | 'life'): Promise<IgItem[] | null> {
  const k = 'ug-ig-' + acc;
  try { const c = JSON.parse(sessionStorage.getItem(k) || 'null'); if (c && Date.now() - c.at < TTL) return c.items; } catch { /* */ }
  try {
    const r = await fetch(`${API}/api/ig?acc=${acc}`, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) return null;
    const d = await r.json() as { items?: Omit<IgItem, 'acc'>[] };
    const items = (d.items || []).map((x) => ({ ...x, acc }));
    try { sessionStorage.setItem(k, JSON.stringify({ at: Date.now(), items })); } catch { /* */ }
    return items;
  } catch { return null; }
}
export const igImg = (it: Pick<IgItem, 'acc' | 'id'>) => `${API}/api/ig?acc=${it.acc}&img=${it.id}`;
export async function igReels(): Promise<IgItem[] | null> {
  const [a, b] = await Promise.all([igList('photo'), igList('life')]);
  if (!a && !b) return null;
  return [...(a || []), ...(b || [])].filter((x) => x.t === 'video' && x.mp4).sort((x, y) => y.ts.localeCompare(x.ts));
}
