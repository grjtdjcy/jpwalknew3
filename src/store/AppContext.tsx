import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { FavoriteWord, FavoriteFolder, AppSettings } from '../data/models';
import * as storage from '../store/storage';

interface AppState {
  favorites: FavoriteWord[];
  folders: FavoriteFolder[];
  settings: AppSettings;
  refresh: () => void;
  loading: boolean;
}

const AppContext = createContext<AppState>({
  favorites: [],
  folders: [],
  settings: { repeatCount: 1 },
  refresh: () => {},
  loading: true,
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<FavoriteWord[]>([]);
  const [folders, setFolders] = useState<FavoriteFolder[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ repeatCount: 1 });
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    refresh().then(() => setLoading(false));
  }, [refresh]);

  return (
    <AppContext.Provider value={{ favorites, folders, settings, refresh, loading }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppState() {
  return useContext(AppContext);
}
