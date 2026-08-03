import type { BirthFormState } from '@/shared/types/form';
import { clockToHourBranch } from '@/shared/types/form';
import type { BirthInfo } from '@/shared/types/birth-info';
import { PROVINCES } from '@/shared/data/cities';
import { SI_HUA_TABLE } from '@/ziwei/core/constants';
import { Lunar } from 'lunar-javascript';

/** 根据经度计算真太阳时与北京时间的偏移（分钟） */
export function getSolarOffsetMinutes(longitude: number): number {
  return (longitude - 120) * 4;
}

/** 根据北京时间 + 经度计算真太阳时时辰支 (0-11) */
export function calcTrueSolarBranch(clockHour: number, clockMinute: number, longitude: number): number {
  const clockMins = clockHour * 60 + clockMinute;
  const offset = getSolarOffsetMinutes(longitude);
  const solar = ((clockMins + offset) % 1440 + 1440) % 1440;
  if (solar >= 1380 || solar < 60) return 0;
  return Math.floor((solar - 60) / 120) + 1;
}

/** 判断是否为晚子时（真太阳时 23:00-23:59），需按次日排盘 */
export function isLateZiShi(clockHour: number, clockMinute: number, useTrueSolarTime: boolean = false, longitude: number = 120): boolean {
  if (!useTrueSolarTime) {
    return clockHour === 23;
  }
  // 真太阳时模式：用校正后的分钟数判断
  const clockMins = clockHour * 60 + clockMinute;
  const offset = getSolarOffsetMinutes(longitude);
  const solarMins = ((clockMins + offset) % 1440 + 1440) % 1440;
  return solarMins >= 1380 && solarMins < 1440;
}

/** 农历日期转公历日期，失败返回 null */
export function lunarToSolar(year: number, month: number, day: number): { year: number; month: number; day: number } | null {
  try {
    const solar = Lunar.fromYmd(year, month, day).getSolar();
    return { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() };
  } catch {
    return null;
  }
}

/** 构建城市经度索引（静态 Map，O(1) 查找） */
const longitudeMap = new Map<string, number>();
(function buildLongitudeMap() {
  for (const p of PROVINCES) {
    for (const c of p.cities) {
      if (c.longitude != null) {
        longitudeMap.set(`${p.name}|${c.name}`, c.longitude);
      }
    }
  }
})();

function getCityLongitude(province: string, city: string): number {
  return longitudeMap.get(`${province}|${city}`) ?? 120;
}
/** BirthFormState → BirthInfo
 *
 * 逻辑：
 * 1. 若选择农历输入，先转换为公历。
 * 2. 若勾选「时辰不详」，按子时（branch=0）排盘。
 * 3. 若勾选「真太阳时」，根据出生城市经度校正时辰。
 * 4. 晚子时（23:00-23:59）出生，日期按次日计算。
 */
export function formToBirthInfo(form: BirthFormState): BirthInfo {
  const originalYear = parseInt(form.year) || 0;
  const originalMonth = parseInt(form.month) || 0;
  const originalDay = parseInt(form.day) || 0;

  let y = originalYear;
  let m = originalMonth;
  let d = originalDay;
  let lunarDate: BirthInfo['lunarDate'] = undefined;

  if (form.calendarType === 'lunar') {
    // 先记录用户输入的农历日期；晚子时/真太阳时跨日会把公历日期进位，
    // return 前会按最终公历日期回算农历，保证"农历+公历"展示不自相矛盾。
    lunarDate = { year: originalYear, month: originalMonth, day: originalDay };
    const converted = lunarToSolar(y, m, d);
    if (converted) {
      y = converted.year;
      m = converted.month;
      d = converted.day;
    } else {
      throw new Error(`农历日期转换失败：${originalYear}年${originalMonth}月${originalDay}日`);
    }
  }

  // EXT2修复：优先使用前端已持有的经度（支持自定义输入），回退到城市索引
  const formLongitude = typeof form.longitude === 'number' && isFinite(form.longitude) ? form.longitude : NaN;
  const longitude = !isNaN(formLongitude) ? formLongitude : getCityLongitude(form.province, form.city);
  let hourBranch = 0;

  if (!form.unknownTime) {
    const clockHour = parseInt(form.clockHour) || 0;
    const clockMinute = parseInt(form.clockMinute) || 0;

    if (form.useTrueSolarTime) {
      const clockMins = clockHour * 60 + clockMinute;
      const offset = getSolarOffsetMinutes(longitude);
      const solarMins = clockMins + offset; // 未取模的真太阳时分钟数

      // 判断真太阳时是否跨日
      if (solarMins >= 1440) {
        // 真太阳时跨到次日（如钟表23:30 + 偏东60min → 次日00:30）
        const date = new Date(y, m - 1, d);
        date.setDate(date.getDate() + 1);
        y = date.getFullYear();
        m = date.getMonth() + 1;
        d = date.getDate();
      } else if (solarMins < 0) {
        // 真太阳时退到前日（如钟表00:30 + 偏西60min → 前日23:30）
        const date = new Date(y, m - 1, d);
        date.setDate(date.getDate() - 1);
        y = date.getFullYear();
        m = date.getMonth() + 1;
        d = date.getDate();
      }

      // 跨日调整后，再判断是否为晚子时（23:00-23:59），若是则日期再进位一天
      const adjustedSolarMins = ((solarMins % 1440) + 1440) % 1440;
      if (adjustedSolarMins >= 1380 && adjustedSolarMins < 1440) {
        const date = new Date(y, m - 1, d);
        date.setDate(date.getDate() + 1);
        y = date.getFullYear();
        m = date.getMonth() + 1;
        d = date.getDate();
      }

      hourBranch = calcTrueSolarBranch(clockHour, clockMinute, longitude);
    } else {
      // 非真太阳时模式：直接判断晚子时
      hourBranch = clockToHourBranch(clockHour, clockMinute);
      if (isLateZiShi(clockHour, clockMinute, false, longitude)) {
        const date = new Date(y, m - 1, d);
        date.setDate(date.getDate() + 1);
        y = date.getFullYear();
        m = date.getMonth() + 1;
        d = date.getDate();
      }
    }
  }

  // 晚子时（23:00-23:59）或真太阳时跨日已把公历日期进位（子时换日，排盘按次日），
  // 农历日期须按最终公历回算，否则会显示"农历正月初五（公历次日）"这类自相矛盾的日期对，
  // 且下游合婚/八字若直接用 lunarDate 会与紫微盘日柱不一致。
  if (form.calendarType === 'lunar') {
    try {
      const lunar = Lunar.fromDate(new Date(y, m - 1, d));
      lunarDate = {
        year: lunar.getYear(),
        month: lunar.getMonth(), // 闰月为负（lunar-javascript 约定）
        day: lunar.getDay(),
      };
    } catch {
      // 回算失败则保留用户原始输入
    }
  }

  return {
    year: y,
    month: m,
    day: d,
    hour: hourBranch,
    gender: form.gender,
    name: form.name || undefined,
    province: form.province || undefined,
    city: form.city || undefined,
    longitude,
    calendarType: form.calendarType,
    lunarDate,
  };
}

/** 生成出生信息的唯一标识 key（用于收藏夹等场景的去重/查找） */
export function birthInfoKey(info: { year: number; month: number; day: number; hour: number; gender: string }): string {
  return JSON.stringify({
    year: info.year,
    month: info.month,
    day: info.day,
    hour: info.hour,
    gender: info.gender,
  });
}

/** 格式化农历月份：负数表示闰月（如 -4 → "闰4"） */
export function formatLunarMonth(month: number): string {
  return month < 0 ? `闰${Math.abs(month)}` : `${month}`;
}

const TRADITIONAL_MONTHS = ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const CN_NUMBERS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/** 传统农历月份称谓（含闰月）：1 → 正月，12 → 腊月，-4 → 闰四月 */
export function formatTraditionalLunarMonth(month: number): string {
  const absMonth = Math.abs(month);
  const name = TRADITIONAL_MONTHS[absMonth] ?? `${absMonth}月`;
  return month < 0 ? `闰${name}` : name;
}

/** 传统农历日期称谓：1 → 初一，10 → 初十，20 → 二十，23 → 廿三，30 → 三十 */
export function formatTraditionalLunarDay(day: number): string {
  if (day <= 0 || day > 30) return `${day}`;
  if (day <= 10) return `初${CN_NUMBERS[day]}`;
  if (day < 20) return `十${CN_NUMBERS[day - 10] || ''}`;
  if (day === 20) return '二十';
  if (day < 30) return `廿${CN_NUMBERS[day - 20]}`;
  return '三十';
}

/** 传统农历完整日期：正月初一、腊月廿三等 */
export function formatTraditionalLunarDate(month: number, day: number): string {
  return `${formatTraditionalLunarMonth(month)}${formatTraditionalLunarDay(day)}`;
}

/** 根据天干索引返回四化映射：starName → SiHua */
export function buildSiHuaOverlay(stemIndex: number): Record<string, string> {
  const stars = SI_HUA_TABLE[stemIndex];
  if (!stars) return {};
  return {
    [stars[0]]: '禄',
    [stars[1]]: '权',
    [stars[2]]: '科',
    [stars[3]]: '忌',
  };
}
