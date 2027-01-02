// Способи входу в кабінет через Firebase Authentication.
// on: true означає, що провайдер увімкнено у Firebase Console → Authentication → Sign-in method.
// Кнопки вимкнених провайдерів не показуються, щоб людина не натискала те, що не працює.
import type { AuthProvider } from 'firebase/auth';

export type Prov = { id: string; fid: string; label: string; icon: string; on: boolean };

export const PROVIDERS: Prov[] = [
  { id: 'google', fid: 'google.com', label: 'Google', icon: 'fa-google', on: true },
  { id: 'apple', fid: 'apple.com', label: 'Apple', icon: 'fa-apple', on: false },
  { id: 'microsoft', fid: 'microsoft.com', label: 'Microsoft', icon: 'fa-microsoft', on: false },
  { id: 'github', fid: 'github.com', label: 'GitHub', icon: 'fa-github', on: false },
  { id: 'facebook', fid: 'facebook.com', label: 'Facebook', icon: 'fa-facebook', on: false },
  { id: 'x', fid: 'twitter.com', label: 'X', icon: 'fa-x-twitter', on: false },
];
// Вхід без пароля: лист із посиланням (Email/Password → Email link у Firebase Console).
export const EMAIL_LINK_ON = false;

export const enabled = () => PROVIDERS.filter((p) => p.on);
export const byFid = (fid: string) => PROVIDERS.find((p) => p.fid === fid);

export function makeProvider(A: typeof import('firebase/auth'), id: string): AuthProvider {
  switch (id) {
    case 'apple': { const p = new A.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: 'uk_UA' }); return p; }
    case 'microsoft': { const p = new A.OAuthProvider('microsoft.com'); p.setCustomParameters({ prompt: 'select_account' }); return p; }
    case 'github': { const p = new A.GithubAuthProvider(); p.addScope('read:user'); p.addScope('user:email'); return p; }
    case 'facebook': { const p = new A.FacebookAuthProvider(); p.addScope('email'); return p; }
    case 'x': return new A.TwitterAuthProvider();
    default: { const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; }
  }
}
