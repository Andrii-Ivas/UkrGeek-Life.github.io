// Панель під записом блогу: зберегти і реакції
import { toggleSave, isSaved } from './store';
import { REACT } from '../data/ach';
import { track } from './interest';
for (const bar of document.querySelectorAll<HTMLElement>('.postbar')) {
  const id = bar.dataset.id!, title = bar.dataset.title!, href = bar.dataset.href!;
  track('blog', id);
  bar.innerHTML = '<button type="button" class="svcb pb-s"></button><span class="pb-r" aria-label="Реакції"></span><p class="muted pb-m" aria-live="polite"></p>';
  const sb = bar.querySelector<HTMLButtonElement>('.pb-s')!, msg = bar.querySelector<HTMLElement>('.pb-m')!;
  const draw = (on: boolean) => { sb.textContent = on ? '★ ЗБЕРЕЖЕНО' : '☆ ЗБЕРЕГТИ'; sb.setAttribute('aria-pressed', String(on)); };
  draw(isSaved(id)); sb.onclick = () => draw(toggleSave({ id, type: 'post', title, href }));
  const box = bar.querySelector<HTMLElement>('.pb-r')!, key = id.replace(':', '_');
  const load = async () => {
    try {
      const s = await import('./social'), r = await s.reactions(key);
      box.innerHTML = REACT.map(([k, e, n]) => `<button type="button" class="svcb" data-r="${k}" aria-pressed="${r.mine === k}" aria-label="${n}: ${r.counts[k] || 0}">${e} ${r.counts[k] || 0}</button>`).join('');
      box.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.onclick = async () => {
        if (!r.signed) { msg.innerHTML = 'Щоб реагувати, <a href="/cabinet#login">увійди в кабінет</a>.'; return; }
        try { await s.react(key, r.mine === b.dataset.r ? null : b.dataset.r!); load(); } catch { msg.textContent = 'Реакції зараз недоступні.'; }
      });
    } catch { box.innerHTML = ''; }
  };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); load(); } }); io.observe(bar); } else load();
}
