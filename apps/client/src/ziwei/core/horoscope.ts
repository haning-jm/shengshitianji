/**
 * 紫微斗数运限盘生成 — 从 algorithm.ts 提取，独立文件以避免静态导入 algorithm.ts
 * 导致 iztro + lunar-javascript 全部打入主包。
 */

import { astro } from 'iztro';
import { Solar } from 'lunar-javascript';
import type { ZiweiChart, TimeScope, SiHua, Star, Palace } from './types';
import { STEMS, BRANCHES } from './constants';
import {
  configureIztro, isLeapYear, OPPOSITE_BRANCH_OFFSET, YIN_PALACE_OFFSET,
  normalizePalaceName,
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

/** 由大限起始虚岁反推起运公历年（与 iztro nominalAge=农历年差+1 对齐）。
 *  勿直接用 birthYear + startAge - 1：出生在公历1月~春节窗口者，该公历近似会使
 *  iztro 按 targetDate 算出的虚岁为 startAge±1，大限盘旋转到相邻十年区间、与四化表错位。
 *  算法：目标农历年=出生农历年+startAge-1 → 以该公历年生日为探针校准春节窗口。 */
function daXianStartSolarYear(birthYear: number, birthMonth: number, birthDay: number, startAge: number): number {
  let birthLunarYear: number;
  try {
    birthLunarYear = Solar.fromYmd(birthYear, birthMonth, birthDay).getLunar().getYear();
  } catch {
    return birthYear + startAge - 1; // 兜底公历近似
  }
  const targetLunarYear = birthLunarYear + startAge - 1;
  try {
    // 探针：目标农历年近似对应的公历生日（2/29 非闰年取 2/28），其农历年若仍小于
    // 目标农历年（生日落在春节前），则起运公历年顺延一年。
    const probeDay = (birthMonth === 2 && birthDay === 29 && !isLeapYear(targetLunarYear)) ? 28 : birthDay;
    const probeLunarYear = Solar.fromYmd(targetLunarYear, birthMonth, probeDay).getLunar().getYear();
    return probeLunarYear >= targetLunarYear ? targetLunarYear : targetLunarYear + 1;
  } catch {
    return targetLunarYear;
  }
}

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
    const dxYear = daXianStartSolarYear(birthInfo.year, birthInfo.month, birthInfo.day, dx.startAge);
    const dxDay = (birthInfo.month === 2 && birthInfo.day === 29 && !isLeapYear(dxYear)) ? 28 : birthInfo.day;
    // 大限盘 targetDate 同样取当天 12:00，统一节气判定时刻
    targetDate = new Date(dxYear, Math.max(0, birthInfo.month - 1), dxDay, 12);
  } else if (view === 'liunian') {
    // 流年盘 targetDate：使用问题中的实际月日（如已解析或从 state 回退），
    // 确保 iztro yearDivide:'exact' 能正确判定立春前后年份
    // （如"2027年1月"立春前→iztro 自动用丙午年排盘，而非丁未年）。
    // ★时刻取当天 12:00：与前端 getLiuXxxSiHua 的 Solar.fromYmd（内部 12:00）
    // 对齐，否则节气交日（如芒种 6/6 凌晨交节）00:00 会判上月、12:00 判本月，
    // 造成月盘天干与四化表干支错配。
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay, 12);
  } else if (view === 'liuyue') {
    // 流月盘 targetDate 用 params.liuriDay（与流月四化的节气月锚点一致），
    // 避免用户指定节气交日前的日期（如"2026年5月3日"立夏前）时：
    // 月盘天干按 15 日算成巳月(乙)，而四化表按 3 日算成辰月(甲辰)，干支错配。
    // 用户未指定日时 liuriDay 默认15（月中近似），语义不变。
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay, 12);
  } else if (view === 'liuri') {
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay, 12);
  } else {
    // 流时盘：targetDate 时刻设为用户时辰中点（timeIndex*2，晚子时23:00）。
    // 原因：iztro horoscope() 内部 `timeIndex || convertTimeIndex` 会把子时(0)吞掉，
    // 回退成 targetDate 时刻的时辰——若 targetDate 固定 12:00 则流时盘恒为午时盘，
    // 与用户所问时辰（四化表）错配。取时辰中点可绕过吞没并保证 hourly 天干/命宫正确。
    const hourOfIndex = params.liushiBranch === 12 ? 23 : params.liushiBranch * 2;
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay, hourOfIndex);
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