import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { FavoriteWord, FavoriteFolder, AppSettings } from './models';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import * as storage from './db';
import { syncFromCloud } from './sync';

interface AppState {
  favorites: FavoriteWord[];
  folders: FavoriteFolder[];
  settings: AppSettings;
  refresh: () => void;
  loading: boolean;
  session: Session | null;
  user: User | null;
}

const AppContext = createContext<AppState>({
  favorites: [],
  folders: [],
  settings: { repeatCount: 1, password: null },
  refresh: () => {},
  loading: true,
  session: null,
  user: null,
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<FavoriteWord[]>([]);
  const [folders, setFolders] = useState<FavoriteFolder[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ repeatCount: 1, password: null });
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const refresh = useCallback(async () => {
    const [f, fd, s] = await Promise.all([
      storage.getFavorites(),
      storage.getFolders(),
      storage.getSettings(),
    ]);
    setFavorites(f);
    setFolders(fd);
    setSettings(s);
  }, []);

  // 监听 Supabase auth 状态
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 用户登录后：从 Supabase 拉取云端数据覆盖本地，再刷新 UI
  useEffect(() => {
    if (user) {
      syncFromCloud()
        .then(() => refresh())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user, refresh]);

  const value: AppState = { favorites, folders, settings, refresh, loading, session, user };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppState() {
  return useContext(AppContext);
}
