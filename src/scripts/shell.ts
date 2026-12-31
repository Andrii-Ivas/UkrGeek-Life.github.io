// Оболонка окремих сторінок: годинник Києва і Matrix-дощ, як на головній. Поважає налаштування.
import { getPrefs } from './prefs';
const clock = document.getElementById('clock');
const tick = () => { if (clock) clock.textContent = new Date().toLocaleTimeString('uk-UA', { timeZone: 'Europe/Kyiv', hour12: false }); };
tick(); setInterval(tick, 1000);

const cv = document.getElementById('rain') as HTMLCanvasElement | null;
if (cv) {
  const cx = cv.getContext('2d')!; const CH = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ0123456789';
  let cols: number[] = [], fs = 16, last = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); fs = innerWidth < 600 ? 13 : 16; cols = Array(Math.ceil(innerWidth / fs)).fill(0).map(() => Math.random() * -60); };
  const on = () => { const p = getPrefs(); return p.rain && p.motion; };
  const step = (t: number) => {
    requestAnimationFrame(step);
    if (!on() || document.hidden || t - last < 55) return; last = t;
    cx.fillStyle = 'rgba(0,0,0,.09)'; cx.fillRect(0, 0, innerWidth, innerHeight); cx.font = fs + 'px "JetBrains Mono",monospace';
    for (let i = 0; i < cols.length; i++) { const y = cols[i] * fs; cx.fillStyle = Math.random() < 0.04 ? '#d8ffe1' : '#00ff41'; cx.fillText(CH[(Math.random() * CH.length) | 0], i * fs, y); if (y > innerHeight && Math.random() > 0.975) cols[i] = 0; cols[i]++; }
  };
  addEventListener('resize', size); size(); requestAnimationFrame(step);
  addEventListener('ug-prefs', () => { if (!on()) cx.clearRect(0, 0, innerWidth, innerHeight); });
}
