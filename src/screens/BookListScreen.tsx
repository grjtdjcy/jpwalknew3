import React from 'react';
import type { Book } from '../models';
import { BUILT_IN_BOOKS } from '../wordlists';

const BOOK_COLORS = ['#FF6B35', '#3CB371', '#4A90D9', '#9B59B6', '#E74C3C', '#F39C12'];

interface Props {
  onSelectBook: (book: Book) => void;
}

export default function BookListScreen({ onSelectBook }: Props) {
  const books = BUILT_IN_BOOKS;

  return (
    <div className="screen">
      <div className="header">
        <div className="header-title">日语随身听</div>
        <div className="header-sub">选择词书开始学习</div>
      </div>
      <div className="list">
        {books.map((book, i) => {
          const color = BOOK_COLORS[i % BOOK_COLORS.length];
          const totalWords = book.units.reduce((sum, u) => sum + u.words.length, 0);
          return (
            <div
              key={`${book.id}-${book.level}`}
              className="card book-card"
              style={{ borderLeftColor: color }}
              onClick={() => onSelectBook(book)}
            >
              <span className="book-badge" style={{ backgroundColor: color }}>
                {book.level}
              </span>
              <div className="book-info">
                <div className="book-name">{book.name}</div>
                <div className="book-level">{book.levelName}</div>
                <div className="book-desc">{book.description}</div>
                <div className="book-desc">{book.units.length} 个单元 · {totalWords} 个单词</div>
              </div>
              <span className="arrow">›</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
