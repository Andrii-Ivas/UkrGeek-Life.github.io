// CORS лише для свого домену: статичний сайт на GitHub Pages ходить в API на Vercel
const ORIGINS = ['https://ukrgeek-life.pp.ua', 'https://www.ukrgeek-life.pp.ua'];
export const cors = (req: Request, methods = 'GET, POST, OPTIONS'): Record<string, string> => {
  const o = req.headers.get('origin') || '';
  return ORIGINS.includes(o) ? { 'access-control-allow-origin': o, vary: 'Origin', 'access-control-allow-methods': methods, 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } : {};
};
export const withCors = (req: Request, res: Response) => { for (const [k, v] of Object.entries(cors(req))) res.headers.set(k, v); return res; };
