// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://ukrgeek-life.pp.ua',
  output: 'static',
  adapter: vercel(),
  integrations: [sitemap()],
  build: { inlineStylesheets: 'auto' }
});
