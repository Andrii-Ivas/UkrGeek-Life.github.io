// Сховище підписок: Upstash Redis через REST (безкоштовний план, підключається у Vercel → Storage).
// Змінні Vercel додає сам: KV_REST_API_URL і KV_REST_API_TOKEN (або UPSTASH_REDIS_REST_URL / _TOKEN).
type Arg = string | number;
const conf = () => {
  const e = process.env;
  const url = e.KV_REST_API_URL || e.UPSTASH_REDIS_REST_URL, token = e.KV_REST_API_TOKEN || e.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
};
export const kvReady = () => !!conf();

export async function kv<T = unknown>(cmd: Arg[]): Promise<T> {
  const c = conf(); if (!c) throw new Error('kv not configured');
  const r = await fetch(c.url, { method: 'POST', headers: { authorization: `Bearer ${c.token}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(5000) });
  const d = await r.json() as { result?: T; error?: string };
  if (!r.ok || d.error) throw new Error('kv ' + (d.error || r.status));
  return d.result as T;
}

// HGETALL повертає плоский масив [поле, значення, ...]
export async function hgetall(key: string): Promise<Record<string, string>> {
  const a = await kv<string[]>(['HGETALL', key]) || [];
  const o: Record<string, string> = {};
  for (let i = 0; i + 1 < a.length; i += 2) o[a[i]] = a[i + 1];
  return o;
}
