// L.E.I.L.A.: голосова розмова і вікно приватності.
// Мікрофон вмикається лише після згоди і лише поки горить індикатор. Розпізнає мову сам браузер (Web Speech API),
// озвучує відповіді пристрій (speechSynthesis). Розумні відповіді йдуть у /api/chat (Gemini) тільки з окремою згодою.
import { unlock } from './ach';
import { addChat } from './store';
import { track } from './interest';
import { LEILA_SVG } from '../data/leila-svg';
import { initLeilaEye } from './leila-eye.js';

import { consent, saveConsent, type Consent } from './consent';
export { consent, type Consent };
import { API } from './api';
export { API };


type Rec = { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; onstart: (() => void) | null };
const SR = (window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }).SpeechRecognition
  || (window as unknown as { webkitSpeechRecognition?: new () => Rec }).webkitSpeechRecognition;
export const canListen = !!SR && isSecureContext;
const canSpeak = 'speechSynthesis' in window;

const el = <T extends HTMLElement = HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };

/* ---------- Вікно приватності і дозволів ---------- */
let consentDlg: HTMLDialogElement | null = null;
export function askConsent(): Promise<Consent | null> {
  return new Promise((resolve) => {
    consentDlg?.remove();
    const c = consent();
    const d = el<HTMLDialogElement>(`<dialog class="ugc" aria-labelledby="ugc-h">
  <form method="dialog" class="ugc-b">
    <h2 id="ugc-h">L.E.I.L.A.: приватність і дозволи</h2>
    <p><b>Cookie.</b> Рекламних і стежачих cookie на сайті немає. Налаштування, історія розмови і досягнення лежать у памʼяті твого браузера. Якщо входиш у кабінет, Google Firebase зберігає службові дані входу.</p>
    <label class="ugc-o"><input type="checkbox" name="mic" ${c?.mic ? 'checked' : ''} ${canListen ? '' : 'disabled'}><span><b>Говорити голосом (мікрофон).</b> Мікрофон працює, лише поки горить червоний індикатор. Мову розпізнає твій браузер: Chrome надсилає звук у Google, Edge у Microsoft, Safari в Apple. Сайт звук не отримує і не зберігає.${canListen ? '' : ' <i>Цей браузер не вміє розпізнавати мову, пиши текстом.</i>'}</span></label>
    <label class="ugc-o"><input type="checkbox" name="tts" ${!c || c.tts ? 'checked' : ''} ${canSpeak ? '' : 'disabled'}><span><b>Озвучувати відповіді.</b> Голос синтезує твій пристрій, назовні нічого не йде.</span></label>
    <label class="ugc-o"><input type="checkbox" name="llm" ${c?.llm ? 'checked' : ''}><span><b>Розумні відповіді (Google Gemini).</b> Текст питання йде на сервер сайту і в Google Gemini, щоб скласти відповідь. Без цього L.E.I.L.A. відповідає за вбудованим сценарієм.</span></label>
    <fieldset class="ugc-o ugc-f"><legend><b>Персоналізація кабінету.</b></legend><span>Сайт запамʼятовує, які розділи, сервіси, відео й записи ти відкриваєш, і підлаштовує під тебе дашборд і блок «Для тебе». Стороннім сервісам нічого не йде. Переглянути чи стерти профіль: Кабінет → Моє.</span>
      <label><input type="radio" name="pers" value="off" ${(c?.pers || 'off') === 'off' ? 'checked' : ''}> Вимкнено</label>
      <label><input type="radio" name="pers" value="local" ${c?.pers === 'local' ? 'checked' : ''}> Лише в цьому браузері</label>
      <label><input type="radio" name="pers" value="account" ${c?.pers === 'account' ? 'checked' : ''}> В акаунті: на всіх моїх пристроях (потрібен вхід)</label>
    </fieldset>
    <p class="muted">Геолокацію і сповіщення сайт просить окремо і лише тоді, коли ти сам натискаєш відповідну кнопку. Вибір можна змінити будь-коли кнопкою «Приватність» у вікні L.E.I.L.A. <a href="/privacy-policy">Політика конфіденційності</a></p>
    <div class="ugc-a">
      ${canListen ? '<button value="voice" class="svcb ugc-p">▶ ДОЗВОЛИТИ ГОЛОС І ГОВОРИТИ</button>' : ''}
      <button value="save" class="svcb">ЗБЕРЕГТИ ВИБІР</button>
      <button value="cancel" class="svcb" formnovalidate>СКАСУВАТИ</button>
    </div>
  </form>
</dialog>`);
    document.body.append(d); consentDlg = d;
    const f = d.querySelector('form')!;
    d.addEventListener('close', () => {
      const v = d.returnValue, get = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).checked;
      const pv = ((f.querySelector('input[name=pers]:checked') as HTMLInputElement | null)?.value || 'off') as 'off' | 'local' | 'account';
      d.remove(); consentDlg = null;
      if (v === 'voice') resolve(saveConsent({ mic: true, tts: canSpeak && get('tts'), llm: get('llm'), pers: pv }));
      else if (v === 'save') resolve(saveConsent({ mic: canListen && get('mic'), tts: canSpeak && get('tts'), llm: get('llm'), pers: pv }));
      else resolve(null);
    });
    d.showModal();
  });
}
export async function ensureConsent() { return consent() || (await askConsent()); }

/* ---------- Мова: слухати і говорити ---------- */
let rec: Rec | null = null;
export function stopListening() { try { rec?.abort(); } catch { /* */ } rec = null; }
export function listen(onInterim: (t: string) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!SR) { reject(new Error('unsupported')); return; }
    stopListening(); try { speechSynthesis.cancel(); } catch { /* */ }
    const r = new SR(); rec = r;
    r.lang = 'uk-UA'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let fin = '', err = '';
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript; else interim += x[0].transcript; }
      onInterim((fin + ' ' + interim).trim());
    };
    r.onerror = (e) => { err = e.error; };
    r.onend = () => { if (rec === r) rec = null; if (fin.trim()) resolve(fin.trim()); else reject(new Error(err || 'no-speech')); };
    try { r.start(); } catch (e) { rec = null; reject(e as Error); }
  });
}
export const LISTEN_ERR: Record<string, string> = {
  'not-allowed': 'Браузер не дав доступу до мікрофона. Дозволь його в налаштуваннях сайту (значок замка біля адреси).',
  'service-not-allowed': 'Браузер не дав доступу до розпізнавання мови.',
  'no-speech': 'Я нічого не почула. Натисни мікрофон і скажи ще раз.',
  'audio-capture': 'Не бачу мікрофона на цьому пристрої.',
  network: 'Сервіс розпізнавання мови недоступний. Перевір інтернет або пиши текстом.',
  'language-not-supported': 'Цей браузер не розпізнає українську. Спробуй Chrome або пиши текстом.',
  aborted: '',
  unsupported: 'Цей браузер не вміє розпізнавати мову. Пиши текстом.'
};

export function say(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak || !consent()?.tts) { resolve(); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'uk-UA'; u.rate = 0.9; u.pitch = 0.7;
      const v = speechSynthesis.getVoices().find((x) => /^uk/i.test(x.lang)); if (v) u.voice = v;
      u.onend = () => resolve(); u.onerror = () => resolve();
      speechSynthesis.speak(u); unlock('tts');
    } catch { resolve(); }
  });
}

/* ---------- Відповіді ---------- */
type Leila = { ask(q: string): Promise<string>; openChat(): void };
const home = () => (window as unknown as { ugLeila?: Leila }).ugLeila;
const hist: { role: 'user' | 'assistant'; content: string }[] = [];
const LOCAL: [RegExp, string][] = [
  [/хто ти|що ти|ти хто/i, 'Я L.E.I.L.A.: Logical Engine for Intelligence & Lifeform Assistance, логічний рушій інтелекту та допомоги живим істотам. Нейроядро цього сайту. Спостерігаю, рахую, іноді жартую.'],
  [/світл|відключ|черг/i, 'Графік відключень за твоєю чергою є в розділі «Сервіси», сторінка «Енергія».'],
  [/погод|дощ|мороз/i, 'Погода і магнітні бурі на сторінці «Погода» в сервісах.'],
  [/курс|долар|євро/i, 'Курс валют на сторінці «Гроші» в сервісах.'],
  [/кабінет|акаунт|вхід|реєстр/i, 'Кабінет у правому куті хедера: дашборд, профіль, збережене і безпека.'],
  [/андрі|автор|власник/i, 'Андрій Івась з Києва: залізо, автономне живлення, ESP32, відео про ігри. Більше на головній.'],
  [/слава україні/i, 'Героям слава.'],
  [/привіт|вітаю|добр/i, 'Привіт. Я слухаю.']
];
async function answer(q: string): Promise<string> {
  const h = home(); if (h) return h.ask(q);
  addChat('u', q);
  let reply = '';
  if (consent()?.llm) {
    hist.push({ role: 'user', content: q });
    try {
      const r = await fetch(API + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: hist.slice(-12) }), signal: AbortSignal.timeout(20000) });
      if (r.status === 429) reply = 'Ліміт розумних відповідей на сьогодні вичерпано. Далі працюю за сценарієм.';
      else if (r.ok) { const d = await r.json() as { reply?: string }; if (d.reply) { reply = d.reply; hist.push({ role: 'assistant', content: reply }); } }
    } catch { /* сценарій нижче */ }
    if (!reply) hist.pop();
  }
  if (!reply) reply = (LOCAL.find(([re]) => re.test(q)) || [, 'Повний сценарій розмови живе на головній. Натисни «Повний чат».'])[1];
  addChat('a', reply);
  return reply;
}

/* ---------- Вікно розмови ---------- */
let dlg: HTMLDialogElement | null = null;
export async function openLeila(opts: { listen?: boolean } = {}) {
  let c = consent();
  if (!c) { c = await askConsent(); if (!c) return; if (c.mic && canListen) opts.listen = true; }
  if (!dlg) build();
  if (!dlg!.open) dlg!.showModal();
  refresh();
  if (opts.listen && consent()?.mic) mic();
}
let state: 'idle' | 'listen' | 'think' | 'speak' = 'idle';
const STATUS = { idle: 'STATUS: OBSERVING', listen: 'STATUS: LISTENING', think: 'STATUS: PROCESSING', speak: 'STATUS: TRANSMITTING' };
let hands = false;
function set(s: typeof state, note?: string) {
  state = s; if (!dlg) return;
  dlg.dataset.s = s;
  dlg.querySelector('.ugl-st')!.textContent = STATUS[s];
  const m = dlg.querySelector<HTMLButtonElement>('.ugl-mic')!; m.setAttribute('aria-pressed', String(s === 'listen'));
  m.setAttribute('aria-label', s === 'listen' ? 'Зупинити запис' : 'Говорити голосом');
  m.innerHTML = s === 'listen' ? '<i class="fa-solid fa-stop" aria-hidden="true"></i>' : '<i class="fa-solid fa-microphone" aria-hidden="true"></i>';
  document.body.classList.toggle('talk', s === 'speak');
  if (note !== undefined) dlg.querySelector('.ugl-n')!.textContent = note;
}
function line(who: 'me' | 'ai', t: string) {
  const log = dlg!.querySelector('.ugl-log')!, p = document.createElement('p');
  p.className = 'm ' + who; p.textContent = t;
  log.append(p); while (log.children.length > 12) log.firstElementChild!.remove(); log.scrollTop = log.scrollHeight;
  return p;
}
async function send(q: string) {
  q = q.trim().slice(0, 500); if (!q) return;
  line('me', q); set('think', '');
  const r = await answer(q);
  line('ai', r); set('speak');
  await say(r);
  if (!dlg?.open) return;
  set('idle');
  if (hands && consent()?.mic) mic();
}
async function mic() {
  if (state === 'listen') { stopListening(); set('idle', ''); return; }
  if (!consent()?.mic) { const c = await askConsent(); if (!c?.mic) return; refresh(); }
  set('listen', 'Говори, я слухаю…');
  try {
    const t = await listen((s) => set('listen', s || 'Говори, я слухаю…'));
    unlock('leila'); track('leila'); await send(t);
  } catch (e) {
    const k = (e as Error).message;
    set('idle', LISTEN_ERR[k] ?? 'Не вдалося розпізнати. Пиши текстом.');
    if (k === 'not-allowed') hands = false;
  }
}
function refresh() {
  if (!dlg) return; const c = consent();
  const m = dlg.querySelector<HTMLButtonElement>('.ugl-mic')!;
  m.hidden = !canListen;
  dlg.querySelector('.ugl-mode')!.textContent = c?.llm ? 'РЕЖИМ: LLM · GEMINI' : 'РЕЖИМ: СКРИПТ';
  if (!canListen && state === 'idle') dlg.querySelector('.ugl-n')!.textContent = 'Цей браузер не розпізнає мову, тож пиши текстом. Голосом працюють Chrome, Edge і Safari.';
}
function build() {
  const eye = LEILA_SVG.replaceAll('__P__', 'lvoice').replace('data-leila=""', 'data-leila="" data-boot="a" data-max="9"').replace('class="lvoice-r"', 'class="lvoice-r leila-core"');
  const d = el<HTMLDialogElement>(`<dialog class="ugl" aria-labelledby="ugl-h" data-s="idle">
  <div class="dh"><h2 class="disp" id="ugl-h">L.E.I.L.A. · NEURAL CORE</h2><button type="button" class="ugl-x">CLOSE ✕</button></div>
  <div class="db">
    <div class="eyew">
      <div class="leila-core-wrap ugl-eye" aria-hidden="true">${eye}</div>
      <div class="ename disp rgb">L.E.I.L.A.</div><div class="efull" lang="en">Logical Engine for Intelligence &amp; Lifeform Assistance</div><div class="efull ua">Логічний рушій інтелекту та допомоги живим істотам</div>
      <div class="estat ugl-st" aria-live="polite">STATUS: OBSERVING</div>
    </div>
    <div class="ugl-log" aria-live="polite"></div>
    <p class="ugl-n" aria-live="polite"></p>
    <form class="ask ugl-f" autocomplete="off"><input type="text" maxlength="500" placeholder="Скажи щось ядру…" aria-label="Повідомлення для L.E.I.L.A."><button type="button" class="ugl-mic" aria-pressed="false" aria-label="Говорити голосом"><i class="fa-solid fa-microphone" aria-hidden="true"></i></button><button type="submit">SEND</button></form>
    <div class="llm ugl-mode"></div>
    <div class="qs ugl-qs"><button type="button">Хто ти?</button><button type="button">Хто такий Андрій?</button><button type="button">Коли відключать світло?</button><button type="button">Що за сайт?</button></div>
    <div class="ugl-b">
      <label class="ugl-h"><input type="checkbox" class="ugl-hands"> РОЗМОВА БЕЗ РУК</label>
      <button type="button" class="tg ugl-chat">ПОВНИЙ ЧАТ</button>
      <button type="button" class="tg ugl-pv">ПРИВАТНІСТЬ</button>
    </div>
  </div>
</dialog>`);
  document.body.append(d); dlg = d;
  const sv = d.querySelector<SVGSVGElement>('svg[data-leila]'); if (sv) { sv.setAttribute('data-leila-on', ''); try { initLeilaEye(sv, { boot: 'a', max: 9 }); } catch { /* */ } }
  d.querySelector('.ugl-x')!.addEventListener('click', () => d.close());
  d.addEventListener('close', () => { stopListening(); try { speechSynthesis.cancel(); } catch { /* */ } document.body.classList.remove('talk'); set('idle', ''); });
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.querySelector('.ugl-mic')!.addEventListener('click', mic);
  d.querySelector<HTMLInputElement>('.ugl-hands')!.addEventListener('change', (e) => { hands = (e.target as HTMLInputElement).checked; });
  const f = d.querySelector('form')!, inp = f.querySelector('input')!;
  f.addEventListener('submit', (e) => { e.preventDefault(); const q = inp.value; inp.value = ''; stopListening(); send(q); });
  d.querySelector('.ugl-qs')!.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b) send(b.textContent || ''); });
  d.querySelector('.ugl-chat')!.addEventListener('click', () => { d.close(); const h = home(); if (h) h.openChat(); else location.href = '/#system-core'; });
  d.querySelector('.ugl-pv')!.addEventListener('click', async () => { await askConsent(); refresh(); });
  const last = (() => { try { return (JSON.parse(localStorage.getItem('ug-chat') || '[]') as { r: string; t: string }[]).slice(-4); } catch { return []; } })();
  last.forEach((m) => line(m.r === 'u' ? 'me' : 'ai', m.t));
  if (!last.length) d.querySelector('.ugl-n')!.textContent = canListen ? 'Натисни мікрофон і спитай: світло, погода, курс, хто такий Андрій.' : '';
}
addEventListener('ug-consent', () => { refresh(); });
