/**
 * 子平八字模块 - 对外接口
 *
 * 阶段1（已完成）：
 *   - 类型定义（types.ts）
 *   - 基础常量数据（constants.ts）
 *   - 十神计算（ten-gods.ts）
 *   - 基础神煞（shensha.ts）
 *   - 排盘核心（algorithm.ts）
 *
 * 阶段2（已完成）：
 *   - geju.ts 格局识别（建禄月刃优先 + 月令藏干透干定八大正格 + 辰戌丑未杂气格）
 *   - yongshen.ts 用神规则引擎（调候/通关/扶抑三法，优先级：调候>通关>扶抑）
 *
 * 阶段3（已完成）：
 *   - duanshi.ts 断事规则库（6 主题 76 条铁口直断断语模板）
 *   - interpretation-text.ts 命局数据文本生成器（供 AI 解读）
 *
 * 阶段3 进行中：
 *   - BaziAIChat.tsx UI 组件
 *
 * 阶段4（待实施）：
 *   - classics/bazi-classics（渊海子平/滴天髓/三命通会/穷通宝典引文库）
 */

// 类型
export type {
  WuXing, YinYang, ShiShen, DiShi, PillarPosition, ShenShaCategory,
  Pillar, DaYunItem, LiuNianItem, YunStartInfo, ShenSha,
  RiZhuStrength, YongShenType, YongShenResult,
  GejuCategory, GejuResult, BaziChart, TrueSolarTimeInfo,
  ClashType, ClashSeverity, ClashEvent, ClashSummary,
} from './types';

// 排盘
export { buildBaziChart, getDaYunLiuNian } from './algorithm';

// 十神计算（供规则引擎/断事模块使用）
export { calcShiShen, calcZhiShiShen, calcZhiBenQiShiShen } from './ten-gods';

// 神煞
export { computeShenShas } from './shensha';

// 刑冲克害（结构化检测）
export { detectClashes } from './clashes';

// 格局识别（阶段2）
export { detectGeju } from './geju';

// 用神规则引擎（阶段2）
export {
  calcRiZhuStrength, tiaoHou, tongGuan, computeYongShen,
} from './yongshen';

// 断事规则库（阶段3）
export {
  ALL_RULES, ALL_THEMES,
  getRulesByTheme, getRulesByGender, getRules,
  matchRules,
} from './duanshi';
export type { DuanYuTheme, DuanYuRule, MatchedDuanYu } from './duanshi';

// 嫁娶择日（独立于五流派，按传统嫁娶择日方式实现）
export * as jiaqu from './jiaqu';
export type {
  JiaquInput, JiaquDayResult, JiaquResult, SolarDate as JiaquSolarDate,
} from './jiaqu/types';
export type { XingJiaMonthType } from './jiaqu/constants';
export { selectJiaquDates } from './jiaqu/algorithm';

// 常量（供 UI 显示/规则引擎引用）
export {
  GAN, ZHI, GAN_WUXING, GAN_YINYANG, ZHI_WUXING, ZHI_HIDE_GAN,
  WUXING_SHENG, WUXING_KE, getWuxingRelation,
  JIAZI, NAYIN_TABLE, nayinToWuxing, DISHI_LIST,
  TIANYI_GUIREN, WENCHANG, YIMA, TAOHUA, HUAGAI, JIANGXING,
  YANGREN, LUSHEN, KUIGANG, GUCHEN, GUASU, WANGSHEN, JIESHA,
  getXunKong, isDaYunForward,
} from './constants';
