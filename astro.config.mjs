// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// На Vercel збираємо з адаптером (працюють /api/chat і /api/whoami).
// На GitHub Pages збірка чисто статична: API-маршрути прибирає workflow, сайт сам переходить на запасні джерела.
const onVercel = !!process.env.VERCEL;

export default defineConfig({
  site: 'https://ukrgeek-life.pp.ua',
  output: 'static',
  adapter: onVercel ? vercel() : undefined,
  integrations: [sitemap({ filter: (page) => !page.includes('/admin') })],
  build: { inlineStylesheets: 'auto' }
});
