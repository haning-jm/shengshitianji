/**
 * 紫微斗数排盘算法 — 基于 iztro 开源库
 * https://github.com/SylarLong/iztro
 *
 * 流派说明：当前排盘逻辑遵循倪海厦体系（nihaixia），
 *           借对宫全部星曜（borrowStarStrategy='all'，见下方借星逻辑）。
 *           流派切换架构见 ./school-config.ts，未来可按 config 字段分流。
 */

import { astro } from 'iztro';
import { Lunar, Solar } from 'lunar-javascript';
import type { BirthInfo, LunarInfo, Star, Palace, DaXian, ZiweiChart } from './types';
import { BRANCHES, STEMS } from './constants';
import { getSiHuaByStem, detectSelfSihua } from './sihua';
import { validateIztroOutput } from './iztro-validator';
import { logger } from '@/shared/utils/logger';
import {
  configureIztro, OPPOSITE_BRANCH_OFFSET,
  normalizePalaceName, recalculateBorrowedBrightness, filterBorrowedStars,
} from './chart-utils';

// ─── 常量与工具函数已移至 chart-utils.ts，运限盘逻辑已移至 horoscope.ts ──

// ─── 农历信息（兼容保留：排盘用，立春换年）────────────────────────
export function getLunarInfo(astrolabe: { rawDates?: { lunarDate: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeap: boolean; }; chineseDate: { yearly: [string, string]; monthly: [string, string]; daily: [string, string]; hourly: [string, string]; }; }; }): LunarInfo {
  const raw = astrolabe.rawDates;
  const lunar = raw?.lunarDate;
  const yearGz = raw?.chineseDate?.yearly ?? ['甲', '子'];
  return {
    lunarYear: lunar?.lunarYear ?? 0,
    lunarMonth: Math.abs(lunar?.lunarMonth ?? 1),
    lunarDay: lunar?.lunarDay ?? 1,
    yearStem: STEMS.indexOf(yearGz[0]),
    yearBranch: BRANCHES.indexOf(yearGz[1]),
    isLeapMonth: lunar?.isLeap ?? false,
  };
}

// ─── 显示用农历信息（按农历正月初一换年，与民间日历一致）──────────
export function getDisplayLunarInfo(birthInfo: BirthInfo): LunarInfo {
  const { year, month, day } = birthInfo;
  const solar = Solar.fromYmd(year, month, day);
  const lunar = solar.getLunar();
  const yearGan = lunar.getYearGan();
  const yearZhi = lunar.getYearZhi();
  return {
    lunarYear: lunar.getYear(),
    lunarMonth: Math.abs(lunar.getMonth()),
    lunarDay: lunar.getDay(),
    yearStem: STEMS.indexOf(yearGan),
    yearBranch: BRANCHES.indexOf(yearZhi),
    isLeapMonth: lunar.getMonth() < 0,
  };
}

// ─── 亮度映射 ────────────────────────────────────────────────────
// iztro 原始亮度全称（庙/旺/利/平/不/陷）直接映射为6级分类
function getBrightnessInfo(b?: string): { brightness: Star['brightness']; brightnessLabel?: string } {
  if (!b) return { brightness: 'ping' };
  const map: Record<string, Star['brightness']> = {
    '庙': 'miao', '旺': 'wang', '利': 'li', '平': 'ping', '不': 'buli', '陷': 'xian',
  };
  return { brightness: map[b] ?? 'ping', brightnessLabel: b };
}

// ─── 星曜类型映射 ────────────────────────────────────────────────
// 煞星：传统六煞
const SHA_STARS = new Set(['擎羊', '陀罗', '火星', '铃星', '地空', '地劫']);
// 传统吉星仅八颗：左辅右弼文昌文曲天魁天钺禄存天马
// 红鸾天喜为桃花星，三台八座等为杂曜辅曜，均非吉星
const LUCKY_STARS = new Set(['左辅', '右弼', '文昌', '文曲', '天魁', '天钺',
  '禄存', '天马']);

// 桃花星与辅曜：红鸾天喜咸池天姚为桃花星，归为 minor（辅曜）
const FORCE_MINOR_STARS = new Set([
  '红鸾', '天喜', '咸池', '天姚',
]);

// 杂曜（misc）：传统紫微斗数中的杂曜星，单列为 misc 分类
const MISC_STARS = new Set([
  '天刑', '天虚', '华盖', '孤辰', '寡宿', '蜚廉', '破碎', '阴煞',
  '天哭', '天使', '天伤', '大耗', '天厨', '封诰', '天巫', '天月', '年解',
  '三台', '八座', '台辅', '龙池', '凤阁', '恩光', '天贵', '天官', '天福',
  '天才', '天寿', '天德', '月德', '天空', '解神', '截路', '空亡', '旬空',
]);

function mapStarType(starName: string, iztroType: string): Star['type'] {
  if (SHA_STARS.has(starName)) return 'sha';
  if (LUCKY_STARS.has(starName)) return 'lucky';
  if (MISC_STARS.has(starName)) return 'misc';
  // 桃花星等仍归为 minor（辅曜）
  if (FORCE_MINOR_STARS.has(starName)) return 'minor';
  const t = (iztroType ?? '').toLowerCase();
  if (t === '主星' || t === 'major') return 'major';
  if (t === '煞星' || t === 'tough') return 'sha';
  if (t === '吉星' || t === 'soft' || t === '禄存' || t === '天马') return 'lucky';
  return 'minor';
}

// ─── 将 iztro 宫位对象映射为项目内 Palace 类型 ──────────────────
function mapIztroPalace(p: {
  name?: string;
  heavenlyStem?: string;
  earthlyBranch?: string;
  majorStars?: { name: string; type?: string; brightness?: string; mutagen?: string | null }[];
  minorStars?: { name: string; type?: string; brightness?: string; mutagen?: string | null }[];
  adjectiveStars?: { name: string; type?: string; brightness?: string; mutagen?: string | null }[];
  decadal?: { range: [number, number] };
  isBodyPalace?: boolean;
}, overrides?: Partial<Palace>): Palace {
  const branch = BRANCHES.indexOf(p.earthlyBranch as string);
  const stem = STEMS.indexOf(p.heavenlyStem as string);

  const allStars: Star[] = [
    ...(p.majorStars ?? []).map(s => {
      const { brightness, brightnessLabel } = getBrightnessInfo(s.brightness as string);
      return {
        name: s.name as string,
        type: 'major' as const,
        brightness,
        brightnessLabel,
        siHua: (s.mutagen as Star['siHua']) ?? undefined,
      };
    }),
    ...(p.minorStars ?? []).map(s => {
      const { brightness, brightnessLabel } = getBrightnessInfo(s.brightness as string);
      return {
        name: s.name as string,
        type: mapStarType(s.name as string, s.type as string),
        brightness,
        brightnessLabel,
        siHua: (s.mutagen as Star['siHua']) ?? undefined,
      };
    }),
    ...(p.adjectiveStars ?? []).map(s => {
      const { brightness, brightnessLabel } = getBrightnessInfo(s.brightness as string);
      return {
        name: s.name as string,
        type: 'minor' as const,
        brightness,
        brightnessLabel,
        siHua: (s.mutagen as Star['siHua']) ?? undefined,
      };
    }),
  ];

  const range = p.decadal?.range;
  // P1-7修复：地支/天干无法识别时抛错，而非静默降级为0（子宫/甲干）
  if (branch < 0) throw new Error(`排盘错误：宫位地支"${p.earthlyBranch}"无法识别`);
  if (stem < 0) throw new Error(`排盘错误：宫位天干"${p.heavenlyStem}"无法识别`);
  return {
    branch,
    stem,
    name: normalizePalaceName((p.name as string) ?? ''),
    stars: allStars,
    daXianAge: range ? ([range[0], range[1]] as [number, number]) : undefined,
    isMingGong: p.name === '命宫',
    isShenGong: p.isBodyPalace ?? false,
    isCurrentDaXian: false,
    ...overrides,
  };
}

// ─── 五行局名称 → 数字 ──────────────────────────────────────────
function parseWuxingJu(name: string): number {
  if (name.includes('二')) return 2;
  if (name.includes('三')) return 3;
  if (name.includes('四')) return 4;
  if (name.includes('五')) return 5;
  if (name.includes('六')) return 6;
  // P1-9修复：解析失败时抛错而非静默返回3（木三局会导致紫微星位置全错）
  throw new Error(`排盘错误：无法解析五行局名称"${name}"`);
}

// ─── 主函数：生成命盘 ────────────────────────────────────────────
export function generateChart(birthInfo: BirthInfo): ZiweiChart {
  configureIztro();
  const { year, month, day, hour, gender } = birthInfo;

  // 调用 iztro 排盘（已启用立春换年、节令换月）
  const solarDate = `${year}-${month}-${day}`;
  const iztroGender = gender === 'male' ? '男' : '女';
  // 晚子时（23:00-23:59）使用 timeIndex=12，iztro 内部处理日柱归属
  const timeIndex = birthInfo.isLateZiShi ? 12 : hour;
  const astrolabe = astro.bySolar(solarDate, timeIndex, iztroGender, true, 'zh-CN');

  // ── 组装十二宫，按地支 0-11 排序 ──
  const palaces: Palace[] = astrolabe.palaces
    .map(p => mapIztroPalace(p))
    .sort((a, b) => a.branch - b.branch);

  // ── 农历信息：排盘用立春换年，显示用农历正月初一 ──
  const lunarInfo = getLunarInfo(astrolabe);
  const displayLunarInfo = getDisplayLunarInfo(birthInfo);

  // ── 当前年龄，按虚岁计算（显示用农历正月初一，与民间日历一致）──
  const today = new Date();
  const currentLunarYear = Lunar.fromDate(today).getYear();
  const currentAge = currentLunarYear - displayLunarInfo.lunarYear + 1;

  palaces.forEach(p => {
    if (p.daXianAge && currentAge >= p.daXianAge[0] && currentAge <= p.daXianAge[1]) {
      p.isCurrentDaXian = true;
    }
  });

  // ── 借对宫结构化字段（完善版：借主星+辅曜+吉星+煞星+四化）──
  // P3-22修复：借星按借入宫位重新评估亮度
  // DESIGN2修复：根据流派借星策略过滤借入星曜
  palaces.forEach(p => {
    p.oppositeBranch = (p.branch + OPPOSITE_BRANCH_OFFSET) % 12;
    const mainStars = p.stars.filter(s => s.type === 'major');
    p.isEmpty = mainStars.length === 0;
    if (p.isEmpty) {
      const oppPalace = palaces.find(q => q.branch === p.oppositeBranch);
      if (oppPalace) {
        p.borrowedFromBranch = oppPalace.branch;
        p.borrowedFromName = oppPalace.name;
        // 借主星名列表（向后兼容）
        p.borrowedStars = oppPalace.stars.filter(s => s.type === 'major').map(s => s.name);
        // 借星：按流派策略过滤 + 按借入宫位重算亮度
        p.borrowedAllStars = filterBorrowedStars(oppPalace.stars)
          .map(s => recalculateBorrowedBrightness({ ...s }, p.branch));
      }
    }
  });

  // ── 关键宫支 ──
  const mingGongBranch = BRANCHES.indexOf(astrolabe.earthlyBranchOfSoulPalace as string);
  const shenGongBranch = BRANCHES.indexOf(astrolabe.earthlyBranchOfBodyPalace as string);
  if (mingGongBranch < 0) logger.warn('iztro 返回了未知的地支：earthlyBranchOfSoulPalace =', astrolabe.earthlyBranchOfSoulPalace);
  if (shenGongBranch < 0) logger.warn('iztro 返回了未知的地支：earthlyBranchOfBodyPalace =', astrolabe.earthlyBranchOfBodyPalace);
  const wuxingJuName = astrolabe.fiveElementsClass as string;
  const wuxingJu = parseWuxingJu(wuxingJuName);

  // ── 紫微星位置 ──
  const ziweiPalace = palaces.find(p => p.stars.some(s => s.name === '紫微' && s.type === 'major'));
  if (!ziweiPalace) logger.warn('排盘异常：紫微星未找到');
  const ziweiPos = ziweiPalace?.branch ?? 0;

  // ── 大限数组（兼容模式：年干四化为基准 + 大限宫干四化为叠加层）──
  const daXians: DaXian[] = palaces
    .filter(p => p.daXianAge)
    .sort((a, b) => a.daXianAge![0] - b.daXianAge![0])
    .map(p => {
      const stemIndex = p.stem;
      const stemName = STEMS[stemIndex] ?? '';
      const transforms = getSiHuaByStem(stemIndex);
      return {
        startAge: p.daXianAge![0],
        endAge: p.daXianAge![1],
        palaceBranch: p.branch,
        palaceName: p.name,
        stemIndex,
        stemName,
        siHua: transforms,
      };
    });

  // ── 宫干自化检测（兼容模式：辅助参考层）──
  palaces.forEach(p => {
    const selfList = detectSelfSihua(p);
    if (selfList.length > 0) {
      p.selfSihua = selfList;
    }
  });

  const currentDaXianIndex = daXians.findIndex(
    dx => currentAge >= dx.startAge && currentAge <= dx.endAge,
  );

  const chart: ZiweiChart = {
    birthInfo,
    lunarInfo,
    displayLunarInfo,
    mingGongBranch: mingGongBranch >= 0 ? mingGongBranch : 0,
    shenGongBranch: shenGongBranch >= 0 ? shenGongBranch : 0,
    wuxingJu,
    wuxingJuName,
    ziweiPos,
    palaces,
    daXians,
    currentAge,
    // P2-18 修复：命盘 schema 版本号，供未来字段迁移与兼容判定
    version: '1.0',
    currentDaXianIndex,
    scopeInfo: {
      view: 'mingpan',
      name: '本命',
      stemIndex: lunarInfo.yearStem,
      stemName: STEMS[lunarInfo.yearStem] ?? '',
      label: '本命盘',
    },
  };

  // ── iztro 黑盒验证层（P3-19）：仅 warn 不阻断 ──
  try {
    validateIztroOutput(chart);
  } catch (e) {
    logger.warn('[iztro-validator] 验证过程异常', e);
  }

  return chart;
}

// ─── 兼容旧数据：反序列化时补全 displayLunarInfo ─────────────────
export function normalizeChart(chart: ZiweiChart): ZiweiChart {
  // P2-18 修复：旧命盘可能缺少 displayLunarInfo 或 version，迁移补全
  const hasDisplay = Boolean(chart.displayLunarInfo);
  const hasVersion = Boolean(chart.version);
  if (hasDisplay && hasVersion) return chart;
  return {
    ...chart,
    displayLunarInfo: chart.displayLunarInfo ?? getDisplayLunarInfo(chart.birthInfo),
    version: chart.version ?? '1.0',
  };
}