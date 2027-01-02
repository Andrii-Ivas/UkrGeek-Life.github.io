// «Для тебе»: добірка на основі власного профілю інтересів (див. scripts/interest.ts) і твоїх налаштувань.
// Без дозволу на персоналізацію показує лише підказки з налаштувань і пропонує увімкнути профіль.
import { useEffect, useState } from 'preact/hooks';
import { Card, ls } from './ui';
import { top, load, LABEL, GAMES } from '../../scripts/interest';
import { pers, saveConsent, type Pers } from '../../scripts/consent';
import { VID, MENU } from '../../data/site';
import { ACH } from '../../data/ach';
import { ENERGY0, type Energy } from './calc';
import { getEye, eyeSVG } from '../../scripts/eye';

type Rec = { k: string; t: string; d: string; href?: string; yt?: [string, string, boolean]; icon: string };
type Post = { slug: string; title: string; date: string };
const posts = (): Post[] => { try { return JSON.parse(document.getElementById('cab-feed')?.textContent || '{}').posts || []; } catch { return []; } };
const kyivH = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
export const hello = () => { const h = kyivH(); return h < 5 ? 'Доброї ночі' : h < 12 ? 'Доброго ранку' : h < 18 ? 'Доброго дня' : 'Доброго вечора'; };

export function PersChoice({ small }: { small?: boolean }) {
  const [p, setP] = useState<Pers>(pers());
  useEffect(() => { const f = () => setP(pers()); addEventListener('ug-consent', f); return () => removeEventListener('ug-consent', f); }, []);
  const set = (v: Pers) => { if (v === 'off' && p !== 'off' && !confirm('Вимкнути персоналізацію і стерти профіль інтересів?')) return; if (v === 'off') import('../../scripts/interest').then((m) => m.wipe()); saveConsent({ pers: v }); };
  return <fieldset class="cab-pers"><legend class={small ? 'sr' : ''}>Де зберігати профіль інтересів</legend>
    {([['off', 'Вимкнено', 'Нічого не запамʼятовую'], ['local', 'Цей браузер', 'Профіль лише на цьому пристрої'], ['account', 'Акаунт', 'Профіль на всіх твоїх пристроях']] as [Pers, string, string][]).map(([v, l, d]) =>
      <label><input type="radio" name="cab-pers" checked={p === v} onChange={() => set(v)} /> <b>{l}</b> <small class="muted">{d}</small></label>)}
  </fieldset>;
}

function recs(): Rec[] {
  const out: Rec[] = [], x = load(), seen = x.seen, t = top(8).map((e) => e.id);
  const push = (r: Rec) => { if (!out.some((o) => o.k === r.k)) out.push(r); };
  // 1. Продовжити перегляд
  const w = Object.values(ls<Record<string, { id: string; title: string; t: number; d: number; at: number; src: string }>>('ug-watch', {})).sort((a, b) => b.at - a.at)[0];
  if (w && w.src === 'yt') push({ k: 'watch', icon: 'fa-play', t: w.title, d: `Продовжити з ${Math.floor(w.t / 60)}:${String(w.t % 60).padStart(2, '0')}`, yt: [w.id.split(':')[1], w.title, false] });
  // 2. За темами, від найцікавішої
  const svcUsed = new Set(ls<string[]>('ug-svc-used', []).map((s) => s.replace(/\/$/, '')));
  const byTopic: Record<string, () => void> = {
    power: () => {
      if (!localStorage.getItem('ug-grid-group')) push({ k: 'grid', icon: 'fa-bolt', t: 'Обери свою чергу світла', d: 'Дашборд покаже, коли вимкнуть саме в тебе.', href: '/services/energy' });
      else if (JSON.stringify(ls<Energy>('ug-energy', ENERGY0)) === JSON.stringify(ENERGY0)) push({ k: 'energy', icon: 'fa-car-battery', t: 'Опиши свій запас енергії', d: 'Порахую, чи вистачить акумулятора на відключення.', href: '#t-home' });
      else if (!ls<string[]>('ug-push-topics', []).includes('power')) push({ k: 'npower', icon: 'fa-bell', t: 'Сповіщення про світло', d: 'Попереджу за 30 хвилин до вимкнення.', href: '/services/notify' });
    },
    money: () => { if (!localStorage.getItem('ug-fop-g')) push({ k: 'fop', icon: 'fa-file-invoice', t: 'Календар ФОП', d: 'Строки податків для твоєї групи.', href: '/services/money' }); else if (!localStorage.getItem('ug-util')) push({ k: 'util', icon: 'fa-gauge', t: 'Лічильники', d: 'Записуй показники і бач витрату за місяць.', href: '#t-home' }); },
    weather: () => { if (!localStorage.getItem('ug-city')) push({ k: 'city', icon: 'fa-cloud-sun', t: 'Твоє місто для погоди', d: 'Погода і попередження на дашборді.', href: '/services/weather' }); },
    privacy: () => { const h = ls<Record<string, boolean>>('ug-hyg', {}); const n = Object.values(h).filter(Boolean).length; if (n < 10) push({ k: 'hyg', icon: 'fa-user-shield', t: 'Цифрова гігієна', d: n ? `Виконано ${n} пунктів, продовжуй.` : 'Чекліст захисту акаунтів за 10 хвилин.', href: '/services/privacy#hyg' }); },
    safety: () => { if (!localStorage.getItem('ug-kit-checked')) push({ k: 'kit', icon: 'fa-suitcase-medical', t: 'Тривожна валізка', d: 'Список, що зібрати, з позначками.', href: '/services/safety' }); }
  };
  const gameT = t.filter((id) => GAMES.some(([, g]) => g === id));
  const vids = [...VID.popular, ...VID.streams, ...VID.shorts];
  const vid = () => {
    const pool = vids.filter((v) => !seen['yt:' + v[0]]);
    const pick = gameT.length ? pool.find((v) => GAMES.some(([re, g]) => g === gameT[0] && re.test(v[1]))) : undefined;
    const v = pick || pool[0];
    if (v) push({ k: 'vid', icon: 'fa-youtube', t: v[1], d: pick ? `Бо ти дивишся ${LABEL[gameT[0]]}` : 'Ще не бачив', yt: [v[0], v[1], v[2] === 'short'] });
  };
  const post = () => { const p = posts().find((p) => !seen['post:' + p.slug]); if (p) push({ k: 'post', icon: 'fa-newspaper', t: p.title, d: `Новий запис у блозі, ${p.date}`, href: '/blog/' + p.slug }); };
  for (const id of t) { if (byTopic[id]) byTopic[id](); else if (id === 'video' || id === 'games' || gameT.includes(id)) vid(); else if (id === 'blog') post(); }
  // 3. Якщо профіль порожній або мало: загальні кроки
  if (out.length < 4) { post(); vid(); }
  const svcs: [string, string, string, string][] = [['/services/energy', 'fa-bolt', 'Енергія', 'Графік світла і запас енергії'], ['/services/money', 'fa-coins', 'Гроші', 'Курс з порогом і ФОП'], ['/services/privacy', 'fa-user-shield', 'Приватність', 'Чистка посилань, паролі, шифрування'], ['/services/weather', 'fa-cloud-sun', 'Погода', 'Погода і магнітні бурі'], ['/services/safety', 'fa-shield-heart', 'Безпека', 'Укриття, валізка, перевірка пароля'], ['/services/tools', 'fa-toolbox', 'Інструменти', 'Фокус-таймер, QR-код, латиниця']];
  for (const [h, i, n, d] of svcs) if (out.length < 5 && !svcUsed.has(h)) push({ k: h, icon: i, t: n, d: 'Ще не відкрито. ' + d + '.', href: h });
  return out.slice(0, 5);
}

function nextAch(): string | null {
  const got = ls<Record<string, number>>('ug-ach', {});
  if (!got.sections) { const s = ls<string[]>('ug-seen', []); return `До «Картограф»: ${s.length} з ${MENU.length} розділів головної.`; }
  if (!got.services) { const s = ls<string[]>('ug-svc-used', []); return `До «Сервісний режим»: ${s.length} з 5 сервісів.`; }
  const left = ACH.filter((a) => !got[a.id]).length; return left ? `Лишилось ${left} досягнень, частина секретні.` : null;
}

export default function ForYou({ name }: { name: string }) {
  const [p, setP] = useState<Pers>(pers()), [n, setN] = useState(0);
  useEffect(() => { const f = () => { setP(pers()); setN((x) => x + 1); }; ['ug-consent', 'ug-synced', 'ug-local-change'].forEach((e) => addEventListener(e, f)); return () => ['ug-consent', 'ug-synced', 'ug-local-change'].forEach((e) => removeEventListener(e, f)); }, []);
  const r = recs(), a = nextAch(), tp = p !== 'off' ? top(3) : [];
  void n;
  const open = async (x: Rec) => { if (x.yt) { const { play } = await import('../../scripts/player'); play({ src: 'yt', id: x.yt[0], title: x.yt[1], href: x.yt[2] ? 'https://www.youtube.com/shorts/' + x.yt[0] : 'https://www.youtube.com/watch?v=' + x.yt[0], short: x.yt[2] }); } };
  return <section class="cab-fy" aria-labelledby="fy-h">
    <h2 id="fy-h" class="fy-hd"><a href="#t-profile" class="eyebig" title="Налаштувати око" dangerouslySetInnerHTML={{ __html: eyeSVG(getEye(), 48, 'Твоє око: налаштувати') }} /><span>{hello()}, {name}</span></h2>
    {tp.length ? <p class="muted">Підлаштовано під тебе: {tp.map((e) => LABEL[e.id] || e.id).join(', ')}. <a href="#t-mine">Що сайт про мене знає</a></p>
      : p === 'off' ? null : <p class="muted">Профіль інтересів ще порожній: походи сайтом, і добірка стане точнішою.</p>}
    <ul class="cab-fyl">{r.map((x) => <li>
      <i class={`${x.icon === 'fa-youtube' ? 'fa-brands' : 'fa-solid'} ${x.icon}`} aria-hidden="true" />
      <div>{x.yt ? <button type="button" class="lnk" onClick={() => open(x)}>{x.t}</button> : <a href={x.href}>{x.t}</a>}<small class="muted">{x.d}</small></div>
    </li>)}</ul>
    {a && <p class="muted">🏆 {a}</p>}
    {p === 'off' && <Card icon="fa-wand-magic-sparkles" h="Увімкнути персоналізацію?">
      <p>Кабінет може підлаштовуватись під тебе: порядок віджетів, відео, записи і нагадування за тим, що ти відкриваєш на сайті. Стороннім сервісам нічого не йде, стерти профіль можна однією кнопкою.</p>
      <PersChoice />
    </Card>}
  </section>;
}
