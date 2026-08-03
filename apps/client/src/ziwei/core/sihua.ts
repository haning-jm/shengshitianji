/**
 * 四化工具模块 — 年干 / 大限宫干 / 流年干 / 流月干 四化映射
 *                + 宫干自化检测 + 来因宫追溯
 *
 * 倪海厦《天纪》体系核心：
 *   本命四化 = 出生年天干四化（静态基础）
 *   大限四化 = 大限宫**宫干**（非本命年干）的四化（十年动态）
 *   流年四化 = 当年年干的四化（一年动态）
 *   自化     = 某宫的宫干四化，其中被化星恰在本宫
 *   来因宫   = 某颗化星的"动力来源宫"——即宫干引发该化的宫位
 */

import type { ZiweiChart, Palace, SiHua } from './types';
import { SI_HUA_TABLE, STEMS, BRANCHES } from './constants';
import { Solar } from 'lunar-javascript';

// ─── 1) 由天干索引取四化四星 ───────────────────────────────────
/** 天干索引 0-9 → { 禄, 权, 科, 忌 } 对应星名 */
export function getSiHuaByStem(stemIndex: number): Record<SiHua, string> {
  const arr = SI_HUA_TABLE[stemIndex];
  if (!arr) return { 禄: '', 权: '', 科: '', 忌: '' };
  return { 禄: arr[0], 权: arr[1], 科: arr[2], 忌: arr[3] };
}

/** 星名 → 四化类型（由某天干确定） */
export function buildStarSiHuaMap(stemIndex: number): Record<string, SiHua> {
  const arr = SI_HUA_TABLE[stemIndex];
  if (!arr) return {};
  return { [arr[0]]: '禄', [arr[1]]: '权', [arr[2]]: '科', [arr[3]]: '忌' };
}

// ─── 2) 公历年 → 年柱天干索引 ──────────────────────────────────
/** 公历年份 → 年柱天干索引（0=甲, ... 9=癸） */
export function getYearStemIndex(year: number): number {
  return ((year - 4) % 10 + 10) % 10;
}

/** 公历年份 → 年柱地支索引（0=子, ... 11=亥） */
export function getYearBranchIndex(year: number): number {
  return ((year - 4) % 12 + 12) % 12;
}

// ─── 3) 大限四化：取大限宫的宫干（非本命年干）───────────────
/**
 * 大限宫干四化
 * @param chart 命盘
 * @param dxIndex 大限索引（chart.daXians[dxIndex]）
 * @returns 该大限的四化四星
 */
export function getDaXianSiHua(
  chart: ZiweiChart,
  dxIndex: number,
): { stemIndex: number; stemName: string; stemBranch: string; transforms: Record<SiHua, string> } | null {
  const dx = chart.daXians[dxIndex];
  if (!dx) return null;
  const dxPalace = chart.palaces.find(p => p.branch === dx.palaceBranch);
  if (!dxPalace) return null;
  const stemIndex = dxPalace.stem;
  return {
    stemIndex,
    stemName: STEMS[stemIndex] ?? '',
    stemBranch: `${STEMS[stemIndex] ?? ''}${BRANCHES[dxPalace.branch] ?? ''}`,
    transforms: getSiHuaByStem(stemIndex),
  };
}

// ─── 4) 流年四化 ──────────────────────────────────────────────
/**
 * 流年四化（年柱天干四化）
 *
 * 立春跨年处理：当提供 month/day 时，用 lunar-javascript 获取实际年柱，
 * 确保立春前（如1月）的流年四化用上一年天干（如2027年1月仍属丙午年→丙干四化）。
 * 未提供 month/day 时，用纯数学公式按公历年推算（适用于年中默认排盘）。
 *
 * @param year 公历年
 * @param month 公历月 (1-12)，可选——提供时按实际日期判定立春前后
 * @param day 公历日，可选
 */
export function getLiuNianSiHua(year: number, month?: number, day?: number): {
  stemIndex: number;
  stemName: string;
  stemBranch: string;
  transforms: Record<SiHua, string>;
} {
  let stemIndex: number;
  let branchIndex: number;
  if (month != null && day != null) {
    // 用 lunar-javascript 获取年柱（考虑立春换年）
    // ★用 getYearGanByLiChun（立春日换年，紫微斗数主流 + 与 iztro yearDivide:'exact' 一致），
    // 勿用 getYearGan()——它按正月初一换年（如2027春节2/6，2/4-2/5 会错成丙午年）
    const solar = Solar.fromYmd(year, month, day);
    const lunar = solar.getLunar();
    const yearGan = lunar.getYearGanByLiChun();
    const yearZhi = lunar.getYearZhiByLiChun();
    stemIndex = STEMS.indexOf(yearGan);
    branchIndex = BRANCHES.indexOf(yearZhi);
  } else {
    stemIndex = getYearStemIndex(year);
    branchIndex = getYearBranchIndex(year);
  }
  return {
    stemIndex,
    stemName: STEMS[stemIndex] ?? '',
    stemBranch: `${STEMS[stemIndex] ?? ''}${BRANCHES[branchIndex] ?? ''}`,
    transforms: getSiHuaByStem(stemIndex),
  };
}

// ─── 5) 流月四化（月柱天干，由年干 + 月序推） ───────────────
/**
 * 流月天干（五虎遁：甲己年起丙寅、乙庚年起戊寅、丙辛年起庚寅、丁壬年起壬寅、戊癸年起甲寅）
 *
 * 注意：五虎遁本质是节气月算法（寅月=立春至惊蛰）。
 * 此处使用 lunar-javascript 获取节气月，确保与立春换年一致。
 *
 * @param year 公历年
 * @param month 公历月 (1-12)
 * @param day 公历日（默认 15，按月中近似；节气交换日前后可能错位，调用方有具体日期时应传入）
 */
export function getLiuYueStemIndex(year: number, month: number, day: number = 15): number {
  // P0-2修复：使用 lunar-javascript 获取月柱天干，确保节气月正确
  // 五虎遁本质是节气月算法（寅月=立春至惊蛰），
  // 原实现用公历月近似会在立春（2月4-5日）前后出错，
  // 改用 lunar-javascript 精确计算月柱天干
  const solar = Solar.fromYmd(year, month, day);
  const lunar = solar.getLunar();
  const monthGan = lunar.getMonthGan();
  return STEMS.indexOf(monthGan);
}

export function getLiuYueSiHua(year: number, month: number, day: number = 15): {
  stemIndex: number;
  stemName: string;
  stemBranch: string;
  transforms: Record<SiHua, string>;
} {
  // P0-2修复：使用 lunar-javascript 获取月柱完整干支，确保节气月正确
  const solar = Solar.fromYmd(year, month, day);
  const lunar = solar.getLunar();
  const monthGan = lunar.getMonthGan();
  const monthZhi = lunar.getMonthZhi();
  const stemIndex = STEMS.indexOf(monthGan);
  return {
    stemIndex,
    stemName: monthGan,
    stemBranch: `${monthGan}${monthZhi}`,
    transforms: getSiHuaByStem(stemIndex),
  };
}

// ─── 5.1) 流日四化（日柱天干四化） ───────────────────────────
/**
 * 流日天干：通过日柱天干确定（使用 lunar-javascript 取节气一致的日柱）
 * @param year 公历年
 * @param month 公历月 (1-12)
 * @param day 公历日
 */
export function getLiuRiStemIndex(year: number, month: number, day: number): number {
  const solar = Solar.fromYmd(year, month, day);
  const lunar = solar.getLunar();
  const dayGan = lunar.getDayGan(); // 日柱天干，如 "甲"
  return STEMS.indexOf(dayGan);
}

export function getLiuRiSiHua(year: number, month: number, day: number): {
  stemIndex: number;
  stemName: string;
  stemBranch: string;
  transforms: Record<SiHua, string>;
} {
  // 使用 lunar-javascript 获取日柱完整干支，避免 AI 把日柱地支算错（如甲寅说成甲午）
  const solar = Solar.fromYmd(year, month, day);
  const lunar = solar.getLunar();
  const dayGan = lunar.getDayGan();
  const dayZhi = lunar.getDayZhi();
  const stemIndex = STEMS.indexOf(dayGan);
  return {
    stemIndex,
    stemName: dayGan,
    stemBranch: `${dayGan}${dayZhi}`,
    transforms: getSiHuaByStem(stemIndex),
  };
}

// ─── 5.2) 流时四化（时柱天干四化，五鼠遁） ───────────────────
/**
 * 流时天干（五鼠遁：日干决定子时天干）
 *   甲己日 → 甲子时起 (startStem=0)
 *   乙庚日 → 丙子时起 (startStem=2)
 *   丙辛日 → 戊子时起 (startStem=4)
 *   丁壬日 → 庚子时起 (startStem=6)
 *   戊癸日 → 壬子时起 (startStem=8)
 *
 * @param dayStemIndex 日柱天干索引 (0-9)
 * @param hourBranch 时辰地支索引 (0=子, 1=丑, ... 11=亥, 12=晚子时)
 */
export function getLiuShiStemIndex(dayStemIndex: number, hourBranch: number): number {
  const startStemOfZi: Record<number, number> = {
    0: 0, 5: 0,  // 甲己 → 甲
    1: 2, 6: 2,  // 乙庚 → 丙
    2: 4, 7: 4,  // 丙辛 → 戊
    3: 6, 8: 6,  // 丁壬 → 庚
    4: 8, 9: 8,  // 戊癸 → 壬
  };
  const ziStem = startStemOfZi[dayStemIndex] ?? 0;
  // 晚子时（hourBranch=12）按子时（0）计算五鼠遁
  const branchIndex = hourBranch >= 12 ? 0 : hourBranch;
  return (ziStem + branchIndex) % 10;
}

export function getLiuShiSiHua(
  year: number,
  month: number,
  day: number,
  hourBranch: number,
): {
  stemIndex: number;
  stemName: string;
  stemBranch: string;
  transforms: Record<SiHua, string>;
} {
  const dayStemIndex = getLiuRiStemIndex(year, month, day);
  const stemIndex = getLiuShiStemIndex(dayStemIndex, hourBranch);
  // 晚子时（hourBranch=12）按子时（0）取地支
  const branchIndex = hourBranch >= 12 ? 0 : hourBranch;
  return {
    stemIndex,
    stemName: STEMS[stemIndex] ?? '',
    stemBranch: `${STEMS[stemIndex] ?? ''}${BRANCHES[branchIndex] ?? ''}`,
    transforms: getSiHuaByStem(stemIndex),
  };
}

// ─── 6) 宫干自化检测 ──────────────────────────────────────────
/**
 * 自化：该宫宫干引发的四化，被化星恰在本宫
 * e.g. 宫干为甲（廉破武阳），如果本宫主星含"廉贞"，则该宫有"自化禄"
 */
export interface SelfSihua {
  siHua: SiHua;        // 禄/权/科/忌
  starName: string;    // 被化的星
}

export function detectSelfSihua(palace: Palace): SelfSihua[] {
  const transforms = getSiHuaByStem(palace.stem);
  const found: SelfSihua[] = [];
  const palaceStarNames = new Set(palace.stars.map(s => s.name));
  (['禄', '权', '科', '忌'] as SiHua[]).forEach(sh => {
    const starName = transforms[sh];
    if (starName && palaceStarNames.has(starName)) {
      found.push({ siHua: sh, starName });
    }
  });
  return found;
}

// ─── 7) 来因宫追溯 ────────────────────────────────────────────
/**
 * 来因宫：对某颗星某种化，追溯是哪个宫的宫干"飞"过来的
 *
 * 倪师体系常用：化忌的来因宫——化忌由哪个宫位的"宫干"引发，那个宫位就是问题的根源宫位
 *
 * @param chart 命盘
 * @param starName 被化的星名（如 "太阴"）
 * @param sihua  四化类型（如 "忌"）
 * @returns 引发该化的宫位数组（通常只有一个，但若多宫宫干相同可能多个）
 */
export function findIncomingPalaces(
  chart: ZiweiChart,
  starName: string,
  sihua: SiHua,
): Palace[] {
  const result: Palace[] = [];
  chart.palaces.forEach(p => {
    const transforms = getSiHuaByStem(p.stem);
    if (transforms[sihua] === starName) {
      result.push(p);
    }
  });
  return result;
}

/**
 * 批量计算盘面所有宫位的自化列表
 */
export function buildAllSelfSihua(chart: ZiweiChart): Record<number, SelfSihua[]> {
  const result: Record<number, SelfSihua[]> = {};
  chart.palaces.forEach(p => {
    const list = detectSelfSihua(p);
    if (list.length > 0) result[p.branch] = list;
  });
  return result;
}

// ─── 8) 综合覆盖（overlay）：多个四化层叠加后的效果 ──────────
/**
 * 生成某星名 → 多层四化的合成视图
 * 用于在宫位上同时显示：本命化 / 大限化 / 流年化
 * 优先级：本命 < 大限 < 流年（但都标出来）
 */
export interface SiHuaOverlay {
  native?: SiHua;    // 本命（年干）
  daXian?: SiHua;    // 大限
  liuNian?: SiHua;   // 流年
  liuYue?: SiHua;    // 流月
  liuRi?: SiHua;     // 流日
  liuShi?: SiHua;    // 流时
}

export function buildOverlayForStar(
  starName: string,
  nativeMap: Record<string, SiHua>,
  daXianMap?: Record<string, SiHua>,
  liuNianMap?: Record<string, SiHua>,
  liuYueMap?: Record<string, SiHua>,
  liuRiMap?: Record<string, SiHua>,
  liuShiMap?: Record<string, SiHua>,
): SiHuaOverlay {
  return {
    native: nativeMap[starName],
    daXian: daXianMap?.[starName],
    liuNian: liuNianMap?.[starName],
    liuYue: liuYueMap?.[starName],
    liuRi: liuRiMap?.[starName],
    liuShi: liuShiMap?.[starName],
  };
}
