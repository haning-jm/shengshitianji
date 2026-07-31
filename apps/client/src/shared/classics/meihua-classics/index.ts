/**
 * 梅花易数典籍结构化库 — 统一导出
 *
 * 架构仿照紫微 src/core/classics/structured/：
 *  - lun-data.ts：《梅花易数》论断（7 篇，涵盖体用论、三要十应、万物类象、占卜论、应期论）
 *  - matcher.ts：按流派/体用关系/卦象/四季旺衰/主题匹配断语
 *
 * 三流派（古法体用、读象派、旺衰理气）共用此典籍库，
 * 通过 MeihuaMatchContext.school 区分匹配。
 */

import { LUN_DATA } from './lun-data';
import type { MeihuaClassicText } from './types';

export { LUN_DATA };
export type {
  MeihuaSchool,
  TiYongRelation,
  WangShuai,
  MeihuaTriggerRule,
  MeihuaClassicSentence,
  MeihuaClassicText,
  MeihuaMatchedSentence,
} from './types';
export { matchMeihuaClassics, type MeihuaMatchContext } from './matcher';

export function getMeihuaLunById(id: string) {
  return LUN_DATA.find((l) => l.id === id);
}

export function getAllMeihuaLuns() {
  return LUN_DATA;
}

export function searchMeihuaClassics(
  query: string,
  options?: { category?: MeihuaClassicText['category']; tag?: string },
) {
  const q = query.trim();
  return LUN_DATA.filter((item) => {
    if (options?.category && item.category !== options.category) return false;
    if (options?.tag && !item.tags.includes(options.tag)) return false;
    if (!q) return true;
    return item.title.includes(q) || item.original.includes(q);
  });
}
