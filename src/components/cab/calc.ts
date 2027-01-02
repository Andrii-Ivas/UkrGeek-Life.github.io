// Розрахунки для кабінету: строки ФОП, енергія, поточне відключення
export function fopEvents(g: string, year: number) {
  const ev: { ymd: string; t: string }[] = [];
  const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
  const plus = (ymd: string, n: number) => { const t = new Date(ymd + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  for (let y = year - 1; y <= year + 1; y++) {
    for (let q = 0; q < 4; q++) {
      ev.push({ ymd: iso(y, q * 3 + 3, 20), t: `ЄСВ за ${q + 1} квартал ${y}` });
      if (g === '3') { const end = iso(y, q * 3 + 3, 0); ev.push({ ymd: plus(end, 40), t: `Декларація за ${q + 1} квартал ${y}` }); ev.push({ ymd: plus(end, 50), t: `Єдиний податок і ВЗ за ${q + 1} квартал ${y}` }); }
    }
    if (g !== '3') {
      for (let m = 0; m < 12; m++) ev.push({ ymd: iso(y, m, 20), t: `Єдиний податок і ВЗ за ${new Date(Date.UTC(y, m, 1)).toLocaleDateString('uk-UA', { month: 'long', timeZone: 'UTC' })}` });
      ev.push({ ymd: plus(iso(y, 11, 31), 60), t: `Річна декларація за ${y}` });
    }
  }
  return ev.sort((a, b) => a.ymd.localeCompare(b.ymd));
}

export type Energy = { batType: 'lead' | 'agm' | 'lifepo4' | 'none'; batV: number; batAh: number; batN: number; station: number; pbMah: number; load: number; eff: number };
export const ENERGY0: Energy = { batType: 'agm', batV: 24, batAh: 100, batN: 1, station: 0, pbMah: 20000, load: 150, eff: 0.9 };
export function usableWh(e: Energy) {
  const dod = e.batType === 'lifepo4' ? 0.9 : e.batType === 'none' ? 0 : 0.5;
  const bat = e.batV * e.batAh * e.batN * dod * (e.eff || 0.9);
  return { bat, station: e.station * 0.85, pb: e.pbMah / 1000 * 3.7 * 0.85, total: bat + e.station * 0.85 + e.pbMah / 1000 * 3.7 * 0.85 };
}

export type GridDay = { date: string; slots: number[] | null; outages: [string, string][] | null };
const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
// Поточне або найближче відключення за графіком (хвилини від зараз)
export function gridNow(days: GridDay[], today: string, tomorrow: string, nowMin: number) {
  const list: { start: number; end: number; a: string; b: string }[] = [];
  for (const d of days) { const off = d.date === today ? 0 : d.date === tomorrow ? 1440 : -1; if (off < 0) continue; for (const [a, b] of d.outages || []) list.push({ start: hm(a) + off, end: hm(b) + off, a, b }); }
  list.sort((x, y) => x.start - y.start);
  const cur = list.find((x) => x.start <= nowMin && x.end > nowMin), next = list.find((x) => x.start > nowMin);
  return { cur: cur ? { ...cur, left: cur.end - nowMin } : null, next: next ? { ...next, in: next.start - nowMin } : null };
}
export const gridFile = () => { const f = localStorage.getItem('ug-grid-group') || localStorage.getItem('ug-power-group') || ''; return /^[a-z_]+\/[\d.]+\.json$/.test(f) ? f : ''; };
export const SVITLO = 'https://raw.githubusercontent.com/Svitlobot-official/timetables/main/';
export const hhmm = (min: number) => `${Math.floor(min / 60)} год ${min % 60} хв`;
