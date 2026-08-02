// Supabase 数据同步：登录时从云端拉取，写操作时同步推送
import { supabase } from './supabase';
import { db } from './db';
import type { FavoriteWord, FavoriteFolder, AppSettings } from './models';

// ═══ 拉取：云端 → 本地 ═══

export async function syncFromCloud(): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    console.log('[Sync] 未登录，跳过云端同步');
    return;
  }
  console.log('[Sync] 开始从云端拉取...');

  // 1. 拉取收藏
  const { data: favRows, error: favErr } = await supabase
    .from('favorites')
    .select('*')
    .order('favorited_at', { ascending: false });
  if (favErr) {
    console.error('[Sync] 拉取收藏失败:', favErr.message);
  } else if (favRows) {
    console.log('[Sync] 云端收藏数量:', favRows.length);
    await db.favorites.clear();
    const mapped: FavoriteWord[] = favRows.map(r => ({
      id: r.id,
      word: r.word,
      kana: r.kana ?? '',
      meaning: r.meaning ?? '',
      pos: r.pos ?? '',
      bookId: r.book_id ?? '',
      bookName: r.book_name ?? '',
      unitId: r.unit_id ?? '',
      unitName: r.unit_name ?? '',
      folderId: r.folder_id ?? null,
      favoritedAt: new Date(r.favorited_at).getTime(),
    }));
    await db.favorites.bulkPut(mapped);
    console.log('[Sync] 收藏同步完成:', mapped.length, '条');
  }

  // 2. 拉取文件夹
  const { data: folderRows, error: fldErr } = await supabase
    .from('folders')
    .select('*')
    .order('created_at');
  if (fldErr) {
    console.error('[Sync] 拉取文件夹失败:', fldErr.message);
  } else if (folderRows) {
    console.log('[Sync] 云端文件夹数量:', folderRows.length);
    await db.folders.clear();
    const mapped: FavoriteFolder[] = folderRows.map(r => ({
      id: r.id,
      name: r.name,
      color: r.color ?? '#888888',
      createdAt: new Date(r.created_at).getTime(),
    }));
    await db.folders.bulkPut(mapped);
    console.log('[Sync] 文件夹同步完成:', mapped.length, '个');
  }

  // 3. 拉取设置（maybeSingle 避免无数据时报 406）
  const { data: settingRow, error: setErr } = await supabase
    .from('user_settings')
    .select('repeat_count')
    .maybeSingle();
  if (setErr) {
    console.log('[Sync] 用户设置拉取失败:', setErr.message);
  } else if (settingRow) {
    const local = await db.settings.get('app');
    await db.settings.put({
      key: 'app',
      repeatCount: settingRow.repeat_count ?? 1,
      password: local?.password ?? null,
    });
    console.log('[Sync] 设置同步完成: repeatCount =', settingRow.repeat_count);
  }

  console.log('[Sync] 全部同步完成');
}
