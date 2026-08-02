import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import type { Word } from './models';

interface PbState {
  currentWord: Word | null;
  currentIndex: number;
  totalWords: number;
  unitName: string;
  bookId: string;
  unitId: string;
  isPlaying: boolean;
  hasSession: boolean;
  speakingType: 'jp' | 'cn' | 'idle';
  repeatCount: number;
  startPlayback: (words: Word[], unitName: string, startIndex?: number, bookId?: string, unitId?: string) => void;
  togglePlayPause: () => void;
  stopPlayback: () => void;
  setRepeatCount: (n: number) => void;
}

const Ctx = createContext<PbState>({} as PbState);

function speechTimeout(text: string, lang: string): number {
  const perChar = lang.startsWith('ja') ? 200 : 300;
  return Math.max(3000, text.length * perChar);
}

export function PlaybackProvider({ children }: { children: React.ReactNode }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalWords, setTotalWords] = useState(0);
  const [unitName, setUnitName] = useState('');
  const [bookId, setBookId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [speakingType, setSpeakingType] = useState<'jp' | 'cn' | 'idle'>('idle');
  const [repeatCount, setRepeatCount] = useState(1);

  const wordsRef = useRef<Word[]>([]);
  const idxRef = useRef(0);
  const repeatRef = useRef(1);
  const genRef = useRef(0);
  const playingRef = useRef(false);
  const cancelRef = useRef(false);

  useEffect(() => { repeatRef.current = repeatCount; }, [repeatCount]);

  const speakWord = useCallback((word: Word, repeat: number, gen: number): Promise<void> => {
    return new Promise(resolve => {
      let cr = 0;
      let step = 0; // 0=jp, 1=pause1, 2=cn, 3=pause2

      const next = () => {
        if (cancelRef.current) { console.log('[TTS] SKIP: user stopped'); resolve(); return; }
        if (genRef.current !== gen) { console.log('[TTS] SKIP: gen changed', gen, '→', genRef.current); resolve(); return; }
        if (step === 0) {
          setSpeakingType('jp');
          const u = new SpeechSynthesisUtterance(word.word);
          u.lang = 'ja-JP'; u.rate = 0.85;
          let fired = false;
          const done = () => { if (fired) return; fired = true; console.log('[TTS] JP done:', word.word); step = 1; setTimeout(next, 350); };
          u.onend = done; u.onerror = done;
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(u);
          setTimeout(() => { if (!fired) done(); }, speechTimeout(word.word, 'ja-JP'));
        } else if (step === 1) {
          step = 2; setTimeout(next, 50);
        } else if (step === 2) {
          setSpeakingType('cn');
          const u = new SpeechSynthesisUtterance(word.meaning);
          u.lang = 'zh-CN'; u.rate = 0.85;
          let fired = false;
          const done = () => {
            if (fired) return; fired = true;
            console.log('[TTS] CN done:', word.meaning);
            cr++; if (cr < repeat) { step = 3; setTimeout(next, 400); } else resolve();
          };
          u.onend = done; u.onerror = done;
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(u);
          setTimeout(() => { if (!fired) done(); }, speechTimeout(word.meaning, 'zh-CN'));
        } else {
          step = 0; setTimeout(next, 50);
        }
      };
      next();
    });
  }, []);

  const run = useCallback(async (gen: number) => {
    const w = wordsRef.current;
    if (w.length === 0) return;
    if (genRef.current === gen) playingRef.current = true;
    while (playingRef.current && genRef.current === gen) {
      const idx = idxRef.current;
      const word = w[idx];
      if (!word) break;
      setCurrentIndex(idx);
      await speakWord(word, repeatRef.current, gen);
      if (!playingRef.current || genRef.current !== gen) break;
      // 每个单词结束后重置 Chrome TTS 引擎
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      await new Promise(r => setTimeout(r, 800));
      if (!playingRef.current || genRef.current !== gen) break;
      idxRef.current = (idx + 1) % w.length;
    }
    // 只有当前代才更新状态，旧循环静默退出
    if (genRef.current === gen) {
      if (playingRef.current) {
        setIsPlaying(false); setSpeakingType('idle');
      }
      playingRef.current = false;
    }
  }, [speakWord]);

  const startPlayback = useCallback((words: Word[], name: string, startIndex = 0, bid = '', uid = '') => {
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();
    cancelRef.current = false;
    genRef.current++;
    wordsRef.current = words;
    idxRef.current = startIndex;
    setTotalWords(words.length);
    setUnitName(name);
    setBookId(bid);
    setUnitId(uid);
    setCurrentIndex(startIndex);
    setHasSession(true);
    setIsPlaying(true);
    run(genRef.current);
  }, [run]);

  const togglePlayPause = useCallback(() => {
    if (playingRef.current) {
      cancelRef.current = true;
      window.speechSynthesis.cancel();
      playingRef.current = false;
      setIsPlaying(false);
      setSpeakingType('idle');
    } else {
      cancelRef.current = false;
      setIsPlaying(true);
      run(genRef.current);
    }
  }, [run]);

  const stopPlayback = useCallback(() => {
    cancelRef.current = true;
    window.speechSynthesis.cancel();
    playingRef.current = false;
    setIsPlaying(false);
    setSpeakingType('idle');
    setHasSession(false);
  }, []);

  useEffect(() => () => { cancelRef.current = true; window.speechSynthesis.cancel(); }, []);

  const currentWord = wordsRef.current[idxRef.current] || null;

  return (
    <Ctx.Provider value={{ currentWord, currentIndex, totalWords, unitName, bookId, unitId, isPlaying, hasSession, speakingType, repeatCount, startPlayback, togglePlayPause, stopPlayback, setRepeatCount }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePlayback() { return useContext(Ctx); }
