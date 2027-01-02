// Спільні дрібниці інтерфейсу кабінету
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';

export const ls = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
export const lsSet = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new CustomEvent('ug-local-change')); } catch { /* */ } };
// Перечитує localStorage, коли прийшли дані з іншого пристрою
export function useLs<T>(k: string, d: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => ls(k, d));
  useEffect(() => { const h = () => setV(ls(k, d)); addEventListener('ug-synced', h); addEventListener('ug-saved', h); addEventListener('ug-watch', h); return () => { removeEventListener('ug-synced', h); removeEventListener('ug-saved', h); removeEventListener('ug-watch', h); }; }, [k]);
  return [v, (nv: T) => { setV(nv); lsSet(k, nv); }];
}
export const Card = ({ icon, h, st, children, id }: { icon: string; h: string; st?: string; children: ComponentChildren; id?: string }) => (
  <article class="svcc" id={id}><header><i class={`fa-solid ${icon}`} aria-hidden="true" /><h2>{h}</h2>{st && <span class="st">{st}</span>}</header>{children}</article>
);
export const Row = ({ k, children }: { k: string; children: ComponentChildren }) => <div class="row"><span>{k}</span><b>{children}</b></div>;
export const Msg = ({ m }: { m: { t: string; bad?: boolean } | null }) => m ? <p class={m.bad ? 'er' : 'ok'} role="status">{m.t}</p> : <p role="status" class="sr" />;
export const fmt = (n: number, d = 1) => n.toLocaleString('uk-UA', { minimumFractionDigits: d, maximumFractionDigits: d });
export const dt = (ms: number) => new Date(ms).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const kyivYmd = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' }).format(d);
export const kyivMin = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value])); return +p.hour * 60 + +p.minute; };
export async function getJSON<T>(url: string): Promise<T> { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return await r.json() as T; }

// Аватар-око з акаунта: колір, кільця райдужки і зіниця залежать від seed
const hsh = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export function Avatar({ seed, size = 72 }: { seed: string; size?: number }) {
  const h = hsh(seed || 'ugl'), hue = h % 360, rings = 3 + (h >> 9) % 4, slit = (h >> 13) % 3 === 0, rot = (h >> 5) % 360;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Аватар">
      <defs><radialGradient id={`ag${h}`}><stop offset="0" stop-color={`hsl(${hue} 100% 70%)`} /><stop offset=".6" stop-color={`hsl(${hue} 90% 35%)`} /><stop offset="1" stop-color="#000" /></radialGradient></defs>
      <circle cx="50" cy="50" r="48" fill="#0b0d0c" stroke={`hsl(${hue} 80% 45%)`} stroke-width="2" />
      <circle cx="50" cy="50" r="34" fill={`url(#ag${h})`} />
      {Array.from({ length: rings }, (_, i) => <circle cx="50" cy="50" r={12 + i * (20 / rings)} fill="none" stroke={`hsl(${(hue + i * 25) % 360} 100% ${60 - i * 6}%)`} stroke-opacity=".5" stroke-width="1" stroke-dasharray={`${2 + i} ${3 + i}`} transform={`rotate(${rot + i * 30} 50 50)`} />)}
      {slit ? <ellipse cx="50" cy="50" rx="4" ry="14" fill="#000" /> : <circle cx="50" cy="50" r="8" fill="#000" />}
      <circle cx="43" cy="42" r="3" fill="#fff" fill-opacity=".8" />
    </svg>
  );
}
