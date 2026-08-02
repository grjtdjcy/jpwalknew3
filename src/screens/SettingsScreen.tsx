import React from 'react';
import { useAppState } from '../AppContext';
import { saveSettings } from '../db';
import { supabase } from '../supabase';
interface Props {
  onBooksClick: () => void;
  onFavoritesClick: () => void;
}

export default function SettingsScreen({ onBooksClick, onFavoritesClick }: Props) {
  const { settings, refresh, user } = useAppState();

  const handleRepeat = async (n: number) => {
    await saveSettings({ ...settings, repeatCount: n });
    refresh();
  };

  return (
    <div className="screen">
      <h1 className="header-title" style={{ marginBottom: 24 }}>设置</h1>

      {/* 朗读设置 */}
      <div className="section-title">朗读设置</div>
      <div className="card setting-card">
        <div className="setting-label">朗读重复次数</div>
        <div className="setting-desc">每对单词（日语+翻译）的朗读次数。当前：{settings.repeatCount} 次</div>
        <div className="repeat-row">
          {[1, 2, 3, 5].map(n => (
            <button
              key={n}
              className={`repeat-opt ${settings.repeatCount === n ? 'active' : ''}`}
              onClick={() => handleRepeat(n)}
            >×{n}</button>
          ))}
        </div>
      </div>

      {/* 快速跳转 */}
      <div className="section-title">快速入口</div>
      <div className="card setting-card">
        <div className="import-row" onClick={onBooksClick}>
          <span className="import-icon">📚</span>
          <div>
            <div className="import-title">词单浏览</div>
            <div className="import-desc">查看并选择内置词单单元</div>
          </div>
        </div>
        <div className="import-row" onClick={onFavoritesClick} style={{ marginTop: 12 }}>
          <span className="import-icon">★</span>
          <div>
            <div className="import-title">我的收藏</div>
            <div className="import-desc">管理收藏和分级文件夹</div>
          </div>
        </div>
      </div>

      {/* 账号 */}
      <div className="section-title">账号</div>
      <div className="card setting-card">
        <div className="import-row" onClick={() => supabase.auth.signOut().catch(() => {})}>
          <span className="import-icon">🚪</span>
          <div>
            <div className="import-title">退出登录</div>
            <div className="import-desc">{user?.email}</div>
          </div>
        </div>
      </div>

      {/* 关于 */}
      <div className="section-title">关于</div>
      <div className="card setting-card">
        <div className="setting-label">日语随身听 v1.0.0</div>
        <div className="setting-desc" style={{ marginTop: 8, lineHeight: 1.6 }}>
          一款支持分单元听力练习、一键收藏、自定义文件夹的日语随身听 PWA 应用。
          内置《日语红宝书》N5~N3 及《标准日本语》初级上册词单。
          所有数据本地存储，完全离线可用。
        </div>
      </div>
    </div>
  );
}
