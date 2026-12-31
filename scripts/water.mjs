// Збирає відключення води з офіційної сторінки Київводоканалу в data/water.json.
// Запускається GitHub Actions за розкладом. Зберігає тільки дату, короткий підсумок і вулиці для пошуку;
// повний текст лишається на сайті Київводоканалу, на який завжди веде посилання.
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = 'https://vodokanal.kyiv.ua/shutoffs';
const UA = 'UkrGeekLife-water-bot/1.0 (+https://ukrgeek-life.pp.ua/services)';
const STREET = /(вул\.|вулиц[яі]|просп\.|проспект[і]?|бул\.|бульвар[і]?|б-р|пров\.|провулок|провулку|пл\.|площ[аі]|шосе|узвіз|набережн)/i;

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&rsquo;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
function toLines(html) {
  const body = html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ');
  const main = (body.match(/<main[\s\S]*?<\/main>/i) || [body])[0];
  return decode(main.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d|ul|ol|section|article)>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
function parse(html, type) {
  const lines = toLines(html), items = [];
  let cur = null;
  for (const l of lines) {
    if (/^З метою безпеки у воєнний час/.test(l)) break;
    const m = l.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (m) { cur = { date: `${m[3]}-${m[2]}-${m[1]}`, type, lines: [] }; items.push(cur); continue; }
    if (cur) cur.lines.push(l);
  }
  return items.filter((i) => i.lines.length).map((i) => {
    const text = i.lines.join(' ');
    const head = i.lines.find((l) => l.length >= 20 && !/^UPD\b/i.test(l)) || i.lines[0];
    const first = (head.match(/^.{20,220}?[.:!?](\s|$)/) || [head])[0].trim();
    const streets = [...new Set(i.lines.filter((l) => STREET.test(l)).join(' ').toLowerCase()
      .match(/(?:вул\.|вулиц[яі]|просп\.|проспект\S*|бул\.|бульвар\S*|б-р|пров\.|провул\S*|пл\.|площ\S*)\s*[а-щьюяґєії’'\- .]{3,40}/gi) || [])]
      .map((s) => s.replace(/[\s,.;]+$/, '').trim()).slice(0, 20);
    const noWater = /відсутн\S* водопостачанн|без водопостачанн|відключено водопостачанн|припинено водопостачанн|відключено від водопостачанн/i.test(text);
    const restored = /відновлено водопостачання|водопостачання відновлено|відновлено до нормативних/i.test(text);
    return { date: i.date, type: i.type, summary: first.length > 200 ? first.slice(0, 197) + '…' : first, streets, noWater, restored };
  });
}
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'uk' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return r.text();
}
const out = { source: BASE, sourceName: 'ПрАТ АК «Київводоканал»', updated_at: new Date().toISOString(), items: [] };
for (const [type, url] of [['emergency', BASE], ['planned', BASE + '?type=planned']]) {
  try { out.items.push(...parse(await get(url), type)); } catch (e) { console.error(String(e)); out.error = (out.error ? out.error + '; ' : '') + type; }
}
out.items.sort((a, b) => b.date.localeCompare(a.date));
out.items = out.items.slice(0, 40);
if (!out.items.length && out.error) { console.error('no data'); process.exit(1); }
mkdirSync('data', { recursive: true });
writeFileSync('data/water.json', JSON.stringify(out, null, 1));
console.log(`water.json: ${out.items.length} items`);
