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
import type { BirthInfo, LunarInfo, Star, Palace, DaXian, ZiweiChart, TimeScope, SiHua } from './types';
import { BRANCHES, STEMS, STAR_BRIGHTNESS } from './constants';
import { getSiHuaByStem, detectSelfSihua } from './sihua';
import { validateIztroOutput } from './iztro-validator';
import { getSchoolConfig } from './school-config';

// ─── 常量 ────────────────────────────────────────────────────────
/** 对宫偏移量（地支索引差） */
const OPPOSITE_BRANCH_OFFSET = 6;
/** 紫微斗数传统以寅宫为起点，与地支索引（子=0）的偏移 */
const YIN_PALACE_OFFSET = 2;
/** 流年运限默认代表月（6月，避开节气交界） */
const LIUNIAN_DEFAULT_MONTH = 5;
/** 流年/流月运限默认代表日 */
const DEFAULT_DAY = 15;

/**
 * P3-22修复：按借入宫位重新评估借星亮度
 * 传统紫微斗数中，借星的亮度应按借入宫位（而非原宫位）评估，
 * 因为论断时星曜被视为"坐"在借入宫位。
 * 仅对主星重新计算（辅曜/吉星/煞星无亮度概念）。
 * 6级分类映射：miao→'庙'、wang→'旺'、li→'利'、ping→'平'、buli→'不'、xian→'陷'
 */
function recalculateBorrowedBrightness(star: Star, targetBranch: number): Star {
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
function filterBorrowedStars(stars: Star[]): Star[] {
  const strategy = getSchoolConfig().borrowStarStrategy;
  if (strategy === 'majorOnly') {
    return stars.filter(s => s.type === 'major');
  }
  return stars;
}

/** 判断是否为闰年 */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * 设置 iztro 全局配置：
 * - yearDivide: 'exact'     立春换年
 * - horoscopeDivide: 'exact' 节令换月（iztro 内部用此字段控制月支）
 */
let _iztroConfigured = false;
function configureIztro() {
  if (_iztroConfigured) return;
  astro.config({
    yearDivide: 'exact',
    horoscopeDivide: 'exact',
  });
  _iztroConfigured = true;
}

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

function normalizePalaceName(name: string): string {
  return PALACE_NAME_NORMALIZE[name] ?? name;
}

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
  if (mingGongBranch < 0) console.warn('iztro 返回了未知的地支：earthlyBranchOfSoulPalace =', astrolabe.earthlyBranchOfSoulPalace);
  if (shenGongBranch < 0) console.warn('iztro 返回了未知的地支：earthlyBranchOfBodyPalace =', astrolabe.earthlyBranchOfBodyPalace);
  const wuxingJuName = astrolabe.fiveElementsClass as string;
  const wuxingJu = parseWuxingJu(wuxingJuName);

  // ── 紫微星位置 ──
  const ziweiPalace = palaces.find(p => p.stars.some(s => s.name === '紫微' && s.type === 'major'));
  if (!ziweiPalace) console.warn('排盘异常：紫微星未找到');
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
    console.warn('[iztro-validator] 验证过程异常', e);
  }

  return chart;
}

// ─── 生成本命盘以外的运限盘（大限/流年/流月/流日/流时）────────────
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
  // P2-15 注：本函数约 170 行，承担"目标日期构造 → scopeItem 解析 → 宫名旋转 →
  // 四化注入 → 流耀注入 → 借星重算"5 个步骤。理想拆分方案为抽出
  // buildTargetDate / injectMutagen / rotatePalaceNames / rebuildBorrowedStars
  // 4 个子函数，但函数内部数据流紧耦合（如 mutagenMap 在多处使用），
  // 拆分会引入大量参数透传且无独立单测价值，故本评估周期保持单函数实现。
  configureIztro();
  if (view === 'mingpan') return chart;

  const { birthInfo } = chart;
  const { year, month, day, hour, gender } = birthInfo;
  const iztroGender = gender === 'male' ? '男' : '女';
  // P0-1修复：运限盘也需处理晚子时（isLateZiShi → timeIndex=12）
  const baseTimeIndex = birthInfo.isLateZiShi ? 12 : hour;
  const astrolabe = astro.bySolar(`${year}-${month}-${day}`, baseTimeIndex, iztroGender, true, 'zh-CN');

  // 根据选择的时间维度构造一个落在该运限内的日期/时辰
  let targetDate: Date;
  let timeIndex = baseTimeIndex;

  if (view === 'daxian') {
    const dx = chart.daXians[params.daXianIndex];
    if (!dx) {
      // P2-10修复：静默失败时记录警告，便于排查
      console.warn(`generateHoroscopeChart: 大限索引 ${params.daXianIndex} 越界（共 ${chart.daXians.length} 个大限）`);
      return chart;
    }
    // 取该大限起始年龄对应的年份（nominal age 近似）
    // P1-6修复：统一使用公历年计算大限目标年份，避免农历年+公历月日混用导致偏差
    const dxYear = birthInfo.year + dx.startAge - 1;
    // 闰年保护：出生日2月29日且dxYear非闰年时取28日
    const dxDay = (birthInfo.month === 2 && birthInfo.day === 29 && !isLeapYear(dxYear)) ? 28 : birthInfo.day;
    targetDate = new Date(dxYear, Math.max(0, birthInfo.month - 1), dxDay);
  } else if (view === 'liunian') {
    targetDate = new Date(params.liunianYear, LIUNIAN_DEFAULT_MONTH, DEFAULT_DAY);
  } else if (view === 'liuyue') {
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, DEFAULT_DAY);
  } else if (view === 'liuri') {
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay);
  } else {
    // liushi
    targetDate = new Date(params.liunianYear, params.liuyueMonth - 1, params.liuriDay);
    timeIndex = params.liushiBranch;
  }

  const horoscope = astrolabe.horoscope(targetDate, timeIndex);
  const scopeKey = SCOPE_KEY_MAP[view];
  const scopeItem = horoscope[scopeKey];
  if (!scopeItem) {
    // P2-10修复：静默失败时记录警告
    console.warn(`generateHoroscopeChart: scopeItem 未找到（view=${view}）`);
    return chart;
  }

  // ── 运限盘核心逻辑 ──
  // iztro 的 horoscope.palace(name, scopeKey) 始终返回本命盘宫位，不会返回运限专属数据。
  // 运限盘的正确做法：
  //   1. 以本命盘12宫（按地支0-11排列）为基础
  //   2. 用 scopeItem.palaceNames 重新映射每个地支宫位的宫名（命宫/兄弟宫/...旋转）
  //   3. 注入运限流耀（scopeItem.stars[i]）到对应宫位
  //   4. 注入运限四化（scopeItem.mutagen）到对应星曜

  const scopePalaceNames = scopeItem.palaceNames as string[];
  const scopeStars = scopeItem.stars; // FunctionalStar[][] | undefined
  const scopeMutagen = scopeItem.mutagen as string[]; // [化禄星, 化权星, 化科星, 化忌星]
  const stemName = scopeItem.heavenlyStem as string;
  const stemIndex = STEMS.indexOf(stemName);

  // 构建运限四化映射：星名 → 四化类型
  // 本命四化在 toChartStar 阶段已注入；运限盘需额外注入对应层级的四化：
  // 大限四化 = 大限宫宫干四化，流年/流月/流日/流时 = 各自天干四化。
  const mutagenMap: Record<string, SiHua> = {};
  const siHuaTypes: SiHua[] = ['禄', '权', '科', '忌'];
  if (scopeMutagen && scopeMutagen.length === 4) {
    scopeMutagen.forEach((starName, i) => {
      if (starName) mutagenMap[starName] = siHuaTypes[i];
    });
  }

  // 以本命盘12宫为基础，重新映射宫名并注入运限数据
  // 注意：iztro 的 palaceNames / stars 索引以寅宫为 0（紫微斗数传统），
  // 而我们的 branchIndex 以子宫为 0，需要转换：palaceIndex = fixIndex(branchIndex - 2)
  const fixIndex = (idx: number, max = 12) => ((idx % max) + max) % max;
  const scopePalaces: Palace[] = chart.palaces.map((originPalace, branchIndex) => {
    const palaceIndex = fixIndex(branchIndex - YIN_PALACE_OFFSET);
    // 运限宫名旋转：scopePalaceNames[palaceIndex] 是该地支宫位在运限中的宫名
    const newPalaceName = normalizePalaceName(scopePalaceNames[palaceIndex] ?? originPalace.name);

    // 本命四化保持不变，运限四化注入独立字段 runtimeSiHua（不覆盖本命 siHua）
    const starsWithMutagen: Star[] = originPalace.stars.map(s => {
      if (mutagenMap[s.name]) {
        return { ...s, runtimeSiHua: mutagenMap[s.name] };
      }
      return s;
    });

    // 注入运限流耀
    const liuYaoStars: Star[] = [];
    if (scopeStars && scopeStars[palaceIndex]) {
      for (const fs of scopeStars[palaceIndex]) {
        const starName = (fs as { name: string }).name;
        const starType = (fs as { type: string }).type;
        // 映射 iztro 的 type 到我们的 type
        let mappedType: Star['type'] = 'minor';
        if (starType === 'soft' || starType === 'lucun' || starType === 'tianma' || starType === 'flower') {
          mappedType = 'lucky';
        } else if (starType === 'tough') {
          mappedType = 'sha';
        }
        // 流耀也可能有运限四化
        const siHua = mutagenMap[starName];
        liuYaoStars.push({ name: starName, type: mappedType, ...(siHua ? { siHua } : {}) });
      }
    }

    return {
      ...originPalace,
      name: newPalaceName,
      stars: [...starsWithMutagen, ...liuYaoStars],
      isMingGong: newPalaceName === '命宫',
      // 身宫是命主固定属性，运限盘旋转宫名时不能改变身宫标记
      isShenGong: originPalace.isShenGong,
      isCurrentDaXian: false,
    };
  });

  // 运限盘宫名旋转后，借对宫结构化字段需要重新计算
  // （原本命盘的空宫在运限中可能已有主星，原本命盘有主星的宫位也可能在运限中变空）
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
        // P3-22+DESIGN2修复：运限盘借星同样按流派策略过滤 + 按借入宫位重算亮度
        p.borrowedAllStars = filterBorrowedStars(oppPalace.stars)
          .map(s => recalculateBorrowedBrightness({ ...s }, p.branch));
      }
    } else {
      // 运限盘已有主星，清空借星字段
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
  // iztro 的 earthlyBranch 在不同运限里含义不同：
  // 大限/流年它是“命宫地支”；流月/流日/流时它是“月份/日子/时辰地支”。
  // 统一用 scopeItem.index（以寅宫为 0 的索引）换算出真实命宫地支，避免 AI 误判。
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
