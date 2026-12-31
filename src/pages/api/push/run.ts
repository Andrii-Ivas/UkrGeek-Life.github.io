// Розсилка: запускає GitHub Actions кожні 15 хвилин (див. .github/workflows/push-cron.yml).
// Тягне спільні дані один раз на запуск, вирішує, кому що надіслати, і памʼятає надіслане, щоб не повторювати.
import type { APIRoute } from 'astro';
import { hgetall, kv, kvReady } from '../../../lib/push/kv';
import { kyiv, push, reply, ymdPlus, type Rec } from '../../../lib/push/core';
import { cityKey, due, EVENING, type GridDay, type Out, type Shared, type WxDaily } from '../../../lib/push/rules';
import { cronAllowed } from '../../../lib/push/oidc';
export const prerender = false;

const get = async <T>(url: string): Promise<T | undefined> => {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(6000) }); return r.ok ? await r.json() as T : undefined; } catch { return undefined; }
};
const KEEP = 8 * 864e5;

async function run(request: Request) {
  if (!(await cronAllowed(request))) return reply(request, 401, { error: 'unauthorized' });
  if (!kvReady()) return reply(request, 503, { error: 'not configured' });

  const now = kyiv(), tomorrow = ymdPlus(now.ymd, 1);
  const raw = await hgetall('push:subs'), sent = await hgetall('push:sent');
  const recs: { id: string; r: Rec }[] = [];
  for (const [id, v] of Object.entries(raw)) { try { recs.push({ id, r: JSON.parse(v) as Rec }); } catch { /* пошкоджений запис пропускаємо */ } }
  const has = (r: Rec, t: string) => (r.p.topics as string[]).includes(t);

  // Вечірня перевірка погоди, сонця і бур: раз на вечір для кожної підписки
  const eve = new Set(EVENING(now.min) ? recs.filter(({ id, r }) => !sent[`${id}|eve:${tomorrow}`] && (has(r, 'weather') || has(r, 'solar') || has(r, 'kp'))).map(({ id }) => id) : []);

  const s: Shared = { now, grid: {}, wx: {} };
  const jobs: Promise<void>[] = [];
  if (recs.some(({ r }) => has(r, 'fx') && r.p.fx?.length)) jobs.push(get<{ currencyCodeA: number; currencyCodeB: number; rateBuy?: number; rateSell?: number }[]>('https://api.monobank.ua/bank/currency').then((a) => {
    const pick = (c: number) => a?.find((x) => x.currencyCodeA === c && x.currencyCodeB === 980);
    const u = pick(840), e = pick(978);
    if (u?.rateBuy && u.rateSell && e?.rateBuy && e.rateSell) s.fx = { '840': { buy: u.rateBuy, sell: u.rateSell }, '978': { buy: e.rateBuy, sell: e.rateSell } };
  }));
  for (const f of new Set(recs.filter(({ r }) => has(r, 'grid') && r.p.grid).map(({ r }) => r.p.grid!.file)))
    jobs.push(get<{ days: GridDay[] }>('https://raw.githubusercontent.com/Svitlobot-official/timetables/main/' + f).then((d) => { s.grid[f] = d?.days; }));
  const cities = new Map(recs.filter(({ id, r }) => eve.has(id) && r.p.city && (has(r, 'weather') || has(r, 'solar'))).map(({ r }) => [cityKey(r.p.city!), r.p.city!]));
  for (const [k, c] of [...cities].slice(0, 200))
    jobs.push(get<{ daily: WxDaily }>(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&timezone=Europe%2FKyiv&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,shortwave_radiation_sum&forecast_days=2`).then((d) => { s.wx[k] = d?.daily; }));
  let kpOk = false;
  if ([...eve].some((id) => has(recs.find((x) => x.id === id)!.r, 'kp'))) jobs.push(get<{ time_tag: string; kp: number }[]>('https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json').then((a) => {
    if (!Array.isArray(a)) return;
    kpOk = true;
    const vals = a.filter((x) => typeof x.kp === 'number' && kyiv(new Date(x.time_tag.replace(' ', 'T') + 'Z')).ymd === tomorrow).map((x) => x.kp);
    if (!vals.length) { kpOk = false; return; }
    const max = Math.max(...vals);
    s.kpTomorrow = { max, g: max >= 9 ? 'G5' : max >= 8 ? 'G4' : max >= 7 ? 'G3' : max >= 6 ? 'G2' : 'G1' };
  }));
  await Promise.all(jobs);

  // Що кому надіслати
  const queue: { id: string; r: Rec; m: Out }[] = [], newSent: (string | number)[] = [], drop: string[] = [];
  for (const { id, r } of recs) {
    const evening = eve.has(id);
    const view: Shared = evening ? s : { ...s, wx: {}, kpTomorrow: undefined };
    const { msgs, rearm } = due(r, view);
    for (const k of rearm) if (sent[`${id}|${k}`]) drop.push(`${id}|${k}`);
    msgs.filter((m) => !sent[`${id}|${m.key}`]).sort((a, b) => +(b.urgency === 'high') - +(a.urgency === 'high')).slice(0, 3).forEach((m) => queue.push({ id, r, m }));
    // Вечір вважаємо перевіреним, коли дані для цієї підписки справді прийшли
    if (evening) {
      const cityOk = !r.p.city || !(has(r, 'weather') || has(r, 'solar')) || !!s.wx[cityKey(r.p.city)];
      const kpDone = !has(r, 'kp') || kpOk;
      if (cityOk && kpDone) newSent.push(`${id}|eve:${tomorrow}`, Date.now());
    }
  }

  let ok = 0, fail = 0;
  const dead = new Set<string>();
  for (let i = 0; i < queue.length; i += 8) {
    await Promise.all(queue.slice(i, i + 8).map(async ({ id, r, m }) => {
      if (dead.has(id)) return;
      const code = await push(r.s, m);
      if (code >= 200 && code < 300) { ok++; newSent.push(`${id}|${m.key}`, Date.now()); }
      else if (code === 404 || code === 410) dead.add(id);
      else fail++;
    }));
  }

  // Прибирання: старі позначки (пороги курсу живуть, поки курс не повернеться), мертві підписки
  const t = Date.now();
  for (const [k, v] of Object.entries(sent)) {
    const id = k.split('|')[0];
    if (!raw[id] || dead.has(id) || (!k.includes('|fx:') && t - Number(v) > KEEP)) drop.push(k);
  }
  if (newSent.length) await kv(['HSET', 'push:sent', ...newSent]);
  if (drop.length) await kv(['HDEL', 'push:sent', ...new Set(drop)]);
  if (dead.size) await kv(['HDEL', 'push:subs', ...dead]);
  return reply(request, 200, { subs: recs.length, sent: ok, failed: fail, removed: dead.size });
}

export const POST: APIRoute = ({ request }) => run(request).catch(() => reply(request, 500, { error: 'run' }));
export const GET: APIRoute = POST;
