/**
 * 子平八字典籍结构化库 — 统一导出
 *
 * 仿照 hexagram-classics 设计：
 *  - lun-data.ts：《渊海子平》《滴天髓》《子平真诠》《穷通宝典》《三命通会》论说类（14 篇）
 *  - jue-data.ts：《五言独步》《四言独步》《珞琭子三命消息赋》《渊海子平·宝法/寸珠尺璧/群兴论/论命诀》口诀类（7 篇）
 *  - matcher.ts：按主题/日主/格局/强弱/用神/神煞/刑冲/柱位多维匹配断语
 */

import { LUN_DATA } from './lun-data';
import { JUE_DATA } from './jue-data';

export { LUN_DATA, JUE_DATA };
export type {
  BaziClassicType,
  BaziTriggerRule,
  BaziClassicSentence,
  BaziClassicText,
  BaziMatchedSentence,
} from './types';
export { matchBaziClassics, type BaziMatchContext } from './matcher';

// ===== 按 id 查询 =====

export function getBaziLunById(id: string) {
  return LUN_DATA.find((l) => l.id === id);
}

export function getBaziJueById(id: string) {
  return JUE_DATA.find((j) => j.id === id);
}

/** 按 id 在 lun + jue 全量库中查询 */
export function getBaziClassicById(id: string) {
  return LUN_DATA.find((l) => l.id === id) ?? JUE_DATA.find((j) => j.id === id);
}

// ===== 全量获取 =====

export function getAllBaziLuns() {
  return LUN_DATA;
}

export function getAllBaziJues() {
  return JUE_DATA;
}

export function getAllBaziClassics() {
  return [...LUN_DATA, ...JUE_DATA];
}

// ===== 搜索 =====

/**
 * 关键词搜索典籍
 *
 * @param query 关键词（在标题/原文/tags 中模糊匹配）
 * @param options.type 限定类型（lun/jue）
 * @param options.tag 限定 tag
 */
export function searchBaziClassics(
  query: string,
  options?: { type?: 'lun' | 'jue'; tag?: string },
) {
  const q = query.trim();
  const list =
    options?.type === 'lun'
      ? LUN_DATA
      : options?.type === 'jue'
        ? JUE_DATA
        : [...LUN_DATA, ...JUE_DATA];

  return list.filter((item) => {
    if (options?.tag && !item.tags.includes(options.tag)) return false;
    if (!q) return true;
    return (
      item.title.includes(q)
      || item.original.includes(q)
      || item.source.includes(q)
      || item.tags.some((t) => t.includes(q))
    );
  });
}
