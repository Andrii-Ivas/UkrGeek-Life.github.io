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
// Геолокація тільки після натискання: браузер сам питає дозволу. Координати округлюю до ~1 км,
// тримаю лише в цьому браузері (ug-geo, без синхронізації) і передаю тільки Open-Meteo для прогнозу.
const r2 = (x: number) => Math.round(x * 100) / 100;
let picked: City | null = null;
export const curPlace = () => picked || getCity();
export const geoErr = (e: unknown) => {
  const c = (e as GeolocationPositionError)?.code;
  if (c === 1) return 'Браузер не дав доступ до геолокації. Дозволь його для цього сайту в налаштуваннях браузера або знайди місто вручну.';
  if (c === 3) return 'Геолокація не відповіла вчасно. Спробуй ще раз або знайди місто вручну.';
  return 'Не вдалося визначити, де ти. Знайди місто вручну.';
};
export function myPlace(): Promise<City> {
  return new Promise((res, rej) => {
    if (!('geolocation' in navigator)) { rej(new Error('nogeo')); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      const c: City = { name: 'Твоє місце', lat: r2(p.coords.latitude), lon: r2(p.coords.longitude) };
      try { localStorage.setItem('ug-geo', JSON.stringify({ lat: c.lat, lon: c.lon, t: Date.now() })); } catch { /* приватний режим */ }
      picked = c; res(c);
    }, rej, { enableHighAccuracy: false, timeout: 12000, maximumAge: 30 * 60e3 });
  });
}
// Останнє відоме місце без запиту дозволу: свіжа геолокація (до 12 год) або обране місто. Для шапки.
export function knownPlace(): City | null {
  const g = loadJSON<{ lat: number; lon: number; t: number } | null>('ug-geo', null);
  if (g && Date.now() - g.t < 12 * 3600e3) return { name: 'тут', lat: g.lat, lon: g.lon };
  const c = getCity(); return c;
}
export async function findCity(q: string): Promise<City[]> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=uk&countryCode=UA`);
  if (!r.ok) throw new Error(String(r.status));
  const d = await r.json() as { results?: { name: string; admin1?: string; latitude: number; longitude: number }[] };
  return (d.results || []).map((x) => ({ name: x.name, admin1: x.admin1?.replace(/ Область$/, ' область'), lat: x.latitude, lon: x.longitude }));
}
// Пошук міста в будь-якій картці: поле .city-q, кнопка .city-go, список .city-list. Після вибору викликає cb.
export function cityPicker(root: HTMLElement, cb: (c: City) => void, opt: { geo?: boolean } = {}) {
  const q = root.querySelector<HTMLInputElement>('.city-q')!, go = root.querySelector<HTMLButtonElement>('.city-go')!, list = root.querySelector<HTMLElement>('.city-list')!;
  const cur = getCity(); if (cur) q.value = cur.name;
  if (opt.geo) {
    const gb = document.createElement('button'); gb.type = 'button'; gb.className = 'svcb city-geo'; gb.textContent = '📍 ДЕ Я ЗАРАЗ';
    gb.title = 'Браузер попросить дозвіл на геолокацію'; go.after(gb);
    gb.onclick = async () => {
      gb.disabled = true; list.innerHTML = '<p class="muted">визначаю, де ти…</p>';
      try { const c = await myPlace(); list.innerHTML = ''; q.value = ''; q.placeholder = 'твоє місце за геолокацією'; cb(c); }
      catch (e) { list.innerHTML = `<p class="er">${esc(geoErr(e))}</p>`; } finally { gb.disabled = false; }
    };
  }
  const run = async () => {
    if (!q.value.trim()) return;
    go.disabled = true; list.innerHTML = '<p class="muted">шукаю…</p>';
    try {
      const res = await findCity(q.value.trim());
      if (!res.length) { list.innerHTML = '<p class="er">Не знайшов таке місто в Україні.</p>'; return; }
      list.innerHTML = res.map((c, i) => `<button type="button" class="svcb" data-i="${i}">${esc(c.name)}${c.admin1 ? ', ' + esc(c.admin1) : ''}</button>`).join(' ');
      list.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.onclick = () => { const c = res[+b.dataset.i!]; picked = null; saveJSON('ug-city', c); q.value = c.name; list.innerHTML = ''; cb(c); });
    } catch { list.innerHTML = '<p class="er">Пошук міста зараз не відповідає. Спробуй ще раз.</p>'; } finally { go.disabled = false; }
  };
  go.onclick = run; q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } };
}
export const kyivNow = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }));
export const ymd = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;

visitService(location.pathname);
track(SVC_TOPIC[location.pathname.split('/').filter(Boolean)[1] || ''] || '', 'svc:' + location.pathname.replace(/\/$/, ''));
