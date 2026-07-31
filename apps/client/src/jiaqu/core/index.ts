/**
 * 嫁娶择日模块 - 对外接口
 *
 * 独立于五流派（本命/斗首/玄空/紫白/天星）逻辑，按传统嫁娶择日方式实现。
 * 命理基准：《钦定协纪辨方书》卷四十五"嫁娶"篇 + 传统嫁娶择日通书。
 *
 * 四层过滤流水线：通书硬过滤 → 妨月过滤 → 八字硬性规则 → 古法维度排序。
 */

// 类型
export type {
  SolarDate, JiaquInput, JiaquDayResult, JiaquResult,
} from './types';
export type { XingJiaMonthType } from './constants';

// 常量
export {
  XINGJIA_MONTH_TABLE,
  YANGGONG_JI, SANNIANG_SHA,
  ZHOUTANG_BIG, ZHOUTANG_SMALL, ZHOUTANG_LUCKY, ZHOUTANG_FATAL, ZHOUTANG_ELDER,
  HUANGHEI_LUCKY,
  SI_LI_JIE_QI, SI_JUE_JIE_QI,
  HONG_LUAN, TIAN_XI,
} from './constants';
export {
  LIU_CHONG, LIU_HE, LIU_HAI, ZHI_XIAO,
  isChong, isSanHe, isLiuHe, isHai, isXing,
} from '@/shared/bazi/relations';

// 核心
export {
  selectJiaquDates,
  evaluateDay,
  getXingJiaMonthType,
  getZhouTang,
  isLunarBigMonth,
  isOneOfEightJieQi,
  isSiLiJue,
} from './algorithm';

// 八字硬性规则层
export {
  evaluateBaziRules,
  evaluateHours,
  deriveBaziData,
  isBuJiang,
} from './bazi-rules';
export type {
  RuleVerdict,
  RuleVerdictLevel,
  Severity,
  BaziDerivation,
  BaziRuleOptions,
  HourLuck,
} from './bazi-rules';

// 推导过程展示
export { buildProcessLayers } from './process';
export type { ProcessLayer, ProcessItem } from './process';

// 八字排盘（re-export 供测试构造 BaziChart）
export { buildBaziChart } from '@/shared/bazi/algorithm';
