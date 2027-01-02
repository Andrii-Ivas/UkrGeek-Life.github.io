// Автоматичний запис блогу: щодня складає добірку трендів пошуку в Україні (Google Trends)
// і нових відео каналу UkrGeekLife. Без мовної моделі: лише факти з джерел і посилання на них,
// тож нічого не вигадується. Запускається з GitHub Actions перед збіркою сайту.
// Використання: node scripts/blog-auto.mjs [YYYY-MM-DD]
import { writeFileSync, existsSync } from 'node:fs';

const day = process.argv[2] || new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' }).format(new Date());
const file = `src/content/blog/${day}-trendy.md`;
if (existsSync(file)) { console.log('вже є', file); process.exit(0); }

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; UkrGeekLifeBlog/1.0; +https://ukrgeek-life.pp.ua)' };
const get = async (u) => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.text(); };
const dec = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? dec(m[1]) : ''; };
const all = (x, t) => [...x.matchAll(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'g'))].map((m) => m[1]);
const md = (s) => s.replace(/([\\`*_[\]<>#|])/g, '\\$1');
const okUrl = (u) => { try { const h = new URL(u).hostname; return /^https?:/.test(u) && !/\.(ru|by|su)$/i.test(h); } catch { return false; } };
const WORDS = new Set(['новини', 'новости']);
// Сайт україномовний: російськомовні заголовки й запити пропускаємо (літери ы, э, ё, ъ, типові слова або /rus/ в адресі)
const RU = /[ыэёъ]|новост|киев|харьков|днепр|одесс|угроз|погиб/i;
const uaNews = (z) => !RU.test(z.t) && !/\/(rus?|ru-ru)\//i.test(z.u);

// 1. Тренди пошуку Google в Україні
let trends = [];
try {
  const x = await get('https://trends.google.com/trending/rss?geo=UA');
  trends = all(x, 'item').map((it) => ({
    q: tag(it, 'title'), n: tag(it, 'ht:approx_traffic'),
    news: all(it, 'ht:news_item').map((ni) => ({ t: tag(ni, 'ht:news_item_title'), u: tag(ni, 'ht:news_item_url'), s: tag(ni, 'ht:news_item_source') })).filter((z) => z.t && okUrl(z.u) && uaNews(z)).slice(0, 2)
  })).filter((t) => t.q && !WORDS.has(t.q.toLowerCase()) && !RU.test(t.q)).slice(0, 10);
} catch (e) { console.warn('тренди недоступні:', e.message); }

// 2. Нові відео каналу за останні 7 днів (RSS YouTube, ідентифікатор каналу береться зі сторінки @UkrGeekLife)
let vids = [];
try {
  const page = await get('https://www.youtube.com/@UkrGeekLife');
  const id = (page.match(/"channelId":"(UC[\w-]{22})"/) || [])[1];
  if (id) {
    const x = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`);
    const week = Date.now() - 7 * 864e5;
    vids = all(x, 'entry').map((e) => ({ t: tag(e, 'title'), id: tag(e, 'yt:videoId'), at: tag(e, 'published') }))
      .filter((v) => v.id && Date.parse(v.at) > week).slice(0, 5);
  }
} catch (e) { console.warn('YouTube недоступний:', e.message); }

if (!trends.length && !vids.length) { console.log('немає даних, запис не створено'); process.exit(0); }

const human = new Date(day + 'T12:00:00Z').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const top = trends.slice(0, 3).map((t) => t.q).join(', ');
const lines = [
  '---',
  `title: "Що шукала Україна ${human}"`,
  `date: "${day}"`,
  `description: "${(top ? 'Тренди пошуку: ' + top + '.' : 'Нове на каналі UkrGeekLife.').replace(/"/g, "'")}"`,
  'auto: true',
  '---',
  `Цей запис склала L.E.I.L.A. автоматично, без редагування людиною. Дані: Google Trends для України станом на ранок ${human} і RSS каналу UkrGeekLife. Назви новин подано так, як їх дають джерела; перевіряй деталі за посиланнями.`,
  ''
];
if (trends.length) {
  lines.push('## Тренди пошуку', '');
  trends.forEach((t, i) => {
    lines.push(`${i + 1}. **${md(t.q)}**${t.n ? ` · ${md(t.n)} пошуків` : ''}`);
    t.news.forEach((z) => lines.push(`   - [${md(z.t)}](${z.u})${z.s ? ` · ${md(z.s)}` : ''}`));
  });
  lines.push('');
}
if (vids.length) {
  lines.push('## Нове на каналі UkrGeekLife', '');
  vids.forEach((v) => lines.push(`- [${md(v.t)}](https://www.youtube.com/watch?v=${v.id})`));
  lines.push('');
}
writeFileSync(file, lines.join('\n'));
console.log('створено', file);
