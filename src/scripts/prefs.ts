// Налаштування сайту: localStorage 'ug-prefs', класи на <html>, подія 'ug-prefs' для головної сторінки.
export type Prefs = { rain: boolean; crt: boolean; motion: boolean; contrast: boolean; fs: 'm' | 'l' | 'xl' };
const KEY = 'ug-prefs';
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEF: Prefs = { rain: !reduce, crt: !reduce, motion: !reduce, contrast: false, fs: 'm' };

export function getPrefs(): Prefs {
  try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEF }; }
}
function apply(p: Prefs) {
  const c = document.documentElement.classList;
  c.toggle('pref-norain', !p.rain); c.toggle('pref-nocrt', !p.crt); c.toggle('pref-still', !p.motion);
  c.toggle('pref-contrast', p.contrast); c.toggle('pref-fs-l', p.fs === 'l'); c.toggle('pref-fs-xl', p.fs === 'xl');
}
export function setPrefs(patch: Partial<Prefs>) {
  const p = { ...getPrefs(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* приватний режим */ }
  apply(p); sync(p);
  window.dispatchEvent(new CustomEvent('ug-prefs', { detail: p }));
}
function sync(p: Prefs) {
  document.querySelectorAll<HTMLInputElement>('#prefs [data-pref]').forEach((i) => {
    const k = i.dataset.pref as keyof Prefs;
    if (i.type === 'radio') i.checked = p[k] === i.value; else i.checked = !!p[k];
  });
}
apply(getPrefs());
(window as unknown as { ugPrefs: unknown }).ugPrefs = { get: getPrefs, set: setPrefs };

const dlg = document.getElementById('prefs') as HTMLDialogElement | null;
if (dlg) {
  sync(getPrefs());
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
  dlg.querySelector('[data-prefs-reset]')?.addEventListener('click', () => setPrefs({ ...DEF }));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

// Шапка: якщо ти увійшов у кабінет, замість «Вхід / Реєстрація» показуємо «Кабінет»
try {
  const u = JSON.parse(localStorage.getItem('ug-user') || 'null') as { name?: string } | null;
  document.querySelectorAll<HTMLElement>('[data-auth="out"]').forEach((el) => { el.hidden = !!u; });
  document.querySelectorAll<HTMLElement>('[data-auth="in"]').forEach((el) => { el.hidden = !u; });
  if (u?.name) document.querySelectorAll<HTMLElement>('[data-auth-name]').forEach((el) => { el.textContent = u.name!.slice(0, 18).toUpperCase(); });
} catch { /* немає даних */ }
