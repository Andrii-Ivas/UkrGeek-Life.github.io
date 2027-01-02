// Центр безпеки: пароль з перевіркою на витоки, пошта, способи входу, журнал входів, експорт і видалення
import { useEffect, useState } from 'preact/hooks';
import type { User } from 'firebase/auth';
import { Card, Row, Msg, dt } from './ui';
import { fb, cloudErr } from '../../scripts/fb';
import { KEYS } from '../../scripts/sync';
import { makeProvider, enabled, byFid } from '../../scripts/auth-providers';

type M = { t: string; bad?: boolean } | null;
const ERR: Record<string, string> = { 'auth/wrong-password': 'Невірний поточний пароль.', 'auth/invalid-credential': 'Невірний поточний пароль.', 'auth/weak-password': 'Новий пароль закороткий.', 'auth/requires-recent-login': 'Підтверди вхід ще раз.', 'auth/credential-already-in-use': 'Цей спосіб входу вже привʼязаний до іншого акаунта.', 'auth/email-already-in-use': 'Ця пошта вже зайнята.', 'auth/popup-closed-by-user': 'Вікно закрито.', 'auth/too-many-requests': 'Забагато спроб, зачекай кілька хвилин.', 'auth/provider-already-linked': 'Цей спосіб уже привʼязаний.' };
const human = (e: unknown) => ERR[(e as { code?: string }).code || ''] || 'Не вийшло. Спробуй ще раз.';

async function pwned(pw: string) {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pw));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const r = await fetch('https://api.pwnedpasswords.com/range/' + hex.slice(0, 5), { headers: { 'Add-Padding': 'true' }, referrerPolicy: 'no-referrer' });
  if (!r.ok) return 0;
  const line = (await r.text()).split('\n').find((l) => l.startsWith(hex.slice(5)));
  return line ? parseInt(line.split(':')[1], 10) : 0;
}
// Підтвердження особи перед небезпечною дією: пароль або вікно того сервісу, через який людина входить
async function reauth(user: User, pw: string) {
  const f = await fb();
  if (user.providerData.some((p) => p.providerId === 'password') && pw) await f.A.reauthenticateWithCredential(user, f.A.EmailAuthProvider.credential(user.email!, pw));
  else { const p = user.providerData.map((x) => byFid(x.providerId)).find(Boolean); await f.A.reauthenticateWithPopup(user, makeProvider(f.A, p ? p.id : 'google')); }
}
export default function Security({ user }: { user: User }) {
  const hasPw = user.providerData.some((p) => p.providerId === 'password');
  const [cur, setCur] = useState(''), [nw, setNw] = useState(''), [mail, setMail] = useState(''), [m1, setM1] = useState<M>(null), [m2, setM2] = useState<M>(null), [m3, setM3] = useState<M>(null), [m4, setM4] = useState<M>(null);
  const [logs, setLogs] = useState<{ at: number; ua: string }[] | null>(null), [busy, setBusy] = useState(false), [wipe, setWipe] = useState(true), [, force] = useState(0);

  useEffect(() => { (async () => {
    try { const f = await fb(), { collection, query, orderBy, limit, getDocs } = f.F; const q = query(collection(f.db, 'users', user.uid, 'logins'), orderBy('at', 'desc'), limit(20)); setLogs((await getDocs(q)).docs.map((d) => d.data() as { at: number; ua: string })); }
    catch (e) { setLogs(cloudErr(e) ? [] : []); }
  })(); }, [user.uid]);

  const changePw = async () => {
    if (nw.length < 10) return setM1({ t: 'Новий пароль: щонайменше 10 символів.', bad: true });
    setBusy(true); setM1({ t: 'перевіряю…' });
    try {
      const n = await pwned(nw); if (n) { setBusy(false); return setM1({ t: `Цей пароль є у злитих базах (${n.toLocaleString('uk-UA')} разів). Обери інший.`, bad: true }); }
      const f = await fb(); await reauth(user, cur); await f.A.updatePassword(user, nw); setCur(''); setNw(''); setM1({ t: 'Пароль змінено.' });
    } catch (e) { setM1({ t: human(e), bad: true }); }
    setBusy(false);
  };
  const changeMail = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return setM2({ t: 'Перевір адресу.', bad: true });
    setBusy(true); try { const f = await fb(); await reauth(user, cur); await f.A.verifyBeforeUpdateEmail(user, mail); setM2({ t: `Лист із підтвердженням надіслано на ${mail}. Пошта зміниться, коли перейдеш за посиланням.` }); }
    catch (e) { setM2({ t: human(e), bad: true }); } setBusy(false);
  };
  const verify = async () => { try { const f = await fb(); await f.A.sendEmailVerification(user); setM2({ t: 'Лист надіслано.' }); } catch (e) { setM2({ t: human(e), bad: true }); } };
  const linkP = async (id: string, label: string) => { try { const f = await fb(); await f.A.linkWithPopup(user, makeProvider(f.A, id)); setM3({ t: `${label} привʼязано.` }); force((x) => x + 1); } catch (e) { setM3({ t: human(e), bad: true }); } };
  const linkPw = async () => {
    if (nw.length < 10) return setM3({ t: 'Придумай пароль від 10 символів у полі «Новий пароль» вище.', bad: true });
    try { const f = await fb(); if (await pwned(nw)) return setM3({ t: 'Цей пароль є у злитих базах. Обери інший.', bad: true }); await f.A.linkWithCredential(user, f.A.EmailAuthProvider.credential(user.email!, nw)); setNw(''); setM3({ t: 'Тепер можна входити і поштою з паролем.' }); force((x) => x + 1); }
    catch (e) { setM3({ t: human(e), bad: true }); }
  };
  const unlink = async (id: string) => { if (user.providerData.length < 2) return; try { const f = await fb(); await f.A.unlink(user, id); setM3({ t: 'Відвʼязано.' }); force((x) => x + 1); } catch (e) { setM3({ t: human(e), bad: true }); } };

  const gather = async () => {
    const out: Record<string, unknown> = { exported: new Date().toISOString(), account: { uid: user.uid, email: user.email, name: user.displayName, created: user.metadata.creationTime, providers: user.providerData.map((p) => p.providerId) }, settings: {} };
    for (const k of KEYS) { const v = localStorage.getItem(k); if (v !== null) { try { (out.settings as Record<string, unknown>)[k] = JSON.parse(v); } catch { (out.settings as Record<string, unknown>)[k] = v; } } }
    try {
      const f = await fb(), { collection, getDocs, query, where, collectionGroup } = f.F;
      out.logins = (await getDocs(collection(f.db, 'users', user.uid, 'logins'))).docs.map((d) => d.data());
      out.devices = (await getDocs(collection(f.db, 'users', user.uid, 'devices'))).docs.map((d) => { const x = d.data(); return { name: x.name, topics: x.topics, at: x.at }; });
      out.tickets = (await getDocs(query(collection(f.db, 'tickets'), where('uid', '==', user.uid)))).docs.map((d) => { const x = d.data(); return { subj: x.subj, text: x.text, status: x.status, reply: x.reply || '' }; });
      void collectionGroup;
    } catch { out.cloud = 'хмара недоступна, експортовано лише дані з цього браузера'; }
    return out;
  };
  const exportAll = async () => { setM4({ t: 'збираю…' }); const data = await gather(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = `ukrgeeklife-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setM4({ t: 'Файл збережено.' }); };
  const del = async () => {
    if (!confirm('Видалити акаунт і всі дані в хмарі назавжди? Повернути не вийде.')) return;
    setBusy(true); setM4({ t: 'видаляю…' });
    try {
      await reauth(user, cur);
      const f = await fb(), { collection, getDocs, query, where, collectionGroup, deleteDoc, doc, writeBatch } = f.F;
      try {
        const b = writeBatch(f.db);
        for (const sub of ['logins', 'devices']) (await getDocs(collection(f.db, 'users', user.uid, sub))).docs.forEach((d) => b.delete(d.ref));
        Object.keys(JSON.parse(localStorage.getItem('ug-reacts') || '{}')).forEach((item) => b.delete(doc(f.db, 'reactions', item, 'u', user.uid)));
        Object.keys(JSON.parse(localStorage.getItem('ug-votes') || '{}')).forEach((poll) => b.delete(doc(f.db, 'polls', poll, 'v', user.uid)));
        void collectionGroup;
        (await getDocs(query(collection(f.db, 'tickets'), where('uid', '==', user.uid)))).docs.forEach((d) => b.delete(d.ref));
        b.delete(doc(f.db, 'users', user.uid)); await b.commit();
      } catch (e) { if (!cloudErr(e)) throw e; }
      await f.A.deleteUser(user);
      try { localStorage.removeItem('ug-user'); localStorage.removeItem('ug-sync-meta'); if (wipe) KEYS.forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
      void deleteDoc;
    } catch (e) { setM4({ t: human(e), bad: true }); }
    setBusy(false);
  };

  return <div class="svc">
    <Card icon="fa-key" h="Пароль і пошта">
      <Row k="Пошта">{user.email || '—'}</Row>
      <Row k="Підтверджена">{user.emailVerified ? 'так' : <button type="button" class="lnk" onClick={verify}>ні, надіслати лист</button>}</Row>
      <div class="fx">
        {hasPw && <label>Поточний пароль<input type="password" value={cur} autocomplete="current-password" onInput={(e) => setCur((e.target as HTMLInputElement).value)} /></label>}
        <label>Новий пароль<input type="password" value={nw} autocomplete="new-password" onInput={(e) => setNw((e.target as HTMLInputElement).value)} /></label>
      </div>
      {hasPw && <button type="button" class="svcb" disabled={busy} onClick={changePw}>ЗМІНИТИ ПАРОЛЬ</button>}
      <Msg m={m1} />
      <p class="muted">Новий пароль перевіряю на витоки через Have I Been Pwned: назовні йдуть лише 5 символів його хешу. Перед зміною {hasPw ? 'потрібен поточний пароль' : 'сервіс входу попросить підтвердити вхід'}.</p>
      <div class="fx"><label>Нова пошта<input type="email" value={mail} autocomplete="email" onInput={(e) => setMail((e.target as HTMLInputElement).value)} /></label></div>
      <button type="button" class="svcb" disabled={busy} onClick={changeMail}>ЗМІНИТИ ПОШТУ</button>
      <Msg m={m2} />
    </Card>
    <Card icon="fa-right-to-bracket" h="Способи входу">
      {enabled().map((p) => { const has = user.providerData.some((x) => x.providerId === p.fid); return <Row k={p.label}>{has ? <>привʼязано {user.providerData.length > 1 && <button type="button" class="lnk" onClick={() => unlink(p.fid)}>відвʼязати</button>}</> : <button type="button" class="lnk" onClick={() => linkP(p.id, p.label)}>привʼязати</button>}</Row>; })}
      <Row k="Пошта і пароль">{hasPw ? <>є {user.providerData.length > 1 && <button type="button" class="lnk" onClick={() => unlink('password')}>відвʼязати</button>}</> : <button type="button" class="lnk" onClick={linkPw}>додати пароль</button>}</Row>
      <Msg m={m3} />
      <p class="muted">Два способи входу рятують, якщо один із них недоступний. Останній спосіб відвʼязати не можна.</p>
    </Card>
    <Card icon="fa-clock-rotate-left" h="Журнал входів">
      {logs === null ? <p class="muted">завантажую…</p> : logs.length ? logs.map((l) => <Row k={dt(l.at)}>{l.ua}</Row>) : <p class="muted">Записів ще немає або хмара кабінету не ввімкнена.</p>}
      <p class="muted">Записую лише дату і тип браузера, без IP і місця. Не впізнаєш вхід? Зміни пароль.</p>
    </Card>
    <Card icon="fa-box-archive" h="Мої дані">
      <p>Усе, що сайт знає про тебе, одним файлом: налаштування, журнал входів, звернення, реакції і голоси.</p>
      <button type="button" class="svcb" onClick={exportAll}>⬇ ЕКСПОРТ У JSON</button>
      <label class="chk fx"><input type="checkbox" checked={wipe} onChange={() => setWipe(!wipe)} /> Також стерти дані в цьому браузері</label>
      <button type="button" class="svcb cab-dng" disabled={busy} onClick={del}>ВИДАЛИТИ АКАУНТ</button>
      <Msg m={m4} />
    </Card>
  </div>;
}
