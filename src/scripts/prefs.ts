import { unlock } from './ach';
// Налаштування сайту й доступність: localStorage 'ug-prefs', класи на <html>, подія 'ug-prefs' для головної сторінки.
// Дощ вмикає для всього сайту тільки адмін (src/data/flags.json → <meta name="ug-rain">). Відвідувач може лише зупинити весь рух.
export type Contrast = 'n' | 'h' | 'max';
export type Theme = 'green' | 'amber' | 'ua' | 'ice';
export type Prefs = { theme: Theme; rain: boolean; crt: boolean; motion: boolean; contrast: Contrast; fs: 'm' | 'l' | 'xl' | 'xxl'; font: 'term' | 'read'; space: boolean; links: boolean; tts: boolean };
const KEY = 'ug-prefs';
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const moreContrast = typeof matchMedia === 'function' && matchMedia('(prefers-contrast: more)').matches;
const siteRain = (document.querySelector('meta[name="ug-rain"]') as HTMLMetaElement | null)?.content !== 'off';
const DEF: Omit<Prefs, 'rain'> = { theme: 'green', crt: !reduce, motion: !reduce, contrast: moreContrast ? 'h' : 'n', fs: 'm', font: 'term', space: false, links: false, tts: false };

export function getPrefs(): Prefs {
  let s: Record<string, unknown> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* немає */ }
  const contrast: Contrast = s.contrast === true ? 'h' : s.contrast === false ? 'n' : (['n', 'h', 'max'].includes(String(s.contrast)) ? s.contrast as Contrast : DEF.contrast);
  const p = { ...DEF, ...s, contrast } as Prefs;
  p.rain = siteRain && p.motion;
  return p;
}
function apply(p: Prefs) {
  const c = document.documentElement.classList;
  c.toggle('pref-norain', !p.rain); c.toggle('pref-nocrt', !p.crt || p.contrast === 'max'); c.toggle('pref-still', !p.motion);
  c.toggle('pref-contrast', p.contrast !== 'n'); c.toggle('pref-max', p.contrast === 'max');
  c.toggle('pref-fs-l', p.fs === 'l'); c.toggle('pref-fs-xl', p.fs === 'xl'); c.toggle('pref-fs-xxl', p.fs === 'xxl');
  for (const t of ['amber', 'ua', 'ice']) c.toggle('theme-' + t, p.theme === t);
  c.toggle('pref-read', p.font === 'read'); c.toggle('pref-space', p.space); c.toggle('pref-links', p.links);
}
export function setPrefs(patch: Partial<Prefs>) {
  if (patch.theme && patch.theme !== 'green') unlock('theme');
  const { rain: _r, ...p } = { ...getPrefs(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* приватний режим */ }
  const full = getPrefs(); apply(full); sync(full);
  if (!full.tts) stopSpeak();
  window.dispatchEvent(new CustomEvent('ug-prefs', { detail: full }));
}
function sync(p: Prefs) {
  document.querySelectorAll<HTMLInputElement>('#prefs [data-pref]').forEach((i) => {
    const k = i.dataset.pref as keyof Prefs;
    if (i.type === 'radio') i.checked = String(p[k]) === i.value; else i.checked = !!p[k];
  });
}

/* ---------- озвучка (Web Speech API, усе локально в браузері) ---------- */
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
let voice: SpeechSynthesisVoice | null = null;
const pickVoice = () => { const v = synth?.getVoices() || []; voice = v.find((x) => /^uk/i.test(x.lang)) || null; };
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
function chunks(t: string): string[] {
  const out: string[] = []; let cur = '';
  for (const part of t.replace(/\s+/g, ' ').split(/(?<=[.!?…:;])\s+/)) {
    if ((cur + ' ' + part).length > 220) { if (cur) out.push(cur); cur = part.slice(0, 400); } else cur = cur ? cur + ' ' + part : part;
  }
  if (cur) out.push(cur); return out;
}
export function speak(text: string, queue = false) {
  if (!synth || !text.trim()) return;
  if (!queue) synth.cancel();
  for (const c of chunks(text)) { const u = new SpeechSynthesisUtterance(c); u.lang = voice?.lang || 'uk-UA'; if (voice) u.voice = voice; u.rate = 1; synth.speak(u); }
}
export function stopSpeak() { synth?.cancel(); }
function nameOf(el: Element): string {
  const h = el as HTMLElement;
  const lbl = h.getAttribute('aria-label') || (h as HTMLImageElement).alt || h.getAttribute('title');
  if (lbl) return lbl;
  if (h instanceof HTMLInputElement || h instanceof HTMLSelectElement || h instanceof HTMLTextAreaElement) {
    const ph = h instanceof HTMLSelectElement ? '' : h.placeholder;
    const l = h.labels?.[0]?.textContent || ph || '';
    const v = h instanceof HTMLSelectElement ? h.selectedOptions[0]?.textContent || '' : h instanceof HTMLInputElement && (h.type === 'checkbox' || h.type === 'radio') ? (h.checked ? 'увімкнено' : 'вимкнено') : '';
    return `${l} ${v}`.trim();
  }
  return (h.innerText || h.textContent || '').trim().slice(0, 240);
}
function readPage() {
  const sel = getSelection()?.toString() || '';
  if (sel.trim()) { speak(sel); return; }
  const root = document.querySelector('main .view.on') || document.querySelector('main') || document.body;
  speak((root as HTMLElement).innerText || '');
}
let lastSpoken = 0;
document.addEventListener('focusin', (e) => {
  if (!getPrefs().tts) return;
  const el = (e.target as Element).closest('a,button,input,select,textarea,[role=button],[tabindex]');
  if (el && el.id !== 'prefs-read') { lastSpoken = Date.now(); speak(nameOf(el)); }
});
document.addEventListener('click', (e) => {
  if (!getPrefs().tts || Date.now() - lastSpoken < 400) return;
  const el = (e.target as Element).closest('img[alt],[aria-label],a,button');
  if (el && !(el as HTMLElement).closest('#prefs .prefs-f, #prefs-read')) speak(nameOf(el));
});
document.addEventListener('keydown', (e) => {
  if (e.altKey && e.shiftKey && (e.key === 'R' || e.key === 'r' || e.code === 'KeyR')) { e.preventDefault(); readPage(); }
  if (e.key === 'Escape' && synth?.speaking) stopSpeak();
});

// Кнопка озвучки в шапці: читає сторінку або виділений текст, другий натиск зупиняє
const ttsBtns = document.querySelectorAll<HTMLButtonElement>('[data-tts-toggle]');
if (!synth) ttsBtns.forEach((b) => { b.hidden = true; });
const markTts = (on: boolean) => ttsBtns.forEach((b) => { b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Зупинити озвучку' : 'Озвучити сторінку'); });
ttsBtns.forEach((b) => b.addEventListener('click', () => {
  if (synth?.speaking) { stopSpeak(); markTts(false); return; }
  readPage(); markTts(true); unlock('tts');
  const t = setInterval(() => { if (!synth?.speaking && !synth?.pending) { markTts(false); clearInterval(t); } }, 600);
}));

apply(getPrefs());
(window as unknown as { ugPrefs: unknown }).ugPrefs = { get: getPrefs, set: setPrefs, speak, stop: stopSpeak };

const dlg = document.getElementById('prefs') as HTMLDialogElement | null;
if (dlg) {
  sync(getPrefs());
  if (!synth) dlg.querySelectorAll<HTMLElement>('[data-tts]').forEach((el) => { el.hidden = true; });
  else if (!voice) setTimeout(() => { const n = dlg.querySelector('#tts-note'); if (n && !voice) n.textContent = 'У системі не знайшовся український голос, тож браузер читатиме голосом за замовчуванням. Додай українську мову в налаштуваннях синтезу мовлення телефона чи компʼютера.'; }, 1200);
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-prefs]');
    if (!b) return;
    e.preventDefault(); sync(getPrefs());
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  });
  dlg.addEventListener('change', (e) => {
    const i = e.target as HTMLInputElement; const k = i.dataset.pref as keyof Prefs; if (!k) return;
    setPrefs({ [k]: i.type === 'radio' ? i.value : i.checked } as Partial<Prefs>);
  });
  dlg.querySelector('[data-prefs-reset]')?.addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch { /* */ } setPrefs({}); });
  dlg.querySelector('#prefs-read')?.addEventListener('click', () => { dlg.close(); unlock('tts'); setTimeout(readPage, 150); });
  dlg.querySelector('#prefs-stop')?.addEventListener('click', stopSpeak);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

// Шапка: якщо ти увійшов у кабінет, замість «Вхід / Реєстрація» показуємо «Кабінет»
try {
  const u = JSON.parse(localStorage.getItem('ug-user') || 'null') as { name?: string } | null;
  document.querySelectorAll<HTMLElement>('[data-auth="out"]').forEach((el) => { el.hidden = !!u; });
  document.querySelectorAll<HTMLElement>('[data-auth="in"]').forEach((el) => { el.hidden = !u; });
  if (u?.name) document.querySelectorAll<HTMLElement>('[data-auth-name]').forEach((el) => { el.textContent = u.name!.trim().split(/\s+/)[0].slice(0, 14).toUpperCase(); });
} catch { /* немає даних */ }

// Назва в шапці біля L.E.I.L.A.: гостям «ANDRII IVAS», після входу імʼя користувача (нікнейм з кабінету або перше імʼя). UKRGEEKLIFE лишається.
function brandName() {
  let u: { name?: string } | null = null, nick = '';
  try { u = JSON.parse(localStorage.getItem('ug-user') || 'null'); } catch { /* */ }
  try { nick = JSON.parse(localStorage.getItem('ug-nick') || '""'); } catch { nick = localStorage.getItem('ug-nick') || ''; }
  const name = u ? ((nick || '').trim() || (u.name || '').trim().split(/\s+/)[0] || '') : '';
  document.querySelectorAll<HTMLAnchorElement>('header a.brand').forEach((a) => {
    const b = a.querySelector('b'); if (!b) return;
    const t = name ? name.slice(0, 16).toUpperCase() : 'ANDRII IVAS';
    if (b.textContent !== t) { b.textContent = t; a.setAttribute('aria-label', `${name ? name.slice(0, 16) : 'Andrii Ivas'}, UkrGeekLife: на головну`); a.classList.toggle('brand-user', !!name); }
  });
}
brandName();
// Око-аватар у кнопці кабінету після входу
{ let on = false; const eyeGo = () => { try { if (on || !localStorage.getItem('ug-user')) return; on = true; import('./eye').then((m) => { const p = () => m.paintHeader(); p(); ['ug-eye', 'ug-synced', 'storage', 'ug-local-change'].forEach((ev) => addEventListener(ev, p)); }); } catch { /* */ } }; eyeGo(); addEventListener('ug-local-change', eyeGo); }
addEventListener('ug-synced', brandName); addEventListener('storage', brandName); addEventListener('ug-local-change', () => setTimeout(brandName, 50));

// Кабінет: якщо ти увійшов, налаштування синхронізуються між пристроями (модуль вантажиться, коли браузер вільний)
try {
  if (localStorage.getItem('ug-user')) { const go = () => { import('./sync').then((m) => m.start()).catch(() => undefined); }; if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 1500); }
} catch { /* без сховища */ }
addEventListener('ug-synced', () => { const p = getPrefs(); apply(p); sync(p); });

// Переклад мовою відвідувача: модуль вантажимо, лише якщо мова не українська або відкрито налаштування
{
  let m = 'auto'; try { m = localStorage.getItem('ug-lang') || 'auto'; } catch { /* */ }
  const bl = (navigator.languages?.[0] || navigator.language || 'uk').toLowerCase().split('-')[0];
  if (m !== 'uk' && (m !== 'auto' || bl !== 'uk')) { const go = () => import('./translate').then((t) => t.boot()); 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1200); }
  const sel = document.getElementById('pr-lang') as HTMLSelectElement | null;
  if (sel) {
    import('./translate').then((t) => {
      for (const [v, n] of t.LANGS) { const o = document.createElement('option'); o.value = v; o.textContent = n; sel.append(o); }
      sel.options[0].textContent = 'Автоматично: ' + (new Intl.DisplayNames(['uk'], { type: 'language' }).of(t.browserLang()) || t.browserLang());
      sel.value = t.mode();
      sel.addEventListener('change', async () => {
        t.setMode(sel.value); t.restore(); const l = t.target();
        if (l) { const r = await t.start(l, true); if (r === 'unsupported' && confirm('Цей браузер не вміє перекладати на пристрої. Відкрити сайт через Google Перекладач? Тоді Google побачить адресу сторінки і твою IP-адресу.')) location.href = t.proxyUrl(l); }
      });
    });
  }
}
// Персоналізація: одна відмітка візиту за сесію, лише з дозволу
import('./interest').then((m) => m.visit());
// Офлайн-режим: service worker кешує сторінки і останні дані сервісів на випадок відключень
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => { navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined); });
addEventListener('offline', () => { import('./ach').then((m) => m.toast('Немає інтернету', 'Показую збережені сторінки й останні дані.')); });
addEventListener('online', () => { import('./ach').then((m) => m.toast('Звʼязок відновлено', '')); });

// L.E.I.L.A. у хедері підсторінок: вікно розмови замість переходу на головну (без JS лишається посилання)
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[data-leila]'); if (!a || (e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
  e.preventDefault(); import('./voice').then((m) => m.openLeila());
});

/* Горизонтальні стрічки (підменю, фільтри, вкладки): тінь-підказка з того боку, куди ще можна гортати */
const HS = '.subnav,.pnav,.filt,.vtabs,.cab-tabs';
function hsEdge(n: HTMLElement) {
  const max = n.scrollWidth - n.clientWidth;
  n.classList.toggle('hs-l', max > 2 && n.scrollLeft > 2);
  n.classList.toggle('hs-r', max > 2 && n.scrollLeft < max - 2);
}
function hsAll() { document.querySelectorAll<HTMLElement>(HS).forEach(hsEdge); }
document.addEventListener('scroll', (e) => { const t = e.target; if (t instanceof HTMLElement && t.matches(HS)) hsEdge(t); }, { capture: true, passive: true });
addEventListener('resize', hsAll, { passive: true });
addEventListener('hashchange', () => setTimeout(hsAll, 60));
let hsT = 0;
new MutationObserver(() => { if (!hsT) hsT = window.setTimeout(() => { hsT = 0; hsAll(); }, 120); }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-current', 'aria-pressed'] });
setTimeout(hsAll, 0);
