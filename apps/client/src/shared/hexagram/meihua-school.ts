// src/core/hexagram/meihua-school.ts
// 梅花易数古法体用派计算逻辑
// @deprecated 自 Phase 4-8 起，体用/旺衰/互卦/变卦/类象逻辑已迁移至 @/meihua/core/interpretation/
// 本文件保留向后兼容，新代码请使用 @/meihua/core 模块

import type { SixtyFourDiagram } from './consts';
import type { LunarInfo } from './types';
import { isSheng, isKe } from '@/meihua/core/foundation/utils';

// ==================== 流派类型 ====================
export type MeihuaSchool = 'guti';

// ==================== 体用判断 ====================
// 梅花易数：动爻所在卦为「用卦」，不动爻所在卦为「体卦」
// 动爻在 0-2（下卦）→ 下卦为用，上卦为体
// 动爻在 3-5（上卦）→ 上卦为用，下卦为体
export function getTiYong(symbols: number[], mainDiagram: SixtyFourDiagram) {
  const movingIndex = symbols.findIndex(s => s === 6 || s === 9);
  const tiIsUpper = movingIndex < 3;
  const ti = tiIsUpper ? mainDiagram.top : mainDiagram.bottom;
  const yong = tiIsUpper ? mainDiagram.bottom : mainDiagram.top;

  const tiElement = ti.element.name;
  const yongElement = yong.element.name;

  let relation: string;
  if (tiElement === yongElement) {
    relation = '比和（吉）';
  } else if (isSheng(yongElement, tiElement)) {
    relation = '用生体（吉）';
  } else if (isKe(tiElement, yongElement)) {
    relation = '体克用（中吉）';
  } else if (isSheng(tiElement, yongElement)) {
    relation = '体生用（泄气）';
  } else {
    relation = '用克体（凶）';
  }

  return {
    tiElement,
    yongElement,
    tiName: ti.name,
    yongName: yong.name,
    relation,
  };
}

// ==================== 四季卦气旺衰 ====================
// 月支 → 季节 → 五行旺衰
const MONTH_SEASON: Record<string, { season: string; wang: string; xiang: string; xiu: string; qiu: string; si: string }> = {
  '寅': { season: '春', wang: '木', xiang: '火', xiu: '水', qiu: '金', si: '土' },
  '卯': { season: '春', wang: '木', xiang: '火', xiu: '水', qiu: '金', si: '土' },
  '辰': { season: '春末', wang: '土', xiang: '金', xiu: '火', qiu: '木', si: '水' },
  '巳': { season: '夏', wang: '火', xiang: '土', xiu: '木', qiu: '水', si: '金' },
  '午': { season: '夏', wang: '火', xiang: '土', xiu: '木', qiu: '水', si: '金' },
  '未': { season: '夏末', wang: '土', xiang: '金', xiu: '火', qiu: '木', si: '水' },
  '申': { season: '秋', wang: '金', xiang: '水', xiu: '土', qiu: '火', si: '木' },
  '酉': { season: '秋', wang: '金', xiang: '水', xiu: '土', qiu: '火', si: '木' },
  '戌': { season: '秋末', wang: '土', xiang: '金', xiu: '火', qiu: '木', si: '水' },
  '亥': { season: '冬', wang: '水', xiang: '木', xiu: '金', qiu: '土', si: '火' },
  '子': { season: '冬', wang: '水', xiang: '木', xiu: '金', qiu: '土', si: '火' },
  '丑': { season: '冬末', wang: '土', xiang: '金', xiu: '火', qiu: '木', si: '水' },
};

function getWangShuai(element: string, seasonInfo: typeof MONTH_SEASON[string]): string {
  if (seasonInfo.wang === element) return '旺';
  if (seasonInfo.xiang === element) return '相';
  if (seasonInfo.xiu === element) return '休';
  if (seasonInfo.qiu === element) return '囚';
  if (seasonInfo.si === element) return '死';
  return '平';
}

export function getSeasonQi(monthBranch: string, tiElement: string, yongElement: string) {
  const info = MONTH_SEASON[monthBranch];
  if (!info) return { season: '未知', tiWangShuai: '平', yongWangShuai: '平' };
  return {
    season: info.season,
    tiWangShuai: getWangShuai(tiElement, info),
    yongWangShuai: getWangShuai(yongElement, info),
  };
}

// ==================== 古法体用派结果 ====================
export interface GutiSchoolResult {
  tiYong: ReturnType<typeof getTiYong>;
  seasonQi: ReturnType<typeof getSeasonQi>;
  conclusion: string;
}

export function calcGutiSchool(symbols: number[], mainDiagram: SixtyFourDiagram, lunarInfo: LunarInfo): GutiSchoolResult {
  const tiYong = getTiYong(symbols, mainDiagram);
  const seasonQi = getSeasonQi(lunarInfo.monthBranch, tiYong.tiElement, tiYong.yongElement);

  const conclusion = [
    `体卦${tiYong.tiName}（${tiYong.tiElement}）在${seasonQi.season}季${seasonQi.tiWangShuai}，`,
    `用卦${tiYong.yongName}（${tiYong.yongElement}）${seasonQi.yongWangShuai}。`,
    `体用关系：${tiYong.relation}。`,
  ].join('');

  return { tiYong, seasonQi, conclusion };
}