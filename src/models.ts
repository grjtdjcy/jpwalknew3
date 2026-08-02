// 单词数据模型
export interface Word {
  word: string;
  kana: string;
  meaning: string;
  pos: string;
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

// 收藏的单词
export interface FavoriteWord extends Word {
  id: string;
  bookId: string;
  bookName: string;
  unitId: string;
  unitName: string;
  folderId: string | null;
  favoritedAt: number;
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
  repeatCount: number;
  password: string | null;
}
