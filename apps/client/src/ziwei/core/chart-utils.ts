/**
 * 紫微斗数共享工具函数 — 从 algorithm.ts 提取，供 algorithm.ts 和 horoscope.ts 共用。
 * 本文件不依赖 lunar-javascript，避免 horoscope.ts 被拖入主包。
 */

import { astro } from 'iztro';
import type { Star } from './types';
import { STAR_BRIGHTNESS } from './constants';
import { getSchoolConfig } from './school-config';

/** 对宫偏移量（地支索引差） */
export const OPPOSITE_BRANCH_OFFSET = 6;
/** 紫微斗数传统以寅宫为起点，与地支索引（子=0）的偏移 */
export const YIN_PALACE_OFFSET = 2;
/** 流年运限默认代表月（6月，避开节气交界） */
export const LIUNIAN_DEFAULT_MONTH = 5;
/** 流年/流月运限默认代表日 */
export const DEFAULT_DAY = 15;

/** 判断是否为闰年 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * 设置 iztro 全局配置：
 * - yearDivide: 'exact'     立春换年
 * - horoscopeDivide: 'exact' 节令换月（iztro 内部用此字段控制月支）
 */
let _iztroConfigured = false;
export function configureIztro() {
  if (_iztroConfigured) return;
  astro.config({
    yearDivide: 'exact',
    horoscopeDivide: 'exact',
  });
  _iztroConfigured = true;
}

// iztro zh-CN 宫位名归一化表：iztro 返回的宫名缺「宫」字（命宫除外），
// 且「交友」在 iztro 里叫「仆役」。统一归一化为带「宫」字的标准名。
const PALACE_NAME_NORMALIZE: Record<string, string> = {
  '命宫': '命宫',
  '兄弟': '兄弟宫',
  '夫妻': '夫妻宫',
  '子女': '子女宫',
  '财帛': '财帛宫',
  '疾厄': '疾厄宫',
  '迁移': '迁移宫',
  '仆役': '交友宫',
  '官禄': '官禄宫',
  '田宅': '田宅宫',
  '福德': '福德宫',
  '父母': '父母宫',
};

export function normalizePalaceName(name: string): string {
  return PALACE_NAME_NORMALIZE[name] ?? name;
}

/**
 * P3-22修复：按借入宫位重新评估借星亮度
 * 传统紫微斗数中，借星的亮度应按借入宫位（而非原宫位）评估，
 * 因为论断时星曜被视为"坐"在借入宫位。
 * 仅对主星重新计算（辅曜/吉星/煞星无亮度概念）。
 * 6级分类映射：miao→'庙'、wang→'旺'、li→'利'、ping→'平'、buli→'不'、xian→'陷'
 */
export function recalculateBorrowedBrightness(star: Star, targetBranch: number): Star {
  if (star.type !== 'major') return star;
  const brightnessTable = STAR_BRIGHTNESS[star.name];
  if (!brightnessTable) return star;
  const newBrightness = brightnessTable[targetBranch];
  if (!newBrightness) return star;
  const brightnessLabelMap: Record<string, string> = {
    miao: '庙',
    wang: '旺',
    li: '利',
    ping: '平',
    buli: '不',
    xian: '陷',
  };
  return {
    ...star,
    brightness: newBrightness as Star['brightness'],
    brightnessLabel: brightnessLabelMap[newBrightness] ?? star.brightnessLabel,
  };
}

/**
 * DESIGN2修复：根据当前流派借星策略过滤借入的星曜
 * - 'all': 借全部星曜（倪海厦体系默认）
 * - 'majorOnly': 仅借主星（中州派/飞星派）
 */
export function filterBorrowedStars(stars: Star[]): Star[] {
  const strategy = getSchoolConfig().borrowStarStrategy;
  if (strategy === 'majorOnly') {
    return stars.filter(s => s.type === 'major');
  }
  return stars;
}