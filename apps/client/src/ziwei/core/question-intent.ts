/**
 * 问题意图识别模块（仅识别时间粒度，不做命理判断）
 *
 * 只解析用户问题中的时间词（年份/月份/日期/时辰），按粒度决定叠加层数。
 * 主题识别与"该看哪些宫"的命理判断全部交给服务端 AI——客户端给大模型完整
 * 十二宫数据，大模型自行根据问题聚焦对应宫位，不在客户端硬编码命理规则。
 *
 * 叠加层数规则（按粒度完整叠加，不跳中间层——每层四化与宫位都是命理信号）：
 *   无时间词 → 2 层（本命 + 当前大限）；问大限/十年 → 2 层；
 *   问年份 → 3 层(本命+大限+流年)；问月份 → 4 层；问日期 → 5 层；问时辰 → 6 层。
 *   泛指"流年"默认当前年。6 层叠加靠服务端分步推理链防混乱。
 *
 * 职责分离：排盘是确定性算法（代码完成），本模块只做"问到哪一层"的时间粒度识别，
 * 不排盘、不算四化、不映射主题宫位。实际各层盘由调用方用 generateHoroscopeChart 生成。
 */
import type { ZiweiChart, TimeView, DaXian } from './types';
import type { HoroscopeParams } from './horoscope';
import { STEMS, BRANCHES } from './constants';
import { Lunar, Solar } from 'lunar-javascript';

export interface QuestionIntent {
  /** 按顺序排列的运限层，从本命到最细粒度。如 ['mingpan','daxian','liunian'] */
  layers: TimeView[];
  /** 各层排盘所需参数（已根据问题解析结果填充，未指定项回退当前 store 状态） */
  params: HoroscopeParams;
  /** 问题粒度（决定叠加层数） */
  granularity: 'none' | 'daxian' | 'liunian' | 'liuyue' | 'liuri' | 'liushi';
  /** 最细粒度层级（layers 末项），供服务端 questionView 使用 */
  questionView: TimeView;
  /** 识别到农历日期表达时保留原始农历年月日（流月/流日/流时层名标注农历用）；否则为 null */
  lunar: { year: number; month: number; day?: number } | null;
}

export interface ParseContext {
  /** 本命盘（用于解析大限索引、出生年） */
  nativeChart: ZiweiChart;
  /** 当前 store 的时间状态（作为未指定时的默认值） */
  state: {
    daXianIndex: number;
    liunianYear: number;
    liuyueMonth: number;
    liuriDay: number;
    liushiBranch: number;
    timeView: TimeView;
  };
}

const LAYER_CHAIN: TimeView[] = ['mingpan', 'daxian', 'liunian', 'liuyue', 'liuri', 'liushi'];

// ─── 时间解析结果 ─────────────────────────────────────────────
interface ParsedTime {
  year?: number;
  month?: number;
  day?: number;
  hourBranch?: number;
  hasDaxianKeyword?: boolean;
  hasLiunianKeyword?: boolean; // 泛指"流年"
  /** 识别到农历日期表达（初X/廿X/三十 或 农历/阴历 关键词）时为 true，下游须转公历排盘 */
  isLunar?: boolean;
  /** 原始农历日期（识别到农历表达时保留，用于层名标注农历，便于用户核对） */
  lunar?: { year: number; month: number; day?: number };
}

/** 干支（如"甲辰"）→ 最近 reference 年份的公历年 */
function ganzhiToYear(stem: string, branch: string, refYear: number): number {
  const si = STEMS.indexOf(stem);
  const bi = BRANCHES.indexOf(branch);
  if (si < 0 || bi < 0) return refYear;
  // 年柱满足：(Y-4) % 10 == si 且 (Y-4) % 12 == bi，60 年一循环
  const match = (y: number) =>
    ((y - 4) % 10 + 10) % 10 === si && ((y - 4) % 12 + 12) % 12 === bi;
  // 优先匹配 refYear 本身，再向外搜索（先过去再未来），避免返回 60 年前/后的同干支年
  if (match(refYear)) return refYear;
  for (let offset = 1; offset <= 60; offset++) {
    if (match(refYear - offset)) return refYear - offset;
    if (match(refYear + offset)) return refYear + offset;
  }
  return refYear;
}

/** 当前时辰地支索引（按系统时间） */
function currentHourBranch(): number {
  const h = new Date().getHours();
  // 23:00-01:00 → 子(0)，01-03 → 丑(1)，... 公式：floor((h+1)/2) % 12
  return Math.floor((h + 1) / 2) % 12;
}

// 农历中文数字 1-10
const CN_NUM: Record<string, number> = {
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5,
  '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
};

/** 解析农历日期中文表达（初一~三十）→ 日数；非农历表达返回 null。
 *  仅在月份语境或农历关键词下调用，避免误匹配"三十岁""十五分钟"等。 */
function parseLunarDayText(q: string): number | null {
  // 初一~初十（中文数字）
  let m = q.match(/初([一二三四五六七八九十])/);
  if (m) return CN_NUM[m[1]];
  // 初6 / 初15（初+阿拉伯数字，1-30）
  m = q.match(/初(\d{1,2})/);
  if (m) {
    const d = parseInt(m[1], 10);
    if (d >= 1 && d <= 30) return d;
  }
  // 三十
  if (/三十/.test(q)) return 30;
  // 廿X / 二十X (21-29)
  m = q.match(/(?:廿|二十)([一二三四五六七八九])/);
  if (m) return 20 + CN_NUM[m[1]];
  // 二十 / 廿 (20)
  if (/(?:二十|廿)/.test(q)) return 20;
  // 十X (11-19)
  m = q.match(/十([一二三四五六七八九])/);
  if (m) return 10 + CN_NUM[m[1]];
  return null;
}

/** 解析农历月份中文表达 → 月数(1-12, 闰月为负)；非农历月份名返回 null。
 *  覆盖：正月/腊月/冬月/十一月/十二月/十月/二月~九月，及"闰X月"闰月表达。 */
function parseLunarMonthText(q: string): number | null {
  const isLeap = /闰/.test(q);
  let month: number | null = null;
  // 别称（先于通用正则，避免"腊月"被"月"字正则误匹配）
  if (/腊月/.test(q)) month = 12;
  else if (/冬月/.test(q)) month = 11;
  else if (/正月/.test(q)) month = 1;
  else {
    // 十一月 / 十二月（须先于"十月"和单字月判断，因"十二月"含"二月"子串）
    let m = q.match(/十([一二])月/);
    if (m) month = 10 + CN_NUM[m[1]]; // 十一月=11, 十二月=12
    else if (/十月/.test(q)) month = 10;
    else {
      m = q.match(/([二三四五六七八九])月/);
      if (m) month = CN_NUM[m[1]];
    }
  }
  if (month == null) return null;
  // 闰月用负数表示（lunar-javascript 约定：Lunar.fromYmd 闰月 month 传负数）
  return isLeap ? -month : month;
}

// ─── 农历显示工具（层名标注农历日期，便于用户核对"农历六月初一"对应哪个流日盘） ───
const CN_MONTH_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/** 农历月（1-12，负数=闰月）→ "正月"/"六月"/"闰四月" */
export function lunarMonthName(month: number): string {
  const leap = month < 0 ? '闰' : '';
  const m = Math.abs(month);
  return `${leap}${m === 1 ? '正月' : `${CN_MONTH_NUM[m]}月`}`;
}

/** 农历日（1-30）→ "初一"/"初九"/"十五"/"廿三"/"三十" */
export function lunarDayName(day: number): string {
  if (day <= 0 || day > 30) return `${day}`;
  if (day === 10) return '初十';
  if (day === 20) return '二十';
  if (day === 30) return '三十';
  if (day < 10) return `初${CN_MONTH_NUM[day]}`;
  if (day < 20) return `十${CN_MONTH_NUM[day - 10]}`;
  return `廿${CN_MONTH_NUM[day - 20]}`;
}

/** 农历日期标注："农历六月初一"/"农历六月"（未指定日时只显示月） */
export function formatLunarDate(lunar: { year: number; month: number; day?: number }): string {
  const month = lunarMonthName(lunar.month);
  const day = lunar.day != null ? lunarDayName(lunar.day) : '';
  return `农历${month}${day}`;
}

/** 中文数字（一~九十九）→ 数字；无法解析返回 null。用于"十年后""三十年后"等。 */
function parseCnNumber(s: string): number | null {
  const DIGITS: Record<string, number> = {
    '一': 1, '二': 2, '三': 3, '四': 4, '五': 5,
    '六': 6, '七': 7, '八': 8, '九': 9,
  };
  // X十Y（21-99）须先于"X十"（20-90），如"二十三"≠"二十"
  let m = s.match(/^([一二三四五六七八九])十([一二三四五六七八九])$/);
  if (m) return DIGITS[m[1]] * 10 + DIGITS[m[2]];
  m = s.match(/^十([一二三四五六七八九])$/);
  if (m) return 10 + DIGITS[m[1]];
  m = s.match(/^([一二三四五六七八九])十$/);
  if (m) return DIGITS[m[1]] * 10;
  if (s === '十') return 10;
  if (s.length === 1 && DIGITS[s] != null) return DIGITS[s];
  return null;
}

function parseTime(question: string, refYear: number, refMonth: number, refDay: number): ParsedTime {
  const result: ParsedTime = {};
  const q = question;
  const hasLunarKeyword = /农历|阴历|老历/.test(q);

  // ── 年份 ──
  // 优先取"带年后缀"的4位年份（口语"2027年"）；无后缀再取裸4位数字。
  // ★出生语境排除：问题中的"我1990年出生"是出生年而非目标年，若问题还含其他时间词
  // （今年/流年/这个月等），须忽略出生年份，走下方"今年"等分支——
  // 否则"我1990年出生，今年运势如何"会被排成 1990 年的盘。
  const birthContextMatch = q.match(/(?:19|20|21)\d{2}\s*年?\s*(?:出生|出生年|生于|生年)/);
  let fullYearMatch = q.match(/(?:19|20|21)\d{2}\s*年/) || q.match(/(?:19|20|21)\d{2}/);
  if (birthContextMatch && fullYearMatch && /今年|明年|大后年|后年|去年|大前年|前年|流年|这个月|本月|下个?月|上个?月|今天|今日|明天|昨日|昨天|后天|大后天|前天|大前天|\d{1,2}\s*(?:月|个?月|年)/.test(q)) {
    fullYearMatch = null;
  }
  // "X年后"（如"5年后"）→ refYear+N。须先于短年份正则，否则"5年后"会被误判为 2005 年
  const yearsLaterMatch = !fullYearMatch && q.match(/(?<!\d)(\d{1,2})\s*年后/);
  // 短年份须避免匹配4位数年份的尾部（如"2100年"不应被当作"00年"→2000年）
  const shortYearMatch = !fullYearMatch && !yearsLaterMatch && q.match(/(?<!\d)(\d{1,2})\s*年/);
  // "X年后"的中文数字版（如"十年后""三十年后"）→ refYear+N。
  // 须在"今年/后年"等词判断之前：字面指 N 年后的年份（与"5年后"一致），
  // 而非命中"十年"大限关键词落到 daxian 粒度。字符类不含"今/明/后/前"等，无冲突。
  const cnYearsLaterMatch = q.match(/([一二三四五六七八九十]{1,4})\s*年(?:后|之后|以后)/);
  const ganzhiMatch = q.match(/([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])\s*年/);

  if (fullYearMatch) {
    result.year = parseInt(fullYearMatch[0], 10);
  } else if (ganzhiMatch) {
    result.year = ganzhiToYear(ganzhiMatch[1], ganzhiMatch[2], refYear);
  } else if (yearsLaterMatch) {
    result.year = refYear + parseInt(yearsLaterMatch[1], 10);
  } else if (shortYearMatch) {
    const v = parseInt(shortYearMatch[1], 10);
    result.year = v > 50 ? 1900 + v : 2000 + v;
  } else if (cnYearsLaterMatch) {
    const n = parseCnNumber(cnYearsLaterMatch[1]);
    if (n != null) result.year = refYear + n;
  } else if (/今年/.test(q)) {
    result.year = refYear;
  } else if (/明年/.test(q)) {
    result.year = refYear + 1;
  } else if (/大后年/.test(q)) {
    // ★大后年须先于后年判断：/后年/ 正则会匹配"大后年"中的"后年"二字，
    //   若顺序在后，"大后年"会被错认为"后年"(refYear+2)，年份错位一年。
    result.year = refYear + 3;
  } else if (/后年/.test(q)) {
    result.year = refYear + 2;
  } else if (/去年/.test(q)) {
    result.year = refYear - 1;
  } else if (/大前年/.test(q)) {
    result.year = refYear - 3;
  } else if (/前年/.test(q)) {
    result.year = refYear - 2;
  }

  // 泛指"流年"关键词（无具体年份时默认当前年）
  if (/流年/.test(q)) {
    result.hasLiunianKeyword = true;
    if (result.year == null) result.year = refYear;
  }

  // 大限/十年/大运关键词
  if (/大限|大运|十年|十年运/.test(q)) {
    result.hasDaxianKeyword = true;
  }

  // ── 月份 ──
  const monthMatch = q.match(/(\d{1,2})\s*月/);
  if (monthMatch) {
    const m = parseInt(monthMatch[1], 10);
    if (m >= 1 && m <= 12) {
      // 检测闰月前缀（如"闰6月"），闰月用负数表示
      const isLeapMonth = /闰/.test(q);
      result.month = isLeapMonth ? -m : m;
      // 明示农历关键词或闰月时，按农历月处理
      if (hasLunarKeyword || isLeapMonth) result.isLunar = true;
    }
  } else {
    // 中文月份名（农历别称/中文数字月）→ 农历月
    const lunarMonth = parseLunarMonthText(q);
    if (lunarMonth != null) {
      result.month = lunarMonth;
      result.isLunar = true;
    } else if (/这个月|本月/.test(q)) {
      result.month = refMonth;
    } else if (/下个?月/.test(q)) {
      // 跨年：12月"下个月"→ 次年1月，须同步更新年份，否则排成当年1月
      if (refMonth === 12) {
        result.month = 1;
        result.year = refYear + 1;
      } else {
        result.month = refMonth + 1;
      }
    } else if (/上个?月/.test(q)) {
      // 跨年：1月"上个月"→ 上年12月，须同步更新年份
      if (refMonth === 1) {
        result.month = 12;
        result.year = refYear - 1;
      } else {
        result.month = refMonth - 1;
      }
    } else {
      // "X个月后/前"（如"3个月后""2个月前""一个月后"）→ 月份偏移，
      // 跨年/跨月用 Date 自动滚动。注意 "X个月" 中数字与"月"之间隔着"个"，
      // 不会被上方 monthMatch 捕获，须单独处理。
      const monthsOffset = q.match(/(\d{1,2}|[一二三四五六七八九十]{1,3})\s*个月(?:后|之后|以后|前|之前|以前)/);
      if (monthsOffset) {
        const raw = monthsOffset[1];
        const n = /^\d+$/.test(raw) ? parseInt(raw, 10) : parseCnNumber(raw);
        if (n != null && n > 0) {
          const forward = /(?:后|之后|以后)$/.test(monthsOffset[0]);
          const d = new Date(refYear, refMonth - 1 + (forward ? n : -n), 1);
          result.year = d.getFullYear();
          result.month = d.getMonth() + 1;
        }
      }
    }
  }

  // ── 日期 ──
  const dayMatch = q.match(/(\d{1,2})\s*[日号]/);
  if (dayMatch) {
    const d = parseInt(dayMatch[1], 10);
    if (d >= 1 && d <= 31) {
      result.day = d;
      // 明示农历关键词时，阿拉伯数字日也按农历日处理（如"农历8月5日"）
      if (hasLunarKeyword) result.isLunar = true;
    }
  } else {
    // "6月13"（月份后裸数字、无"日/号"后缀）→ 视为日。口语常见表达，须识别。
    // 限制：排除紧跟量词（天/岁/点/个），防止"5月31天"等被误判为日期；
    // 也排除后续仍为数字（如"6月138"只取 13）或闰月错位。
    const bareDayMatch = q.match(/(\d{1,2})\s*月\s*(\d{1,2})(?!\s*(?:天|岁|点|个))(?![0-9])/);
    if (bareDayMatch) {
      const d = parseInt(bareDayMatch[2], 10);
      if (d >= 1 && d <= 31) {
        result.day = d;
        if (hasLunarKeyword) result.isLunar = true;
      }
    } else if (result.month != null || hasLunarKeyword) {
      // 有月份语境或农历关键词时，尝试农历中文日期表达（初X/十X/廿X/三十）
      // 无月份语境时不识别，避免"三十岁""十五分钟"等误匹配
      const lunarDay = parseLunarDayText(q);
      if (lunarDay != null) {
        result.day = lunarDay;
        result.isLunar = true;
      }
    }
  }
  if (result.day == null) {
    if (/今天|今日/.test(q)) {
      result.day = refDay;
    } else if (/明天|明日/.test(q)) {
      // 月末跨月：用 Date 自动滚动，day 永不超过当月天数
      // （如12月31日"明天"→次年1月1日，同步更新年/月）
      const d = new Date(refYear, refMonth - 1, refDay + 1);
      result.year = d.getFullYear();
      result.month = d.getMonth() + 1;
      result.day = d.getDate();
    } else if (/大后天/.test(q)) {
      // 大后天须先于后天判断（"大后天"含"后天"子串）
      const d = new Date(refYear, refMonth - 1, refDay + 3);
      result.year = d.getFullYear();
      result.month = d.getMonth() + 1;
      result.day = d.getDate();
    } else if (/后天/.test(q)) {
      const d = new Date(refYear, refMonth - 1, refDay + 2);
      result.year = d.getFullYear();
      result.month = d.getMonth() + 1;
      result.day = d.getDate();
    } else if (/昨天|昨日/.test(q)) {
      // 月初跨月：用 Date 自动回滚（如3月1日"昨天"→2月28日，同步更新年/月）
      const d = new Date(refYear, refMonth - 1, refDay - 1);
      result.year = d.getFullYear();
      result.month = d.getMonth() + 1;
      result.day = d.getDate();
    } else if (/大前天/.test(q)) {
      // 大前天须先于前天判断（"大前天"含"前天"子串）
      const d = new Date(refYear, refMonth - 1, refDay - 3);
      result.year = d.getFullYear();
      result.month = d.getMonth() + 1;
      result.day = d.getDate();
    } else if (/前天/.test(q)) {
      const d = new Date(refYear, refMonth - 1, refDay - 2);
      result.year = d.getFullYear();
      result.month = d.getMonth() + 1;
      result.day = d.getDate();
    }
  }

  // ── 时辰 ──
  const hourMatch = q.match(/([子丑寅卯辰巳午未申酉戌亥])\s*时/);
  if (hourMatch) {
    result.hourBranch = BRANCHES.indexOf(hourMatch[1]);
  } else if (/现在|当下|此时|此刻|眼下/.test(q)) {
    result.hourBranch = currentHourBranch();
  }

  return result;
}

/** 由粒度决定叠加层数（按粒度完整叠加，不跳中间层）。
 *  每层四化与宫位都是命理信号，跳层会丢失上层引动（如问流月跳流年则失流年四化基调）。
 *  6 层叠加的推理混乱靠服务端「分步推理链」强制逐层推理防，而非跳层。 */
function layersForGranularity(g: Exclude<QuestionIntent['granularity'], 'none'>): TimeView[] {
  const idx = LAYER_CHAIN.indexOf(g);
  return LAYER_CHAIN.slice(0, idx + 1);
}

/** 计算目标日期对应的大限索引（按虚岁匹配 daXians 区间）。
 *  虚岁 = 目标农历年 - 出生农历年 + 1（农历年按正月初一换年，与 iztro nominalAge 一致）。
 *  勿用公历年差：立春前出生（公历1月~立春）与立春/春节窗口的目标日期，公历年差会差一岁，
 *  导致跨大限边界时大限层与流年层错位。 */
function findDaXianIndexForYear(
  daXians: DaXian[],
  birthYear: number,
  birthMonth: number,
  birthDay: number,
  targetYear: number,
  targetMonth: number,
  targetDay: number,
): number {
  if (!daXians.length) return 0;
  let xuAge: number;
  try {
    // ★公历→农历必须走 Solar.fromYmd（公历构造函数），勿用 Lunar.fromYmd（那是农历构造函数，
    // 把公历月日当农历传入会：31 日等非法农历日抛错回退公历年差；公历1月~春节窗口农历年虚增1年）。
    const birthLunarYear = Solar.fromYmd(birthYear, birthMonth, birthDay).getLunar().getYear();
    const targetLunarYear = Solar.fromYmd(targetYear, targetMonth, targetDay).getLunar().getYear();
    xuAge = targetLunarYear - birthLunarYear + 1;
  } catch {
    // 兜底用公历年差
    xuAge = targetYear - birthYear + 1;
  }
  for (let i = 0; i < daXians.length; i++) {
    const dx = daXians[i];
    if (xuAge >= dx.startAge && xuAge <= dx.endAge) return i;
  }
  // 越界取最近端
  if (xuAge < daXians[0].startAge) return 0;
  return daXians.length - 1;
}

/**
 * 解析用户问题意图，输出叠加层数与排盘参数。
 * 仅做时间粒度识别，不识别主题、不映射宫位（命理判断交服务端 AI）。
 *
 * @param question 用户原始问题
 * @param ctx 本命盘 + 当前 store 时间状态
 */
export function parseQuestionIntent(question: string, ctx: ParseContext): QuestionIntent {
  const { nativeChart, state } = ctx;
  const birthYear = nativeChart.birthInfo.year;
  const now = new Date();
  const refYear = now.getFullYear();
  const refMonth = now.getMonth() + 1;
  const refDay = now.getDate();

  const parsed = parseTime(question, refYear, refMonth, refDay);

  // 农历→公历转换：识别到农历月份/日期表达时，用 lunar-javascript 转公历。
  // 下游 generateHoroscopeChart / getLiuRiSiHua / getLiuYueSiHua 均按公历排盘算四化，
  // 若不转换，农历"八月初五"会被当公历8月5日排盘，流月/流日宫位与日柱天干全错。
  // 仅问月无日时（如"腊月"），用初一日近似取公历月，不写入日（保留下游默认）。
  if (parsed.isLunar && parsed.month != null) {
    const lunarYear = parsed.year ?? refYear;
    const lunarDay = parsed.day ?? 1;
    // 保留原始农历信息用于层名标注（闰月保留负数月），无论转换是否成功
    parsed.lunar = { year: lunarYear, month: parsed.month, ...(parsed.day != null ? { day: parsed.day } : {}) };
    try {
      const solar = Lunar.fromYmd(lunarYear, parsed.month, lunarDay).getSolar();
      parsed.year = solar.getYear();
      parsed.month = solar.getMonth();
      // 仅当原已识别到日时才覆盖（避免无日时塞入近似初一的公历日）
      if (parsed.day != null) parsed.day = solar.getDay();
    } catch {
      // 农历日期不合法（如闰月不存在或小月无三十）：闰月回退到非闰月重试
      if (parsed.month != null && parsed.month < 0) {
        parsed.month = -parsed.month;
        try {
          const solar = Lunar.fromYmd(lunarYear, parsed.month, lunarDay).getSolar();
          parsed.year = solar.getYear();
          parsed.month = solar.getMonth();
          if (parsed.day != null) parsed.day = solar.getDay();
        } catch {
          // 仍然失败，保留原值按公历近似
        }
      }
    }
  }

  // 闰月负月兜底：农历→公历转换成功时 month 已变为正数公历月；
  // 转换失败（该闰月不存在等）或未走转换路径时，负月（如"闰四月"=-4）不得继续传递，
  // 否则 generateHoroscopeChart 的 new Date(year, month-1, ...) 会月份错乱。
  // 流月为节令月（无闰月概念），取绝对值按非闰月处理即可。
  if (parsed.month != null && parsed.month < 0) {
    parsed.month = -parsed.month;
  }

  // 公历非法日期归一化：显式给出的"2027年2月31日"等不存在日期，
  // 用 Date 自动滚动到正确日期（2月31日→3月3日），避免下游
  // Solar.fromYmd 抛异常或算出错误日柱/月柱。农历路径已转公历且合法，跳过。
  if (parsed.day != null && !parsed.isLunar) {
    const normYear = parsed.year ?? refYear;
    const normMonth = parsed.month ?? refMonth;
    const d = new Date(normYear, normMonth - 1, parsed.day);
    if (d.getDate() !== parsed.day) {
      parsed.year = d.getFullYear();
      parsed.month = d.getMonth() + 1;
      parsed.day = d.getDate();
    }
  }

  // ── 粒度判定（按时辰>日>月>年>大限 优先） ──
  let granularity: QuestionIntent['granularity'] = 'none';
  if (parsed.hourBranch != null) granularity = 'liushi';
  else if (parsed.day != null) granularity = 'liuri';
  else if (parsed.month != null) granularity = 'liuyue';
  else if (parsed.year != null || parsed.hasLiunianKeyword) granularity = 'liunian';
  else if (parsed.hasDaxianKeyword) granularity = 'daxian';

  // ── 层数（问题驱动，不因停留运限视图而带入运限层） ──
  const layers: TimeView[] = granularity !== 'none'
    ? layersForGranularity(granularity)
    : ['mingpan', 'daxian']; // 无时间词：本命 + 当前大限

  // ── 参数解析 ──
  // 年锚点：问题显式给出年份（parsed.year，含"今年/流年/去年"等词）→ 用它；
  // 否则若问题带相对时间词（这个月/今天/问大限等）→ 必须用当前真实年 refYear，
  //   防止被 UI 停留的旧流年年份（state.liunianYear）带偏（流年/流月/流日整链四化全错）；
  // 仅"无任何时间词"时才回退 state.liunianYear（保持 UI 停留语义）。
  const relativeYearContext = parsed.day != null || parsed.month != null || parsed.hourBranch != null || parsed.hasDaxianKeyword;
  const year = parsed.year ?? (relativeYearContext ? refYear : state.liunianYear);
  // 大限索引：目标日期已确定（parsed 或 state 回退）时一律按虚岁推算，保证大限与流年一致。
  // 虚岁按农历年差（见 findDaXianIndexForYear），立春前出生/目标日期均自动对齐 iztro nominalAge。
  const daXianIndex = findDaXianIndexForYear(
    nativeChart.daXians,
    birthYear,
    nativeChart.birthInfo.month,
    nativeChart.birthInfo.day,
    year,
    Math.max(1, Math.abs(parsed.month ?? refMonth)),  // 闰月转公历后为正，负值兜底取绝对值
    parsed.day ?? (parsed.month != null ? 15 : refDay),
  );
  // 立春/节气锚点用"问题所指时间"，不回退 state.liuyueMonth/liuriDay：
  //   - 用户指定了日 → 月=指定月（未指定月时用当前真实月 refMonth），日=指定日；
  //   - 用户只指定月 → 月=指定月，日=15（流月节气月近似）；
  //   - 纯年份/无时间词 → 月=refMonth、日=refDay（当前真实日期）。
  // 否则"今天/今年"（当前8月）会被 state.liuyueMonth=1（UI 曾停留1月流月）误判为
  // 立春前→流年/流月干支错到上一年（2026年8月被算成乙巳年而非丙午年）。
  const params: HoroscopeParams = {
    daXianIndex,
    liunianYear: year,
    liuyueMonth: parsed.month ?? refMonth,
    liuriDay: parsed.day ?? (parsed.month != null ? 15 : refDay),
    liushiBranch: parsed.hourBranch ?? state.liushiBranch,
  };

  const questionView = layers[layers.length - 1] ?? 'mingpan';

  return { layers, params, granularity, questionView, lunar: parsed.lunar ?? null };
}
