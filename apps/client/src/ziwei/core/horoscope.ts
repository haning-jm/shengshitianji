/**
 * 紫微斗数运限盘生成 — 从 algorithm.ts 提取，独立文件以避免静态导入 algorithm.ts
 * 导致 iztro + lunar-javascript 全部打入主包。
 */

import { astro } from 'iztro';
import type { ZiweiChart, TimeScope, SiHua, Star, Palace } from './types';
import { STEMS, BRANCHES } from './constants';
import {
  configureIztro, isLeapYear, OPPOSITE_BRANCH_OFFSET, YIN_PALACE_OFFSET,
  LIUNIAN_DEFAULT_MONTH, DEFAULT_DAY, normalizePalaceName,
  recalculateBorrowedBrightness, filterBorrowedStars,
} from './chart-utils';
import { logger } from '@/shared/utils/logger';

export interface HoroscopeParams {
  daXianIndex: number;
  liunianYear: number;
  liuyueMonth: number;
  liuriDay: number;
  liushiBranch: number;
}

const SCOPE_KEY_MAP: Record<Exclude<TimeScope, 'mingpan'>, 'decadal' | 'yearly' | 'monthly' | 'daily' | 'hourly'> = {
  daxian: 'decadal',
  liunian: 'yearly',
  liuyue: 'monthly',
  liuri: 'daily',
  liushi: 'hourly',
};

export function generateHoroscopeChart(chart: ZiweiChart, view: TimeScope, params: HoroscopeParams): ZiweiChart {
  configureIztro();
  if (view === 'mingpan') return chart;

  const { birthInfo } = chart;
  const { year, month, day, hour, gender } = birthInfo;
  const iztroGender = gender === 'male' ? '男' : '女';
  const baseTimeIndex = birthInfo.isLateZiShi ? 12 : hour;
  const astrolabe = astro.bySolar(`${year}-${month}-${day}`, baseTimeIndex, iztroGender, true, 'zh-CN');

  let targetDate: Date;
  let timeIndex = baseTimeIndex;

  if (view === 'daxian') {
    const dx = chart.daXians[params.daXianIndex];
    if (!dx) {
      logger.warn(`generateHoroscopeChart: 大限索引 ${params.daXianIndex} 越界（共 ${chart.daXians.length} 个大限）`);
      return chart;
    }
    const dxYear = birthInfo.year + dx.startAge - 1;
    const dxDay = (birthInfo.month === 2 && birthInfo.day === 29 && !isLeapYear(dxYear)) ? 28 : birthInfo.day;
    targetDate = new Date(dxYear, Math.max(0, birthInfo.month - 1), dxDay);
  } else if (view === 'liunian') {
    targetDate = new Date(params.liunianYear, LIUNIAN_DEFAULT_MONTH, DEFAULT_DAY);
  } else if (view === 'liuyue') {
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, DEFAULT_DAY);
  } else if (view === 'liuri') {
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay);
  } else {
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay);
    timeIndex = params.liushiBranch;
  }

  const horoscope = astrolabe.horoscope(targetDate, timeIndex);
  const scopeKey = SCOPE_KEY_MAP[view];
  const scopeItem = horoscope[scopeKey];
  if (!scopeItem) {
    logger.warn(`generateHoroscopeChart: scopeItem 未找到（view=${view}）`);
    return chart;
  }

  const scopePalaceNames = scopeItem.palaceNames as string[];
  const scopeStars = scopeItem.stars;
  const scopeMutagen = scopeItem.mutagen as string[];
  const stemName = scopeItem.heavenlyStem as string;
  const stemIndex = STEMS.indexOf(stemName);

  const mutagenMap: Record<string, SiHua> = {};
  const siHuaTypes: SiHua[] = ['禄', '权', '科', '忌'];
  if (scopeMutagen && scopeMutagen.length === 4) {
    scopeMutagen.forEach((starName, i) => {
      if (starName) mutagenMap[starName] = siHuaTypes[i];
    });
  }

  const fixIndex = (idx: number, max = 12) => ((idx % max) + max) % max;
  const scopePalaces: Palace[] = chart.palaces.map((originPalace, branchIndex) => {
    const palaceIndex = fixIndex(branchIndex - YIN_PALACE_OFFSET);
    const newPalaceName = normalizePalaceName(scopePalaceNames[palaceIndex] ?? originPalace.name);

    const starsWithMutagen: Star[] = originPalace.stars.map(s => {
      if (mutagenMap[s.name]) {
        return { ...s, runtimeSiHua: mutagenMap[s.name] };
      }
      return s;
    });

    const liuYaoStars: Star[] = [];
    if (scopeStars && scopeStars[palaceIndex]) {
      for (const fs of scopeStars[palaceIndex]) {
        const starName = (fs as { name: string }).name;
        const starType = (fs as { type: string }).type;
        let mappedType: Star['type'] = 'minor';
        if (starType === 'soft' || starType === 'lucun' || starType === 'tianma' || starType === 'flower') {
          mappedType = 'lucky';
        } else if (starType === 'tough') {
          mappedType = 'sha';
        }
        const siHua = mutagenMap[starName];
        liuYaoStars.push({ name: starName, type: mappedType, ...(siHua ? { siHua } : {}) });
      }
    }

    return {
      ...originPalace,
      name: newPalaceName,
      stars: [...starsWithMutagen, ...liuYaoStars],
      isMingGong: newPalaceName === '命宫',
      isShenGong: originPalace.isShenGong,
      isCurrentDaXian: false,
    };
  });

  scopePalaces.forEach(p => {
    p.oppositeBranch = (p.branch + OPPOSITE_BRANCH_OFFSET) % 12;
    const mainStars = p.stars.filter(s => s.type === 'major');
    p.isEmpty = mainStars.length === 0;
    if (p.isEmpty) {
      const oppPalace = scopePalaces.find(q => q.branch === p.oppositeBranch);
      if (oppPalace) {
        p.borrowedFromBranch = oppPalace.branch;
        p.borrowedFromName = oppPalace.name;
        p.borrowedStars = oppPalace.stars.filter(s => s.type === 'major').map(s => s.name);
        p.borrowedAllStars = filterBorrowedStars(oppPalace.stars)
          .map(s => recalculateBorrowedBrightness({ ...s }, p.branch));
      }
    } else {
      p.borrowedFromBranch = undefined;
      p.borrowedFromName = undefined;
      p.borrowedStars = undefined;
      p.borrowedAllStars = undefined;
    }
  });

  const mingGongPalace = scopePalaces.find(p => p.isMingGong);
  const shenGongPalace = scopePalaces.find(p => p.isShenGong);
  const ziweiPalace = scopePalaces.find(p => p.stars.some(s => s.name === '紫微' && s.type === 'major'));

  return {
    birthInfo: chart.birthInfo,
    lunarInfo: chart.lunarInfo,
    displayLunarInfo: chart.displayLunarInfo,
    mingGongBranch: mingGongPalace?.branch ?? chart.mingGongBranch,
    shenGongBranch: shenGongPalace?.branch ?? chart.shenGongBranch,
    wuxingJu: chart.wuxingJu,
    wuxingJuName: chart.wuxingJuName,
    ziweiPos: ziweiPalace?.branch ?? chart.ziweiPos,
    palaces: scopePalaces,
    daXians: chart.daXians,
    currentAge: chart.currentAge,
    currentDaXianIndex: chart.currentDaXianIndex,
    scopeInfo: {
      view,
      name: scopeItem.name as string,
      stemIndex,
      stemName,
      label: getScopeLabel(view, scopeItem, params),
    },
  };
}

function getScopeLabel(
  view: TimeScope,
  scopeItem: { name: string; earthlyBranch: string; index: number },
  params: HoroscopeParams,
): string {
  const mingBranch = BRANCHES[(scopeItem.index + YIN_PALACE_OFFSET) % 12];
  switch (view) {
    case 'daxian':
      return `${scopeItem.name} ${mingBranch}宫`;
    case 'liunian':
      return `${params.liunianYear}年 ${mingBranch}宫`;
    case 'liuyue':
      return `${params.liunianYear}年${params.liuyueMonth}月 ${mingBranch}宫（流月命宫）`;
    case 'liuri':
      return `${params.liunianYear}年${params.liuyueMonth}月${params.liuriDay}日 ${mingBranch}宫（流日命宫）`;
    case 'liushi':
      return `${params.liunianYear}年${params.liuyueMonth}月${params.liuriDay}日 ${mingBranch}宫（流时命宫）`;
    default:
      return scopeItem.name;
  }
}