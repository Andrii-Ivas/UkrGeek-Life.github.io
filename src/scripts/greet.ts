// Вітання на головному екрані, яке складається під відвідувача прямо в браузері.
// Беремо тільки те, що вже лежить у цьому браузері: час у Києві, імʼя з кабінету або з чату L.E.I.L.A.,
// профіль інтересів (лише якщо людина сама його увімкнула) і чергу світла (лише якщо сама її обрала).
// Нічого не відправляється на сервер і не зберігається.
import { pers } from './consent';
import { load, top, LABEL } from './interest';

type Power = { group: string; off: boolean; nxt: string };
const KYIV = 'Europe/Kyiv';
const kyiv = () => new Date(new Date().toLocaleString('en-US', { timeZone: KYIV }));
const pick = <T,>(a: T[], seed: number) => a[Math.abs(seed) % a.length];
const daySeed = (d: Date) => d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();

// Кличний відмінок для звичайних українських імен: Андрію, Олеже, Іване, Олено. Нікнейми і латиницю не чіпаємо.
export function vocative(n: string): string {
  if (!/^[А-ЯІЇЄҐ][а-яіїєґʼ']{1,19}$/.test(n)) return n;
  if (/ій$/.test(n)) return n.slice(0, -2) + 'ію';
  if (/ія$/.test(n)) return n.slice(0, -2) + 'іє';
  if (/й$/.test(n)) return n.slice(0, -1) + 'ю';
  if (/ь$/.test(n)) return n.slice(0, -1) + 'ю';
  if (/а$/.test(n)) return n.slice(0, -1) + 'о';
  if (/о$/.test(n)) return n.slice(0, -1) + 'е';
  if (/г$/.test(n)) return n.slice(0, -1) + 'же';
  if (/к$/.test(n)) return n + 'у';
  if (/[бвдзлмнпрстфхцчшщ]$/.test(n)) return n + 'е';
  return n;
}
export function nameOf(): string {
  const j = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return localStorage.getItem(k); } };
  const u = j('ug-user') as { name?: string } | null, nick = j('ug-nick'), chat = j('ug-name');
  if (u && typeof nick === 'string' && nick.trim()) return nick.trim().slice(0, 20);
  const n = (u && (u.name || '').trim().split(/\s+/)[0]) || (typeof chat === 'string' ? chat.trim() : '') || '';
  return vocative(n.slice(0, 20));
}

// Куди вести людину з кожною темою інтересу
const WHERE: Record<string, string> = {
  power: '/SERVICES → Енергія', money: '/SERVICES → Гроші', weather: '/SERVICES → Погода', safety: '/SERVICES → Безпека', privacy: '/SERVICES → Приватність',
  notify: '/SERVICES → Сповіщення', olx: '/SERVICES → Фото для OLX', video: '/MEDIA', games: '/MEDIA → Стріми', pubg: '/MEDIA → Стріми', deadspace: '/MEDIA → Стріми',
  ghostrecon: '/MEDIA → Популярні', daysgone: '/MEDIA', bioshock: '/MEDIA → Стріми', marvel: '/MEDIA', blog: '/BLOG', hardware: '/ARSENAL → Залізо', code: '/ARSENAL → Код',
  media: '/ARSENAL → Медіа і ШІ', photo: '/MEDIA → Фото', music: '/MEDIA → Музика', leila: 'ядро L.E.I.L.A.', about: '/IDENTITY'
};

export function powerLine(p: Power | null): string {
  if (!p) return '';
  return p.off ? `> Черга ${p.group}: світла зараз нема${p.nxt ? `, дадуть о ${p.nxt}` : ''}. Тримайся, павербанк з тобою.`
    : `> Черга ${p.group}: світло є${p.nxt ? `, вимкнуть о ${p.nxt}` : ''}. Заряджай усе, що має батарею.`;
}

export function greetLines(p: Power | null = null): string[] {
  const d = kyiv(), h = d.getHours(), wd = d.getDay(), seed = daySeed(d), name = nameOf();
  const who = name || pick(['гостю', 'мандрівнику', 'незнайомцю', 'операторе'], seed);
  const Who = who.charAt(0).toUpperCase() + who.slice(1);
  const hi = h < 5 ? pick([`> ${Who}, ${h || 12} ночі. Нормальні люди сплять, а ми тут.`, `> Нічна зміна, ${who}. Сервери не сплять, і ти теж.`], seed)
    : h < 12 ? pick([`> Доброго ранку, ${who}. Кава є? Тоді поїхали.`, `> Ранок, ${who}. Система прогріта, ти теж прокидайся.`], seed)
    : h < 18 ? pick([`> ${Who}, день у розпалі. Сектор 27 на звʼязку.`, `> Привіт, ${who}. Робочий день, а ти тут. Схвалюю.`], seed)
    : pick([`> Добрий вечір, ${who}. Найкращий час щось розібрати.`, `> Вечір, ${who}. Світло вимкнуть, а сайт лишиться.`], seed);

  // Другий рядок: те, що відомо саме про цю людину
  let ctx = '';
  const on = pers() !== 'off';
  const t = on ? top(1)[0] : undefined, x = on ? load() : null;
  if (t && LABEL[t.id]) ctx = `> Бачу, тебе тягне на «${LABEL[t.id]}». Свіже в ${WHERE[t.id] || 'меню'}.`;
  else if (p) ctx = powerLine(p);
  else if (d.getMonth() === 0 && d.getDate() <= 7) ctx = '> 2027 уже тут. Оракул на екрані знає, що на тебе чекає.';
  else if (x && x.visits > 1) ctx = `> Візит №${x.visits}. Ти тут частіше, ніж мій сервер перезавантажується.`;
  else if (wd === 0 || wd === 6) ctx = '> Вихідний. Ідеальний день щось розібрати і не зібрати назад.';
  else ctx = '> Тут залізо, код, стріми і сервіси на кожен день. Гортай.';

  // Третій рядок: або світло, якщо ще не сказали, або підказка, або жарт дня
  let third = '';
  if (p && !ctx.includes('Черга')) third = powerLine(p);
  else if (!p && !localStorage.getItem('ug-power-group') && h >= 6) third = '> Обери свою чергу в /SERVICES, і я казатиму тут про світло.';
  else third = pick([
    '> L.E.I.L.A. спостерігає. Нічого не записує. Просто дивиться.',
    '> Правило №1: автоматизуй усе, що робиш двічі.',
    '> Якщо щось не працює, це фіча. Якщо працює, не чіпай.',
    '> Русня горить, а ми компілюємо. Слава Україні.',
    '> Тут немає реклами, трекерів і мотиваційних цитат. Окрім цієї.',
  ], seed + h);
  return [hi, ctx, third].filter(Boolean);
}
