// Згода відвідувача: що дозволено сайту. Зберігається тільки в цьому браузері.
// pers: персоналізація — 'off' вимкнено, 'local' профіль лише в цьому браузері, 'account' профіль в акаунті (синхронізується).
export type Pers = 'off' | 'local' | 'account';
export type Consent = { v: 1; mic: boolean; tts: boolean; llm: boolean; pers?: Pers; at: number };
const CK = 'ug-consent';
export function consent(): Consent | null {
  try { const c = JSON.parse(localStorage.getItem(CK) || 'null'); return c && c.v === 1 ? c : null; } catch { return null; }
}
export function saveConsent(patch: Partial<Omit<Consent, 'v' | 'at'>>): Consent {
  const cur = consent();
  const full: Consent = { v: 1, mic: false, tts: true, llm: false, pers: 'off', ...(cur || {}), ...patch, at: Date.now() } as Consent;
  localStorage.setItem(CK, JSON.stringify(full));
  dispatchEvent(new CustomEvent('ug-consent', { detail: full }));
  return full;
}
export const pers = (): Pers => consent()?.pers || 'off';
