// Адреса серверної частини: на Vercel свій домен, на GitHub Pages — Vercel з CORS для ukrgeek-life.pp.ua
export const API = (import.meta.env.PUBLIC_API_BASE as string) || '';
