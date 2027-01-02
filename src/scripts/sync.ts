// Синхронізація налаштувань між пристроями через документ users/{uid} у Firestore.
// Кожен ключ localStorage має мітку часу: новіша зміна перемагає. Дані бачить тільки власник (правила Firestore).
import { fb, firstUser, cloudErr } from './fb';
import { pers } from './consent';

export const KEYS = ['ug-prefs', 'ug-city', 'ug-grid-group', 'ug-grid-region', 'ug-power-group', 'ug-fx-th', 'ug-fop-g', 'ug-util', 'ug-util-day', 'ug-kit', 'ug-kit-checked', 'ug-sol-kw', 'ug-hyg', 'ug-ach', 'ug-dash', 'ug-energy', 'ug-saved', 'ug-watch', 'ug-chat', 'ug-push-topics', 'ug-nick', 'ug-seed', 'ug-eye', 'ug-tariff', 'ug-reacts', 'ug-votes', 'ug-int'];
// Профіль інтересів іде в хмару лише в режимі «в акаунті»
const allowed = (k: string) => k !== 'ug-int' || pers() === 'account';
const META = 'ug-sync-meta';
type Meta = { uid?: string; k: Record<string, { h: number; t: number }> };
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const readMeta = (): Meta => { try { return JSON.parse(localStorage.getItem(META) || '') as Meta; } catch { return { k: {} }; } };
const saveMeta = (m: Meta) => { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* */ } };

export const state = { cloud: 'off' as 'off' | 'on' | 'down', last: 0 };
let started = false;

export async function start() {
  if (started) return; started = true;
  const f = await fb(); const u = await firstUser(f);
  if (!u) { try { localStorage.removeItem('ug-user'); } catch { /* */ } started = false; return; }
  const { doc, onSnapshot, setDoc } = f.F;
  const ref = doc(f.db, 'users', u.uid);
  let meta = readMeta(), first = meta.uid !== u.uid;
  if (first) meta = { uid: u.uid, k: {} };
  let ready = false;

  const push = async () => {
    if (!ready) return;
    const s: Record<string, { v: string | null; t: number }> = {};
    for (const k of KEYS) {
      if (!allowed(k)) { if (meta.k[k]) { delete meta.k[k]; s[k] = { v: null, t: Date.now() }; } continue; }
      const v = localStorage.getItem(k), h = hash(v ?? ''), m = meta.k[k];
      if (m ? m.h !== h : v !== null) { const t = Date.now(); meta.k[k] = { h, t }; s[k] = { v: v && v.length < 60000 ? v : null, t }; }
    }
    if (!Object.keys(s).length) return;
    saveMeta(meta);
    try { await setDoc(ref, { s, u: Date.now() }, { merge: true }); state.cloud = 'on'; state.last = Date.now(); }
    catch (e) { if (cloudErr(e)) state.cloud = 'down'; }
  };

  onSnapshot(ref, (snap) => {
    const remote = (snap.data()?.s || {}) as Record<string, { v: string | null; t: number }>;
    let changed = false;
    for (const k of KEYS) {
      const r = remote[k], m = meta.k[k]; if (!r || !allowed(k)) continue;
      if (first || !m || r.t > m.t) {
        const cur = localStorage.getItem(k);
        if (cur !== r.v) { try { if (r.v === null) localStorage.removeItem(k); else localStorage.setItem(k, r.v); } catch { /* */ } changed = true; }
        meta.k[k] = { h: hash(r.v ?? ''), t: r.t };
      }
    }
    saveMeta(meta); state.cloud = 'on'; ready = true;
    if (first) { first = false; push(); }
    if (changed) window.dispatchEvent(new CustomEvent('ug-synced'));
  }, (e) => { state.cloud = cloudErr(e) ? 'down' : 'off'; });

  setInterval(push, 15000);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { ready && push(); } });
  addEventListener('ug-local-change', () => setTimeout(push, 800));
  addEventListener('ug-consent', () => setTimeout(push, 300));
}
// Викликати після будь-якої важливої зміни, щоб не чекати 15 секунд
export const touch = () => window.dispatchEvent(new CustomEvent('ug-local-change'));
