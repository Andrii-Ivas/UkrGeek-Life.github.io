// Справжня IP-адреса і геодані відвідувача з заголовків Vercel. Нічого не зберігається.
export default function handler(req, res) {
  const h = req.headers;
  const dec = (v) => { try { return v ? decodeURIComponent(String(v)) : ""; } catch { return String(v || ""); } };
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ip: String(h["x-real-ip"] || String(h["x-forwarded-for"] || "").split(",")[0]).trim(),
    city: dec(h["x-vercel-ip-city"]),
    region: dec(h["x-vercel-ip-country-region"]),
    country: dec(h["x-vercel-ip-country"]),
    lat: h["x-vercel-ip-latitude"] || null,
    lon: h["x-vercel-ip-longitude"] || null,
    tz: dec(h["x-vercel-ip-timezone"]),
  });
}
