// Профіль: нікнейм, аватар-око, тема і досягнення
import { useState } from 'preact/hooks';
import type { User } from 'firebase/auth';
import { Card, Row, useLs, Msg, dt } from './ui';
import { getEye, setEye, eyeSVG, labelOf, COLORS, SHAPES, PUPILS, FRAMES, LABELS, FONTS, type Eye } from '../../scripts/eye';
import { ACH } from '../../data/ach';
import { fb } from '../../scripts/fb';

const THEMES: [string, string][] = [['green', 'Зелена'], ['amber', 'Бурштин'], ['ua', 'Синьо-жовта'], ['ice', 'Лід']];
type P = { get(): { theme: string }; set(p: { theme: string }): void };

export default function Profile({ user }: { user: User }) {
  const [nick, setNick] = useLs<string>('ug-nick', user.displayName || '');
  const [eye, setE] = useState<Eye>(() => getEye());
  const upd = (p: Partial<Eye>) => setE(setEye(p));
  const [draft, setDraft] = useState(nick);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const [got] = useLs<Record<string, number>>('ug-ach', {});
  const prefs = (window as unknown as { ugPrefs?: P }).ugPrefs;
  const [theme, setTheme] = useState(prefs?.get().theme || 'green');

  const saveNick = async () => {
    const n = draft.replace(/[<>]/g, '').trim().slice(0, 30);
    setNick(n); setTimeout(() => dispatchEvent(new CustomEvent('ug-eye')), 50);
    try { const f = await fb(); await f.A.updateProfile(user, { displayName: n || null }); localStorage.setItem('ug-user', JSON.stringify({ name: n || (user.email || '').split('@')[0] })); setMsg({ t: 'Збережено.' }); }
    catch { setMsg({ t: 'Не вдалося зберегти імʼя на сервері входу, але на сайті воно вже змінилося.', bad: true }); }
  };
  const copyUid = async () => { try { await navigator.clipboard.writeText(user.uid); setMsg({ t: 'ID скопійовано.' }); } catch { setMsg({ t: 'Виділи ID і скопіюй вручну.', bad: true }); } };
  const n = Object.keys(got).length;

  return <div class="svc">
    <Card icon="fa-id-badge" h="Профіль">
      <div class="cab-prof"><span class="eyebig" dangerouslySetInnerHTML={{ __html: eyeSVG(eye, 88, 'Твій аватар') }} /><div>
        <p class="big">{nick || user.email?.split('@')[0] || 'Гість станції'}</p>
        {labelOf(eye, nick) && <p class="eyelab" data-font={eye.t}>{labelOf(eye, nick)}</p>}
      </div></div>
      <div class="fx"><label>Нікнейм<input value={draft} maxLength={30} onInput={(e) => setDraft((e.target as HTMLInputElement).value)} autocomplete="nickname" /></label></div>
      <button type="button" class="svcb" onClick={saveNick}>ЗБЕРЕГТИ</button>
      <Row k="Пошта">{user.email || '—'}</Row>
      <Row k="Акаунт створено">{user.metadata.creationTime ? dt(Date.parse(user.metadata.creationTime)) : '—'}</Row>
      <Row k="ID акаунта"><button type="button" class="lnk" onClick={copyUid} title="Скопіювати">{user.uid.slice(0, 10)}…</button></Row>
      <Msg m={msg} />
    </Card>
    <Card icon="fa-eye" h="Твоє око" id="eye">
      <p>Око показується в шапці на всіх сторінках, поки ти в акаунті. Натисни на нього там, і побачиш своє: черга світла, погода, інтереси, досягнення.</p>
      <fieldset class="eyepick"><legend>Колір</legend><div class="eyecol">
        {COLORS.map(([l, c1, c2], i) => <label title={l}><input type="radio" name="eye-c" checked={eye.c === i} onChange={() => upd({ c: i })} /><span style={{ background: i === 9 ? `linear-gradient(${c1} 50%, ${c2} 50%)` : `radial-gradient(${c2}, ${c1})` }} aria-hidden="true" /><span class="sr">{l}</span></label>)}
      </div></fieldset>
      {([['Форма ока', 'eye-s', SHAPES, 's'], ['Зіниця', 'eye-p', PUPILS, 'p'], ['Рамка', 'eye-f', FRAMES, 'f'], ['Підпис', 'eye-l', LABELS, 'l'], ['Шрифт підпису', 'eye-t', FONTS, 't']] as const).map(([lg, nm, list, key]) =>
        <fieldset class="eyepick"><legend>{lg}</legend><div class="seg cab-seg">
          {(list as readonly (readonly [string, string])[]).map(([v, l]) => <label><input type="radio" name={nm} checked={(eye as unknown as Record<string, string>)[key] === v} onChange={() => upd({ [key]: v } as Partial<Eye>)} />{l}</label>)}
        </div></fieldset>)}
      <div class="fx"><label class="chk"><input type="checkbox" checked={eye.b} onChange={(e) => upd({ b: (e.target as HTMLInputElement).checked })} /> Моргання (вимикається само, якщо в налаштуваннях вимкнено рух)</label></div>
      <button type="button" class="svcb" onClick={() => upd({ seed: Math.random().toString(36).slice(2) })}>↻ ІНШИЙ ВІЗЕРУНОК РАЙДУЖКИ</button>
    </Card>
    <Card icon="fa-palette" h="Тема оформлення">
      <p>Тема діє на всьому сайті і переходить на інші твої пристрої.</p>
      <div class="seg cab-seg" role="radiogroup" aria-label="Кольорова тема">
        {THEMES.map(([k, l]) => <label><input type="radio" name="cab-theme" value={k} checked={theme === k} onChange={() => { prefs?.set({ theme: k }); setTheme(k); }} />{l}</label>)}
      </div>
      <p class="muted">Максимальний контраст у налаштуваннях доступності вмикає чорно-білу тему поверх будь-якої.</p>
    </Card>
    <Card icon="fa-trophy" h="Досягнення" st={`${n} / ${ACH.length}`} id="ach">
      <ul class="cab-ach">
        {ACH.map((a) => { const on = !!got[a.id]; return <li class={on ? 'on' : ''}><i class={`fa-solid ${on || !a.secret ? a.icon : 'fa-question'}`} aria-hidden="true" /><div><b>{on || !a.secret ? a.h : 'Секретне'}</b><span>{on || !a.secret ? a.p : 'Знайди на сайті самостійно.'}</span>{on && <small>{dt(got[a.id])}</small>}</div></li>; })}
      </ul>
    </Card>
  </div>;
}
