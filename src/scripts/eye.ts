// Око-аватар: налаштування людини (колір, форма, зіниця, рамка, підпис, моргання) і малювання в SVG.
// Налаштування лежать у localStorage 'ug-eye' і синхронізуються з кабінетом, як решта налаштувань акаунта.
// Тут немає жодних даних про людину, крім того, що вона сама вибрала.

export type EyeShape = 'round' | 'almond' | 'cat' | 'cyber' | 'visor';
export type Pupil = 'round' | 'slit' | 'cross' | 'ring';
export type Frame = 'circle' | 'square' | 'hex';
export type Label = 'nick' | 'init' | 'none';
export type Font = 'mono' | 'sans' | 'wide';
export type Eye = { v: 1; c: number; s: EyeShape; p: Pupil; f: Frame; l: Label; t: Font; b: boolean; seed: string };

// 10 кольорів райдужки: [назва, основний, світлий]
export const COLORS: [string, string, string][] = [
  ['Неон', '#1fdc63', '#9bffc0'],
  ['Бурштин', '#ffb000', '#ffe08a'],
  ['Лід', '#2bb8ff', '#b5ecff'],
  ['Ультрафіолет', '#9b5cff', '#d7c2ff'],
  ['Рубін', '#ff3b5c', '#ffb3c0'],
  ['Золото', '#e2b340', '#fff0b8'],
  ['Бірюза', '#12d6c0', '#a8fff3'],
  ['Рожевий', '#ff5fc8', '#ffc7ec'],
  ['Сталь', '#a9b8c6', '#ffffff'],
  ['Синьо-жовтий', '#0057b7', '#ffd700']
];
export const SHAPES: [EyeShape, string][] = [['round', 'Кругле'], ['almond', 'Мигдаль'], ['cat', 'Котяче'], ['cyber', 'Кібер'], ['visor', 'Візор']];
export const PUPILS: [Pupil, string][] = [['round', 'Кругла'], ['slit', 'Щілина'], ['cross', 'Приціл'], ['ring', 'Кільце']];
export const FRAMES: [Frame, string][] = [['circle', 'Коло'], ['square', 'Квадрат'], ['hex', 'Шестикутник']];
export const LABELS: [Label, string][] = [['nick', 'Нікнейм'], ['init', 'Ініціали'], ['none', 'Без підпису']];
export const FONTS: [Font, string][] = [['mono', 'Термінал'], ['sans', 'Звичайний'], ['wide', 'Широкий']];

const K = 'ug-eye';
const hsh = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// Старе «випадкове» око з кабінету (ug-seed) стає стартовим набором, щоб аватар не змінився сам собою
export function defEye(seed = ''): Eye {
  let sd = seed; try { sd = sd || JSON.parse(localStorage.getItem('ug-seed') || '""') || ''; } catch { /* */ }
  const h = hsh(sd || 'ugl');
  return { v: 1, c: h % 10, s: 'round', p: (h >> 13) % 3 === 0 ? 'slit' : 'round', f: 'circle', l: 'nick', t: 'mono', b: true, seed: sd || 'ugl' };
}
export function getEye(): Eye {
  try { const x = JSON.parse(localStorage.getItem(K) || 'null'); if (x && x.v === 1) return { ...defEye(), ...x }; } catch { /* */ }
  return defEye();
}
export function setEye(e: Partial<Eye>): Eye {
  const n = { ...getEye(), ...e, v: 1 as const };
  try { localStorage.setItem(K, JSON.stringify(n)); dispatchEvent(new CustomEvent('ug-local-change', { detail: K })); dispatchEvent(new CustomEvent('ug-eye')); } catch { /* */ }
  return n;
}

export function nickOf(): string {
  let nick = '', u: { name?: string } | null = null;
  try { nick = JSON.parse(localStorage.getItem('ug-nick') || '""'); } catch { nick = localStorage.getItem('ug-nick') || ''; }
  try { u = JSON.parse(localStorage.getItem('ug-user') || 'null'); } catch { /* */ }
  return (nick || '').trim() || (u?.name || '').trim().split(/\s+/)[0] || '';
}
export function labelOf(e: Eye, name = nickOf()): string {
  if (e.l === 'none' || !name) return '';
  if (e.l === 'init') return name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
  return name.slice(0, 40);
}

let uid = 0;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

// SVG ока. size у пікселях; label малюється окремо, бо на малому розмірі текст не читається.
export function eyeSVG(e: Eye, size = 72, title = 'Аватар'): string {
  const id = 'eye' + (++uid), [, c1, c2] = COLORS[e.c] ?? COLORS[0], h = hsh(e.seed || 'ugl');
  const ua = e.c === 9, rings = 3 + (h >> 9) % 3, rot = (h >> 5) % 360;
  const frame = e.f === 'square' ? `<rect x="3" y="3" width="94" height="94" rx="16"`
    : e.f === 'hex' ? `<polygon points="50,2 92,26 92,74 50,98 8,74 8,26"` : `<circle cx="50" cy="50" r="47"`;
  const eyePath: Record<EyeShape, string> = {
    round: '<circle cx="50" cy="50" r="34"/>',
    almond: '<path d="M10 50Q50 12 90 50Q50 88 10 50Z"/>',
    cat: '<path d="M8 56Q44 14 92 42Q58 90 8 56Z"/>',
    cyber: '<rect x="14" y="26" width="72" height="48" rx="10"/>',
    visor: '<rect x="8" y="36" width="84" height="28" rx="14"/>'
  };
  const ir = e.s === 'visor' ? 13 : e.s === 'cyber' ? 20 : e.s === 'round' ? 26 : 22;
  const pupil: Record<Pupil, string> = {
    round: `<circle cx="50" cy="50" r="${ir * 0.34}" fill="#000"/>`,
    slit: `<ellipse cx="50" cy="50" rx="${ir * 0.16}" ry="${ir * 0.62}" fill="#000"/>`,
    cross: `<circle cx="50" cy="50" r="${ir * 0.3}" fill="#000"/><path d="M50 ${50 - ir * 0.85}V${50 + ir * 0.85}M${50 - ir * 0.85} 50H${50 + ir * 0.85}" stroke="#000" stroke-width="1.6"/>`,
    ring: `<circle cx="50" cy="50" r="${ir * 0.4}" fill="none" stroke="#000" stroke-width="${ir * 0.16}"/><circle cx="50" cy="50" r="${ir * 0.12}" fill="#000"/>`
  };
  const irisFill = ua ? `url(#${id}u)` : `url(#${id}g)`;
  return `<svg class="eyeav${e.b ? ' eyeblinks' : ''}" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(title)}">`
    + `<defs><radialGradient id="${id}g"><stop offset="0" stop-color="${c2}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="#000"/></radialGradient>`
    + `<linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#0057b7"/><stop offset=".5" stop-color="#ffd700"/></linearGradient>`
    + `<clipPath id="${id}c">${eyePath[e.s]}</clipPath></defs>`
    + `${frame} fill="#0b0d0c" stroke="${c1}" stroke-width="2.5"/>`
    + `<g class="lid" clip-path="url(#${id}c)"><rect width="100" height="100" fill="#10140f"/>`
    + `<circle cx="50" cy="50" r="${ir}" fill="${irisFill}"/>`
    + Array.from({ length: rings }, (_, i) => `<circle cx="50" cy="50" r="${(ir * 0.45 + i * (ir * 0.5 / rings)).toFixed(1)}" fill="none" stroke="${ua ? (i % 2 ? '#ffd700' : '#9cc8ff') : c2}" stroke-opacity=".45" stroke-width=".9" stroke-dasharray="${2 + i} ${3 + i}" transform="rotate(${rot + i * 30} 50 50)"/>`).join('')
    + pupil[e.p]
    + `<circle cx="${50 - ir * 0.32}" cy="${50 - ir * 0.34}" r="${Math.max(1.6, ir * 0.12)}" fill="#fff" fill-opacity=".85"/></g>`
    + `<g fill="none" stroke="${c1}" stroke-opacity=".7" stroke-width="1.4">${eyePath[e.s]}</g></svg>`;
}

// Шапка: міні-око замість іконки в кнопці кабінету. Підпис кнопки лишається як був.
export function paintHeader() {
  let logged = false; try { logged = !!localStorage.getItem('ug-user'); } catch { /* */ }
  if (!logged) return;
  const e = getEye();
  document.querySelectorAll<HTMLElement>('a[data-auth="in"]').forEach((a) => {
    let slot = a.querySelector<HTMLElement>('.eyemini');
    if (!slot) { slot = document.createElement('span'); slot.className = 'eyemini'; slot.setAttribute('aria-hidden', 'true'); const ic = a.querySelector('i.fa-user-astronaut'); if (ic) ic.replaceWith(slot); else a.prepend(slot); }
    slot.innerHTML = eyeSVG(e, 24, 'Аватар');
  });
}
