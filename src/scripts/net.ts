// Мережеві вимірювання для сторінки «Мережа» і трекера. Усе запускається тільки після натискання.
// Пінг і завантаження міряються до цього сайту (GitHub Pages), вивантаження до сервера сайту на Vercel.
export const UP_API = /vercel\.app$/.test(location.hostname) ? '' : 'https://ukr-geek-life.vercel.app';

// Один запит без кешу; для чужих адрес режим no-cors, бо потрібен лише час відповіді
export async function pingOnce(url = '/favicon.ico', timeout = 4000): Promise<number | null> {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), timeout);
  const same = url.startsWith('/');
  const t = performance.now();
  try {
    await fetch(url + (url.includes('?') ? '&' : '?') + 'p=' + Date.now() + Math.random().toString(36).slice(2, 6), { cache: 'no-store', mode: same ? 'same-origin' : 'no-cors', signal: ac.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    return performance.now() - t;
  } catch { return null; } finally { clearTimeout(tm); }
}
export type PingStats = { min: number; avg: number; med: number; jitter: number; loss: number; n: number };
export function stats(xs: (number | null)[]): PingStats {
  const ok = xs.filter((x): x is number => x != null), s = [...ok].sort((a, b) => a - b);
  const jit = ok.length > 1 ? ok.slice(1).reduce((a, x, i) => a + Math.abs(x - ok[i]), 0) / (ok.length - 1) : 0;
  return { min: s[0] ?? 0, avg: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : 0, med: s[Math.floor(s.length / 2)] ?? 0, jitter: jit, loss: xs.length ? (xs.length - ok.length) / xs.length : 1, n: xs.length };
}
export async function pingSeries(url: string, n = 10, gap = 150, onStep?: (i: number) => void): Promise<PingStats> {
  const xs: (number | null)[] = [];
  await pingOnce(url); // прогрів: DNS і TLS не рахуються
  for (let i = 0; i < n; i++) { xs.push(await pingOnce(url)); onStep?.(i + 1); await new Promise((r) => setTimeout(r, gap)); }
  return stats(xs);
}

// Завантаження: кілька паралельних потоків файлу speed.bin (1 МБ) з цього сайту, до ms мілісекунд або maxBytes
export async function download(ms = 7000, onProgress?: (mbps: number) => void, maxBytes = 80 * 1048576, signal?: AbortSignal): Promise<{ mbps: number; bytes: number; sec: number }> {
  const t0 = performance.now(); let bytes = 0; let stop = false;
  const worker = async () => {
    while (!stop && !signal?.aborted && performance.now() - t0 < ms && bytes < maxBytes) {
      const r = await fetch('/speed.bin?d=' + Date.now() + Math.random(), { cache: 'no-store', signal });
      const rd = r.body!.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; bytes += value.byteLength; onProgress?.((bytes * 8) / ((performance.now() - t0) / 1000) / 1e6); if (performance.now() - t0 > ms) { stop = true; rd.cancel().catch(() => {}); break; } }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]).catch(() => {});
  const sec = (performance.now() - t0) / 1000;
  return { mbps: (bytes * 8) / sec / 1e6, bytes, sec };
}

// Вивантаження: шматки по 2 МБ випадкових байтів на сервер сайту, який їх одразу викидає
export async function upload(ms = 6000, onProgress?: (mbps: number) => void): Promise<{ mbps: number; bytes: number; sec: number }> {
  const chunk = new Uint8Array(2 * 1048576);
  for (let i = 0; i < chunk.length; i += 65536) crypto.getRandomValues(chunk.subarray(i, Math.min(i + 65536, chunk.length)));
  const t0 = performance.now(); let bytes = 0;
  const worker = async () => {
    while (performance.now() - t0 < ms) {
      const r = await fetch(UP_API + '/api/up', { method: 'POST', body: chunk, headers: { 'content-type': 'application/octet-stream' }, cache: 'no-store', credentials: 'omit' });
      if (!r.ok) throw new Error(String(r.status));
      bytes += chunk.length; onProgress?.((bytes * 8) / ((performance.now() - t0) / 1000) / 1e6);
    }
  };
  await Promise.all([worker(), worker()]);
  const sec = (performance.now() - t0) / 1000;
  return { mbps: (bytes * 8) / sec / 1e6, bytes, sec };
}

// Адреси, які браузер показує через WebRTC (STUN-сервер Google). Якщо тут інша адреса, ніж у VPN, він її видає.
export async function webrtcIPs(timeout = 5000): Promise<{ local: string[]; pub: string[] }> {
  const local = new Set<string>(), pub = new Set<string>();
  const RTC = window.RTCPeerConnection; if (!RTC) return { local: [], pub: [] };
  const pc = new RTC({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  pc.createDataChannel('x');
  await pc.setLocalDescription(await pc.createOffer());
  await new Promise<void>((res) => {
    const tm = setTimeout(res, timeout);
    pc.onicecandidate = (e) => {
      if (!e.candidate) { clearTimeout(tm); res(); return; }
      const c = e.candidate.candidate, m = c.match(/ (\d{1,3}(?:\.\d{1,3}){3}|[0-9a-f:]{3,}|[0-9a-f-]+\.local) \d+ typ (\w+)/i);
      if (!m) return;
      if (m[2] === 'srflx' || m[2] === 'prflx') pub.add(m[1]); else local.add(/\.local$/i.test(m[1]) ? 'приховано (mDNS)' : m[1]);
    };
  });
  pc.close();
  return { local: [...local], pub: [...pub] };
}

// Публічна адреса через ipify: api.ipify.org дає IPv4, api64.ipify.org IPv6, якщо він є
export async function publicIP(): Promise<{ v4: string; v6: string }> {
  const get = async (u: string) => { try { const ac = new AbortController(); setTimeout(() => ac.abort(), 5000); const r = await fetch(u, { signal: ac.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? (await r.json()).ip as string : ''; } catch { return ''; } };
  const [v4, any] = await Promise.all([get('https://api.ipify.org?format=json'), get('https://api64.ipify.org?format=json')]);
  return { v4, v6: any.includes(':') ? any : '' };
}

// DNS через DNS-over-HTTPS Cloudflare, запасний Google
export type DnsAns = { name: string; type: number; TTL: number; data: string };
export async function dns(name: string, type: string): Promise<{ status: number; ans: DnsAns[] }> {
  const q = `name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`;
  for (const u of [`https://cloudflare-dns.com/dns-query?${q}`, `https://dns.google/resolve?${q}`]) {
    try { const r = await fetch(u, { headers: { accept: 'application/dns-json' }, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.ok) { const d = await r.json(); return { status: d.Status, ans: d.Answer || [] }; } } catch { /* наступний */ }
  }
  throw new Error('dns');
}

// RDAP: сучасна заміна Whois. rdap.org перенаправляє на реєстр потрібної зони.
export async function rdap(domain: string) {
  const r = await fetch('https://rdap.org/domain/' + encodeURIComponent(domain), { credentials: 'omit', referrerPolicy: 'no-referrer', headers: { accept: 'application/rdap+json' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(String(r.status));
  return await r.json() as { ldhName?: string; status?: string[]; events?: { eventAction: string; eventDate: string }[]; entities?: { roles?: string[]; vcardArray?: [string, [string, unknown, string, string][]] }[]; nameservers?: { ldhName: string }[] };
}

// Калькулятор підмереж IPv4
export function ipv4(cidr: string) {
  const m = cidr.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
  if (!m) return null;
  const oct = m.slice(1, 5).map(Number), pre = m[5] == null ? 32 : +m[5];
  if (oct.some((o) => o > 255) || pre > 32) return null;
  const ip = ((oct[0] << 24) >>> 0) + (oct[1] << 16) + (oct[2] << 8) + oct[3];
  const mask = pre === 0 ? 0 : (0xffffffff << (32 - pre)) >>> 0;
  const net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
  const s = (x: number) => [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join('.');
  const hosts = pre >= 31 ? 2 ** (32 - pre) : 2 ** (32 - pre) - 2;
  const priv = (oct[0] === 10) || (oct[0] === 172 && oct[1] >= 16 && oct[1] <= 31) || (oct[0] === 192 && oct[1] === 168) ? 'приватна (локальна мережа)' : oct[0] === 100 && oct[1] >= 64 && oct[1] <= 127 ? 'CGNAT провайдера' : oct[0] === 127 ? 'петлева (цей пристрій)' : oct[0] === 169 && oct[1] === 254 ? 'автоналаштування (APIPA)' : 'публічна';
  return { net: s(net) + '/' + pre, mask: s(mask), wildcard: s(~mask >>> 0), first: pre >= 31 ? s(net) : s(net + 1), last: pre >= 31 ? s(bc) : s(bc - 1), bc: pre >= 31 ? '—' : s(bc), hosts, kind: priv };
}
// Калькулятор підмереж IPv6: мережа, префікс і кількість адрес
export function ipv6(cidr: string) {
  const [addr, p] = cidr.trim().split('/'); const pre = p == null ? 128 : +p;
  if (!addr || !Number.isInteger(pre) || pre < 0 || pre > 128 || !/^[0-9a-f:]+$/i.test(addr) || (addr.match(/::/g) || []).length > 1) return null;
  const [h, t] = addr.split('::'); const hp = h ? h.split(':') : [], tp = t != null && t !== '' ? t.split(':') : [];
  const fill = 8 - hp.length - tp.length; if (fill < 0 || (t == null && fill !== 0)) return null;
  const parts = [...hp, ...Array(t == null ? 0 : fill).fill('0'), ...tp];
  if (parts.length !== 8 || parts.some((x) => !/^[0-9a-f]{1,4}$/i.test(x))) return null;
  let big = parts.reduce((a, x) => (a << 16n) + BigInt(parseInt(x, 16)), 0n);
  const mask = pre === 0 ? 0n : ((1n << 128n) - 1n) ^ ((1n << BigInt(128 - pre)) - 1n);
  big &= mask;
  const hex = Array.from({ length: 8 }, (_, i) => ((big >> BigInt((7 - i) * 16)) & 0xffffn).toString(16));
  // Стискаю найдовшу серію нулів у :: за RFC 5952
  let bs = -1, bl = 0;
  for (let i = 0; i < 8;) { if (hex[i] !== '0') { i++; continue; } let j = i; while (j < 8 && hex[j] === '0') j++; if (j - i > bl && j - i > 1) { bs = i; bl = j - i; } i = j; }
  const full = bs < 0 ? hex.join(':') : hex.slice(0, bs).join(':') + '::' + hex.slice(bs + bl).join(':');
  const count = 2n ** BigInt(128 - pre);
  return { net: full + '/' + pre, count: count.toLocaleString('uk-UA'), subnets64: pre <= 64 ? (2n ** BigInt(64 - pre)).toLocaleString('uk-UA') : '—' };
}
