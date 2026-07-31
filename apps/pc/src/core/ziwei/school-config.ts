/**
 * 流派配置模块（P3-20 / P3-21 完善）
 *
 * 紫微斗数有三大流派：
 *   - nihaixia (倪海厦体系)：当前默认，三合派 + 完整星系 + 借对宫全部星曜
 *   - zhongzhou (中州派)：仅借主星、四化偏向"星辰本义"（架构已就位，差分实现）
 *   - feixing  (飞星派)：飞星四化体系（架构已就位，差分实现）
 *
 * 当前所有排盘逻辑仍走倪海厦体系（见 algorithm.ts），
 * 本模块提供：
 *   1) 全局流派切换：setCurrentSchool/getCurrentSchool
 *   2) 配置读取：getSchoolConfig() → 返回当前流派完整配置
 *   3) 四化表版本路由：getActiveSiHuaTable() → 按 siHuaTableVersion 返回 SI_HUA_TABLE 实例
 *
 * 流派扩展步骤（落地新流派）：
 *   1) 在 SCHOOL_CONFIGS 中将对应流派 enabled 改为 true
 *   2) 在 algorithm.ts 中按 borrowStarStrategy/selfSihuaMode 字段分流
 *   3) 若四化表有差异，在 constants.ts 中新增 MODERN_SI_HUA_TABLE 并在 getActiveSiHuaTable 中分支
 */

import { SI_HUA_TABLE } from './constants';
import type { SiHua } from './types';

export type School = 'nihaixia' | 'zhongzhou' | 'feixing';

/** 借对宫星曜策略 */
export type BorrowStarStrategy = 'all' | 'majorOnly';

/** 四化表版本 */
export type SiHuaTableVersion = 'classic' | 'modern';

/** 自化模式 */
export type SelfSihuaMode = 'palaceStem' | 'yearStem';

export interface SchoolConfig {
  id: School;
  name: string;
  description: string;
  /** 借对宫星曜策略：all=主星+辅曜+吉星+煞星，majorOnly=仅主星 */
  borrowStarStrategy: BorrowStarStrategy;
  /** 四化表版本 */
  siHuaTableVersion: SiHuaTableVersion;
  /** 自化模式：palaceStem=宫干自化，yearStem=年干自化 */
  selfSihuaMode: SelfSihuaMode;
  /** 是否启用 */
  enabled: boolean;
}

export const SCHOOL_CONFIGS: Record<School, SchoolConfig> = {
  nihaixia: {
    id: 'nihaixia',
    name: '倪海厦体系',
    description: '三合派 + 完整星系 + 借对宫全部星曜（当前默认）',
    // 与 algorithm.ts 借对宫逻辑一致（borrowedAllStars = oppPalace.stars.map(...)）
    borrowStarStrategy: 'all',
    siHuaTableVersion: 'classic',
    selfSihuaMode: 'palaceStem',
    enabled: true,
  },
  zhongzhou: {
    id: 'zhongzhou',
    name: '中州派',
    // P3-21 修复：中州派核心差异——借星只借主星、自化仍用宫干、四化表沿用经典
    description: '中州派：仅借主星 + 宫干自化 + 经典四化表（架构已就位，差分实现）',
    borrowStarStrategy: 'majorOnly',
    siHuaTableVersion: 'classic',
    selfSihuaMode: 'palaceStem',
    // 注意：UI 允许切换但排盘层差异未启用；enabled=false 表示"主算法不切换路径"
    enabled: false,
  },
  feixing: {
    id: 'feixing',
    name: '飞星派',
    // P3-21 修复：飞星派核心差异——四化表现代版、自化用年干、借星只借主星
    description: '飞星派：仅借主星 + 年干自化 + 现代四化表（架构已就位，差分实现）',
    borrowStarStrategy: 'majorOnly',
    siHuaTableVersion: 'modern',
    selfSihuaMode: 'yearStem',
    enabled: false,
  },
};

let _currentSchool: School = 'nihaixia';

export function getCurrentSchool(): School {
  return _currentSchool;
}

export function setCurrentSchool(s: School): void {
  _currentSchool = s;
}

export function getSchoolConfig(): SchoolConfig {
  return SCHOOL_CONFIGS[_currentSchool];
}

/**
 * P3-21 修复：四化表路由——按当前流派的 siHuaTableVersion 字段返回对应的 SI_HUA_TABLE。
 *
 * 当前所有流派的四化表内容相同（均用经典版），但通过此函数集中入口，
 * 未来若"现代版"四化表有差异，只需在 constants.ts 中新增并在此分支返回。
 *
 * @returns 当前流派激活的四化表（同 SI_HUA_TABLE 结构）
 */
export function getActiveSiHuaTable(): Record<number, [string, string, string, string]> {
  const cfg = getSchoolConfig();
  // 所有版本目前均使用经典四化表；保留分支以便扩展
  if (cfg.siHuaTableVersion === 'modern') {
    // TODO: 接入 MODERN_SI_HUA_TABLE（待飞星派差分实现时新增）
    return SI_HUA_TABLE;
  }
  return SI_HUA_TABLE;
}

/**
 * P3-21 修复：按当前流派的四化表取四化四星
 * @param stemIndex 天干索引 0-9
 */
export function getSiHuaByStemForCurrentSchool(
  stemIndex: number,
): Record<SiHua, string> {
  const arr = getActiveSiHuaTable()[stemIndex];
  if (!arr) return { 禄: '', 权: '', 科: '', 忌: '' };
  return { 禄: arr[0], 权: arr[1], 科: arr[2], 忌: arr[3] };
}
