// Назва браузера і системи для журналу входів і списку пристроїв (без версій і відбитків)
export const uaName = () => {
  const u = navigator.userAgent;
  const br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Браузер';
  const os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac OS X/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'інша система';
  return `${br} · ${os}`;
};
export async function sha(s: string) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); return [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
