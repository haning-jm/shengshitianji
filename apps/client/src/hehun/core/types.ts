/**
 * 男女合婚模块 - 类型定义（古法版）
 *
 * 传统合婚无评分系统。古法合婚是逐柱比对 → 吉凶陈述 → 综合断语的定性过程。
 * 上等/中等/下等是综合权衡的结果，不是数字加减。
 *
 * 参考：《三元总录》婚元卷、《渊海子平》、《三命通会》
 */
import type { BirthInfo } from '@/ziwei/core/types';
import type { BaziChart, WuXing } from '@/shared/bazi/types';

// ===== 合婚断语 =====

/** 内部着色档位，不对外作为吉凶结论 */
export type HehunVerdict = '吉' | '平' | '凶';

/** 命中经典条目（含原文出处） */
export interface HehunMatchedItem {
  text: string;
  sourceTitle: string;
  source: string;
  sourceDetail: string;
  severity: 'fatal' | 'serious' | 'good' | 'info';
  isPrimary: boolean;
}

/** 单人婚姻根基（不分吉凶，只描述状态） */
export interface IndividualFoundation {
  male: {
    caiQuality: '稳固' | '有瑕' | '破损';
    gongQuality: '稳固' | '有瑕' | '破损';
    observations: string[];
  };
  female: {
    guanQuality: '稳固' | '有瑕' | '破损';
    gongQuality: '稳固' | '有瑕' | '破损';
    observations: string[];
  };
}

/** 夫妻星互益（双方日主五行对对方配偶星的生克） */
export interface SpouseStarMutual {
  level: '最佳' | '互益' | '有瑕' | '慎配';
  maleToFemale: string;
  femaleToMale: string;
  observations: string[];
}

/** 喜用神互补 */
export interface XiyongComplement {
  level: '高度互补' | '小有补益' | '同病相枯' | '无关';
  observations: string[];
  /** 男方喜用忌神（供白话解读使用） */
  maleXi?: WuXing[];
  maleYong?: WuXing[];
  maleJi?: WuXing[];
  /** 女方喜用忌神（供白话解读使用） */
  femaleXi?: WuXing[];
  femaleYong?: WuXing[];
  femaleJi?: WuXing[];
  /** 女方能提供给男方的五行 */
  femaleProvides?: WuXing[];
  /** 男方能提供给女方的五行 */
  maleProvides?: WuXing[];
  /** 双方重合的忌神 */
  jiMatch?: WuXing[];
}

/** 大运同步 */
export interface DaYunSync {
  level: '同步向吉' | '同步向凶' | '互补可扛' | '走势无关';
  observations: string[];
  /** 男方当前大运干支（供白话解读使用） */
  maleCurrentDaYun?: string;
  /** 女方当前大运干支（供白话解读使用） */
  femaleCurrentDaYun?: string;
  /** 起运年龄 */
  maleStartAge?: number;
  femaleStartAge?: number;
}

/** 综合判级输入上下文（定性条件组合，不用于机械计数） */
export interface HehunSynthesisInput {
  individual: IndividualFoundation;
  spouseMutual: SpouseStarMutual;
  dayPillar: { ganRelation: string; zhiRelation: string; observations: string[] };
  xiyong: XiyongComplement;
  dayun: DaYunSync;
  yearMonthHour: { observations: string[] };
  shensha: { observations: string[] };
  /** 双方八字原盘（供白话解读取具体干支） */
  charts?: { male: BaziChart; female: BaziChart };
}

export interface HehunJudgment {
  verdict: HehunVerdict;              // 内部兼容字段，不对外展示为吉凶等级
  summary: string;                    // 结构化判定标准陈述
  matchedItems: HehunMatchedItem[];   // 命中经典条目（仅展示引用）
  goodPoints: string[];               // 良性观察点
  badPoints: string[];                 // 结构性问题点
}

// ===== 专业合婚（古法） =====

export interface ProfessionalHehunInput {
  male: BirthInfo;
  female: BirthInfo;
}

/** 年柱合参 */
export interface YearPillarSection {
  maleGanZhi: string;
  femaleGanZhi: string;
  maleNayin: string;
  femaleNayin: string;
  nayinJudgment: string;
  ganJudgment: string;
  zhiJudgment: string;
  shengXiaoJudgment: string;
  guiRenJudgment: string;
  tianDeYueDeJudgment: string;
  specialJudgment: string;
  narrative: string;
}

/** 月柱合参 */
export interface MonthPillarSection {
  maleGanZhi: string;
  femaleGanZhi: string;
  tiGangJudgment: string;
  ganJudgment: string;
  zhiJudgment: string;
  nayinJudgment: string;
  narrative: string;
}

/** 日柱合参 */
export interface DayPillarSection {
  maleGanZhi: string;
  femaleGanZhi: string;
  ganJudgment: string;
  zhiJudgment: string;
  specialDaysJudgment: string;
  nayinJudgment: string;
  hideGanJudgment: string;
  spouseStarJudgment: string;
  fuQiGongJudgment: string;
  narrative: string;
}

/** 时柱合参 */
export interface HourPillarSection {
  maleGanZhi: string;
  femaleGanZhi: string;
  zhiJudgment: string;
  ganJudgment: string;
  nayinJudgment: string;
  narrative: string;
}

/** 喜用神合参 */
export interface XiyongSection {
  maleStrength: string;
  femaleStrength: string;
  maleYongShen: WuXing[];
  femaleYongShen: WuXing[];
  maleXiShen: WuXing[];
  femaleXiShen: WuXing[];
  maleJiShen: WuXing[];
  femaleJiShen: WuXing[];
  wangShuaiJudgment: string;
  yongShenJudgment: string;
  huShengJudgment: string;
  jiShenJudgment: string;
  narrative: string;
}

/** 四柱刑冲合害 */
export interface PillarClashSection {
  yearJudgment: string;
  monthJudgment: string;
  dayJudgment: string;
  hourJudgment: string;
  tianKeDiChong: string;
  tianHeDiHe: string;
  huHuanJudgment: string;
  summary: string;
  narrative: string;
}

/** 大运合参 */
export interface DaYunSection {
  maleStartAge: number;
  femaleStartAge: number;
  maleCurrentDaYun: string;
  femaleCurrentDaYun: string;
  qiYunJudgment: string;
  daYunGanZhiJudgment: string;
  daYunJiXiongJudgment: string;
  narrative: string;
}

/** 胎元命宫身宫合参 */
export interface ExtraPalaceSection {
  maleTaiYuan: string;
  femaleTaiYuan: string;
  taiYuanJudgment: string;
  maleMingGong: string;
  femaleMingGong: string;
  mingGongJudgment: string;
  maleShenGong: string;
  femaleShenGong: string;
  shenGongJudgment: string;
  narrative: string;
}

/** 神煞总览 */
export interface ShenShaSection {
  goodItems: { name: string; target: string; detail: string }[];
  badItems: { name: string; target: string; detail: string }[];
  narrative: string;
}

/** 专业合婚完整报告（古法） */
export interface ProfessionalHehunReport {
  input: ProfessionalHehunInput;
  maleChart: BaziChart;
  femaleChart: BaziChart;
  judgment: HehunJudgment;
  yearPillar: YearPillarSection;
  monthPillar: MonthPillarSection;
  dayPillar: DayPillarSection;
  hourPillar: HourPillarSection;
  xiyong: XiyongSection;
  pillars: PillarClashSection;
  daYun: DaYunSection;
  extraPalace: ExtraPalaceSection;
  shenSha: ShenShaSection;
  personality: { strengths: string[]; conflicts: string[] };
  advice: string[];
}