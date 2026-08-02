// 单词数据模型
export interface Word {
  word: string;
  kana: string;
  meaning: string;
  pos: string; // 词性
}

export interface Unit {
  id: string;
  name: string;
  words: Word[];
}

export interface Book {
  id: string;
  name: string;
  level: string;
  levelName: string;
  description: string;
  units: Unit[];
}

// 收藏的单词（带来源信息）
export interface FavoriteWord extends Word {
  id: string; // 唯一 ID
  bookId: string;
  bookName: string;
  unitId: string;
  unitName: string;
  folderId: string | null; // 所属文件夹
  favoritedAt: number; // 收藏时间戳
}

// 收藏文件夹
export interface FavoriteFolder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

// 应用设置
export interface AppSettings {
  repeatCount: number; // 朗读重复次数，默认 1
}

// 词单注册表
export interface WordListEntry {
  fileName: string;
  bookName: string;
  levelName: string;
  level: string;
  unitCount: number;
  wordCount: number;
  isBuiltIn: boolean;
}
