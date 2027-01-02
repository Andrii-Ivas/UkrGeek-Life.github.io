// Годинник Судного дня (Bulletin of the Atomic Scientists): скільки секунд до півночі.
// Перед збіркою перевіряє офіційну сторінку і, якщо значення змінилося, записує нове з датою перевірки.
// Помилка не ламає збірку: лишається збережене значення.
import { readFileSync, writeFileSync } from 'node:fs';
const f = 'src/data/doomsday.json';
const cur = JSON.parse(readFileSync(f, 'utf8'));
try {
  const ac = new AbortController(); setTimeout(() => ac.abort(), 20000);
  const r = await fetch('https://thebulletin.org/doomsday-clock/current-time/', { signal: ac.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; UkrGeekLife/1.0; +https://ukrgeek-life.pp.ua)' } });
  const html = r.ok ? await r.text() : '';
  const m = html.match(/It is (?:now |still )?(\d{1,3}) seconds to midnight/i);
  if (m) {
    const s = Number(m[1]);
    if (s > 0 && s < 1000 && s !== cur.s) { cur.s = s; cur.set = ''; cur.checked = new Date().toISOString().slice(0, 10); }
    else cur.checked = new Date().toISOString().slice(0, 10);
    writeFileSync(f, JSON.stringify(cur));
  }
  console.log('doomsday:', r.status, m ? m[1] : 'no match', JSON.stringify(cur));
} catch (e) { console.log('doomsday: error', String(e?.name || e)); }
