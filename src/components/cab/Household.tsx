// Побут: енергопрофіль, лічильники з графіком і вартістю, календар, пристрої зі сповіщеннями
import { useEffect, useState } from 'preact/hooks';
import type { User } from 'firebase/auth';
import { Card, Row, Msg, useLs, fmt, dt, kyivYmd } from './ui';
import { usableWh, ENERGY0, fopEvents, gridFile, SVITLO, type Energy, type GridDay } from './calc';
import { fb } from '../../scripts/fb';

function EnergyCard() {
  const [e, setE] = useLs<Energy>('ug-energy', ENERGY0);
  const set = (k: keyof Energy, v: string) => setE({ ...e, [k]: k === 'batType' ? v : Math.max(0, Number(v.replace(',', '.')) || 0) } as Energy);
  const w = usableWh(e), h = e.load ? w.total / e.load : 0;
  const num = (k: keyof Energy, l: string, step = '1') => <label>{l}<input type="number" min="0" step={step} inputmode="decimal" value={String(e[k])} onChange={(ev) => set(k, (ev.target as HTMLInputElement).value)} /></label>;
  return <Card icon="fa-car-battery" h="Мій енергопрофіль">
    <p>Опиши своє резервне живлення, і дашборд покаже, чи вистачить його на відключення за твоєю чергою.</p>
    <div class="fx">
      <div class="two">
        <label>Акумулятори<select value={e.batType} onChange={(ev) => set('batType', (ev.target as HTMLSelectElement).value)}><option value="none">немає</option><option value="lead">свинцеві</option><option value="agm">AGM / гель</option><option value="lifepo4">LiFePO4</option></select></label>
        {num('batV', 'Напруга банку, В')}
      </div>
      <div class="two">{num('batAh', 'Ємність одного, А·год')}{num('batN', 'Скільки штук')}</div>
      <div class="two">{num('station', 'Зарядна станція, Вт·год')}{num('pbMah', 'Павербанки разом, мА·год')}</div>
      <div class="two">{num('load', 'Навантаження, Вт')}{num('eff', 'ККД інвертора (0,8–0,95)', '0.01')}</div>
    </div>
    <Row k="Акумулятори">≈ {fmt(w.bat, 0)} Вт·год</Row><Row k="Станція і павербанки">≈ {fmt(w.station + w.pb, 0)} Вт·год</Row>
    <p class="big">≈ {fmt(h)} год при {e.load} Вт</p>
    <p class="muted">Для свинцевих і AGM рахую 50% розряду, щоб не вбити банк, для LiFePO4 90%. Павербанки: 3,7 В і 85% на перетворенні.</p>
  </Card>;
}

type Meter = { name: string; unit: string; r: { d: string; v: number }[] };
function MetersCard() {
  const [meters] = useLs<Meter[]>('ug-util', []);
  const [tariff, setTariff] = useLs<Record<string, number>>('ug-tariff', { 'Світло': 4.32 });
  const [i, setI] = useState(0);
  const m = meters[i];
  const rows = m ? m.r.slice().sort((a, b) => a.d.localeCompare(b.d)) : [];
  const use = rows.slice(1).map((x, j) => ({ d: x.d, v: Math.max(0, x.v - rows[j].v) }));
  const max = Math.max(1, ...use.map((u) => u.v)), price = m ? tariff[m.name] || 0 : 0;
  return <Card icon="fa-gauge" h="Лічильники">
    {!meters.length || !meters.some((x) => x.r.length) ? <p class="muted">Показники вносяться на сторінці <a href="/services/money">Гроші</a>, а тут зʼявиться графік споживання і вартість.</p> : <>
      <div class="fx"><div class="two">
        <label>Лічильник<select value={String(i)} onChange={(e) => setI(+(e.target as HTMLSelectElement).value)}>{meters.map((x, j) => <option value={String(j)}>{x.name}</option>)}</select></label>
        <label>Тариф, грн за {m?.unit || 'од.'}<input type="number" min="0" step="0.01" inputmode="decimal" value={String(price || '')} onChange={(e) => m && setTariff({ ...tariff, [m.name]: Number((e.target as HTMLInputElement).value.replace(',', '.')) || 0 })} /></label>
      </div></div>
      {use.length ? <svg class="cab-chart" viewBox={`0 0 ${use.length * 40} 130`} role="img" aria-label={`Споживання по місяцях: ${use.map((u) => `${u.d.slice(0, 7)} ${fmt(u.v, 0)}`).join(', ')}`}>
        {use.map((u, j) => { const hgt = u.v / max * 100; return <g><rect x={j * 40 + 6} y={110 - hgt} width="28" height={hgt} class="bar" /><text x={j * 40 + 20} y="124" text-anchor="middle">{u.d.slice(5, 7)}</text><text x={j * 40 + 20} y={106 - hgt} text-anchor="middle">{fmt(u.v, 0)}</text></g>; })}
      </svg> : <p class="muted">Потрібно щонайменше два показники, щоб порахувати споживання.</p>}
      {use.length > 0 && <><Row k="Останній період">{fmt(use[use.length - 1].v, 1)} {m.unit}{price ? ` · ${fmt(use[use.length - 1].v * price, 2)} грн` : ''}</Row>
        <Row k="В середньому">{fmt(use.reduce((a, u) => a + u.v, 0) / use.length, 1)} {m.unit}{price ? ` · ${fmt(use.reduce((a, u) => a + u.v, 0) / use.length * price, 2)} грн` : ''}</Row></>}
      <p class="muted">Тариф на світло для населення: 4,32 грн за кВт·год, за рішенням уряду діє до 30 квітня 2027 року. Тарифи на воду й газ залежать від постачальника.</p>
    </>}
  </Card>;
}

// Календар: .ics зі строками ФОП і відключеннями твоєї черги
const off = (ymd: string) => { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Kyiv', timeZoneName: 'shortOffset' }).formatToParts(new Date(ymd + 'T12:00:00Z')).find((x) => x.type === 'timeZoneName')?.value || 'GMT+2'; return Number(p.replace('GMT', '') || 0); };
const utc = (ymd: string, hm: string) => { const [h, m] = hm.split(':').map(Number); const t = Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10), h, m) - off(ymd) * 3600e3; return new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); };
const icsEsc = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
function CalendarCard() {
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const [fop, grid] = [localStorage.getItem('ug-fop-g') || '', gridFile()];
  const make = async () => {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), ev: string[] = [], today = kyivYmd();
    if (fop) for (const e of fopEvents(fop, new Date().getFullYear()).filter((x) => x.ymd >= today).slice(0, 24)) {
      const d = e.ymd.replace(/-/g, ''); ev.push(`BEGIN:VEVENT\r\nUID:fop-${d}-${encodeURIComponent(e.t).slice(0, 40)}@ukrgeek-life.pp.ua\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${d}\r\nSUMMARY:${icsEsc('ФОП: ' + e.t)}\r\nBEGIN:VALARM\r\nTRIGGER:-P3D\r\nACTION:DISPLAY\r\nDESCRIPTION:${icsEsc(e.t)}\r\nEND:VALARM\r\nEND:VEVENT`);
    }
    if (grid) { try { const r = await fetch(SVITLO + grid); const d = await r.json() as { group: string; days: GridDay[] };
      for (const day of d.days) if (day.date >= today) for (const [a, b] of day.outages || []) ev.push(`BEGIN:VEVENT\r\nUID:grid-${day.date}-${a}-${d.group}@ukrgeek-life.pp.ua\r\nDTSTAMP:${stamp}\r\nDTSTART:${utc(day.date, a)}\r\nDTEND:${b === '24:00' ? utc(day.date, '23:59') : utc(day.date, b)}\r\nSUMMARY:${icsEsc(`Без світла, черга ${d.group}`)}\r\nDESCRIPTION:${icsEsc('За графіком Світлобота. Графік може змінитися.')}\r\nEND:VEVENT`);
    } catch { setMsg({ t: 'Графік світла зараз недоступний, у файлі лише строки ФОП.', bad: true }); } }
    if (!ev.length) return setMsg({ t: 'Спершу обери групу ФОП або чергу світла.', bad: true });
    const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//UkrGeekLife//Cabinet//UK\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:UkrGeekLife\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'ukrgeeklife.ics'; a.click();
    setMsg({ t: `Готово: ${ev.length} подій. Відкрий файл, і телефон запропонує додати їх у календар.` });
  };
  return <Card icon="fa-calendar-days" h="Календар">
    <p>Строки ФОП на рік уперед з нагадуванням за 3 дні і відключення твоєї черги на сьогодні й завтра одним файлом для Google Календаря чи календаря телефона.</p>
    <Row k="Група ФОП">{fop || <a href="/services/notify">не обрана</a>}</Row><Row k="Черга світла">{grid ? grid.split('/')[1].replace('.json', '') : <a href="/services/energy">не обрана</a>}</Row>
    <button type="button" class="svcb" onClick={make}>⬇ ЗАВАНТАЖИТИ .ICS</button>
    <Msg m={msg} />
    <p class="muted">Графік відключень змінюється часто, тож файл із ним варто завантажувати заново. Постійна підписка, що оновлюється сама, зʼявиться разом із сервером сповіщень.</p>
  </Card>;
}

type Dev = { id: string; name: string; topics: string[]; endpoint: string; at: number };
function DevicesCard({ user }: { user: User }) {
  const [devs, setDevs] = useState<Dev[] | null>(null), [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const load = async () => { try { const f = await fb(); setDevs((await f.F.getDocs(f.F.collection(f.db, 'users', user.uid, 'devices'))).docs.map((d) => ({ id: d.id, ...d.data() }) as Dev)); } catch { setDevs([]); } };
  useEffect(() => { load(); }, [user.uid]);
  const off = async (d: Dev) => {
    try {
      const { API } = await import('../../scripts/push');
      await fetch(API + '/api/push/remove', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: d.endpoint }) }).catch(() => undefined);
      const f = await fb(); await f.F.deleteDoc(f.F.doc(f.db, 'users', user.uid, 'devices', d.id)); setMsg({ t: `Сповіщення на ${d.name} вимкнено.` }); load();
    } catch { setMsg({ t: 'Не вдалося вимкнути. Спробуй ще раз.', bad: true }); }
  };
  return <Card icon="fa-bell" h="Пристрої зі сповіщеннями">
    {devs === null ? <p class="muted">завантажую…</p> : devs.length ? devs.map((d) => <Row k={`${d.name} · ${dt(d.at)}`}>{d.topics.length} тем <button type="button" class="lnk" onClick={() => off(d)}>вимкнути</button></Row>) : <p class="muted">Поки жодного. Увімкни сповіщення на сторінці <a href="/services/notify">Сповіщення</a> після входу в кабінет, і пристрій зʼявиться тут.</p>}
    <Msg m={msg} />
  </Card>;
}

export default function Household({ user }: { user: User }) {
  return <div class="svc"><EnergyCard /><MetersCard /><CalendarCard /><DevicesCard user={user} /></div>;
}
