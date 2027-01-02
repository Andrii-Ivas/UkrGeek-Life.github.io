// Оболонка окремих сторінок: годинник Києва і дощ-вишиванка, як на головній. Поважає налаштування.
import { getPrefs } from './prefs';
import { makeStitch, drawStitch } from './vyshyvanka';
const clock = document.getElementById('clock');
const tick = () => { if (clock) clock.textContent = new Date().toLocaleTimeString('uk-UA', { timeZone: 'Europe/Kyiv', hour12: false }); };
tick(); setInterval(tick, 1000);

const cv = document.getElementById('rain') as HTMLCanvasElement | null;
if (cv) {
  const cx = cv.getContext('2d')!; let VY = makeStitch();
  addEventListener('ug-local-change', () => { VY = makeStitch(); });
  let cols: number[] = [], fs = 16, last = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); fs = innerWidth < 600 ? 13 : 16; cols = Array(Math.ceil(innerWidth / fs)).fill(0).map(() => Math.random() * -60); };
  const on = () => { const p = getPrefs(); return p.rain && p.motion; };
  const step = (t: number) => {
    requestAnimationFrame(step);
    if (!on() || document.hidden || t - last < 55) return; last = t;
    cx.fillStyle = 'rgba(0,0,0,.09)'; cx.fillRect(0, 0, innerWidth, innerHeight);
    for (let i = 0; i < cols.length; i++) { const r = Math.floor(cols[i]), y = r * fs; if (r >= 0) drawStitch(cx, i * fs, y, fs, VY.at(i, r), Math.random() < 0.04); if (y > innerHeight && Math.random() > 0.975) cols[i] = 0; cols[i]++; }
  };
  addEventListener('resize', size); size(); requestAnimationFrame(step);
  addEventListener('ug-prefs', () => { if (!on()) cx.clearRect(0, 0, innerWidth, innerHeight); });
}

// Меню на окремих сторінках: та сама кнопка MENU відкриває повне меню розділів і сторінок, а не карту сайту
{
  const m = document.getElementById('menu'), b = document.getElementById('spwr');
  if (m && b) {
    const set = (v: boolean) => { m.hidden = !v; m.classList.toggle('on', v); b.setAttribute('aria-expanded', String(v)); document.documentElement.classList.toggle('menu-open', v); if (v) m.scrollTop = 0; if (v) m.querySelector<HTMLElement>('a')?.focus(); else b.focus(); };
    b.addEventListener('click', () => set(true));
    document.getElementById('mclose')?.addEventListener('click', () => set(false));
    m.addEventListener('click', (e) => { if (e.target === m) set(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) set(false); if ((e.key === 'm' || e.key === 'M') && m.hidden && !(e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')) set(true); });
  }
}
