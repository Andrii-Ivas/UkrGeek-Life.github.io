// Браузерні сповіщення UkrGeekLife: підписка, синхронізація налаштувань, вимкнення.
// На сервер іде тільки адреса підписки від браузера, вибрані теми і потрібні для них налаштування.
import { loadJSON, saveJSON, type City } from './svc';
import { unlock } from './ach';

export const API = /vercel\.app$/.test(location.hostname) ? '' : 'https://ukr-geek-life.vercel.app';
export type Topic = 'fx' | 'grid' | 'solar' | 'weather' | 'kp' | 'silence' | 'fop' | 'util' | 'kit';
const ON = 'ug-push-on', TOPICS = 'ug-push-topics';

export const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const isOn = () => localStorage.getItem(ON) === '1' && 'Notification' in window && Notification.permission === 'granted';
export const getTopics = () => loadJSON<Topic[]>(TOPICS, []);

export function gridPick() {
  const f = localStorage.getItem('ug-grid-group') || localStorage.getItem('ug-power-group') || '';
  return /^[a-z_]+\/[\d.]+\.json$/.test(f) ? { file: f, name: `Черга ${f.split('/')[1].replace(/\.json$/, '')}` } : null;
}
export function prefs(topics: Topic[]) {
  // Лише те, що потрібно вибраним темам
  const has = (...t: Topic[]) => t.some((x) => topics.includes(x));
  const city = loadJSON<City | null>('ug-city', null), util = loadJSON<number | ''>('ug-util-day', ''), kit = loadJSON<number>('ug-kit-checked', 0);
  return {
    topics,
    fx: has('fx') ? loadJSON<{ cur: string; dir: string; v: number }[]>('ug-fx-th', []).slice(0, 6) : undefined,
    grid: has('grid') ? gridPick() || undefined : undefined,
    city: has('weather', 'solar') && city ? { name: city.name, lat: city.lat, lon: city.lon } : undefined,
    kw: has('solar') ? loadJSON<number>('ug-sol-kw', 3) : undefined,
    fop: has('fop') ? localStorage.getItem('ug-fop-g') || undefined : undefined,
    util: has('util') ? util || undefined : undefined,
    kit: has('kit') ? kit || undefined : undefined
  };
}

async function key(): Promise<string> {
  const r = await fetch(API + '/api/push/key', { cache: 'no-store' });
  if (!r.ok) throw new Error('server');
  return ((await r.json()) as { key: string }).key;
}
const toBytes = (b64: string) => { const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
const post = (path: string, body: unknown) => fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

async function subscription(create: boolean) {
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(await key()) });
  return sub;
}

// Увімкнути або оновити. Повертає текст помилки або '' при успіху.
export async function enable(topics: Topic[]): Promise<string> {
  if (!supported()) return 'Цей браузер не вміє сповіщень.';
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') return 'Браузер не дав дозволу. Його можна увімкнути в налаштуваннях сайту в браузері.';
  try {
    const sub = await subscription(true);
    if (!sub) return 'Браузер не створив підписку.';
    const r = await post('/api/push/save', { sub: sub.toJSON(), prefs: prefs(topics) });
    if (r.status === 503) return 'Сервер сповіщень ще не підключений. Спробуй пізніше.';
    if (!r.ok) return 'Сервер не прийняв підписку. Спробуй ще раз.';
    saveJSON(TOPICS, topics); localStorage.setItem(ON, topics.length ? '1' : '0');
    if (topics.length) unlock('notify');
    device(sub, topics).catch(() => undefined);
    return '';
  } catch { return 'Сервер сповіщень зараз недоступний. Спробуй пізніше.'; }
}

export async function disable(): Promise<string> {
  localStorage.setItem(ON, '0'); saveJSON(TOPICS, []);
  try {
    const sub = supported() ? await subscription(false) : null;
    if (sub) { await post('/api/push/remove', { endpoint: sub.endpoint }).catch(() => undefined); device(sub, []).catch(() => undefined); await sub.unsubscribe(); }
    return '';
  } catch { return 'Не вдалося звʼязатися з сервером. На цьому пристрої сповіщення вимкнено, дані на сервері зітруться самі, коли браузер відкличе підписку.'; }
}

export async function test(): Promise<string> {
  try {
    const sub = await subscription(false); if (!sub) return 'Спершу увімкни сповіщення.';
    const r = await post('/api/push/test', { endpoint: sub.endpoint });
    return r.ok ? '' : r.status === 429 ? 'Тест можна раз на хвилину.' : r.status === 404 || r.status === 410 ? 'Підписку не знайдено. Збережи налаштування ще раз.' : 'Не вдалося надіслати тест.';
  } catch { return 'Сервер сповіщень зараз недоступний.'; }
}

// Тихо оновити налаштування на сервері, коли щось змінилось на сторінках сервісів
let t: number | undefined;
export function sync() {
  if (!isOn()) return;
  clearTimeout(t);
  t = window.setTimeout(() => { enable(getTopics()).catch(() => undefined); }, 1500);
}

// Якщо ти в кабінеті, пристрій зʼявляється в списку «Мої пристрої», звідки сповіщення можна вимкнути віддалено
async function device(sub: PushSubscription, topics: Topic[]) {
  if (!localStorage.getItem('ug-user')) return;
  const [{ fb, firstUser }, { uaName, sha }] = await Promise.all([import('./fb'), import('./ua')]);
  const f = await fb(), u = f.auth.currentUser || await firstUser(f); if (!u) return;
  const ref = f.F.doc(f.db, 'users', u.uid, 'devices', await sha(sub.endpoint));
  if (topics.length) await f.F.setDoc(ref, { name: uaName(), topics, endpoint: sub.endpoint, at: Date.now() }); else await f.F.deleteDoc(ref);
}
