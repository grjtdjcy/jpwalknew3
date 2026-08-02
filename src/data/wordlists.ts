import { Book } from './models';

// 内置词单的 require 引用
const redbookN5 = require('../../assets/wordlists/redbook_n5.json');
const redbookN4 = require('../../assets/wordlists/redbook_n4.json');
const redbookN3 = require('../../assets/wordlists/redbook_n3.json');
const biaori = require('../../assets/wordlists/biaori_chuji1.json');

/**
 * 读取内置词单列表（直接 require，离线可用）
 */
export function getBuiltInBooks(): Book[] {
  return [
    redbookN5.book,
    redbookN4.book,
    redbookN3.book,
    biaori.book,
  ];
}
