// Автопереклад сайту мовою відвідувача через вбудований у браузер перекладач (Translator API, Chrome 138+ на компʼютері, Chrome 161+ на Android).
// Переклад іде на пристрої: текст сайту нікуди не відправляється. Мова за замовчуванням — мова браузера; вибір у налаштуваннях.
// Де API немає, підказуємо вбудований переклад браузера. Сторонніх віджетів і cookie немає.
const KEY = 'ug-lang', SRC = 'uk';
type Mode = 'auto' | 'uk' | string;
type Tr = { translate(t: string): Promise<string>; destroy?: () => void };
type TrApi = { availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>; create(o: { sourceLanguage: string; targetLanguage: string; monitor?: (m: EventTarget) => void }): Promise<Tr> };
const API = (self as unknown as { Translator?: TrApi }).Translator;

export const LANGS: [string, string][] = [['en', 'English'], ['pl', 'Polski'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'], ['pt', 'Português'], ['cs', 'Čeština'], ['sk', 'Slovenčina'], ['ro', 'Română'], ['lt', 'Lietuvių'], ['lv', 'Latviešu'], ['et', 'Eesti'], ['nl', 'Nederlands'], ['sv', 'Svenska'], ['fi', 'Suomi'], ['no', 'Norsk'], ['da', 'Dansk'], ['tr', 'Türkçe'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '中文']];
export const mode = (): Mode => { try { return localStorage.getItem(KEY) || 'auto'; } catch { return 'auto'; } };
export const browserLang = () => (navigator.languages?.[0] || navigator.language || 'uk').toLowerCase().split('-')[0];
export function target(): string | null {
  const m = mode(); if (m === 'uk') return null;
  const l = m === 'auto' ? browserLang() : m;
  return l === SRC ? null : l;
}

// Повідомлення банера: мовою відвідувача, якщо знаємо, інакше англійською
const T: Record<string, [string, string, string, string, string]> = {
  en: ['This site is in Ukrainian.', 'Translate', 'Keep Ukrainian', 'Translated on your device from Ukrainian.', 'Show original'],
  pl: ['Ta strona jest po ukraińsku.', 'Przetłumacz', 'Zostaw ukraiński', 'Przetłumaczono na twoim urządzeniu z ukraińskiego.', 'Pokaż oryginał'],
  de: ['Diese Seite ist auf Ukrainisch.', 'Übersetzen', 'Ukrainisch lassen', 'Auf deinem Gerät aus dem Ukrainischen übersetzt.', 'Original zeigen'],
  fr: ['Ce site est en ukrainien.', 'Traduire', 'Garder l’ukrainien', 'Traduit sur votre appareil depuis l’ukrainien.', 'Voir l’original'],
  es: ['Este sitio está en ucraniano.', 'Traducir', 'Mantener ucraniano', 'Traducido en tu dispositivo desde el ucraniano.', 'Ver original']
};
const tx = (l: string) => T[l] || T.en;

let tr: Tr | null = null, active = '', obs: MutationObserver | null = null, busy = false;
const orig = new WeakMap<Node, string>(), origAttr = new WeakMap<Element, Record<string, string>>();
const cacheKey = (l: string) => 'ug-tr-' + l;
let cache: Record<string, string> = {};
const loadCache = (l: string) => { try { cache = JSON.parse(sessionStorage.getItem(cacheKey(l)) || '{}'); } catch { cache = {}; } };
const saveCache = (l: string) => { try { sessionStorage.setItem(cacheKey(l), JSON.stringify(cache)); } catch { /* повне сховище: кеш лише в памʼяті */ } };

const SKIP = 'script,style,noscript,code,pre,svg,canvas,textarea,[translate="no"],.notranslate,.ugtr';
const hasLetters = (s: string) => /[А-Яа-яІіЇїЄєҐґ]/.test(s);
function nodes(root: Node): Text[] {
  const out: Text[] = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => { const p = n.parentElement; if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT; return hasLetters(n.nodeValue || '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; }
  });
  while (w.nextNode()) out.push(w.currentNode as Text);
  return out;
}
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
function attrEls(root: ParentNode): Element[] {
  return [...root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(','))].filter((e) => !e.closest(SKIP) && ATTRS.some((a) => hasLetters(e.getAttribute(a) || '')));
}
async function tr1(s: string): Promise<string> {
  const k = s.trim(); if (!k) return s;
  if (cache[k] === undefined) { try { cache[k] = await tr!.translate(k); } catch { cache[k] = k; } }
  const lead = s.match(/^\s*/)![0], tail = s.match(/\s*$/)![0];
  return lead + cache[k] + tail;
}
async function run(root: Node) {
  if (!tr) return;
  busy = true;
  try {
    for (const n of nodes(root)) { if (!orig.has(n)) orig.set(n, n.nodeValue || ''); n.nodeValue = await tr1(orig.get(n)!); }
    for (const e of attrEls(root as ParentNode)) {
      const o = origAttr.get(e) || {}; for (const a of ATTRS) { const v = e.getAttribute(a); if (v && hasLetters(v)) { o[a] = o[a] || v; e.setAttribute(a, await tr1(o[a])); } }
      origAttr.set(e, o);
    }
  } finally { busy = false; saveCache(active); }
}
let pend: Node[] = [], timer = 0;
function watch() {
  obs?.disconnect();
  obs = new MutationObserver((ms) => {
    if (busy) return;
    for (const m of ms) { if (m.type === 'characterData') { const n = m.target as Text; if (!orig.has(n) || n.nodeValue !== (cache[(orig.get(n) || '').trim()] || '')) { orig.delete(n); pend.push(n.parentNode || n); } } else m.addedNodes.forEach((n) => pend.push(n)); }
    clearTimeout(timer); timer = window.setTimeout(() => { const p = pend; pend = []; (async () => { for (const n of p) if (n.isConnected) await run(n); })(); }, 250);
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
}

export async function start(l: string, gesture = false): Promise<'ok' | 'need-click' | 'unsupported'> {
  if (!API) return 'unsupported';
  let av = 'unavailable';
  try { av = await API.availability({ sourceLanguage: SRC, targetLanguage: l }); } catch { return 'unsupported'; }
  if (av === 'unavailable') return 'unsupported';
  if (av !== 'available' && !gesture) return 'need-click';
  banner('load', l);
  try {
    tr = await API.create({ sourceLanguage: SRC, targetLanguage: l, monitor: (m) => m.addEventListener('downloadprogress', (e) => { const p = Math.round(((e as unknown as { loaded: number }).loaded || 0) * 100); const b = document.querySelector('.ugtr-msg'); if (b) b.textContent = `… ${p}%`; }) });
  } catch { banner('fail', l); return 'unsupported'; }
  active = l; loadCache(l);
  document.documentElement.lang = l; document.documentElement.dataset.tr = l;
  await run(document.body); watch();
  banner('done', l);
  return 'ok';
}
export function restore() {
  obs?.disconnect(); obs = null;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode; const o = orig.get(n); if (o !== undefined) n.nodeValue = o; }
  document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(',')).forEach((e) => { const o = origAttr.get(e); if (o) for (const [a, v] of Object.entries(o)) e.setAttribute(a, v); });
  try { tr?.destroy?.(); } catch { /* */ }
  tr = null; active = ''; document.documentElement.lang = SRC; delete document.documentElement.dataset.tr;
}
// Запасний шлях, коли браузер не вміє перекладати на пристрої: та сама сторінка через Google Перекладач.
// Відкривається лише після явної згоди людини, бо тоді Google бачить адресу сторінки і IP відвідувача.
export function proxyUrl(l: string): string {
  const host = location.hostname.replace(/-/g, '--').replace(/\./g, '-');
  const q = new URLSearchParams(location.search); q.set('_x_tr_sl', SRC); q.set('_x_tr_tl', l); q.set('_x_tr_hl', l);
  return `https://${host}.translate.goog${location.pathname}?${q.toString()}${location.hash}`;
}
const G: Record<string, string> = { en: 'Open via Google Translate', pl: 'Otwórz przez Tłumacza Google', de: 'Über Google Übersetzer öffnen', fr: 'Ouvrir via Google Traduction', es: 'Abrir con Google Traductor' };
export function setMode(m: Mode) { try { localStorage.setItem(KEY, m); } catch { /* */ } }

/* ---------- Банер ---------- */
function banner(state: 'offer' | 'load' | 'done' | 'fail' | 'browser', l: string) {
  let b = document.querySelector<HTMLElement>('.ugtr');
  if (!b) { b = document.createElement('div'); b.className = 'ugtr'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Translation'); b.setAttribute('translate', 'no'); document.body.prepend(b); }
  const t = tx(l), name = new Intl.DisplayNames([l], { type: 'language' }).of(l) || l;
  b.lang = l;
  if (state === 'offer') b.innerHTML = `<span class="ugtr-msg">${t[0]}</span><button type="button" class="ugtr-go">${t[1]}: ${name}</button><button type="button" class="ugtr-no">${t[2]}</button>`;
  else if (state === 'load') b.innerHTML = `<span class="ugtr-msg">…</span>`;
  else if (state === 'done') b.innerHTML = `<span class="ugtr-msg">${t[3]}</span><button type="button" class="ugtr-orig">${t[4]}</button><button type="button" class="ugtr-x" aria-label="✕">✕</button>`;
  else if (state === 'browser') b.innerHTML = `<span class="ugtr-msg">${t[0]}</span><button type="button" class="ugtr-g">${G[l] || G.en}</button><button type="button" class="ugtr-no">${t[2]}</button>`;
  else b.innerHTML = `<span class="ugtr-msg">Translation unavailable.</span><button type="button" class="ugtr-no">OK</button>`;
  b.querySelector('.ugtr-go')?.addEventListener('click', () => { setMode(l); start(l, true); });
  b.querySelector('.ugtr-no')?.addEventListener('click', () => { if (state !== 'fail') setMode('uk'); b!.remove(); });
  b.querySelector('.ugtr-orig')?.addEventListener('click', () => { setMode('uk'); restore(); b!.remove(); });
  b.querySelector('.ugtr-x')?.addEventListener('click', () => b!.remove());
  b.querySelector('.ugtr-g')?.addEventListener('click', () => { location.href = proxyUrl(l); });
}

export async function boot() {
  const l = target(); if (!l) return;
  const r = await start(l);
  if (r === 'need-click') banner('offer', l);
  else if (r === 'unsupported' && mode() === 'auto' && !sessionStorage.getItem('ug-tr-hint')) { sessionStorage.setItem('ug-tr-hint', '1'); banner('browser', l); }
}
(window as unknown as { ugTr: unknown }).ugTr = { start, restore, setMode, mode, target, browserLang };
