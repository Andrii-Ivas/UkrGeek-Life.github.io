// Firebase в браузері: вхід (Auth) і хмара кабінету (Firestore з офлайн-кешем). Вантажиться тільки коли потрібно.
import { FIREBASE } from '../data/firebase';
import type { Auth, User } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

export type Fb = { auth: Auth; db: Firestore; A: typeof import('firebase/auth'); F: typeof import('firebase/firestore') };
let p: Promise<Fb> | null = null;
export function fb(): Promise<Fb> {
  return p ??= (async () => {
    const { initializeApp, getApps } = await import('firebase/app');
    const [A, F] = await Promise.all([import('firebase/auth'), import('firebase/firestore')]);
    const app = getApps()[0] || initializeApp(FIREBASE);
    const auth = A.getAuth(app); auth.languageCode = 'uk';
    let db: Firestore;
    try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
    catch { db = F.getFirestore(app); }
    return { auth, db, A, F };
  })();
}
// Перший стан входу (Firebase відновлює сесію асинхронно)
export const firstUser = (f: Fb) => new Promise<User | null>((res) => { const un = f.A.onAuthStateChanged(f.auth, (u) => { un(); res(u); }); });

// Хмара ще не ввімкнена або правила не пускають: кабінет працює локально
export const cloudErr = (e: unknown) => {
  const c = String((e as { code?: string }).code || (e as Error).message || '');
  return /permission-denied|failed-precondition|not-found|does not exist|unavailable|PERMISSION_DENIED/.test(c);
};
export const ADMIN_UID = ''; // uid Андрія для відповідей на звернення: вписати після першого входу
