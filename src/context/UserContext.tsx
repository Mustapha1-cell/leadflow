import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Agent } from '../types';
import { agents } from '../data/seed';
import { storage } from '../services/storage';
type UserContextValue = { user: Agent; agents: Agent[]; switchUser: (id: string) => void };
const Context = createContext<UserContextValue | null>(null);
export function UserProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(() => storage.user());
  const [people] = useState(agents);
  useEffect(() => {
    storage.saveUser(active);
  }, [active]);
  const user = people.find((a) => a.id === active) ?? people[0];
  const value = useMemo(() => ({ user, agents: people, switchUser: setActive }), [user, people]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
// Context providers and hooks belong together; both exports are intentionally from this module.
// eslint-disable-next-line react-refresh/only-export-components
export function useCurrentUser() {
  const value = useContext(Context);
  if (!value) throw new Error('useCurrentUser must be used inside UserProvider');
  return value;
}
