import Dexie, { type Table } from 'dexie';
import type { FavoriteWord, FavoriteFolder, AppSettings } from './models';
import { supabase } from './supabase';

class AppDB extends Dexie {
  favorites!: Table<FavoriteWord, string>;
  folders!: Table<FavoriteFolder, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('jpWalkmanDB');
    this.version(1).stores({
      favorites: 'id, word, bookId, unitId, folderId, favoritedAt',
      folders: 'id, name, createdAt',
      settings: 'key',
    });
    this.version(2).stores({
      favorites: 'id, [word+bookId+unitId], folderId, favoritedAt',
      folders: 'id, name, createdAt',
      settings: 'key',
    });
  }
}

export const db = new AppDB();

// ═══ 辅助 ═══
async function getUserId(): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}

function logOp(action: string, detail: string, error?: string) {
  if (error) {
    console.error(`[DB→Supabase] ${action} 失败: ${detail} — ${error}`);
  } else {
    console.log(`[DB→Supabase] ${action} 成功: ${detail}`);
  }
}

// ═══ 收藏操作 ═══

export async function getFavorites(): Promise<FavoriteWord[]> {
  return db.favorites.orderBy('favoritedAt').reverse().toArray();
}

export async function addFavorite(
  word: string, kana: string, meaning: string, pos: string,
  bookId: string, bookName: string, unitId: string, unitName: string
): Promise<FavoriteWord> {
  const existing = await db.favorites
    .where({ word, bookId, unitId })
    .first();
  if (existing) return existing;

  const fav: FavoriteWord = {
    id: crypto.randomUUID(),
    word, kana, meaning, pos,
    bookId, bookName, unitId, unitName,
    folderId: null,
    favoritedAt: Date.now(),
  };
  await db.favorites.put(fav);

  // 异步同步到 Supabase（不阻塞 UI）
  getUserId().then(uid => {
    if (!uid) return;
    supabase.from('favorites').upsert({
      id: fav.id,
      user_id: uid,
      word: fav.word,
      kana: fav.kana,
      meaning: fav.meaning,
      pos: fav.pos,
      book_id: fav.bookId,
      book_name: fav.bookName,
      unit_id: fav.unitId,
      unit_name: fav.unitName,
      folder_id: fav.folderId,
      favorited_at: new Date(fav.favoritedAt).toISOString(),
    }, { onConflict: 'user_id,word,book_id,unit_id' }).then(({ error }) => {
      logOp('收藏添加', fav.word, error?.message);
    });
  });

  return fav;
}

export async function removeFavorite(wordId: string): Promise<void> {
  await db.favorites.delete(wordId);

  // 异步同步到 Supabase（不阻塞 UI）
  supabase.from('favorites').delete().eq('id', wordId)
    .then(({ error }) => logOp('收藏删除', wordId, error?.message));
}

export async function isFavorited(word: string, bookId: string, unitId: string): Promise<boolean> {
  const f = await db.favorites.where({ word, bookId, unitId }).first();
  return !!f;
}

export async function moveFavoriteToFolder(wordId: string, folderId: string | null): Promise<void> {
  await db.favorites.update(wordId, { folderId });

  // 异步同步到 Supabase（不阻塞 UI）
  supabase.from('favorites').update({ folder_id: folderId }).eq('id', wordId)
    .then(({ error }) => logOp('收藏移动', `${wordId} → ${folderId}`, error?.message));
}

// ═══ 文件夹操作 ═══

export async function getFolders(): Promise<FavoriteFolder[]> {
  return db.folders.orderBy('createdAt').toArray();
}

export async function createFolder(name: string, color: string): Promise<FavoriteFolder> {
  const folder: FavoriteFolder = {
    id: crypto.randomUUID(),
    name, color,
    createdAt: Date.now(),
  };
  await db.folders.put(folder);

  // 异步同步到 Supabase
  getUserId().then(uid => {
    if (!uid) return;
    supabase.from('folders').upsert({
      id: folder.id,
      user_id: uid,
      name: folder.name,
      color: folder.color,
      created_at: new Date(folder.createdAt).toISOString(),
    }).then(({ error }) => logOp('文件夹创建', name, error?.message));
  });

  return folder;
}

export async function deleteFolder(folderId: string): Promise<void> {
  await db.folders.delete(folderId);

  // 文件夹内的单词移回未分类
  const words = await db.favorites.where('folderId').equals(folderId).toArray();
  for (const w of words) {
    await db.favorites.update(w.id, { folderId: null });
    supabase.from('favorites').update({ folder_id: null }).eq('id', w.id)
      .then(({ error: uErr }) => { if (uErr) console.error('[DB→Supabase] 单词归位失败:', w.word, uErr.message); });
  }

  // 异步删除云端文件夹
  supabase.from('folders').delete().eq('id', folderId)
    .then(({ error }) => logOp('文件夹删除', folderId, error?.message));
}

// ═══ 设置操作 ═══
const DEFAULT_SETTINGS: AppSettings = {
  repeatCount: 1,
  password: null,
};

export async function getSettings(): Promise<AppSettings> {
  const s = await db.settings.get('app');
  return s || { ...DEFAULT_SETTINGS };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await db.settings.put({ ...settings, key: 'app' });

  // 异步同步到 Supabase
  getUserId().then(uid => {
    if (!uid) return;
    supabase.from('user_settings').upsert({
      user_id: uid,
      repeat_count: settings.repeatCount,
    }).then(({ error }) => logOp('设置保存', `repeatCount=${settings.repeatCount}`, error?.message));
  });
}
