// Особистий кабінет UkrGeekLife (Preact-острів): вкладки, синхронізація і журнал входу
import { useEffect, useState } from 'preact/hooks';
import type { User } from 'firebase/auth';
import { fb } from '../../scripts/fb';
import { state } from '../../scripts/sync';
import { unlock } from '../../scripts/ach';
import { uaName } from '../../scripts/ua';
import Dashboard from './Dashboard';
import Profile from './Profile';
import Security from './Security';
import Mine from './Mine';
import Household from './Household';
import Community from './Community';

const TABS = [['today', 'Сьогодні', 'fa-gauge-high'], ['profile', 'Профіль', 'fa-user-astronaut'], ['mine', 'Моє', 'fa-bookmark'], ['home', 'Побут', 'fa-house-chimney'], ['community', 'Спільнота', 'fa-users'], ['security', 'Безпека', 'fa-shield-halved']] as const;
type Tab = typeof TABS[number][0];
const fromHash = (): Tab => { const h = location.hash.replace('#t-', ''); return (TABS.find((t) => t[0] === h)?.[0]) || 'today'; };

const nickOf = (dn: string | null) => { let n = ''; try { n = JSON.parse(localStorage.getItem('ug-nick') || '""'); } catch { n = localStorage.getItem('ug-nick') || ''; } return (n || dn || '').trim().split(/\s+/)[0] || 'друже'; };

export default function CabinetApp() {
  const [user, setUser] = useState<User | null>(null), [tab, setTab] = useState<Tab>(fromHash()), [cloud, setCloud] = useState(state.cloud);
  useEffect(() => {
    let un = () => {};
    fb().then((f) => { un = f.A.onAuthStateChanged(f.auth, async (u) => {
      setUser(u);
      if (!u) return;
      unlock('first');
      import('../../scripts/sync').then((m) => m.start());
      // Журнал входів: один запис на сесію браузера
      const k = 'ug-login-' + u.uid;
      if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); try { await f.F.addDoc(f.F.collection(f.db, 'users', u.uid, 'logins'), { at: Date.now(), ua: uaName() }); } catch { /* хмара вимкнена */ } }
    }); });
    const h = () => setTab(fromHash()); addEventListener('hashchange', h);
    const t = setInterval(() => setCloud(state.cloud), 3000);
    return () => { un(); removeEventListener('hashchange', h); clearInterval(t); };
  }, []);
  if (!user) return null;
  const go = (t: Tab) => { history.replaceState(null, '', '#t-' + t); setTab(t); };
  return <div class="cabapp">
    <div class="cab-top">
      <nav class="cab-tabs" role="tablist" aria-label="Розділи кабінету">
        {TABS.map(([k, l, i]) => <button type="button" role="tab" id={'tab-' + k} aria-selected={tab === k} aria-controls="cab-panel" onClick={() => go(k)}><i class={`fa-solid ${i}`} aria-hidden="true" /> {l}</button>)}
      </nav>
      <span class={`cab-cloud ${cloud}`} title="Стан хмари кабінету">{cloud === 'on' ? '☁ синхронізовано' : cloud === 'down' ? '☁ хмара вимкнена, дані лише тут' : '☁ …'}</span>
    </div>
    <div id="cab-panel" role="tabpanel" aria-labelledby={'tab-' + tab}>
      {tab === 'today' && <Dashboard name={nickOf(user.displayName)} />}
      {tab === 'profile' && <Profile user={user} />}
      {tab === 'mine' && <Mine />}
      {tab === 'home' && <Household user={user} />}
      {tab === 'community' && <Community user={user} />}
      {tab === 'security' && <Security user={user} />}
    </div>
    <div class="cab-bar"><button type="button" class="tg" data-prefs><i class="fa-solid fa-gear" /> НАЛАШТУВАННЯ САЙТУ</button><button type="button" class="tg" onClick={async () => { const f = await fb(); await f.A.signOut(f.auth); localStorage.removeItem('ug-user'); location.reload(); }}>ВИЙТИ</button></div>
  </div>;
}
