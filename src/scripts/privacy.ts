// Інструменти приватності: усе рахується в браузері, нічого не відправляється.

// ---------- Очищення посилань від трекерів ----------
const TRACK = /^(utm_\w+|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|yclid|ysclid|igshid|igsh|mc_cid|mc_eid|_hsenc|_hsmi|__hssc|__hstc|__hsfp|hsctatracking|mkt_tok|oly_anon_id|oly_enc_id|vero_id|vero_conv|_openstat|ttclid|twclid|li_fat_id|rdt_cid|epik|srsltid|spm|scm|pvid|ref_src|ref_url|s_cid|cmpid|wt_mc|at_medium|at_campaign|_ga|_gl|trk|trkCampaign|sc_channel|sc_campaign|fb_action_ids|fb_action_types|fb_ref|fb_source|action_object_map|action_type_map|action_ref_map|xtor|rb_clickid|__s|si|feature|pp|share_id|utm)$/i;
// Параметр si прибираємо лише там, де це справді мітка поширення
const SI_HOSTS = /(^|\.)(youtube\.com|youtu\.be|spotify\.com|music\.youtube\.com)$/;
const REDIRECTS: [RegExp, RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$/, /^\/url$/, 'q'], [/(^|\.)google\.[a-z.]+$/, /^\/url$/, 'url'],
  [/^(l|lm)\.facebook\.com$/, /^\/l\.php$/, 'u'], [/^l\.instagram\.com$/, /^\/?$/, 'u'], [/^l\.threads\.(net|com)$/, /^\/?$/, 'u'],
  [/(^|\.)youtube\.com$/, /^\/redirect$/, 'q'], [/^(m\.)?vk\.com$/, /^\/away\.php$/, 'to'], [/^t\.umblr\.com$/, /^\/redirect$/, 'z']
];
export function cleanUrl(input: string): { url: string; removed: string[] } | null {
  let u: URL; try { u = new URL(input.trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const removed: string[] = [];
  for (let hop = 0; hop < 3; hop++) {
    const r = REDIRECTS.find(([h, path, p]) => h.test(u.hostname) && path.test(u.pathname) && u.searchParams.get(p));
    const target = r ? u.searchParams.get(r[2]) : null;
    if (!target) break;
    try { const n = new URL(target); if (!/^https?:$/.test(n.protocol)) break; removed.push(`переадресація через ${u.hostname}`); u = n; } catch { break; }
  }
  for (const k of [...u.searchParams.keys()]) {
    if (!TRACK.test(k)) continue;
    if ((k === 'si' || k === 'feature' || k === 'pp') && !SI_HOSTS.test(u.hostname)) continue;
    u.searchParams.delete(k); removed.push(k);
  }
  if (/^#?:~:text=/.test(u.hash)) { removed.push('виділення тексту'); u.hash = ''; }
  let s = u.href; if (s.endsWith('?')) s = s.slice(0, -1);
  return { url: s, removed: [...new Set(removed)] };
}

// ---------- Перевірка підозрілого посилання (евристики, без переходу за ним) ----------
const SLD = new Set(['com.ua', 'gov.ua', 'org.ua', 'net.ua', 'in.ua', 'edu.ua', 'kiev.ua', 'kyiv.ua', 'lviv.ua', 'odesa.ua', 'pp.ua', 'co.uk', 'com.pl', 'co.il', 'com.tr', 'com.br']);
export const regDomain = (host: string) => { const p = host.split('.'); const two = p.slice(-2).join('.'); return SLD.has(two) && p.length >= 3 ? p.slice(-3).join('.') : two; };
const BRANDS: Record<string, string[]> = {
  privatbank: ['privatbank.ua', 'privat24.ua'], privat24: ['privat24.ua', 'privatbank.ua'], monobank: ['monobank.ua'], diia: ['diia.gov.ua', 'gov.ua'],
  oschadbank: ['oschadbank.ua'], ukrsibbank: ['ukrsibbank.com'], pumb: ['pumb.ua'], raiffeisen: ['raiffeisen.ua'], novaposhta: ['novaposhta.ua', 'nova.post'], ukrposhta: ['ukrposhta.ua'],
  olx: ['olx.ua', 'olx.pl'], rozetka: ['rozetka.com.ua'], prom: ['prom.ua'], google: ['google.com', 'google.com.ua', 'youtube.com'], facebook: ['facebook.com', 'fb.com'], instagram: ['instagram.com'],
  telegram: ['telegram.org', 't.me'], whatsapp: ['whatsapp.com'], viber: ['viber.com'], paypal: ['paypal.com'], apple: ['apple.com', 'icloud.com'], microsoft: ['microsoft.com', 'live.com'], steam: ['steampowered.com', 'steamcommunity.com']
};
const SHORT = new Set(['bit.ly', 'tinyurl.com', 'cutt.ly', 't.co', 'goo.su', 'is.gd', 'ow.ly', 'rb.gy', 'shorturl.at', 'clck.ru', 'surl.li', 'tiny.cc', 'bl.ink', 'lnkd.in', 'qps.ru']);
const RISKY_TLD = new Set(['zip', 'mov', 'top', 'xyz', 'click', 'link', 'icu', 'rest', 'cfd', 'sbs', 'lat', 'quest', 'buzz', 'gq', 'tk', 'ml', 'cf', 'ga', 'ru', 'su', 'by']);
const CYR = /[\u0400-\u04ff]/, LAT = /[a-z]/;
function fromPuny(label: string) {
  // RFC 3492, лише декодування
  if (!label.startsWith('xn--')) return label;
  const s = label.slice(4), base = 36, tmin = 1, tmax = 26, skew = 38, damp = 700;
  let n = 128, i = 0, bias = 72; const out: number[] = [];
  const b = s.lastIndexOf('-'); if (b > 0) for (const c of s.slice(0, b)) out.push(c.charCodeAt(0));
  const adapt = (d: number, np: number, first: boolean) => { d = first ? Math.floor(d / damp) : d >> 1; d += Math.floor(d / np); let k = 0; while (d > ((base - tmin) * tmax) >> 1) { d = Math.floor(d / (base - tmin)); k += base; } return k + Math.floor((base - tmin + 1) * d / (d + skew)); };
  for (let p = b > 0 ? b + 1 : 0; p < s.length;) {
    const old = i; let w = 1;
    for (let k = base; ; k += base) {
      const c = s.charCodeAt(p++); const dg = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : base;
      if (dg >= base) return label;
      i += dg * w; const t = k <= bias ? tmin : k >= bias + tmax ? tmax : k - bias; if (dg < t) break; w *= base - t;
      if (p > s.length) return label;
    }
    bias = adapt(i - old, out.length + 1, old === 0); n += Math.floor(i / (out.length + 1)); i %= out.length + 1; out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}
export type Risk = { level: 'high' | 'mid' | 'low'; text: string };
export function checkUrl(input: string): { host: string; shown: string; risks: Risk[] } | null {
  let raw = input.trim(); if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = 'http://' + raw;
  let u: URL; try { u = new URL(raw); } catch { return null; }
  const host = u.hostname.toLowerCase(), shown = host.split('.').map(fromPuny).join('.'), risks: Risk[] = [];
  if (u.protocol === 'javascript:' || u.protocol === 'data:') risks.push({ level: 'high', text: 'Це не сайт, а код. Не відкривай.' });
  if (u.protocol === 'http:' && /^https?:/i.test(input.trim())) risks.push({ level: 'mid', text: 'Зʼєднання без шифрування (http). Не вводь там паролі й дані картки.' });
  if (u.username || u.password || /@/.test(input.split('/')[2] || '')) risks.push({ level: 'high', text: 'Перед адресою стоїть «…@». Справжній сайт іде після @, це класичний обман.' });
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[')) risks.push({ level: 'high', text: 'Замість назви сайту IP-адреса. Банки й сервіси так не роблять.' });
  if (host !== shown) risks.push({ level: CYR.test(shown) && LAT.test(shown.replace(/[^a-z\u0400-\u04ff]/g, '')) ? 'high' : 'mid', text: `Назва записана закодованими символами. Насправді це: ${shown}` });
  else if (CYR.test(shown) && LAT.test(shown)) risks.push({ level: 'high', text: 'У назві змішані кирилиця й латиниця: так підробляють відомі сайти.' });
  const reg = regDomain(host), tld = host.split('.').pop() || '';
  for (const [brand, own] of Object.entries(BRANDS)) {
    const plain = shown.replace(/[^a-z0-9]/g, '');
    if (plain.includes(brand) && !own.some((d) => host === d || host.endsWith('.' + d))) { risks.push({ level: 'high', text: `Згадано ${brand}, але сайт не належить цій компанії: справжній домен ${own[0]}, а тут ${reg}.` }); break; }
  }
  if (SHORT.has(host)) risks.push({ level: 'mid', text: 'Скорочене посилання: куди воно веде, не видно. Відкривай, лише якщо довіряєш відправнику.' });
  if (RISKY_TLD.has(tld)) risks.push({ level: tld === 'ru' || tld === 'su' || tld === 'by' ? 'high' : 'mid', text: tld === 'ru' || tld === 'su' || tld === 'by' ? `Домен .${tld}: сайт із російської чи білоруської зони. Краще не відкривати.` : `Зона .${tld} часто трапляється у фішингу.` });
  if (host.split('.').length > 4) risks.push({ level: 'mid', text: 'Дуже багато частин у назві: справжній сайт тут тільки останні дві.' });
  if (/(login|verify|secure|account|bonus|viplata|vyplata|dopomoga|compensation|covid|prize)/.test(host)) risks.push({ level: 'mid', text: 'У назві слова на кшталт «вхід», «виплата», «бонус». Так часто маскують фішинг.' });
  if (/\.(exe|apk|scr|bat|cmd|msi|js|vbs|jar)$/i.test(u.pathname)) risks.push({ level: 'high', text: 'Посилання веде на програму. Не встановлюй файли з невідомих посилань.' });
  const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[');
  return { host: isIp ? host : regDomain(shown), shown, risks };
}

// ---------- Генератор паролів ----------
const rnd = (n: number) => { const lim = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1); for (;;) { crypto.getRandomValues(a); if (a[0] < lim) return a[0] % n; } };
export function password(len: number, sets: { lower: boolean; upper: boolean; digits: boolean; symbols: boolean; noSimilar: boolean }) {
  const groups = [sets.lower && 'abcdefghijkmnopqrstuvwxyz' + (sets.noSimilar ? '' : 'l'), sets.upper && 'ABCDEFGHJKLMNPQRSTUVWXYZ' + (sets.noSimilar ? '' : 'IO'), sets.digits && '23456789' + (sets.noSimilar ? '' : '01'), sets.symbols && '!@#$%^&*()-_=+[]{};:,.?/~'].filter(Boolean) as string[];
  if (!groups.length) return { pw: '', bits: 0 };
  const all = groups.join('');
  let pw: string[];
  do { pw = Array.from({ length: len }, () => all[rnd(all.length)]); } while (len >= groups.length && !groups.every((g) => pw.some((c) => g.includes(c))));
  return { pw: pw.join(''), bits: Math.round(len * Math.log2(all.length)) };
}
export function passphrase(words: string[], n: number, sep: string) {
  const w = Array.from({ length: n }, () => words[rnd(words.length)]);
  const num = String(rnd(100));
  return { pw: w.join(sep) + sep + num, bits: Math.round(n * Math.log2(words.length) + Math.log2(100)) };
}

// ---------- Шифрування тексту паролем (AES-256-GCM, ключ з PBKDF2-SHA256) ----------
const ITER = 600000;
const b64 = (a: Uint8Array) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function key(pass: string, salt: Uint8Array, iter: number) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encrypt(text: string, pass: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pass, salt, ITER), new TextEncoder().encode(text)));
  return `UGL1.${b64(salt)}.${b64(iv)}.${b64(ct)}`;
}
export async function decrypt(blob: string, pass: string) {
  const p = blob.trim().split('.');
  if (p.length !== 4 || p[0] !== 'UGL1') throw new Error('format');
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p[2]) as BufferSource }, await key(pass, unb64(p[1]), ITER), unb64(p[3]) as BufferSource);
  return new TextDecoder().decode(pt);
}
