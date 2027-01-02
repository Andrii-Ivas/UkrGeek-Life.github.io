// Особисте в браузері: збережене, «продовжити перегляд», історія L.E.I.L.A. Якщо ти в кабінеті, синхронізується між пристроями.
import { unlock } from './ach';
export type Saved = { id: string; type: 'video' | 'post' | 'project' | 'reel'; title: string; href: string; at: number };
export type Watch = { id: string; title: string; t: number; d: number; at: number; src: 'yt' | 'ig' };
const get = <T>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new CustomEvent('ug-local-change')); } catch { /* */ } };

export const saved = () => get<Saved[]>('ug-saved', []);
export const isSaved = (id: string) => saved().some((s) => s.id === id);
export function toggleSave(s: Omit<Saved, 'at'>) {
  const all = saved(), i = all.findIndex((x) => x.id === s.id);
  if (i >= 0) all.splice(i, 1); else { all.unshift({ ...s, title: s.title.slice(0, 140), at: Date.now() }); unlock('save'); }
  put('ug-saved', all.slice(0, 200)); window.dispatchEvent(new CustomEvent('ug-saved'));
  return i < 0;
}

export const watches = () => get<Record<string, Watch>>('ug-watch', {});
export function setWatch(w: Omit<Watch, 'at'>) {
  const all = watches();
  // Майже додивився: прибираємо з «продовжити»
  if (w.d && w.t > w.d - 15) delete all[w.id]; else if (w.t > 20) all[w.id] = { ...w, title: w.title.slice(0, 140), at: Date.now() };
  const top = Object.values(all).sort((a, b) => b.at - a.at).slice(0, 40);
  put('ug-watch', Object.fromEntries(top.map((x) => [x.id, x])));
}

export type Chat = { r: 'u' | 'a'; t: string; at: number };
export const chat = () => get<Chat[]>('ug-chat', []);
export function addChat(r: Chat['r'], t: string) { put('ug-chat', [...chat(), { r, t: t.slice(0, 800), at: Date.now() }].slice(-60)); if (r === 'u') unlock('leila'); }
export const clearChat = () => put('ug-chat', []);
