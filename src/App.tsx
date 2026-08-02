import React, { useState, useRef, useEffect } from 'react';
import { AppProvider, useAppState } from './AppContext';
import { PlaybackProvider, usePlayback } from './PlaybackContext';
import * as storage from './db';
import AuthScreen from './screens/AuthScreen';
import BookListScreen from './screens/BookListScreen';
import UnitListScreen from './screens/UnitListScreen';
import ListeningScreen from './screens/ListeningScreen';
import FavoritesScreen from './screens/FavoritesScreen';
import SettingsScreen from './screens/SettingsScreen';
import type { Book, Unit, Word, FavoriteWord } from './models';

type Page =
  | { id: 'books' }
  | { id: 'favorites' }
  | { id: 'settings' }
  | { id: 'unitList'; book: Book }
  | { id: 'listening'; book: Book; unit: Unit; isFavMode?: boolean; favWords?: Word[] };

function AppInner() {
  const { loading, settings, favorites, refresh, user } = useAppState();
  const [page, setPage] = useState<Page>({ id: 'books' });
  const pb = usePlayback();
  const showMini = pb.hasSession && pb.currentWord !== null && page.id !== 'listening';

  const listeningPageRef = useRef<Page | null>(null);
  useEffect(() => { if (page.id === 'listening') listeningPageRef.current = page; }, [page]);
  useEffect(() => { pb.setRepeatCount(settings.repeatCount); }, [settings.repeatCount, pb]);
  // 退出登录时停止播放
  useEffect(() => { if (!user) pb.stopPlayback(); }, [user, pb]);

  if (loading) {
    return <div className="screen lock-screen"><div className="lock-card"><div className="speak-label">加载中...</div></div></div>;
  }

  if (!user) {
    return <AuthScreen />;
  }

  const renderScreen = () => {
    switch (page.id) {
      case 'books':
        return <BookListScreen onSelectBook={(book) => setPage({ id: 'unitList', book })} />;
      case 'favorites':
        return (
          <FavoritesScreen
            onPlayFavorites={(words: FavoriteWord[]) => {
              setPage({
                id: 'listening',
                book: { id: 'favorites', name: '我的收藏', level: '', levelName: '', description: '', units: [] },
                unit: { id: 'favorites', name: '收藏列表', words },
                isFavMode: true,
                favWords: words,
              });
            }}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            onBooksClick={() => setPage({ id: 'books' })}
            onFavoritesClick={() => setPage({ id: 'favorites' })}
          />
        );
      case 'unitList':
        return (
          <UnitListScreen
            book={page.book}
            onSelectUnit={(unit: Unit) => setPage({ id: 'listening', book: page.book, unit })}
            onBack={() => setPage({ id: 'books' })}
          />
        );
      case 'listening':
        return (
          <ListeningScreen
            book={page.book}
            unit={page.unit}
            wordList={page.favWords}
            isFavoriteMode={page.isFavMode}
            onBack={() => {
              if (page.isFavMode) setPage({ id: 'favorites' });
              else setPage({ id: 'unitList', book: page.book });
            }}
          />
        );
    }
  };

  const activeTab = page.id === 'settings' ? 'settings'
    : page.id === 'favorites' || (page.id === 'listening' && page.isFavMode) ? 'favorites'
    : 'books';

  const showTabBar = page.id !== 'listening';

  const rootClass = [
    showMini ? 'app-has-mini' : '',
    !showTabBar ? 'no-tab' : '',
  ].filter(Boolean).join(' ');

  const isMiniFav = favorites.some(f =>
    f.word === pb.currentWord?.word &&
    f.bookId === pb.bookId &&
    f.unitId === pb.unitId
  );

  const handleMiniFav = async () => {
    const w = pb.currentWord;
    if (!w) return;
    if (isMiniFav) {
      const f = favorites.find(fv =>
        fv.word === w.word && fv.bookId === pb.bookId && fv.unitId === pb.unitId
      );
      if (f) { await storage.removeFavorite(f.id); try { navigator.vibrate([30, 50, 30]); } catch {} }
    } else {
      await storage.addFavorite(w.word, w.kana, w.meaning, w.pos, pb.bookId, '', pb.unitId, pb.unitName);
      try { navigator.vibrate(100); } catch {}
    }
    refresh();
  };

  return (
    <div className={rootClass}>
      {renderScreen()}
      {showMini && (
        <div className="mini-player">
          <div className="mini-info" onClick={() => { if (listeningPageRef.current) setPage(listeningPageRef.current); }}>
            <div className="mini-word">{pb.currentWord!.word}</div>
            <div className="mini-unit">{pb.unitName} · {pb.currentIndex + 1}/{pb.totalWords}</div>
          </div>
          <button
            className={`mini-fav-btn ${isMiniFav ? 'mini-favd' : ''}`}
            onClick={handleMiniFav}
          >
            {isMiniFav ? '♥' : '♡'}
          </button>
          <button className="mini-play-btn" onClick={pb.togglePlayPause}>
            {pb.isPlaying ? '⏸' : '▶'}
          </button>
          <button className="mini-close-btn" onClick={pb.stopPlayback}>✕</button>
        </div>
      )}
      {showTabBar && <TabBar activeTab={activeTab} onTab={(id) => setPage({ id } as Page)} />}
    </div>
  );
}

function TabBar({ activeTab, onTab }: { activeTab: string; onTab: (id: string) => void }) {
  return (
    <div className="tab-bar">
      <button className={`tab ${activeTab === 'books' ? 'tab-active' : ''}`} onClick={() => onTab('books')}>
        <span className="tab-icon">📚</span><span className="tab-label">词单</span>
      </button>
      <button className={`tab ${activeTab === 'favorites' ? 'tab-active' : ''}`} onClick={() => onTab('favorites')}>
        <span className="tab-icon">★</span><span className="tab-label">收藏</span>
      </button>
      <button className={`tab ${activeTab === 'settings' ? 'tab-active' : ''}`} onClick={() => onTab('settings')}>
        <span className="tab-icon">⚙</span><span className="tab-label">设置</span>
      </button>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <PlaybackProvider>
        <AppInner />
      </PlaybackProvider>
    </AppProvider>
  );
}
