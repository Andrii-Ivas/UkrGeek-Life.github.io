// Досягнення: зберігаються в localStorage 'ug-ach' (синхронізуються з кабінетом), показ коротким повідомленням.
import { ACH } from '../data/ach';
const KEY = 'ug-ach';
export const got = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
export function unlock(id: string) {
  const g = got(); if (g[id]) return;
  const a = ACH.find((x) => x.id === id); if (!a) return;
  g[id] = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { return; }
  window.dispatchEvent(new CustomEvent('ug-local-change'));
  toast(`Досягнення: ${a.h}`, a.p);
}
let box: HTMLElement | null = null;
export function toast(h: string, p = '') {
  if (!box) {
    box = document.createElement('div'); box.className = 'ugtoast'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    const st = document.createElement('style');
    st.textContent = '.ugtoast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;display:grid;gap:6px;pointer-events:none;width:min(92vw,420px)}.ugtoast div{background:rgba(0,0,0,.92);border:1px solid var(--g,#00ff41);color:var(--hi,#d8ffe1);font:13px/1.4 "JetBrains Mono",monospace;padding:10px 12px;box-shadow:0 0 18px rgba(var(--gr,0,255,65),.35)}.ugtoast b{color:var(--g,#00ff41);display:block}';
    document.head.append(st); document.body.append(box);
  }
  const d = document.createElement('div'); d.innerHTML = '<b></b><span></span>';
  (d.firstChild as HTMLElement).textContent = h; (d.lastChild as HTMLElement).textContent = p;
  box.append(d); setTimeout(() => d.remove(), 5000);
}
// Рахує використані сервіси і нічні візити
export function visitService(id: string) {
  try { const s = new Set(JSON.parse(localStorage.getItem('ug-svc-used') || '[]') as string[]); s.add(id); localStorage.setItem('ug-svc-used', JSON.stringify([...s])); if (s.size >= 5) unlock('services'); } catch { /* */ }
}
const h = new Date().getHours(); if (h >= 1 && h < 5) setTimeout(() => unlock('night'), 3000);
(window as unknown as { ugAch: unknown }).ugAch = { unlock, toast };
