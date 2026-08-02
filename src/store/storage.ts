import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { FavoriteWord, FavoriteFolder, AppSettings, Book, WordListEntry } from './models';

// ============ 收藏相关 ============

const FAVORITES_KEY = '@jp_walkman_favorites';
const FOLDERS_KEY = '@jp_walkman_folders';
const SETTINGS_KEY = '@jp_walkman_settings';
const WORDLISTS_KEY = '@jp_walkman_wordlists';

// --- 收藏单词 ---
export async function getFavorites(): Promise<FavoriteWord[]> {
  const raw = await AsyncStorage.getItem(FAVORITES_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function addFavorite(
  word: FavoriteWord['word'],
  kana: FavoriteWord['kana'],
  meaning: FavoriteWord['meaning'],
  pos: FavoriteWord['pos'],
  bookId: string,
  bookName: string,
  unitId: string,
  unitName: string
): Promise<FavoriteWord> {
  const favs = await getFavorites();
  const existing = favs.find(f => f.word === word && f.bookId === bookId && f.unitId === unitId);
  if (existing) return existing;
  const newFav: FavoriteWord = {
    id: uuidv4(),
    word, kana, meaning, pos,
    bookId, bookName, unitId, unitName,
    folderId: null,
    favoritedAt: Date.now(),
  };
  favs.unshift(newFav);
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
  return newFav;
}

export async function removeFavorite(wordId: string): Promise<void> {
  let favs = await getFavorites();
  favs = favs.filter(f => f.id !== wordId);
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

export async function isFavorited(word: string, bookId: string, unitId: string): Promise<boolean> {
  const favs = await getFavorites();
  return favs.some(f => f.word === word && f.bookId === bookId && f.unitId === unitId);
}

export async function moveFavoriteToFolder(wordId: string, folderId: string | null): Promise<void> {
  let favs = await getFavorites();
  const idx = favs.findIndex(f => f.id === wordId);
  if (idx !== -1) {
    favs[idx].folderId = folderId;
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
  }
}

// --- 收藏文件夹 ---
export async function getFolders(): Promise<FavoriteFolder[]> {
  const raw = await AsyncStorage.getItem(FOLDERS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function createFolder(name: string, color: string = '#4A90D9'): Promise<FavoriteFolder> {
  const folders = await getFolders();
  const folder: FavoriteFolder = {
    id: uuidv4(),
    name,
    color,
    createdAt: Date.now(),
  };
  folders.push(folder);
  await AsyncStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
  return folder;
}

export async function deleteFolder(folderId: string): Promise<void> {
  let folders = await getFolders();
  folders = folders.filter(f => f.id !== folderId);
  await AsyncStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));

  let favs = await getFavorites();
  for (const f of favs) {
    if (f.folderId === folderId) f.folderId = null;
  }
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

// --- 设置 ---
const DEFAULT_SETTINGS: AppSettings = { repeatCount: 1 };

export async function getSettings(): Promise<AppSettings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// --- 词单注册表（内置 + 导入） ---
export async function getWordListEntries(): Promise<WordListEntry[]> {
  const raw = await AsyncStorage.getItem(WORDLISTS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function addWordListEntry(entry: WordListEntry): Promise<void> {
  let entries = await getWordListEntries();
  const idx = entries.findIndex(e => e.fileName === entry.fileName);
  if (idx === -1) {
    entries.push(entry);
  } else {
    entries[idx] = entry;
  }
  await AsyncStorage.setItem(WORDLISTS_KEY, JSON.stringify(entries));
}
