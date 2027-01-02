// Дощ-вишиванка: замість літер Matrix падають хрестики, а вишитий візерунок стоїть на місці
// і проявляється, коли по ньому проходить струмінь. Візерунок унікальний для кожного браузера.
// Звідки береться «місце»: лише з того, що вже є в браузері. Місто, яке людина сама обрала
// в /SERVICES (ug-city), або часовий пояс браузера. Нікуди нічого не відправляється.
// Якщо даних нема (пояс Києва і місто не обране), беруться мотиви з тату Андрія.

type Bm = number[][]; // 0 порожньо, 1 основна нитка, 2 друга нитка

const rows = (s: string): Bm => s.trim().split('\n').map((r) => [...r.trim()].map((c) => (c === '#' ? 1 : c === 'x' ? 2 : 0)));

// Мотиви з тату: квітка-дерево, рожа, ступінчасті крила, ромб-ґратка.
const TATTOO: Bm[] = [
  rows(`
....#....
...#.#...
...#.#...
....#....
.#..#..#.
..#.#.#..
...###...
.#.#x#.#.
..##x##..
...#x#...
....x....`),
  rows(`
...#...
..###..
.##.##.
###x###
.##.##.
..###..
...#...`),
  rows(`
x.......x
xx.....xx
xxx.#.xxx
xxxx#xxxx
xxxxxxxxx`),
  rows(`
...x...
..x.x..
.x.#.x.
x.###.x
.x.#.x.
..x.x..
...x...`),
];

// Умовні етнографічні регіони за центрами (широта, довгота). Стиль узагальнений, не музейна точність.
type Style = 'geo' | 'plant' | 'rhomb';
const REG: [string, number, number, Style[], number][] = [
  ['Гуцульщина', 48.15, 24.8, ['geo', 'rhomb'], 0.55],
  ['Буковина', 48.29, 25.94, ['rhomb', 'plant'], 0.5],
  ['Закарпаття', 48.62, 22.3, ['geo', 'rhomb'], 0.5],
  ['Галичина', 49.84, 24.03, ['geo', 'plant'], 0.5],
  ['Волинь', 50.75, 25.34, ['geo', 'rhomb'], 0.42],
  ['Поділля', 49.23, 28.47, ['geo', 'rhomb'], 0.6],
  ['Полісся', 50.9, 28.6, ['geo', 'geo'], 0.38],
  ['Київщина', 50.45, 30.52, ['plant', 'geo'], 0.42],
  ['Чернігівщина', 51.5, 31.3, ['geo', 'plant'], 0.4],
  ['Полтавщина', 49.59, 34.55, ['plant', 'plant'], 0.34],
  ['Слобожанщина', 49.99, 36.23, ['plant', 'rhomb'], 0.4],
  ['Наддніпрянщина', 48.46, 35.05, ['plant', 'geo'], 0.42],
  ['Південь', 46.6, 31.5, ['rhomb', 'plant'], 0.4],
  ['Донеччина', 48.0, 37.8, ['rhomb', 'geo'], 0.45],
  ['Крим', 45.0, 34.1, ['geo', 'rhomb'], 0.45],
];
const UA_TZ = new Set(['Europe/Kyiv', 'Europe/Kiev', 'Europe/Uzhgorod', 'Europe/Zaporozhye', 'Europe/Simferopol']);

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Генератор мотиву з дзеркальною симетрією, як у хрестиковій вишивці.
function motif(r: () => number, st: Style, d: number): Bm {
  if (st === 'plant') { // дерево життя: вертикальна вісь, стебло, гілки
    const w = 9, h = 11, c = 4, m: Bm = Array.from({ length: h }, () => Array(w).fill(0));
    for (let y = 1; y < h; y++) m[y][c] = y > h - 4 ? 2 : 1;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < c; x++) if (r() < d * (1 - Math.abs(y - 4) / 9)) { m[y][x] = 1; m[y][w - 1 - x] = 1; }
    m[0][c] = 1; return m;
  }
  const n = 7, c = 3, m: Bm = Array.from({ length: n }, () => Array(n).fill(0));
  if (st === 'rhomb') { // ромби з кілець |x|+|y|
    const ring = [1, 1, 1, 1].map(() => (r() < 0.5 ? 0 : r() < 0.7 ? 1 : 2));
    if (!ring.some(Boolean)) ring[3] = 1;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = Math.abs(x - c) + Math.abs(y - c); if (k <= 3) m[y][x] = ring[k]; }
    return m;
  }
  for (let y = 0; y <= c; y++) for (let x = 0; x <= y; x++) { // восьмикутна симетрія: зірки й хрести
    const v = r() < d ? (r() < 0.75 ? 1 : 2) : 0;
    for (const [a, b] of [[x, y], [y, x]]) { m[c + a][c + b] = m[c - a][c + b] = m[c + a][c - b] = m[c - a][c - b] = v; }
  }
  if (!m.flat().some(Boolean)) m[c][c] = 1;
  return m;
}

// Регіон за обраним містом (для передбачень), або null, якщо місто не обране.
export function regionOf(): string | null {
  const c = readCity(); if (!c) return null;
  let best = REG[0], bd = 1e9;
  for (const g of REG) { const dd = (g[1] - c.lat) ** 2 + ((g[2] - c.lon) * 0.66) ** 2; if (dd < bd) { bd = dd; best = g; } }
  return best[0];
}

export type Stitch = { at: (col: number, row: number) => number; src: string };

function readCity(): { name: string; lat: number; lon: number } | null {
  try { const c = JSON.parse(localStorage.getItem('ug-city') || 'null'); return c && typeof c.lat === 'number' && typeof c.lon === 'number' ? c : null; } catch { return null; }
}
function salt(): string {
  try { let s = localStorage.getItem('ug-vy-salt'); if (!s) { s = Math.random().toString(36).slice(2, 10); localStorage.setItem('ug-vy-salt', s); } return s; } catch { return 'x'; }
}

export function makeStitch(): Stitch {
  const city = readCity();
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* */ }
  let motifs: Bm[], src: string;
  if (city) {
    let best = REG[0], bd = 1e9;
    for (const g of REG) { const dd = (g[1] - city.lat) ** 2 + ((g[2] - city.lon) * 0.66) ** 2; if (dd < bd) { bd = dd; best = g; } }
    const r = rng(hash(best[0] + '|' + salt()));
    motifs = [0, 1, 2].map((i) => motif(r, best[3][i % 2], best[4]));
    src = `${best[0]}, за містом ${city.name}, яке ти обрав у сервісах`;
  } else if (tz && !UA_TZ.has(tz) && tz.includes('/') && !tz.startsWith('Etc/')) {
    const r = rng(hash(tz + '|' + salt()));
    const sts: Style[] = ['geo', 'rhomb', 'plant'];
    motifs = [0, 1, 2].map((i) => motif(r, sts[(hash(tz) + i) % 3], 0.45));
    src = `за часовим поясом ${tz}`;
  } else {
    motifs = TATTOO; src = 'мотиви з тату Андрія (місто не обране)';
  }
  // Смуги як на рушнику: мотив, повторений по горизонталі, а між смугами кайма-хвилька.
  const bands = motifs.map((m) => ({ m, h: m.length, w: m[0].length }));
  const H = bands.reduce((a, b) => a + b.h + 4, 0);
  const at = (col: number, row: number): number => {
    let y = ((row % H) + H) % H, k = 0;
    for (const b of bands) {
      const bh = b.h + 4;
      if (y < bh) {
        if (y === 0) return col % 4 === 1 ? 2 : 0;
        if (y === 1) return col % 4 === 0 || col % 4 === 2 ? 2 : 0;
        const yy = y - 3; if (yy < 0 || yy >= b.h) return 0;
        const tw = b.w + 2, xx = (col + (k % 2 ? tw >> 1 : 0)) % tw;
        return xx < b.w ? b.m[yy][xx] : 0;
      }
      y -= bh; k++;
    }
    return 0;
  };
  return { at, src };
}

// Малює одну клітинку дощу: хрестик, якщо тут вишито, інакше ледь помітна крапка полотна.
export function drawStitch(cx: CanvasRenderingContext2D, x: number, y: number, fs: number, v: number, hi: boolean) {
  if (v) {
    cx.strokeStyle = hi ? '#d8ffe1' : v === 2 ? '#0fae3c' : '#00ff41';
    cx.lineWidth = Math.max(1.4, fs * 0.15); const p = fs * 0.2;
    cx.beginPath(); cx.moveTo(x + p, y + p); cx.lineTo(x + fs - p, y + fs - p); cx.moveTo(x + fs - p, y + p); cx.lineTo(x + p, y + fs - p); cx.stroke();
  } else {
    cx.fillStyle = hi ? '#d8ffe1' : 'rgba(0,255,65,.4)';
    cx.fillRect(x + fs / 2 - 1, y + fs / 2 - 1, 2, 2);
  }
}
