/**
 * 紫微斗数格局 — 类型、常量、辅助函数与会照查询
 *
 * 设计原则：
 * 1. 古书条件优先：每个格局列出"必须 / 加分 / 破格"三层结构，出处可考
 * 2. 倪师立场：不使用宫干自化、大限四化、来因宫等飞星派工具
 * 3. 庙旺利陷：用 brightness 字段（miao/wang=庙旺、li/ping=平、buli/xian=陷）
 * 4. 三方四正会照：命宫 + 财帛 + 官禄 + 迁移
 * 5. 夹宫：命宫前后两宫
 *
 * 主要古籍出处：
 *  - 《紫微斗数全集》（陈抟祖师传，明代刊本）
 *  - 《紫微斗数全书》（罗洪先编，明代刊本）
 *  - 《骨髓赋》《女命骨髓赋》《十二宫诸星得地合格诀》
 *  - 倪海厦《天纪》紫微斗数讲义
 */

import type { ZiweiChart, Palace, Star, SiHua } from './types';

// ────────────────── 类型 ──────────────────
export interface PatternCondition {
  required: string[];   // 必须满足条件（已通过的）
  bonus?: string[];     // 加分项（已触发）
  breaking?: string[];  // 破格警示（已触发）
}

export interface Pattern {
  name: string;
  level: 'excellent' | 'good' | 'neutral' | 'caution';
  description: string;
  palaces: string[];                 // 涉及宫位
  conditions?: PatternCondition;     // 成立条件分层（v2 新增）
  source?: string;                   // 古籍出处（v2 新增）
}

// ────────────────── 常量 ──────────────────
export const SHA_NAMES = ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫'];
export const SHA_HARD = ['擎羊', '陀罗', '火星', '铃星'];   // 四煞
export const SHA_KONG = ['地空', '地劫'];                  // 空劫
export const BRANCH_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// P2-14 修复：地支索引命名常量
// 原代码中分支判断多用裸数字（如 ming.branch !== 6 表示午宫），易读性差且易错。
// 改用具名常量后，意图直接表达，且 IDE 跳转/重命名友好。
export const BRANCH_INDEX = {
  ZI: 0,      // 子
  CHOU: 1,    // 丑
  YIN: 2,     // 寅
  MAO: 3,     // 卯
  CHEN: 4,    // 辰
  SI: 5,      // 巳
  WU: 6,      // 午
  WEI: 7,     // 未
  SHEN: 8,    // 申
  YOU: 9,     // 酉
  XU: 10,     // 戌
  HAI: 11,    // 亥
} as const;
/** 地支索引类型（约束取值范围） */
export type BranchIndex = (typeof BRANCH_INDEX)[keyof typeof BRANCH_INDEX];

// ────────────────── 辅助函数 ──────────────────
export function getMajorStarNames(palace: Palace): string[] {
  return palace.stars.filter(s => s.type === 'major').map(s => s.name);
}
export function findStar(palace: Palace, name: string): Star | undefined {
  return palace.stars.find(s => s.name === name);
}
export function hasStar(palace: Palace, name: string): boolean {
  return palace.stars.some(s => s.name === name);
}
export function findStarPalace(chart: ZiweiChart, name: string): Palace | undefined {
  return chart.palaces.find(p => p.stars.some(s => s.name === name));
}
export function getPalaceByBranch(chart: ZiweiChart, branch: number): Palace | undefined {
  return chart.palaces.find(p => p.branch === ((branch % 12) + 12) % 12);
}
export function shaCountInPalace(palace: Palace, list: string[] = SHA_HARD): number {
  return palace.stars.filter(s => list.includes(s.name)).length;
}
export function hasShaInPalace(palace: Palace, list: string[] = SHA_NAMES): boolean {
  return palace.stars.some(s => list.includes(s.name));
}
export function getSanFangPalaces(chart: ZiweiChart): Palace[] {
  const m = chart.mingGongBranch;
  const branches = [m, (m + 4) % 12, (m + 8) % 12, (m + 6) % 12];
  return chart.palaces.filter(p => branches.includes(p.branch));
}
export function isInSanFang(chart: ZiweiChart, branch: number): boolean {
  const m = chart.mingGongBranch;
  return [m, (m + 4) % 12, (m + 8) % 12, (m + 6) % 12].includes(branch);
}
export function getDuiGong(chart: ZiweiChart, branch: number): Palace | undefined {
  return getPalaceByBranch(chart, (branch + 6) % 12);
}
export function getJiaPalaces(chart: ZiweiChart, branch: number): { prev?: Palace; next?: Palace } {
  return {
    prev: getPalaceByBranch(chart, (branch + 11) % 12),
    next: getPalaceByBranch(chart, (branch + 1) % 12),
  };
}
export function sanFangAllStars(chart: ZiweiChart): Set<string> {
  return new Set(getSanFangPalaces(chart).flatMap(p => p.stars.map(s => s.name)));
}
export function sanFangShaCount(chart: ZiweiChart, list: string[] = SHA_HARD): number {
  return getSanFangPalaces(chart).reduce((sum, p) => sum + shaCountInPalace(p, list), 0);
}
export function isBright(palace: Palace, starName: string): boolean {
  const s = findStar(palace, starName);
  return s?.brightness === 'miao' || s?.brightness === 'wang';
}
export function isDim(palace: Palace, starName: string): boolean {
  const s = findStar(palace, starName);
  return s?.brightness === 'buli' || s?.brightness === 'xian';
}
export function getStarSiHua(palace: Palace, starName: string): Star['siHua'] | undefined {
  const star = findStar(palace, starName);
  // P1-8修复：运限盘格局识别需同时检查 runtimeSiHua（运限四化）
  return star?.siHua ?? star?.runtimeSiHua;
}
/** 命宫三方四正内是否存在某类四化（禄/权/科/忌）——查星曜 siHua/runtimeSiHua。
 *  勿用星名集合判断（sanFangAllStars 只含星名，"化禄"等永远不在集合内）。 */
export function hasSiHuaInSanFang(chart: ZiweiChart, siHuaType: SiHua): boolean {
  return getSanFangPalaces(chart).some(p =>
    p.stars.some(s => s.siHua === siHuaType || s.runtimeSiHua === siHuaType),
  );
}

// ────────────────── P2-13 修复：夹命通用检测函数 ──────────────────
/**
 * 通用夹命检测：判断 targetBranch 宫位的左右两宫是否分别含 starA 和 starB（顺序可换）。
 *
 * 原实现中 detectRiYueJiaMing / detectFuBiJiaMing / detectChangQuJiaMing /
 * detectKuiYueJiaMing / detectHuoLingJiaMing / detectKongJieJiaMing /
 * detectXingQiuJiaYin / detectCaiLuJiaMing 等十余处均复制以下样板：
 *   const { prev, next } = getJiaPalaces(chart, branch);
 *   const okA = hasStar(prev, A) && hasStar(next, B);
 *   const okB = hasStar(prev, B) && hasStar(next, A);
 *   if (!okA && !okB) return;
 *
 * 抽取为通用函数后：
 *   - 单点验证（避免每个格局重复样板）
 *   - 易于扩展（如加方位、亮度过滤）
 *
 * @param chart 命盘
 * @param targetBranch 被夹宫位的地支索引
 * @param starA 第一颗星名
 * @param starB 第二颗星名
 * @returns 命中时返回 { prev, next, prevStar, nextStar }；未命中返回 null
 */
export function detectJiaMingPattern(
  chart: ZiweiChart,
  targetBranch: number,
  starA: string,
  starB: string,
): { prev: Palace; next: Palace; prevStar: string; nextStar: string } | null {
  const { prev, next } = getJiaPalaces(chart, targetBranch);
  if (!prev || !next) return null;
  const caseA = hasStar(prev, starA) && hasStar(next, starB);
  const caseB = hasStar(prev, starB) && hasStar(next, starA);
  if (!caseA && !caseB) return null;
  return {
    prev,
    next,
    prevStar: caseA ? starA : starB,
    nextStar: caseA ? starB : starA,
  };
}

// ────────────────── 会照力度区分 ──────────────────
export type MeetingStrength = 'same' | 'opposite' | 'trine' | 'none';

/** 判断星曜相对某宫位的会照力度
 *  - same: 同宫（100% 力度）
 *  - opposite: 对宫拱照（70% 力度）
 *  - trine: 三合拱照（50% 力度）
 *  - none: 无会照
 */
export function getMeetingStrength(chart: ZiweiChart, palaceBranch: number, starName: string): MeetingStrength {
  const targetBranch = ((palaceBranch % 12) + 12) % 12;
  const oppositeBranch = (targetBranch + 6) % 12;
  const trine1 = (targetBranch + 4) % 12;
  const trine2 = (targetBranch + 8) % 12;

  const targetPalace = getPalaceByBranch(chart, targetBranch);
  if (targetPalace && hasStar(targetPalace, starName)) return 'same';

  const oppositePalace = getPalaceByBranch(chart, oppositeBranch);
  if (oppositePalace && hasStar(oppositePalace, starName)) return 'opposite';

  const trine1Palace = getPalaceByBranch(chart, trine1);
  if (trine1Palace && hasStar(trine1Palace, starName)) return 'trine';
  const trine2Palace = getPalaceByBranch(chart, trine2);
  if (trine2Palace && hasStar(trine2Palace, starName)) return 'trine';

  return 'none';
}

/** 会照力度权重映射 */
export const MEETING_WEIGHT: Record<MeetingStrength, number> = {
  same: 1.0,
  opposite: 0.7,
  trine: 0.5,
  none: 0,
};

/** 判断星曜是否以指定力度会照某宫位（含同宫/对宫/三合） */
export function isStarMeeting(chart: ZiweiChart, palaceBranch: number, starName: string, minStrength: MeetingStrength = 'trine'): boolean {
  const strength = getMeetingStrength(chart, palaceBranch, starName);
  const minWeight = MEETING_WEIGHT[minStrength];
  return MEETING_WEIGHT[strength] >= minWeight;
}

// ────────────────── 命宫摘要 ──────────────────
export function getMingGongSummary(chart: ZiweiChart): {
  stars: string[];
  keywords: string[];
  nature: string;
} {
  const mingPalace = chart.palaces.find(p => p.branch === chart.mingGongBranch);
  if (!mingPalace) return { stars: [], keywords: [], nature: '' };

  const majorStars = mingPalace.stars.filter(s => s.type === 'major');
  const starNames = majorStars.map(s => s.name);

  const keywordMap: Record<string, string[]> = {
    '紫微': ['尊贵', '独立', '领导'],
    '天机': ['智慧', '机变', '善谋'],
    '太阳': ['阳刚', '官贵', '慷慨'],
    '武曲': ['财富', '刚毅', '果断'],
    '天同': ['温和', '享福', '随缘'],
    '廉贞': ['才艺', '桃花', '多变'],
    '天府': ['财库', '稳重', '保守'],
    '太阴': ['柔美', '财富', '细腻'],
    '贪狼': ['欲望', '桃花', '多才'],
    '巨门': ['善辩', '多思', '口才'],
    '天相': ['辅佐', '行政', '稳健'],
    '天梁': ['荫护', '医药', '长辈'],
    '七杀': ['将星', '果决', '孤克'],
    '破军': ['开创', '变动', '破旧'],
  };

  const natureMap: Record<string, string> = {
    '紫微': '帝王星', '天机': '智慧星', '太阳': '贵人星',
    '武曲': '财帛星', '天同': '福德星', '廉贞': '桃花星',
    '天府': '财库星', '太阴': '财富星', '贪狼': '桃花星',
    '巨门': '是非星', '天相': '印绶星', '天梁': '荫庇星',
    '七杀': '将帅星', '破军': '变动星',
  };

  const keywords = starNames.flatMap(n => keywordMap[n] ?? []).slice(0, 5);
  const nature = starNames.length > 0 ? (natureMap[starNames[0]] ?? '') : '空宫';

  return { stars: starNames, keywords, nature };
}
