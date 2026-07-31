/**
 * 六爻纳甲典籍结构化库 — 统一导出
 *
 * 架构仿照紫微 src/core/classics/structured/：
 *  - lun-data.ts：《增删卜易》论断（5 篇）
 *  - jue-data.ts：《卜筮正宗》口诀（6 篇）
 *  - matcher.ts：按用神/旺衰/空亡/动爻/主题匹配断语
 */

import { LUN_DATA } from './lun-data';
import { JUE_DATA } from './jue-data';

export { LUN_DATA, JUE_DATA };
export type {
  HexagramClassicType,
  SixMember,
  WangShuai,
  HexagramTriggerRule,
  HexagramClassicSentence,
  HexagramClassicText,
  HexagramMatchedSentence,
} from './types';
export { matchHexagramClassics, type HexagramMatchContext } from './matcher';

export function getHexagramLunById(id: string) {
  return LUN_DATA.find((l) => l.id === id);
}

export function getHexagramJueById(id: string) {
  return JUE_DATA.find((j) => j.id === id);
}

export function getAllHexagramLuns() {
  return LUN_DATA;
}

export function getAllHexagramJues() {
  return JUE_DATA;
}

export function searchHexagramClassics(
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
    return item.title.includes(q) || item.original.includes(q);
  });
}
