/**
 * 合婚典籍结构化库 — 统一导出
 *
 * 收录《渊海子平》合婚篇（主干，isPrimary=true）+ 《三命通会》卷七（补充，isPrimary=false）
 * matcher 按双方八字上下文匹配断语，按 severity 排序输出
 */
import { YUAN_HAI_LUN_DATA, SAN_MING_LUN_DATA } from './lun-data';

export { YUAN_HAI_LUN_DATA, SAN_MING_LUN_DATA };
export type {
  HehunTriggerRule,
  HehunClassicSentence,
  HehunClassicText,
  HehunSeverity,
  HehunMatchContext,
  HehunMatchedSentence,
  PillarRelation,
  YearSpecial,
  NayinRelation,
  GanRelation,
} from './types';
export { matchHehunClassics } from './matcher';
