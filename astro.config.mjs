// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import preact from '@astrojs/preact';

// На Vercel збираємо з адаптером (працюють /api/chat і /api/whoami).
// На GitHub Pages збірка чисто статична: API-маршрути прибирає workflow, сайт сам переходить на запасні джерела.
const onVercel = !!process.env.VERCEL;

export default defineConfig({
  site: 'https://ukrgeek-life.pp.ua',
  output: 'static',
  adapter: onVercel ? vercel() : undefined,
  integrations: [preact(), sitemap({ filter: (page) => !page.includes('/admin') })],
  build: { inlineStylesheets: 'auto' },
  // PUBLIC_API_BASE: куди стукати по /api/chat зі статичного сайту на GitHub Pages (Vercel відповідає з CORS лише цьому домену).
  // Чи є серверні маршрути: клієнт не стукає в /api/whoami на GitHub Pages, де його немає. Карти коду в продакшн не потрапляють.
  vite: { define: { 'import.meta.env.PUBLIC_HAS_API': JSON.stringify(onVercel ? '1' : ''), 'import.meta.env.PUBLIC_API_BASE': JSON.stringify(onVercel ? '' : 'https://ukr-geek-life.vercel.app') }, build: { sourcemap: false } }
});
