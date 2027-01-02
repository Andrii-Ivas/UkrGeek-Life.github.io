// Халява в іграх: збирає безкоштовні ігри, лут і знижки з відкритих джерел перед збіркою сайту.
// Дані потрапляють у src/data/freebies.json і вшиваються в статичну сторінку, тож браузер відвідувача
// нікуди за ними не ходить. Будь-яка помилка джерела не ламає збірку: лишаються порожні списки.
// Джерела: GamerPower API (потрібне посилання на GamerPower.com), Epic Games Store, Steam.
import { writeFileSync } from 'node:fs';

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; UkrGeekLifeFreebies/1.0; +https://ukrgeek-life.pp.ua)', accept: 'application/json' };
const get = async (u) => {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 20000);
  try { const r = await fetch(u, { headers: UA, signal: ac.signal }); return { status: r.status, body: r.status === 200 ? await r.json() : null }; }
  finally { clearTimeout(t); }
};
const https = (u) => { try { const x = new URL(String(u)); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const txt = (s, n = 200) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const out = { at: new Date().toISOString(), games: [], loot: [], epic: { now: [], next: [] }, steam: [], src: {} };

// 1. GamerPower: ігри і лут (ключі, DLC, внутрішньоігрові предмети)
for (const type of ['game', 'loot']) {
  try {
    const { status, body } = await get(`https://www.gamerpower.com/api/giveaways?type=${type}&sort-by=date`);
    out.src['gamerpower_' + type] = status;
    if (!Array.isArray(body)) continue;
    const list = body.filter((g) => g && g.status === 'Active' && g.title).map((g) => ({
      id: Number(g.id) || 0, t: txt(g.title, 120).replace(/\s+Giveaway$/i, ''), w: g.worth && g.worth !== 'N/A' ? txt(g.worth, 16) : '',
      p: txt(g.platforms, 120), end: g.end_date && g.end_date !== 'N/A' ? txt(g.end_date, 25) : '',
      u: https(g.open_giveaway_url) || https(g.gamerpower_url), d: txt(g.description, 220)
    })).filter((g) => g.id && g.u).slice(0, 60);
    out[type === 'game' ? 'games' : 'loot'] = list;
  } catch (e) { out.src['gamerpower_' + type] = String(e?.name || e); }
}

// 2. Epic Games Store: що безкоштовно зараз і що буде далі
try {
  const { status, body } = await get('https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=uk&country=UA&allowCountries=UA');
  out.src.epic = status;
  const els = body?.data?.Catalog?.searchStore?.elements;
  if (Array.isArray(els)) {
    for (const e of els) {
      const free = (arr) => (arr?.[0]?.promotionalOffers || []).find((o) => o?.discountSetting?.discountPercentage === 0);
      const now = free(e?.promotions?.promotionalOffers), next = free(e?.promotions?.upcomingPromotionalOffers);
      if (!now && !next) continue;
      const slug = e?.catalogNs?.mappings?.[0]?.pageSlug || e?.productSlug || e?.urlSlug || '';
      const item = { t: txt(e.title, 120), u: /^[a-z0-9-]+$/.test(slug) ? `https://store.epicgames.com/uk/p/${slug}` : 'https://store.epicgames.com/uk/free-games',
        w: /[1-9]/.test(String(e?.price?.totalPrice?.fmtPrice?.originalPrice ?? '')) ? txt(e.price.totalPrice.fmtPrice.originalPrice, 20) : '', from: txt((now || next).startDate, 30), to: txt((now || next).endDate, 30) };
      (now ? out.epic.now : out.epic.next).push(item);
    }
  }
} catch (e) { out.src.epic = String(e?.name || e); }

// 3. Steam: найбільші знижки зараз
try {
  const { status, body } = await get('https://store.steampowered.com/api/featuredcategories?cc=ua&l=ukrainian');
  out.src.steam = status;
  const items = body?.specials?.items;
  if (Array.isArray(items)) {
    const seen = new Set();
    out.steam = items.filter((i) => i && i.id && i.discount_percent > 0 && !seen.has(i.id) && seen.add(i.id)).map((i) => ({
      id: Number(i.id), t: txt(i.name, 120), pct: Number(i.discount_percent) || 0,
      was: Number(i.original_price) || 0, now: Number(i.final_price) || 0, cur: txt(i.currency, 5), end: Number(i.discount_expiration) || 0,
      u: `https://store.steampowered.com/app/${Number(i.id)}/`
    })).sort((a, b) => b.pct - a.pct).slice(0, 20);
  }
} catch (e) { out.src.steam = String(e?.name || e); }

writeFileSync('src/data/freebies.json', JSON.stringify(out));
console.log('freebies:', JSON.stringify({ games: out.games.length, loot: out.loot.length, epicNow: out.epic.now.length, epicNext: out.epic.next.length, steam: out.steam.length, src: out.src }));
