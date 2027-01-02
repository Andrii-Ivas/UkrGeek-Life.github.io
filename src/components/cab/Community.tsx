// Спільнота: опитування і звернення до Андрія (з відповідями в кабінеті)
import { useEffect, useState } from 'preact/hooks';
import type { User } from 'firebase/auth';
import { Card, Msg, dt, ls } from './ui';
import { POLLS } from '../../data/ach';
import { pollResults, vote, sendTicket, myTickets, answerTicket, isAdmin, type Ticket } from '../../scripts/social';

function Poll({ p }: { p: typeof POLLS[number] }) {
  const [r, setR] = useState<{ counts: number[]; mine?: number } | null>(null), [err, setErr] = useState(false);
  const load = () => pollResults(p.id, p.o.length).then(setR).catch(() => setErr(true));
  useEffect(() => { load(); }, []);
  const total = r ? r.counts.reduce((a, b) => a + b, 0) : 0;
  return <Card icon="fa-square-poll-horizontal" h={p.q} st={r ? `${total} голосів` : undefined}>
    {err ? <p class="muted">Опитування запрацюють, щойно ввімкнеться хмара кабінету.</p> : !r ? <p class="muted">завантажую…</p> :
      <div class="cab-poll" role="radiogroup" aria-label={p.q}>{p.o.map((o, i) => { const pct = total ? Math.round(r.counts[i] / total * 100) : 0; return (
        <button type="button" role="radio" aria-checked={r.mine === i} class={r.mine === i ? 'on' : ''} onClick={async () => { try { await vote(p.id, i); load(); } catch { setErr(true); } }}>
          <span class="cab-pbar" style={{ width: `${pct}%` }} /><span>{o}</span><b>{pct}%</b>
        </button>); })}</div>}
    {r && r.mine !== undefined && <p class="muted">Голос можна змінити будь-коли.</p>}
  </Card>;
}

function Tickets({ user }: { user: User }) {
  const admin = isAdmin(user.uid);
  const [list, setList] = useState<Ticket[] | null>(null), [subj, setSubj] = useState(''), [text, setText] = useState(''), [m, setM] = useState<{ t: string; bad?: boolean } | null>(null);
  const [reply, setReply] = useState<Record<string, string>>({});
  const load = () => myTickets(admin).then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  const send = async () => {
    if (subj.trim().length < 3 || text.trim().length < 10) return setM({ t: 'Напиши тему і хоча б кілька слів.', bad: true });
    try { await sendTicket(subj.trim(), text.trim(), ls('ug-nick', user.displayName || '')); setSubj(''); setText(''); setM({ t: 'Надіслано. Відповідь зʼявиться тут.' }); load(); }
    catch { setM({ t: 'Не вдалося надіслати. Хмара кабінету може бути ще не ввімкнена.', bad: true }); }
  };
  const ST = { new: 'нове', answered: 'є відповідь', closed: 'закрито' };
  return <Card icon="fa-envelope-open-text" h={admin ? 'Звернення (адмін)' : 'Написати Андрію'}>
    {!admin && <><div class="fx">
      <label>Тема<input value={subj} maxLength={120} onInput={(e) => setSubj((e.target as HTMLInputElement).value)} /></label>
      <label>Повідомлення<textarea rows={4} maxLength={2000} value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} /></label>
    </div><button type="button" class="svcb" onClick={send}>▶ НАДІСЛАТИ</button><Msg m={m} />
      <p class="muted">Бачить лише Андрій. Не пиши паролі, номери документів і карток.</p></>}
    {list === null ? <p class="muted">завантажую…</p> : list.length ? <ul class="cab-list">{list.map((t) => <li class="cab-tk">
      <b>{t.subj}</b> <span class="tag">{ST[t.status]}</span> <small>{t.at ? dt(t.at.toMillis()) : ''}{admin ? ` · ${t.nick || 'без імені'}` : ''}</small>
      <p>{t.text}</p>
      {t.reply && <p class="ok">Андрій: {t.reply}</p>}
      {admin && <div class="fx"><textarea rows={2} aria-label="Відповідь" value={reply[t.id] ?? t.reply ?? ''} onInput={(e) => setReply({ ...reply, [t.id]: (e.target as HTMLTextAreaElement).value })} />
        <div class="row"><button type="button" class="svcb" onClick={async () => { await answerTicket(t.id, reply[t.id] || '', 'answered'); load(); }}>ВІДПОВІСТИ</button><button type="button" class="svcb" onClick={async () => { await answerTicket(t.id, reply[t.id] ?? t.reply ?? '', 'closed'); load(); }}>ЗАКРИТИ</button></div></div>}
    </li>)}</ul> : <p class="muted">{admin ? 'Звернень немає.' : 'Твоїх звернень поки немає.'}</p>}
  </Card>;
}

export default function Community({ user }: { user: User }) {
  return <div class="svc">{POLLS.map((p) => <Poll p={p} />)}<Tickets user={user} /></div>;
}
