// «Сьогодні»: живі віджети з твоїми налаштуваннями. Порядок і видимість зберігаються в 'ug-dash'.
import { useEffect, useState } from 'preact/hooks';
import { Card, Row, useLs, getJSON, kyivYmd, kyivMin, fmt, ls } from './ui';
import ForYou from './ForYou';
import { top } from '../../scripts/interest';
import { pers } from '../../scripts/consent';
import { fopEvents, usableWh, gridNow, gridFile, SVITLO, hhmm, ENERGY0, type Energy, type GridDay } from './calc';

type W = { id: string; h: string; icon: string; C: () => preact.JSX.Element };
const tomorrow = () => kyivYmd(new Date(Date.now() + 864e5));

function useData<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [s, set] = useState<{ d?: T; e?: boolean }>({});
  useEffect(() => { let on = true; fn().then((d) => on && set({ d })).catch(() => on && set({ e: true })); return () => { on = false; }; }, deps);
  return s;
}
const Err = () => <p class="muted">Дані зараз недоступні.</p>;
const Need = ({ t, href }: { t: string; href: string }) => <p class="muted">{t} <a href={href}>Налаштувати</a></p>;

function Power() {
  const f = gridFile();
  const s = useData(() => f ? getJSON<{ group: string; days: GridDay[] }>(SVITLO + f) : Promise.reject(), [f]);
  if (!f) return <Need t="Черга світла не обрана." href="/services/energy" />;
  if (s.e) return <Err />; if (!s.d) return <p class="muted">завантажую…</p>;
  const g = gridNow(s.d.days, kyivYmd(), tomorrow(), kyivMin());
  return <>
    <p class="big">{g.cur ? '⚫ Світла немає' : '🟢 Світло є'}</p>
    <Row k="Черга">{s.d.group}</Row>
    {g.cur && <Row k="Увімкнуть о">{g.cur.b} (через {hhmm(g.cur.left)})</Row>}
    {g.next && <Row k="Наступне вимкнення">{g.next.a}–{g.next.b}{g.next.in < 1440 ? ` (через ${hhmm(g.next.in)})` : ''}</Row>}
    {!g.cur && !g.next && <p class="muted">Вимкнень за графіком не заплановано.</p>}
  </>;
}
function Weather() {
  const c = ls<{ name: string; lat: number; lon: number } | null>('ug-city', null);
  const s = useData(() => c ? getJSON<{ current: { temperature_2m: number; wind_speed_10m: number }; daily: { temperature_2m_min: number[]; temperature_2m_max: number[]; precipitation_probability_max: number[] } }>(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&timezone=Europe%2FKyiv&current=temperature_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2`) : Promise.reject(), [c?.lat, c?.lon]);
  if (!c) return <Need t="Місто не обране." href="/services/weather" />;
  if (s.e) return <Err />; if (!s.d) return <p class="muted">завантажую…</p>;
  const d = s.d.daily;
  return <><p class="big">{Math.round(s.d.current.temperature_2m)}° · {c.name}</p><Row k="Вітер">{Math.round(s.d.current.wind_speed_10m)} км/год</Row><Row k="Завтра">{Math.round(d.temperature_2m_min[1])}…{Math.round(d.temperature_2m_max[1])}°, опади {d.precipitation_probability_max[1]}%</Row></>;
}
function Fx() {
  const th = ls<{ cur: string; dir: string; v: number }[]>('ug-fx-th', []);
  const s = useData(() => getJSON<{ currencyCodeA: number; currencyCodeB: number; rateBuy?: number; rateSell?: number }[]>('https://api.monobank.ua/bank/currency'));
  if (s.e) return <p class="muted">Монобанк дає курс не частіше ніж раз на 5 хвилин. Онови згодом.</p>; if (!s.d) return <p class="muted">завантажую…</p>;
  const p = (c: number) => s.d!.find((x) => x.currencyCodeA === c && x.currencyCodeB === 980);
  const u = p(840), e = p(978);
  return <>{u && <Row k="Долар">{fmt(u.rateBuy!, 2)} / {fmt(u.rateSell!, 2)}</Row>}{e && <Row k="Євро">{fmt(e.rateBuy!, 2)} / {fmt(e.rateSell!, 2)}</Row>}
    {th.map((t) => { const r = t.cur === '840' ? u : e; const v = r ? (t.dir === '>' ? r.rateBuy! : r.rateSell!) : 0; const hit = t.dir === '>' ? v > t.v : v < t.v; return <Row k={`Поріг ${t.cur === '840' ? 'долар' : 'євро'} ${t.dir === '>' ? '>' : '<'} ${t.v}`}>{hit ? <span class="warn">спрацював</span> : 'ні'}</Row>; })}</>;
}
function Kp() {
  const s = useData(() => getJSON<{ time_tag: string; kp: number; observed: string }[]>('https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json'));
  if (s.e) return <Err />; if (!s.d) return <p class="muted">завантажую…</p>;
  const now = [...s.d].filter((x) => x.observed !== 'predicted').pop(), tm = tomorrow();
  const tmax = Math.max(0, ...s.d.filter((x) => kyivYmd(new Date(x.time_tag.replace(' ', 'T') + 'Z')) === tm).map((x) => x.kp));
  return <><p class="big">Kp {now ? fmt(now.kp) : '—'}</p><Row k="Завтра максимум">{fmt(tmax)} {tmax >= 5 ? <span class="warn">буря</span> : ''}</Row></>;
}
function Fop() {
  const g = localStorage.getItem('ug-fop-g') || '';
  if (!g) return <Need t="Група ФОП не обрана." href="/services/notify" />;
  const today = kyivYmd(), ev = fopEvents(g, new Date().getFullYear()).filter((e) => e.ymd >= today).slice(0, 3);
  return <>{ev.map((e) => <Row k={new Date(e.ymd + 'T12:00:00Z').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}>{e.t}</Row>)}</>;
}
function Silence() {
  const [m, setM] = useState(kyivMin()); useEffect(() => { const t = setInterval(() => setM(kyivMin()), 20000); return () => clearInterval(t); }, []);
  const left = (9 * 60 - m + 1440) % 1440;
  return m >= 9 * 60 && m < 9 * 60 + 1 ? <p class="big">Хвилина мовчання</p> : <Row k="До 9:00">{hhmm(left)}</Row>;
}
function EnergyW() {
  const e = ls<Energy>('ug-energy', ENERGY0), wh = usableWh(e).total, f = gridFile();
  const s = useData(() => f ? getJSON<{ days: GridDay[] }>(SVITLO + f) : Promise.reject(), [f]);
  const hours = e.load ? wh / e.load : 0;
  const g = s.d ? gridNow(s.d.days, kyivYmd(), tomorrow(), kyivMin()) : null, need = g?.cur ? g.cur.left / 60 : g?.next ? (g.next.end - g.next.start) / 60 : 0;
  return <><Row k="Запас енергії">≈ {fmt(wh, 0)} Вт·год</Row><Row k="При навантаженні">{e.load} Вт → {fmt(hours)} год</Row>
    {need > 0 && <p class={hours >= need ? 'ok' : 'warn'}>{g?.cur ? 'Поточне відключення' : 'Наступне відключення'} триває {fmt(need)} год: {hours >= need ? 'запасу вистачить' : `не вистачить ${fmt(need - hours)} год`}.</p>}
    <p class="muted"><a href="#t-home">Змінити енергопрофіль</a></p></>;
}
function Notify() {
  const on = localStorage.getItem('ug-push-on') === '1', t = ls<string[]>('ug-push-topics', []);
  return <><Row k="На цьому пристрої">{on ? `увімкнено, тем: ${t.length}` : 'вимкнено'}</Row><a class="svcb" href="/services/notify">→ НАЛАШТУВАТИ</a></>;
}

const ALL: W[] = [
  { id: 'power', h: 'Світло', icon: 'fa-bolt', C: Power }, { id: 'weather', h: 'Погода', icon: 'fa-cloud-sun', C: Weather }, { id: 'fx', h: 'Курс', icon: 'fa-money-bill-transfer', C: Fx },
  { id: 'energy', h: 'Мій запас енергії', icon: 'fa-car-battery', C: EnergyW }, { id: 'kp', h: 'Магнітні бурі', icon: 'fa-sun', C: Kp }, { id: 'fop', h: 'Строки ФОП', icon: 'fa-file-invoice', C: Fop },
  { id: 'silence', h: 'Хвилина мовчання', icon: 'fa-dove', C: Silence }, { id: 'notify', h: 'Сповіщення', icon: 'fa-bell', C: Notify }
];

// Вага віджета з профілю інтересів і часу доби: зранку погода і світло вище
const W_T: Record<string, string[]> = { power: ['power'], energy: ['power'], weather: ['weather'], kp: ['weather'], fx: ['money'], fop: ['money'], silence: ['safety'], notify: ['notify'] };
function autoOrder(): string[] {
  const s = Object.fromEntries(top(20).map((e) => [e.id, e.s])), h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const base = ALL.map((w, i) => ({ id: w.id, v: (W_T[w.id] || []).reduce((a, t) => a + (s[t] || 0), 0) + (h >= 6 && h < 11 && (w.id === 'weather' || w.id === 'power') ? 1.5 : 0) - i * 0.01 }));
  return base.sort((a, b) => b.v - a.v).map((x) => x.id);
}
export default function Dashboard({ name = '' }: { name?: string }) {
  const [cfg, setCfg] = useLs<{ order: string[]; hidden: string[]; manual?: boolean }>('ug-dash', { order: ALL.map((w) => w.id), hidden: [] });
  const auto = !cfg.manual && pers() !== 'off';
  const [edit, setEdit] = useState(false);
  const src = auto ? autoOrder() : cfg.order;
  const order = [...src.filter((id) => ALL.some((w) => w.id === id)), ...ALL.map((w) => w.id).filter((id) => !src.includes(id))];
  const move = (i: number, d: number) => { const o = [...order]; const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setCfg({ ...cfg, order: o, manual: true }); };
  const toggle = (id: string) => setCfg({ ...cfg, order, hidden: cfg.hidden.includes(id) ? cfg.hidden.filter((x) => x !== id) : [...cfg.hidden, id] });
  return <>
    <ForYou name={name} />
    <div class="cab-bar"><button type="button" class="tg" aria-pressed={edit} onClick={() => setEdit(!edit)}>{edit ? '✓ ГОТОВО' : '⇅ НАЛАШТУВАТИ ВІДЖЕТИ'}</button>
      {auto && <span class="muted">Порядок підлаштовано під тебе.</span>}
      {cfg.manual && pers() !== 'off' && <button type="button" class="lnk" onClick={() => setCfg({ ...cfg, manual: false })}>Повернути автоматичний порядок</button>}</div>
    <div class="svc">
      {order.map((id, i) => {
        const w = ALL.find((x) => x.id === id)!, hidden = cfg.hidden.includes(id);
        if (hidden && !edit) return null;
        return <Card icon={w.icon} h={w.h} st={hidden ? 'СХОВАНО' : undefined} id={'w-' + id}>
          {edit ? <div class="row cab-ed">
            <button type="button" class="svcb" aria-label={`Підняти «${w.h}»`} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
            <button type="button" class="svcb" aria-label={`Опустити «${w.h}»`} onClick={() => move(i, 1)} disabled={i === order.length - 1}>↓</button>
            <button type="button" class="svcb" onClick={() => toggle(id)}>{hidden ? 'ПОКАЗАТИ' : 'СХОВАТИ'}</button>
          </div> : <div class="svco" aria-live="polite"><w.C /></div>}
        </Card>;
      })}
    </div>
  </>;
}
