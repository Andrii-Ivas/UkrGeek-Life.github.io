// Що і коли надсилати. Тут тільки логіка: дані приходять з run.ts, результат — список сповіщень із ключами повтору.
import { kyiv, ymdPlus, type Msg, type Rec } from './core';

export type Shared = {
  now: ReturnType<typeof kyiv>;
  fx?: Record<string, { buy: number; sell: number }>;
  grid: Record<string, GridDay[] | undefined>;
  wx: Record<string, WxDaily | undefined>;
  kpTomorrow?: { max: number; g: string };
};
export type GridDay = { date: string; outages: [string, string][] | null };
export type WxDaily = { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[]; wind_speed_10m_max: number[]; shortwave_radiation_sum: number[] };
export type Out = Msg & { key: string };

const f2 = (n: number) => n.toLocaleString('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
const MONTH = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const dmy = (ymd: string) => { const [, m, d] = ymd.split('-').map(Number); return `${d} ${MONTH[m - 1]}`; };
export const cityKey = (c: { lat: number; lon: number }) => `${c.lat.toFixed(2)},${c.lon.toFixed(2)}`;

// Вікна часу (Київ): вечірні попередження 18:30–22:00, ранкові нагадування 9:00–21:00, хвилина мовчання 8:40–9:00
export const EVENING = (min: number) => min >= 18 * 60 + 30 && min < 22 * 60;
export const MORNING = (min: number) => min >= 9 * 60 && min < 21 * 60;
export const SILENCE = (min: number) => min >= 8 * 60 + 40 && min < 9 * 60;

export function wxWarnings(d: WxDaily, i: number) {
  const w: string[] = [], code = d.weather_code[i], mx = d.temperature_2m_max[i], mn = d.temperature_2m_min[i], pr = d.precipitation_probability_max[i], wind = d.wind_speed_10m_max[i];
  if ([56, 57, 66, 67].includes(code) || (mn <= 0 && mx >= -1 && pr >= 50)) w.push('можлива ожеледиця');
  if (mn <= -15) w.push(`сильний мороз до ${Math.round(mn)}°`);
  if (mx >= 32) w.push(`спека до ${Math.round(mx)}°`);
  if (pr >= 70 && mx > 2) w.push(`дощ, ймовірність ${pr}%`);
  if (wind >= 54) w.push(`сильний вітер до ${Math.round(wind)} км/год`);
  return w;
}

export function fopEvents(g: '1' | '2' | '3', year: number) {
  const ev: { ymd: string; t: string }[] = [];
  const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
  for (let y = year - 1; y <= year + 1; y++) {
    for (let q = 0; q < 4; q++) {
      ev.push({ ymd: iso(y, q * 3 + 3, 20), t: `ЄСВ за ${q + 1} квартал ${y}` });
      if (g === '3') {
        const end = iso(y, q * 3 + 3, 0);
        ev.push({ ymd: ymdPlus(end, 40), t: `декларація за ${q + 1} квартал ${y}` });
        ev.push({ ymd: ymdPlus(end, 50), t: `єдиний податок і військовий збір за ${q + 1} квартал ${y}` });
      }
    }
    if (g !== '3') {
      for (let m = 0; m < 12; m++) ev.push({ ymd: iso(y, m, 20), t: `єдиний податок і військовий збір за ${new Date(Date.UTC(y, m, 1)).toLocaleDateString('uk-UA', { month: 'long', timeZone: 'UTC' })}` });
      ev.push({ ymd: ymdPlus(iso(y, 11, 31), 60), t: `річна декларація за ${y}` });
    }
  }
  return ev;
}

// msgs: що надіслати (кожне один раз на свій ключ); rearm: ключі порогів курсу, які знову можна спрацювати
export function due(r: Rec, s: Shared): { msgs: Out[]; rearm: string[] } {
  const p = r.p, now = s.now, out: Out[] = [], rearm: string[] = [], tomorrow = ymdPlus(now.ymd, 1);
  const on = (t: string) => (p.topics as string[]).includes(t);

  if (on('fx') && s.fx && p.fx) for (const t of p.fx) {
    const rate = s.fx[t.cur]; if (!rate) continue;
    const val = t.dir === '>' ? rate.buy : rate.sell, hit = t.dir === '>' ? val > t.v : val < t.v;
    const name = t.cur === '840' ? 'Долар' : 'Євро';
    const key = `fx:${t.cur}${t.dir}${t.v}`;
    if (!hit) { rearm.push(key); continue; }
    out.push({ key, title: `${name} ${t.dir === '>' ? 'вище' : 'нижче'} ${f2(t.v)}`, body: `Монобанк: ${t.dir === '>' ? 'купівля' : 'продаж'} ${f2(val)} грн.`, url: '/services/money', tag: `fx-${t.cur}`, ttl: 3600 });
  }

  if (on('grid') && p.grid && now.min >= 7 * 60 && now.min < 23 * 60) {
    const days = s.grid[p.grid.file];
    for (const day of days || []) {
      const off = day.date === now.ymd ? 0 : day.date === tomorrow ? 1440 : -1; if (off < 0) continue;
      for (const [a, b] of day.outages || []) {
        const left = hm(a) + off - now.min;
        if (left > 0 && left <= 40) out.push({ key: `grid:${day.date}T${a}`, title: `Світло: вимкнення о ${a}`, body: `${p.grid.name ? p.grid.name + '. ' : ''}За графіком без світла ${a}–${b}. Графік може змінитися.`, url: '/services/energy', tag: 'grid', ttl: Math.max(60, left * 60), urgency: 'high' });
      }
    }
  }

  if (EVENING(now.min) && p.city) {
    const d = s.wx[cityKey(p.city)], i = d ? d.time.indexOf(tomorrow) : -1;
    if (d && i > 0) {
      const w = wxWarnings(d, i);
      if (on('weather') && w.length) out.push({ key: `wx:${tomorrow}`, title: `Погода завтра: ${w[0]}`, body: `${p.city.name}: ${w.join('; ')}.`, url: '/services/weather', tag: 'wx', ttl: 6 * 3600 });
      if (on('solar') && p.kw) {
        const kwh = (j: number) => p.kw! * (d.shortwave_radiation_sum[j] / 3.6) * 0.8, a = kwh(i - 1), b = kwh(i);
        if (a > 0 && b < a * 0.5) out.push({ key: `sol:${tomorrow}`, title: 'Завтра мало сонця', body: `${p.city.name}: панелі дадуть близько ${f2(b)} кВт·год, сьогодні ${f2(a)}. Варто дозарядити акумулятори від мережі.`, url: '/services/energy', tag: 'sol', ttl: 6 * 3600 });
      }
    }
  }
  if (on('kp') && EVENING(now.min) && s.kpTomorrow && s.kpTomorrow.max >= 5)
    out.push({ key: `kp:${tomorrow}`, title: `Завтра магнітна буря ${s.kpTomorrow.g}`, body: `Kp до ${s.kpTomorrow.max.toFixed(1).replace('.', ',')} за прогнозом NOAA. Можуть бути збої GPS і радіозвʼязку.`, url: '/services/weather', tag: 'kp', ttl: 6 * 3600 });

  if (on('silence') && SILENCE(now.min)) out.push({ key: `sil:${now.ymd}`, title: 'О 9:00 хвилина мовчання', body: 'Хвилина памʼяті загиблих захисників і захисниць та всіх, хто загинув через війну.', url: '/services/safety', tag: 'sil', ttl: Math.max(60, (9 * 60 - now.min) * 60), urgency: 'high' });

  if (MORNING(now.min)) {
    if (on('fop') && p.fop) {
      const soon = fopEvents(p.fop, now.y).filter((e) => e.ymd === now.ymd || e.ymd === ymdPlus(now.ymd, 3));
      if (soon.length) out.push({ key: `fop:${now.ymd}`, title: soon[0].ymd === now.ymd ? 'ФОП: строк сьогодні' : `ФОП: строк ${dmy(soon[0].ymd)}`, body: soon.map((e) => `${dmy(e.ymd)}: ${e.t}`).join('; ') + '. Перевір у кабінеті платника.', url: '/services/money', tag: 'fop', ttl: 12 * 3600 });
    }
    if (on('util') && p.util && now.d === p.util) out.push({ key: `ut:${now.ymd}`, title: 'Сьогодні день показників', body: 'Зніми показники лічильників і передай їх постачальникам.', url: '/services/money', tag: 'ut', ttl: 12 * 3600 });
    if (on('kit') && p.kit && Date.now() >= p.kit + 90 * 864e5) out.push({ key: `kit:w${Math.floor((Date.now() - p.kit) / (7 * 864e5))}`, title: 'Перевір тривожну валізку', body: 'Минуло 90 днів. Глянь термін ліків і води, заряд павербанка і документи.', url: '/services/safety', tag: 'kit', ttl: 12 * 3600 });
  }
  return { msgs: out, rearm };
}
