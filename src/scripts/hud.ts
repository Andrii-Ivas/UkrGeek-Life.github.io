// Дані для стрічки в шапці. Кеш 30 хвилин у sessionStorage, вантажиться коли браузер вільний.
type Cached<T> = { t: number; v: T };
const TTL = 30 * 60e3;
async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  try { const c = JSON.parse(sessionStorage.getItem(key) || 'null') as Cached<T> | null; if (c && Date.now() - c.t < TTL) return c.v; } catch { /* */ }
  const v = await fn(); try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v })); } catch { /* */ }
  return v;
}
const set = (id: string, text: string) => { const el = document.getElementById(id); if (el) { el.textContent = text; el.hidden = false; } };
const WMO = (c: number) => (c === 0 ? '☀' : c <= 2 ? '🌤' : c === 3 ? '☁' : c <= 48 ? '🌫' : c <= 67 || (c >= 80 && c <= 82) ? '🌧' : c <= 77 || c === 85 || c === 86 ? '❄' : c >= 95 ? '⛈' : '☁');

type Place = { name: string; lat: number; lon: number };
const knownPlace = (): Place | null => {
  try {
    const g = JSON.parse(localStorage.getItem('ug-geo') || 'null') as { lat: number; lon: number; t: number } | null;
    if (g && Date.now() - g.t < 12 * 3600e3) return { name: 'тут', lat: g.lat, lon: g.lon };
    return JSON.parse(localStorage.getItem('ug-city') || 'null') as Place | null;
  } catch { return null; }
};
// Погода тільки для місця, яке відвідувач сам дав: геолокація з «Сервісів» або обране місто. Без дозволу нічого не показую.
async function weather() {
  const p = knownPlace(); if (!p) return;
  const k = `hb-w:${p.lat},${p.lon}`;
  const d = await cached(k, async () => { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&timezone=auto&current=temperature_2m,weather_code`); if (!r.ok) throw 0; return (await r.json()).current as { temperature_2m: number; weather_code: number }; });
  const lbl = p.name === 'тут' ? 'ТУТ' : p.name.toUpperCase().slice(0, 14);
  set('hb-w', `${WMO(d.weather_code)} ${lbl} ${d.temperature_2m > 0 ? '+' : ''}${Math.round(d.temperature_2m)}°`);
}
async function fx() {
  const d = await cached('hb-fx', async () => { const r = await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json'); if (!r.ok) throw 0; const a = await r.json() as { cc: string; rate: number }[]; return ['USD', 'EUR'].map((c) => a.find((x) => x.cc === c)?.rate ?? 0); });
  set('hb-fx', `USD ${d[0].toFixed(2).replace('.', ',')} · EUR ${d[1].toFixed(2).replace('.', ',')}`);
}
// Тільки якщо відвідувач сам обрав свою чергу на /services. Нічого не вшито в код.
async function power() {
  const g = (localStorage.getItem('ug-grid-group') || localStorage.getItem('ug-power-group') || '').replace(/"/g, '');
  if (!g || !/^[a-z_]+\/[\d.]+\.json$/.test(g)) return;
  const d = await cached('hb-pw:' + g, async () => { const r = await fetch('https://raw.githubusercontent.com/Svitlobot-official/timetables/main/' + g); if (!r.ok) throw 0; return await r.json() as { group: string; days: { date: string; slots: number[] | null; outages: [string, string][] | null }[] }; });
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }));
  const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const day = d.days.find((x) => x.date === ymd); if (!day?.slots) return;
  const h = now.getHours(), half = now.getMinutes() < 30 ? 0 : 1, s = day.slots[h];
  const off = s === 1 || (s === 2 && half === 0) || (s === 3 && half === 1);
  const hm = `${String(h).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const nxt = (day.outages || []).map(([a, b]) => (off ? b : a)).find((t) => t > hm);
  set('hb-pw', `⚡ ${d.group}: ${off ? 'немає' + (nxt ? ' до ' + nxt : '') : 'є' + (nxt ? ', вимк. о ' + nxt : '')}`);
  (window as Window & { __ugPower?: unknown }).__ugPower = { group: d.group, off, nxt: nxt || '' };
  dispatchEvent(new CustomEvent('ug-power'));
}
// Якість повітря для того самого місця, що й погода
async function air() {
  const p = knownPlace(); if (!p) return;
  const d = await cached(`hb-air:${p.lat},${p.lon}`, async () => { const r = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&current=european_aqi`); if (!r.ok) throw 0; return (await r.json()).current.european_aqi as number; });
  if (typeof d !== 'number') return;
  set('hb-air', `🌫 Повітря: ${d <= 20 ? 'добре' : d <= 40 ? 'нормально' : d <= 60 ? 'помірно' : d <= 80 ? 'погано' : 'дуже погано'}`);
}
// Магнітні бурі: поточний Kp за NOAA, без жодних даних про відвідувача
async function kp() {
  const v = await cached('hb-kp', async () => {
    const r = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json'); if (!r.ok) throw 0;
    const a = await r.json() as { time_tag: string; kp: number; observed: string }[]; const now = Date.now();
    const cur = [...a].reverse().find((x) => +new Date(x.time_tag + 'Z') <= now && x.observed !== 'predicted') || a[0]; return cur.kp;
  });
  if (typeof v !== 'number') return;
  set('hb-kp', `🧲 Kp ${Math.round(v)}: ${v >= 7 ? 'сильна буря' : v >= 5 ? 'буря' : v >= 4 ? 'неспокійно' : 'спокійно'}`);
}
// Годинник за Києвом, хвилина мовчання і фокус-таймер: усе локально, без мережі
const hide = (id: string) => { const el = document.getElementById(id); if (el) el.hidden = true; };
function local() {
  const now = new Date(), k = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })), h = k.getHours(), m = k.getMinutes();
  const c = document.getElementById('hb-clock');
  if (c) c.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · ${now.toLocaleDateString('uk-UA', { timeZone: 'Europe/Kyiv', weekday: 'short', day: 'numeric', month: 'short' })}`;
  if (h === 8 && m >= 30) set('hb-sil', `🕯 До хвилини мовчання ${60 - m} хв`); else if (h === 9 && m === 0) set('hb-sil', '🕯 Хвилина мовчання'); else hide('hb-sil');
  try {
    const f = JSON.parse(localStorage.getItem('ug-focus-st') || 'null') as { run: boolean; end: number; mode: string } | null;
    const left = f && f.run ? f.end - Date.now() : 0;
    if (left > 0) { const sec = Math.ceil(left / 1000); set('hb-focus', `⏳ ${f!.mode === 'w' ? 'Фокус' : 'Перерва'} ${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`); } else hide('hb-focus');
  } catch { hide('hb-focus'); }
}
local(); setInterval(local, 1000);
// На вузьких екранах показую по одному пункту і перемикаю їх по черзі; на широких видно всі
{
  const box = document.getElementById('hb-live'), mq = matchMedia('(max-width: 1279px)');
  let i = 0, paused = false;
  const spin = () => {
    if (!box) return;
    const vis = [...box.querySelectorAll<HTMLElement>('a')].filter((a) => !a.hidden);
    box.querySelectorAll('a.cur').forEach((a) => a.classList.remove('cur'));
    if (!mq.matches || !vis.length) return;
    if (!paused) i = (i + 1) % vis.length;
    vis[i % vis.length].classList.add('cur');
  };
  box?.addEventListener('pointerenter', () => { paused = true; }); box?.addEventListener('pointerleave', () => { paused = false; });
  box?.addEventListener('focusin', () => { paused = true; }); box?.addEventListener('focusout', () => { paused = false; });
  spin(); setInterval(spin, 4500); mq.addEventListener?.('change', spin);
}
const hudOff = () => { try { return localStorage.getItem('ug-hud-off') === '1'; } catch { return false; } };
const hideAll = () => ['hb-w', 'hb-fx', 'hb-pw', 'hb-air', 'hb-kp'].forEach((id) => { const el = document.getElementById(id); if (el) el.hidden = true; });
const go = () => { if (hudOff()) { hideAll(); return; } weather().catch(() => {}); fx().catch(() => {}); power().catch(() => {}); air().catch(() => {}); kp().catch(() => {}); };
const hudBox = document.getElementById('pr-hud') as HTMLInputElement | null;
if (hudBox) { hudBox.checked = !hudOff(); hudBox.addEventListener('change', () => { try { localStorage.setItem('ug-hud-off', hudBox.checked ? '0' : '1'); } catch { /* */ } if (hudBox.checked) go(); else hideAll(); }); }
if (hudOff()) hideAll();
('requestIdleCallback' in window ? (window as Window & { requestIdleCallback: (f: () => void) => void }).requestIdleCallback(go) : setTimeout(go, 800));
setInterval(go, 10 * 60e3);
