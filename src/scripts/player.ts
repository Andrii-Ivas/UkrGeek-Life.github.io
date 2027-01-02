// Плеєр на сайті: YouTube (youtube-nocookie) і відео Instagram. Памʼятає, де ти зупинився, дає зберегти і відреагувати.
import { mediaOk, saveConsent } from './consent';
import { track, videoTopics } from './interest';
import { setWatch, watches, toggleSave, isSaved } from './store';
import { REACT } from '../data/ach';
export type Clip = { src: 'yt' | 'ig'; id: string; title: string; href: string; mp4?: string; poster?: string; short?: boolean };
let dlg: HTMLDialogElement | null = null, cur: Clip | null = null, t = 0, d = 0, frame: HTMLIFrameElement | null = null, poll = 0;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function build() {
  dlg = document.createElement('dialog'); dlg.className = 'ugp'; dlg.setAttribute('aria-label', 'Відеоплеєр');
  dlg.innerHTML = `<div class="ugp-h"><b class="ugp-t"></b><button type="button" class="ugp-x" aria-label="Закрити відео">✕</button></div><div class="ugp-v"></div>
  <div class="ugp-b"><button type="button" class="svcb ugp-s"></button><span class="ugp-r" aria-label="Реакції"></span><a class="svcb ugp-o" target="_blank" rel="noopener">↗</a></div><p class="ugp-m muted" aria-live="polite"></p>`;
  const st = document.createElement('style');
  st.textContent = `.ugp{padding:0;border:1px solid var(--g);background:#000;color:var(--hi);width:min(96vw,960px);max-height:96vh}.ugp::backdrop{background:rgba(0,0,0,.8)}
  .ugp-h{display:flex;justify-content:space-between;gap:8px;padding:8px 10px;font:13px 'JetBrains Mono',monospace}.ugp-x{background:none;border:1px solid rgba(var(--gr),.5);color:var(--g);min-width:36px;min-height:36px;cursor:pointer}
  .ugp-v{position:relative;aspect-ratio:16/9;background:#000}.ugp-v.sh{aspect-ratio:9/16;max-height:70vh;margin:auto}.ugp-v iframe,.ugp-v video{position:absolute;inset:0;width:100%;height:100%;border:0}.ugp-ask{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center;font-size:.88rem;line-height:1.5}.ugp-ask p{margin:0;max-width:420px}
  .ugp-b{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px}.ugp-r{display:flex;gap:6px;flex-wrap:wrap}.ugp-r button{background:rgba(var(--gr),.06);border:1px solid rgba(var(--gr),.35);color:var(--hi);min-height:36px;padding:2px 10px;cursor:pointer;font:14px inherit}.ugp-r button[aria-pressed=true]{border-color:var(--g);background:rgba(var(--gr),.2)}.ugp-m{padding:0 10px 8px;margin:0}`;
  document.head.append(st); document.body.append(dlg);
  dlg.querySelector('.ugp-x')!.addEventListener('click', () => dlg!.close());
  dlg.addEventListener('close', stop);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg!.close(); });
  dlg.querySelector('.ugp-s')!.addEventListener('click', () => { if (!cur) return; const on = toggleSave({ id: cur.src + ':' + cur.id, type: cur.src === 'ig' ? 'reel' : 'video', title: cur.title, href: cur.href }); drawSave(on); });
  addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow || !/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
    try { const m = JSON.parse(e.data); const i = m.info || {}; if (typeof i.currentTime === 'number') t = i.currentTime; if (typeof i.duration === 'number' && i.duration) d = i.duration; } catch { /* чужі повідомлення */ }
  });
}
const drawSave = (on: boolean) => { const b = dlg!.querySelector<HTMLButtonElement>('.ugp-s')!; b.textContent = on ? '★ ЗБЕРЕЖЕНО' : '☆ ЗБЕРЕГТИ'; b.setAttribute('aria-pressed', String(on)); };
function stop() {
  clearInterval(poll);
  if (cur) { const v = dlg!.querySelector('video'); if (v) { t = v.currentTime; d = v.duration || 0; } setWatch({ id: cur.src + ':' + cur.id, title: cur.title, t: Math.floor(t), d: Math.floor(d), src: cur.src }); }
  dlg!.querySelector('.ugp-v')!.innerHTML = ''; frame = null; cur = null;
  window.dispatchEvent(new CustomEvent('ug-watch'));
}

export function play(c: Clip) {
  track(videoTopics(c.title), c.src + ':' + c.id);
  if (!dlg) build();
  if (dlg!.open) dlg!.close();
  cur = c; t = 0; d = 0;
  const start = Math.floor(watches()[c.src + ':' + c.id]?.t || 0), box = dlg!.querySelector<HTMLElement>('.ugp-v')!;
  box.classList.toggle('sh', !!c.short);
  dlg!.querySelector('.ugp-t')!.textContent = c.title;
  const o = dlg!.querySelector<HTMLAnchorElement>('.ugp-o')!; o.href = c.href; o.textContent = c.src === 'yt' ? '↗ YOUTUBE' : '↗ INSTAGRAM';
  drawSave(isSaved(c.src + ':' + c.id));
  if (!mediaOk()) {
    // Без згоди на вбудовані відео нічого з YouTube чи Instagram не вантажимо, поки людина не дозволить
    const ask = document.createElement('div'); ask.className = 'ugp-ask';
    ask.innerHTML = `<p>Це відео з ${c.src === 'yt' ? 'YouTube' : 'Instagram'}. Під час перегляду сервіс побачить твою IP-адресу і може зберегти свої дані у браузері.</p>`;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'svcb'; b.textContent = '▶ ДОЗВОЛИТИ ВІДЕО І ДИВИТИСЬ';
    b.onclick = () => { saveConsent({ media: true }); play(c); };
    ask.append(b); box.append(ask);
  } else if (c.src === 'yt') {
    frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(c.id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${start ? '&start=' + start : ''}`;
    frame.title = c.title; frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true;
    frame.addEventListener('load', () => { const ping = () => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); ping(); poll = window.setInterval(ping, 5000); });
    box.append(frame);
  } else if (c.mp4) {
    const v = document.createElement('video'); v.src = c.mp4; v.controls = true; v.autoplay = true; v.playsInline = true; if (c.poster) v.poster = c.poster;
    v.addEventListener('loadedmetadata', () => { if (start && start < v.duration - 5) v.currentTime = start; });
    box.append(v);
  }
  dlg!.querySelector('.ugp-m')!.textContent = start ? `Продовжую з ${Math.floor(start / 60)}:${String(start % 60).padStart(2, '0')}.` : '';
  drawReactions(c);
  dlg!.showModal();
}

async function drawReactions(c: Clip) {
  const box = dlg!.querySelector<HTMLElement>('.ugp-r')!, key = c.src + '_' + c.id;
  box.innerHTML = '';
  try {
    const s = await import('./social'), r = await s.reactions(key);
    box.innerHTML = REACT.map(([k, e, n]) => `<button type="button" data-r="${k}" aria-pressed="${r.mine === k}" aria-label="${n}: ${r.counts[k] || 0}">${e} ${r.counts[k] || 0}</button>`).join('');
    box.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.onclick = async () => {
      if (!r.signed) { dlg!.querySelector('.ugp-m')!.innerHTML = 'Щоб реагувати, <a href="/cabinet#login">увійди в кабінет</a>.'; return; }
      const k = b.dataset.r!; try { await s.react(key, r.mine === k ? null : k); drawReactions(c); } catch { dlg!.querySelector('.ugp-m')!.textContent = 'Реакції зараз недоступні.'; }
    });
  } catch { box.innerHTML = ''; }
}
(window as unknown as { ugPlay: unknown }).ugPlay = play;
export { esc };
