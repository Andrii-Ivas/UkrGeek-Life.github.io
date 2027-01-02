// Генератор передбачень L.E.I.L.A. під відвідувача. Працює тільки в браузері, нічого не відправляє.
// Дані: час у Києві, день тижня, імʼя (кабінет або чат), черга світла (якщо обрана), регіон за обраним містом,
// тип пристрою, інтереси (лише якщо персоналізацію ввімкнено) і кількість переглядів передбачень.
// Уже показані передбачення запамʼятовуються в цьому браузері, щоб не повторюватись.
import { A, B, S, V, T, TIP, ACC, LOC, type Part } from '../data/oracle-db';
import { ORACLE } from '../data/oracle';
import { nameOf } from './greet';
import { regionOf } from './vyshyvanka';
import { pers } from './consent';
import { top } from './interest';

export type Pred = { text: string; acc: string; no: string };
const SEEN = 'ug-orc-seen', CNT = 'ug-orc-n', RECENT = 'ug-orc-recent';

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const ls = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const GAME = new Set(['games', 'pubg', 'deadspace', 'ghostrecon', 'daysgone', 'bioshock', 'marvel']);

function tags(): { set: Set<string>; q: string; r: string; name: string } {
  const set = new Set<string>();
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })), h = d.getHours(), wd = d.getDay();
  set.add(h < 5 ? 'night' : h < 12 ? 'morning' : h >= 18 ? 'evening' : 'day');
  if (wd === 0 || wd === 6) set.add('weekend');
  const ua = navigator.userAgent;
  set.add(/Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : 'desktop');
  const p = (window as unknown as { __ugPower?: { group: string } }).__ugPower;
  let q = ''; const g = p?.group || (ls('ug-power-group') || '').replace(/"/g, '');
  if (g) { set.add('power'); q = g; }
  const reg = regionOf(); const r = reg ? LOC[reg] || '' : ''; if (r) set.add('region');
  if (pers() !== 'off') for (const t of top(3)) set.add(GAME.has(t.id) ? 'games' : t.id);
  if (Number(ls(CNT) || 0) >= 9) set.add('regular');
  let name = ''; try { name = nameOf(); } catch { /* */ }
  return { set, q, r, name };
}

// Недавно використані частини не повторюємо, щоб передбачення не здавались одноманітними
let recent: string[] = []; try { recent = JSON.parse(ls(RECENT) || '[]'); } catch { /* */ }
function pick(pool: Part[], set: Set<string>, rnd: () => number): string {
  let ok = pool.filter(([, t]) => !t || set.has(t));
  const fresh = ok.filter(([x]) => !recent.includes(x)); if (fresh.length) ok = fresh;
  const w = ok.map(([, t]) => (t ? 2.5 : 1)), sum = w.reduce((a, b) => a + b, 0);
  let x = rnd() * sum; for (let i = 0; i < ok.length; i++) { x -= w[i]; if (x <= 0) return ok[i][0]; }
  return ok[ok.length - 1][0];
}
const use = (x: string) => { recent.push(x); if (recent.length > 40) recent = recent.slice(-40); return x; };

const lowerFirst = (s: string) => (/^[А-ЯІЇЄҐA-Z][а-яіїєґa-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

// Скільки різних передбачень може скласти база (без урахування імені).
export const TOTAL = A.length * B.length + S.length * V.length * T.length + TIP.length + ORACLE.length;

export function nextOracle(): Pred {
  const t = tags(), rnd = Math.random;
  let seen: number[] = []; try { seen = JSON.parse(ls(SEEN) || '[]'); } catch { /* */ }
  const had = new Set(seen);
  let text = '';
  for (let k = 0; k < 40; k++) {
    const k2 = rnd();
    if (k2 < 0.12) text = ORACLE[(rnd() * ORACLE.length) | 0];
    else if (k2 < 0.5) {
      let a = use(pick(A, t.set, rnd)).replace('{q}', t.q || '').replace('{r}', t.r || '');
      if (t.name && rnd() < 0.3) a = `${t.name}, ${lowerFirst(a)}`;
      text = `${a} ${use(pick(B, t.set, rnd))}`;
    } else if (k2 < 0.88) {
      const tw = T[(rnd() * T.length) | 0];
      { const sj = use(pick(S, t.set, rnd)); text = `${sj}${/, (який|яка|яке|які|яку|якого|якої|яким|що|де|коли) /.test(sj) ? ',' : ''} ${(v => v + (/[.!?…]$/.test(v) ? '' : '.'))(use(pick(V, t.set, rnd)))} ${tw}`; }
      if (t.name && rnd() < 0.25) text = `${t.name}, ${lowerFirst(text)}`;
    } else text = `Порада від L.E.I.L.A.: ${lowerFirst(use(pick(TIP, t.set, rnd)))}`;
    if (!had.has(hash(text))) break;
  }
  const h = hash(text);
  seen.push(h); if (seen.length > 500) seen = seen.slice(-500); put(SEEN, JSON.stringify(seen));
  put(CNT, String(Number(ls(CNT) || 0) + 1));
  put(RECENT, JSON.stringify(recent));
  return { text, acc: ACC[h % ACC.length], no: String(h % 100000).padStart(5, '0') };
}
