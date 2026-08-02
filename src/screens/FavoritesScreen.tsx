import React, { useState } from 'react';
import type { FavoriteFolder, FavoriteWord } from '../models';
import { useAppState } from '../AppContext';
import * as storage from '../db';

const FOLDER_COLORS = ['#FF6B35', '#4A90D9', '#3CB371', '#9B59B6', '#E74C3C', '#F39C12'];

interface Props {
  onPlayFavorites: (words: FavoriteWord[]) => void;
}

export default function FavoritesScreen({ onPlayFavorites }: Props) {
  const { favorites, folders, refresh } = useAppState();
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [movingId, setMovingId] = useState<string | null>(null);

  const filtered = selectedFolderId === null
    ? favorites.filter(f => !f.folderId)
    : favorites.filter(f => f.folderId === selectedFolderId);

  const handleRemove = async (id: string) => {
    await storage.removeFavorite(id);
    try { navigator.vibrate(30); } catch {}
    refresh();
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    await storage.createFolder(newFolderName.trim(), FOLDER_COLORS[folders.length % FOLDER_COLORS.length]);
    setNewFolderName('');
    setShowFolderModal(false);
    refresh();
  };

  const handleDeleteFolder = (folder: FavoriteFolder) => {
    if (!confirm(`删除文件夹"${folder.name}"？其中的单词会移回未分类。`)) return;
    storage.deleteFolder(folder.id).then(() => {
      if (selectedFolderId === folder.id) setSelectedFolderId(null);
      refresh();
    });
  };

  const handleMove = (id: string) => {
    setMovingId(id);
    setShowMoveModal(true);
  };

  const handleSelectFolder = async (folderId: string | null) => {
    if (movingId) {
      await storage.moveFavoriteToFolder(movingId, folderId);
      setMovingId(null);
      setShowMoveModal(false);
      refresh();
    }
  };

  return (
    <div className="screen">
      <div className="top-section">
        <h1 className="title-light">我的收藏</h1>
        <div className="tool-row">
          <button className="tool-btn" onClick={() => setShowFolderModal(true)}>+ 新建文件夹</button>
        </div>
      </div>

      {/* 文件夹标签 — 每个带独立播放按钮 */}
      <div className="folder-tabs">
        {/* 未分类 — 始终有播放按钮 */}
        {(() => {
          const uncat = favorites.filter(f => !f.folderId);
          return (
            <button
              className={`folder-tab ${selectedFolderId === null ? 'active' : ''}`}
              onClick={() => setSelectedFolderId(null)}
            >
              未分类
              {uncat.length > 0 && (
                <span
                  className="folder-play-btn"
                  onClick={(e) => { e.stopPropagation(); onPlayFavorites(uncat); }}
                  title={`播放未分类(${uncat.length}词)`}
                >▶</span>
              )}
            </button>
          );
        })()}
        {folders.map(f => {
          const fwords = favorites.filter(fv => fv.folderId === f.id);
          return (
            <button
              key={f.id}
              className={`folder-tab ${selectedFolderId === f.id ? 'active' : ''}`}
              onClick={() => setSelectedFolderId(f.id)}
            >
              <span className="folder-dot" style={{ backgroundColor: f.color }} />
              {f.name}
              {fwords.length > 0 && (
                <span
                  className="folder-play-btn"
                  onClick={(e) => { e.stopPropagation(); onPlayFavorites(fwords); }}
                  title={`播放${f.name}(${fwords.length}词)`}
                >▶</span>
              )}
              <span
                style={{ marginLeft: 4, fontSize: 11, cursor: 'pointer', opacity: 0.5 }}
                onClick={(e) => { e.stopPropagation(); handleDeleteFolder(f); }}
                title="删除文件夹"
              >✕</span>
            </button>
          );
        })}
      </div>

      {favorites.length === 0 || filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#BBB', fontSize: 15 }}>
          {favorites.length === 0
            ? '长按听力页面的单词即可收藏'
            : '此文件夹暂无单词'}
        </div>
      ) : (
        <div className="fav-list-scroll">
          {filtered.map(fav => (
            <div key={fav.id} className="card fav-item">
              <div className="fav-word-info">
                <div className="fav-word">{fav.word}</div>
                <div className="fav-meaning">{fav.meaning} 【{fav.pos}】</div>
                <div className="fav-source">{fav.bookName} · {fav.unitName}</div>
              </div>
              <div className="fav-actions">
                <button className="fav-act-btn" onClick={() => handleMove(fav.id)} title="移动到">📁</button>
                <button className="fav-act-btn" style={{ color: '#FF5252' }} onClick={() => handleRemove(fav.id)} title="取消收藏">♥</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 新建文件夹弹窗 */}
      {showFolderModal && (
        <div className="modal-overlay" onClick={() => setShowFolderModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">新建文件夹</h3>
            <input
              className="modal-input"
              placeholder="输入文件夹名称"
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              autoFocus
            />
            <div className="modal-btns">
              <button className="btn-cancel" onClick={() => { setShowFolderModal(false); setNewFolderName(''); }}>取消</button>
              <button className="btn-confirm" onClick={handleCreateFolder}>创建</button>
            </div>
          </div>
        </div>
      )}

      {/* 移动到文件夹弹窗 */}
      {showMoveModal && (
        <div className="modal-overlay" onClick={() => { setShowMoveModal(false); setMovingId(null); }}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">移动到</h3>
            <button className="folder-option" onClick={() => handleSelectFolder(null)}>未分类</button>
            {folders.map(f => (
              <button key={f.id} className="folder-option" onClick={() => handleSelectFolder(f.id)}>
                <span className="folder-dot" style={{ backgroundColor: f.color }} />
                {f.name}
              </button>
            ))}
            <div className="modal-btns" style={{ marginTop: 12 }}>
              <button className="btn-cancel" onClick={() => { setShowMoveModal(false); setMovingId(null); }}>取消</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
