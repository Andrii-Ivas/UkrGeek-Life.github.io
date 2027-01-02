import { visitService } from './ach';
import { track, SVC_TOPIC } from './interest';
// Спільне для нових сервісів: безпечний вивід, місто, збереження в браузері.
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const row = (k: string, v: string) => `<div class="row"><span>${esc(k)}</span><b>${v}</b></div>`;
export type City = { name: string; admin1?: string; lat: number; lon: number };
export function loadJSON<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } }
export function saveJSON(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* приватний режим */ } if (SYNC.has(k)) changed(); }
// Якщо сповіщення увімкнені, зміна налаштувань сервісу тихо доходить і до сервера
const SYNC = new Set(['ug-fx-th', 'ug-city', 'ug-sol-kw', 'ug-util-day', 'ug-kit-checked', 'ug-fop-g']);
export function changed() { try { if (localStorage.getItem('ug-push-on') === '1') import('./push').then((m) => m.sync()); } catch { /* без сховища нічого синхронізувати */ } }
export const getCity = () => loadJSON<City | null>('ug-city', null);
export async function findCity(q: string): Promise<City[]> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=uk&countryCode=UA`);
  if (!r.ok) throw new Error(String(r.status));
  const d = await r.json() as { results?: { name: string; admin1?: string; latitude: number; longitude: number }[] };
  return (d.results || []).map((x) => ({ name: x.name, admin1: x.admin1, lat: x.latitude, lon: x.longitude }));
}
// Пошук міста в будь-якій картці: поле .city-q, кнопка .city-go, список .city-list. Після вибору викликає cb.
export function cityPicker(root: HTMLElement, cb: (c: City) => void) {
  const q = root.querySelector<HTMLInputElement>('.city-q')!, go = root.querySelector<HTMLButtonElement>('.city-go')!, list = root.querySelector<HTMLElement>('.city-list')!;
  const cur = getCity(); if (cur) q.value = cur.name;
  const run = async () => {
    if (!q.value.trim()) return;
    go.disabled = true; list.innerHTML = '<p class="muted">шукаю…</p>';
    try {
      const res = await findCity(q.value.trim());
      if (!res.length) { list.innerHTML = '<p class="er">Не знайшов таке місто в Україні.</p>'; return; }
      list.innerHTML = res.map((c, i) => `<button type="button" class="svcb" data-i="${i}">${esc(c.name)}${c.admin1 ? ', ' + esc(c.admin1) : ''}</button>`).join(' ');
      list.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.onclick = () => { const c = res[+b.dataset.i!]; saveJSON('ug-city', c); q.value = c.name; list.innerHTML = ''; cb(c); });
    } catch { list.innerHTML = '<p class="er">Пошук міста зараз не відповідає. Спробуй ще раз.</p>'; } finally { go.disabled = false; }
  };
  go.onclick = run; q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } };
}
export const kyivNow = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }));
export const ymd = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;

visitService(location.pathname);
track(SVC_TOPIC[location.pathname.split('/').filter(Boolean)[1] || ''] || '', 'svc:' + location.pathname.replace(/\/$/, ''));
