import React, { useCallback, useEffect, useRef } from 'react';
import type { Word, Book, Unit } from '../models';
import { useAppState } from '../AppContext';
import { usePlayback } from '../PlaybackContext';
import * as storage from '../db';

interface Props {
  book: Book;
  unit: Unit;
  wordList?: Word[];
  isFavoriteMode?: boolean;
  onBack: () => void;
}

export default function ListeningScreen({ book, unit, wordList, isFavoriteMode, onBack }: Props) {
  const words = wordList || unit.words;
  const { settings, refresh, favorites } = useAppState();
  const pb = usePlayback();

  const currentName = isFavoriteMode ? '收藏列表' : unit.name;
  const isResuming = pb.hasSession && pb.unitName === currentName;
  const hasStarted = useRef(false);

  useEffect(() => {
    pb.setRepeatCount(settings.repeatCount);
  }, [settings.repeatCount, pb]);

  useEffect(() => {
    if (!isResuming && !hasStarted.current) {
      hasStarted.current = true;
      pb.startPlayback(words, currentName, 0, book.id, unit.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleWordPress = useCallback((idx: number) => {
    pb.startPlayback(words, currentName, idx, book.id, unit.id);
  }, [words, pb, currentName, book.id, unit.id]);

  const handleToggleFavorite = useCallback(async (word: any) => {
    if (isFavoriteMode) {
      const f = favorites.find(fv => fv.word === word.word);
      if (f) {
        await storage.removeFavorite(f.id);
        try { navigator.vibrate([30, 50, 30]); } catch {}
      } else {
        await storage.addFavorite(word.word, word.kana, word.meaning, word.pos, word.bookId, word.bookName, word.unitId, word.unitName);
        try { navigator.vibrate(100); } catch {}
      }
      refresh();
      return;
    }
    const already = favorites.some(f => f.word === word.word && f.bookId === book.id && f.unitId === unit.id);
    if (already) {
      const f = favorites.find(fv => fv.word === word.word && fv.bookId === book.id && fv.unitId === unit.id);
      if (f) { await storage.removeFavorite(f.id); try { navigator.vibrate([30, 50, 30]); } catch {} }
    } else {
      await storage.addFavorite(word.word, word.kana, word.meaning, word.pos, book.id, book.name, unit.id, unit.name);
      try { navigator.vibrate(100); } catch {}
    }
    refresh();
  }, [favorites, book, unit, refresh, isFavoriteMode]);

  const isWordFavorited = useCallback((word: Word): boolean => {
    if (isFavoriteMode) {
      return favorites.some(f => f.word === word.word);
    }
    return favorites.some(f => f.word === word.word && f.bookId === book.id && f.unitId === unit.id);
  }, [favorites, book.id, unit.id, isFavoriteMode]);

  const REPEAT_CYCLE = [1, 2, 3, 5];
  const cycleRepeat = useCallback(async () => {
    const cur = settings.repeatCount;
    const idx = REPEAT_CYCLE.indexOf(cur);
    const next = REPEAT_CYCLE[(idx + 1) % REPEAT_CYCLE.length];
    await storage.saveSettings({ ...settings, repeatCount: next });
    refresh();
    try { navigator.vibrate(15); } catch {}
  }, [settings, refresh]);

  if (words.length === 0) {
    return (
      <div className="screen" style={{ background: '#1A1A2E', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', color: '#888' }}>
          <p style={{ fontSize: 18, marginBottom: 16 }}>暂无单词</p>
          <button className="btn" onClick={onBack}>返回</button>
        </div>
      </div>
    );
  }

  const cur = pb.currentWord || words[0];
  const ci = pb.currentIndex;

  return (
    <div className="screen listening-screen">
      <div className="topbar-dark">
        <button className="back-btn-light" onClick={onBack}>←</button>
        <div className="topbar-title" style={{ flex: 1, marginLeft: 10 }}>
          <div className="topbar-name-light" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {currentName}
          </div>
          <div className="topbar-sub-dark">{words.length} 个单词 · 循环播放</div>
        </div>
      </div>

      <div className="now-section">
        <button className="repeat-badge" onClick={cycleRepeat} title="点击切换朗读次数">×{settings.repeatCount}</button>
        <div className="now-card">
          <div className="now-word">{cur.kana}</div>
          <div className="now-kana">{cur.word}</div>
          <div className="now-meaning-row">
            <span className="now-meaning">{cur.meaning}</span>
            <span className="now-pos">【{cur.pos}】</span>
          </div>
          <button
            className={`fav-toggle-btn player-fav ${isWordFavorited(cur) ? 'favd' : ''}`}
            onClick={(e) => { e.stopPropagation(); handleToggleFavorite(cur); }}
          >
            {isWordFavorited(cur) ? '♥ 已收藏' : '♡ 收藏'}
          </button>
        </div>
        <div className="controls">
          <button className="ctrl-btn" onClick={() => handleWordPress((ci - 1 + words.length) % words.length)}>⏮</button>
          <button className={`play-btn ${pb.isPlaying ? 'playing' : ''}`} onClick={pb.togglePlayPause}>
            {pb.isPlaying ? '⏸' : '▶'}
          </button>
          <button className="ctrl-btn" onClick={() => handleWordPress((ci + 1) % words.length)}>⏭</button>
        </div>
      </div>

      <div className="word-list-scroll">
        {words.map((word, i) => {
          const isCurrent = i === ci;
          const fav = isWordFavorited(word);
          return (
            <div key={i} className={`word-row ${isCurrent ? 'word-row-current' : ''}`} onClick={() => handleWordPress(i)}>
              <span className={`word-idx ${isCurrent ? 'text-hl' : ''}`}>{i + 1}</span>
              <div className="word-body">
                <div className="word-row-inner">
                  <span className={`word-text ${isCurrent ? 'text-hl' : ''}`}>{word.word}</span>
                  {isCurrent && <span className="now-tag">当前</span>}
                  {fav && <span className="fav-star">★</span>}
                </div>
                <span className={`word-mean ${isCurrent ? 'text-hl-sub' : ''}`}>{word.meaning}</span>
              </div>
              <button
                className={`fav-toggle-btn inline-fav ${fav ? 'favd' : ''}`}
                onClick={(e) => { e.stopPropagation(); handleToggleFavorite(word); }}
              >
                {fav ? '♥' : '♡'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
