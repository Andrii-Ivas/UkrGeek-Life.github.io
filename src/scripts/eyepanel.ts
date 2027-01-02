// Панель ока в шапці: що сайт знає про тебе і що з цього корисне зараз.
// Усе береться лише з localStorage цього браузера (і з акаунта, якщо синхронізація увімкнена). Нічого не відправляється.
import { getEye, eyeSVG, labelOf, nickOf, COLORS } from './eye';

const j = <T>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) as T; } catch { return d; } };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const TOPIC_HREF: Record<string, string> = {
  power: '/services/energy', money: '/services/money', weather: '/services/weather', safety: '/services/safety', privacy: '/services/privacy', notify: '/services/notify', olx: '/services/olx',
  video: '/#media', games: '/services/free', pubg: '/#media', deadspace: '/#media', ghostrecon: '/#media', daysgone: '/#media', bioshock: '/#media', marvel: '/#media',
  blog: '/blog/', hardware: '/#arsenal', code: '/#arsenal-code', media: '/#arsenal-media', photo: '/#media-photo', music: '/#media-music', leila: '/#system-core', about: '/#identity'
};
const kyivH = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
const hello = () => { const h = kyivH(); return h < 5 ? 'Доброї ночі' : h < 12 ? 'Доброго ранку' : h < 18 ? 'Доброго дня' : 'Доброго вечора'; };

async function build(pop: HTMLElement) {
  const e = getEye(), name = nickOf(), lab = labelOf(e, name);
  const rows: string[] = [];
  // Інтереси: тільки якщо людина дозволила персоналізацію
  try {
    const [{ pers }, I] = await Promise.all([import('./consent'), import('./interest')]);
    if (pers() !== 'off') {
      const t = I.top(3).filter((x) => I.LABEL[x.id]);
      if (t.length) rows.push(`<li><i class="fa-solid fa-star" aria-hidden="true"></i><span>Тобі цікаво: ${t.map((x) => `<a href="${TOPIC_HREF[x.id] || '/cabinet#t-today'}">${esc(I.LABEL[x.id])}</a>`).join(', ')}</span></li>`);
    } else rows.push('<li><i class="fa-solid fa-star" aria-hidden="true"></i><span>Персоналізацію вимкнено. <a href="/cabinet#t-today">Увімкнути</a>, щоб око підбирало цікаве саме тобі.</span></li>');
  } catch { /* модулі недоступні */ }
  let grp = ''; try { grp = (localStorage.getItem('ug-grid-group') || '').replace(/"/g, ''); } catch { /* */ }
  rows.push(grp ? `<li><i class="fa-solid fa-bolt" aria-hidden="true"></i><span>Твоя черга світла: <a href="/services/energy#grid">${esc(String(grp))}</a></span></li>`
    : '<li><i class="fa-solid fa-bolt" aria-hidden="true"></i><span><a href="/services/energy#grid">Обери свою чергу світла</a>, і я покажу графік.</span></li>');
  const city = j<{ name?: string } | null>('ug-city', null);
  rows.push(city?.name ? `<li><i class="fa-solid fa-cloud-sun" aria-hidden="true"></i><span>Погода для: <a href="/services/weather">${esc(city.name)}</a></span></li>`
    : '<li><i class="fa-solid fa-cloud-sun" aria-hidden="true"></i><span><a href="/services/weather">Вибери місто</a> для погоди.</span></li>');
  try {
    const { ACH } = await import('../data/ach');
    const n = Object.keys(j<Record<string, number>>('ug-ach', {})).length;
    rows.push(`<li><i class="fa-solid fa-trophy" aria-hidden="true"></i><span>Досягнення: <a href="/cabinet#t-profile">${n} з ${ACH.length}</a></span></li>`);
  } catch { /* */ }
  const eggs = j<string[]>('ug-eggs', []);
  if (eggs.length) rows.push(`<li><i class="fa-solid fa-egg" aria-hidden="true"></i><span>Пасхалок знайдено: ${eggs.length} з 10</span></li>`);
  const w = Object.values(j<Record<string, { title: string; at: number }>>('ug-watch', {})).sort((a, b) => b.at - a.at)[0];
  if (w?.title) rows.push(`<li><i class="fa-solid fa-play" aria-hidden="true"></i><span>Продовжити: <a href="/cabinet#t-mine">${esc(w.title.slice(0, 48))}</a></span></li>`);

  pop.innerHTML = `<div class="eyehd"><span class="eyebig">${eyeSVG(e, 64, name ? `Аватар: ${name}` : 'Аватар')}</span><div>`
    + `<b class="eyelab" data-font="${e.t}">${esc(lab || 'Без підпису')}</b><small>${esc(hello())}${name ? ', ' + esc(name) : ''}! Колір: ${esc(COLORS[e.c]?.[0] || '')}</small></div></div>`
    + `<ul class="eyelist">${rows.join('')}</ul>`
    + `<div class="eyeact"><a class="svcb" href="/cabinet">КАБІНЕТ</a><a class="svcb" href="/cabinet#t-profile">НАЛАШТУВАТИ ОКО</a><a class="svcb" href="/cabinet#t-mine">ЩО Я ЗНАЮ ПРО ТЕБЕ</a></div>`
    + '<p class="muted">Усе це лежить лише в твоєму браузері та акаунті. Стерти можна в кабінеті, розділ «Безпека».</p>';
}

export function initEyePanel() {
  const btn = document.getElementById('eye-btn'), pop = document.getElementById('eye-pop');
  if (!btn || !pop) return;
  const set = async (v: boolean) => {
    if (v) await build(pop);
    pop.hidden = !v; btn.setAttribute('aria-expanded', String(v));
    if (v) pop.querySelector<HTMLElement>('a')?.focus();
  };
  btn.addEventListener('click', () => set(!!pop.hidden));
  document.addEventListener('click', (ev) => { if (!pop.hidden && !(ev.target as Element).closest('.eyewrap')) set(false); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !pop.hidden) { set(false); btn.focus(); } });
}
