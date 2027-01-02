// Моє: збережене, продовжити перегляд, історія розмов з L.E.I.L.A.
import { Card, useLs, dt } from './ui';
import type { Saved, Watch, Chat } from '../../scripts/store';

const TYPE: Record<string, string> = { video: 'Відео', reel: 'Рілс', post: 'Запис', project: 'Проєкт' };
export default function Mine() {
  const [saved, setSaved] = useLs<Saved[]>('ug-saved', []);
  const [watch, setWatch] = useLs<Record<string, Watch>>('ug-watch', {});
  const [chat, setChat] = useLs<Chat[]>('ug-chat', []);
  const w = Object.values(watch).sort((a, b) => b.at - a.at);
  const playYt = async (x: Watch) => { const { play } = await import('../../scripts/player'); const id = x.id.split(':')[1]; play({ src: 'yt', id, title: x.title, href: 'https://www.youtube.com/watch?v=' + id }); };
  const playSaved = async (s: Saved) => { if (s.id.startsWith('yt:')) { const { play } = await import('../../scripts/player'); play({ src: 'yt', id: s.id.slice(3), title: s.title, href: s.href }); } else location.href = s.href; };
  return <div class="svc">
    <Card icon="fa-play" h="Продовжити перегляд" st={String(w.length)}>
      {w.length ? <ul class="cab-list">{w.map((x) => <li>
        <button type="button" class="lnk" onClick={() => x.src === 'yt' ? playYt(x) : undefined}>{x.title}</button>
        <div class="cab-prog" role="progressbar" aria-label="Переглянуто" aria-valuenow={x.d ? Math.round(x.t / x.d * 100) : 0} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${x.d ? Math.min(100, x.t / x.d * 100) : 5}%` }} /></div>
        <small>{Math.floor(x.t / 60)}:{String(x.t % 60).padStart(2, '0')}{x.d ? ` з ${Math.floor(x.d / 60)}:${String(x.d % 60).padStart(2, '0')}` : ''} · {dt(x.at)}</small>
        <button type="button" class="lnk" aria-label={`Прибрати «${x.title}»`} onClick={() => { const n = { ...watch }; delete n[x.id]; setWatch(n); }}>✕</button>
      </li>)}</ul> : <p class="muted">Тут зʼявляться відео, які ти почав дивитися на сайті в розділі <a href="/#media">Медіа</a>.</p>}
    </Card>
    <Card icon="fa-bookmark" h="Збережене" st={String(saved.length)}>
      {saved.length ? <ul class="cab-list">{saved.map((s) => <li>
        <span class="tag">{TYPE[s.type] || s.type}</span> <button type="button" class="lnk" onClick={() => playSaved(s)}>{s.title}</button>
        <small>{dt(s.at)}</small>
        <button type="button" class="lnk" aria-label={`Прибрати «${s.title}»`} onClick={() => setSaved(saved.filter((x) => x.id !== s.id))}>✕</button>
      </li>)}</ul> : <p class="muted">Зберігай відео кнопкою ☆ у плеєрі, а записи блогу й проєкти кнопкою на їхніх сторінках.</p>}
    </Card>
    <Card icon="fa-eye" h="Розмови з L.E.I.L.A." st={String(chat.length)}>
      {chat.length ? <div class="cab-chat" role="log">{chat.slice(-30).map((c) => <p class={c.r === 'u' ? 'me' : 'ai'}><b>{c.r === 'u' ? 'Ти' : 'L.E.I.L.A.'}:</b> {c.t}</p>)}</div> : <p class="muted">Поговори з ядром на <a href="/#system-core">головній</a>, і розмова збережеться тут.</p>}
      {chat.length > 0 && <button type="button" class="svcb" onClick={() => confirm('Стерти всю історію розмов?') && setChat([])}>СТЕРТИ ІСТОРІЮ</button>}
    </Card>
  </div>;
}
