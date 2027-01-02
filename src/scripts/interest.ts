// Профіль інтересів для персоналізації кабінету. Працює лише з дозволу (consent.pers ≠ 'off').
// Рахує, які теми людина відкриває, з затуханням: інтерес удвічі слабшає за 14 днів без повторів.
// Нічого не йде стороннім сервісам; у режимі 'account' профіль синхронізується з кабінетом у Firestore.
import { pers } from './consent';

export type Int = { v: 1; t: Record<string, { s: number; at: number }>; seen: Record<string, number>; hours: number[]; visits: number; last: number };
const K = 'ug-int', HALF = 14 * 864e5;
export const LABEL: Record<string, string> = {
  power: 'Світло і живлення', money: 'Гроші і ФОП', weather: 'Погода', safety: 'Безпека', privacy: 'Приватність', notify: 'Сповіщення', olx: 'Фото для OLX',
  video: 'Відео', games: 'Ігри', pubg: 'PUBG', deadspace: 'Dead Space', ghostrecon: 'Ghost Recon', daysgone: 'Days Gone', bioshock: 'BioShock', marvel: 'Marvel',
  blog: 'Блог', hardware: 'Залізо і проєкти', code: 'Код', media: 'Медіа і ШІ', photo: 'Фото', music: 'Музика', leila: 'L.E.I.L.A.', about: 'Про Андрія'
};
export const GAMES: [RegExp, string][] = [[/pubg/i, 'pubg'], [/dead\s*space/i, 'deadspace'], [/ghost\s*recon/i, 'ghostrecon'], [/days\s*gone/i, 'daysgone'], [/bioshock/i, 'bioshock'], [/marvel/i, 'marvel']];
export const SVC_TOPIC: Record<string, string> = { energy: 'power', money: 'money', safety: 'safety', weather: 'weather', privacy: 'privacy', notify: 'notify' };

const empty = (): Int => ({ v: 1, t: {}, seen: {}, hours: Array(24).fill(0), visits: 0, last: 0 });
export function load(): Int { try { const x = JSON.parse(localStorage.getItem(K) || 'null'); return x && x.v === 1 ? x : empty(); } catch { return empty(); } }
const save = (x: Int) => { try { localStorage.setItem(K, JSON.stringify(x)); dispatchEvent(new CustomEvent('ug-local-change')); } catch { /* */ } };
export const score = (e: { s: number; at: number }, now = Date.now()) => e.s * Math.pow(0.5, (now - e.at) / HALF);
const kyivHour = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));

export function track(topics: string | string[], item?: string, w = 1) {
  if (pers() === 'off') return;
  const x = load(), now = Date.now();
  for (const t of ([] as string[]).concat(topics)) { if (!t) continue; const e = x.t[t]; x.t[t] = { s: (e ? score(e, now) : 0) + w, at: now }; }
  if (item) {
    x.seen[item] = now;
    const ks = Object.keys(x.seen); if (ks.length > 300) ks.sort((a, b) => x.seen[a] - x.seen[b]).slice(0, ks.length - 300).forEach((k) => delete x.seen[k]);
  }
  save(x);
}
export function visit() {
  if (pers() === 'off') return;
  try { if (sessionStorage.getItem('ug-int-v')) return; sessionStorage.setItem('ug-int-v', '1'); } catch { /* */ }
  const x = load(); x.visits++; x.hours[kyivHour()]++; x.last = Date.now(); save(x);
}
export function top(n = 5): { id: string; s: number }[] {
  const x = load(), now = Date.now();
  return Object.entries(x.t).map(([id, e]) => ({ id, s: score(e, now) })).filter((e) => e.s > 0.3).sort((a, b) => b.s - a.s).slice(0, n);
}
export function wipe() { try { localStorage.removeItem(K); dispatchEvent(new CustomEvent('ug-local-change')); } catch { /* */ } }
export const videoTopics = (title: string) => ['video', ...GAMES.filter(([re]) => re.test(title)).map(([, t]) => t), ...(GAMES.some(([re]) => re.test(title)) ? ['games'] : [])];
