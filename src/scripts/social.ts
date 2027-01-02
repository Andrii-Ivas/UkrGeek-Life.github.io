// Реакції, опитування і звернення: Firestore. Лічильники рахує сервер (count), хто саме реагував, видно лише як анонімний id.
import { fb, firstUser, ADMIN_UID } from './fb';
import { REACT } from '../data/ach';
import { unlock } from './ach';
// Памʼятаємо свої реакції й голоси локально (і в синхронізації), щоб їх можна було експортувати і стерти без складних запитів
const mark = (k: string, id: string, v: unknown) => { try { const m = JSON.parse(localStorage.getItem(k) || '{}'); if (v === null) delete m[id]; else m[id] = v; localStorage.setItem(k, JSON.stringify(m)); } catch { /* */ } };

export const itemKey = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80);
export async function me() { const f = await fb(); return f.auth.currentUser || await firstUser(f); }

export async function reactions(item: string) {
  const f = await fb(), { collection, query, where, getCountFromServer, doc, getDoc } = f.F, u = await me();
  const col = collection(f.db, 'reactions', itemKey(item), 'u');
  const counts = Object.fromEntries(await Promise.all(REACT.map(async ([k]) => [k, (await getCountFromServer(query(col, where('r', '==', k)))).data().count] as const)));
  const mine = u ? ((await getDoc(doc(col, u.uid))).data()?.r as string | undefined) : undefined;
  return { counts: counts as Record<string, number>, mine, signed: !!u };
}
export async function react(item: string, r: string | null) {
  const f = await fb(), u = await me(); if (!u) throw new Error('signin');
  const ref = f.F.doc(f.db, 'reactions', itemKey(item), 'u', u.uid);
  if (r) { await f.F.setDoc(ref, { r, uid: u.uid, at: f.F.serverTimestamp() }); unlock('react'); } else await f.F.deleteDoc(ref);
  mark('ug-reacts', itemKey(item), r);
}

export async function pollResults(id: string, n: number) {
  const f = await fb(), { collection, query, where, getCountFromServer, doc, getDoc } = f.F, u = await me();
  const col = collection(f.db, 'polls', itemKey(id), 'v');
  const counts = await Promise.all(Array.from({ length: n }, async (_, i) => (await getCountFromServer(query(col, where('o', '==', i)))).data().count));
  const mine = u ? ((await getDoc(doc(col, u.uid))).data()?.o as number | undefined) : undefined;
  return { counts, mine, signed: !!u };
}
export async function vote(id: string, o: number) {
  const f = await fb(), u = await me(); if (!u) throw new Error('signin');
  await f.F.setDoc(f.F.doc(f.db, 'polls', itemKey(id), 'v', u.uid), { o, uid: u.uid, at: f.F.serverTimestamp() }); unlock('vote');
  mark('ug-votes', itemKey(id), o);
}

export type Ticket = { id: string; uid: string; nick: string; subj: string; text: string; status: 'new' | 'answered' | 'closed'; reply?: string; at?: { toMillis(): number }; ra?: { toMillis(): number } };
export const isAdmin = (uid?: string) => !!ADMIN_UID && uid === ADMIN_UID;
export async function sendTicket(subj: string, text: string, nick: string) {
  const f = await fb(), u = await me(); if (!u) throw new Error('signin');
  await f.F.addDoc(f.F.collection(f.db, 'tickets'), { uid: u.uid, nick: nick.slice(0, 40), subj: subj.slice(0, 120), text: text.slice(0, 2000), status: 'new', at: f.F.serverTimestamp() });
}
export async function myTickets(all = false): Promise<Ticket[]> {
  const f = await fb(), u = await me(); if (!u) return [];
  const { collection, query, where, orderBy, limit, getDocs } = f.F, col = collection(f.db, 'tickets');
  const q = all && isAdmin(u.uid) ? query(col, orderBy('at', 'desc'), limit(50)) : query(col, where('uid', '==', u.uid), limit(50));
  const rows = (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }) as Ticket);
  return rows.sort((a, b) => (b.at?.toMillis() || 0) - (a.at?.toMillis() || 0));
}
export async function answerTicket(id: string, reply: string, status: Ticket['status']) {
  const f = await fb(); await f.F.updateDoc(f.F.doc(f.db, 'tickets', id), { reply: reply.slice(0, 2000), status, ra: f.F.serverTimestamp() });
}
