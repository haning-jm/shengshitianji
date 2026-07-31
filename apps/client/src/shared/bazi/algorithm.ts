/**
 * 子平八字模块 - 排盘核心
 *
 * 调用 lunar-javascript 的 EightChar 类，封装为强类型 BaziChart。
 * 数据全部由 lunar-javascript 计算（四柱/藏干/地势/纳音/胎元/命宫/身宫/大运），
 * 十神由本模块 ten-gods.ts 计算（与 lunar-javascript 输出一致可对照），
 * 神煞由本模块 shensha.ts 计算。
 *
 * 晚子时处理：BirthInfo.hour=12 表示晚子时（23:00-23:59），
 *              调用 eightChar.setSect(1) 让时柱按当日（一日千首）排。
 */
import { Solar, Lunar } from 'lunar-javascript';
import type { BirthInfo } from '@/ziwei/core/types';
import type {
  BaziChart, Pillar, PillarPosition, DaYunItem, LiuNianItem,
  YunStartInfo, WuXing, YinYang, DiShi, TrueSolarTimeInfo,
} from './types';
import {
  GAN_WUXING, GAN_YINYANG, ZHI_WUXING, nayinToWuxing,
} from './constants';
import { formatDate, formatTime } from '@/shared/utils/date';
import { calcShiShen, calcZhiShiShen, calcZhiBenQiShiShen } from './ten-gods';
import { computeShenShas } from './shensha';
import { detectGeju } from './geju';
import { computeYongShen } from './yongshen';
import { detectClashes } from './clashes';
import type * as LunarJS from 'lunar-javascript';

/**
 * 时辰索引 → 小时/分钟 + 是否晚子时
 *
 * 传统时辰边界（每时辰跨 2 小时，从奇数小时起）：
 *   子 23-01（跨日） | 丑 01-03 | 寅 03-05 | 卯 05-07 | 辰 07-09 | 巳 09-11
 *   午 11-13 | 未 13-15 | 申 15-17 | 酉 17-19 | 戌 19-21 | 亥 21-23
 *
 * hourIdx: 0=早子时 1=丑 ... 11=亥 12=晚子时
 * 取各时辰中点（偶数小时）作为排盘时间，具体分钟不影响四柱。
 */
function hourIndexToTime(hourIdx: number, isLateZiShi?: boolean): {
  hour: number;
  minute: number;
  isLate: boolean;
} {
  // 晚子时（hourIdx=12 或显式标志）：23:00-23:59，按当日排需 setSect(1)
  if (hourIdx === 12 || isLateZiShi) {
    return { hour: 23, minute: 0, isLate: true };
  }
  // 0=早子时(00:00-00:59) → 取 00:00
  // 1-11 → 取该时辰中点（偶数小时）：丑=02, 寅=04, 卯=06, 辰=08, ..., 亥=22
  return { hour: hourIdx * 2, minute: 0, isLate: false };
}

/** 真太阳时：均时差近似（单位：分钟）
 *  公式：E = 9.87·sin(2B) − 7.53·cos(B) − 1.5·sin(B)
 *  B = 360/365 × (年内第几天 − 81)
 */
function equationOfTimeMinutes(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000) + 1;
  const b = (360 / 365) * (dayOfYear - 81);
  const rad = (Math.PI / 180) * b;
  return 9.87 * Math.sin(2 * rad) - 7.53 * Math.cos(rad) - 1.5 * Math.sin(rad);
}

/**
 * 将北京时间转换为真太阳时
 *
 * @param beijingDate 北京时间 Date 对象
 * @param longitude 出生地经度（东经为正，西经为负）
 * @returns 校正后的真太阳时 Date 对象与偏移分钟数
 */
function applyTrueSolarTime(
  beijingDate: Date,
  longitude: number,
): { trueSolarDate: Date; offsetMinutes: number } {
  // 地方平太阳时与北京时间的差：每度 4 分钟
  const longitudeOffset = (longitude - 120) * 4;
  // 均时差
  const eot = equationOfTimeMinutes(beijingDate);
  const totalOffset = longitudeOffset + eot;
  const trueSolarDate = new Date(beijingDate.getTime() + totalOffset * 60000);
  return { trueSolarDate, offsetMinutes: totalOffset };
}

/** 根据小时/分钟/日期判定时辰索引，并给出是否晚子
 *  时辰边界：子 23:00-01:00，丑 01:00-03:00，...，亥 21:00-23:00
 *  0=早子（00:00-00:59），12=晚子（23:00-23:59）
 */
function timeToHourIndex(hour: number, minute: number): { hourIdx: number; isLate: boolean } {
  const totalMinutes = hour * 60 + minute;
  // 早子时 00:00-00:59
  if (totalMinutes >= 0 && totalMinutes < 60) {
    return { hourIdx: 0, isLate: false };
  }
  // 晚子时 23:00-23:59
  if (totalMinutes >= 23 * 60) {
    return { hourIdx: 12, isLate: true };
  }
  // 丑(01-03) ~ 亥(21-23)
  const idx = Math.floor((totalMinutes - 60) / 120) + 1;
  return { hourIdx: Math.min(idx, 11), isLate: false };
}

/** 计算某个日期加减若干天后的 {year,month,day}（避免时区陷阱） */
function addDays(y: number, m: number, d: number, days: number): { year: number; month: number; day: number } {
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

/** 从 EightChar 单柱构建 Pillar */
function buildPillar(
  ec: LunarJS.EightChar,
  position: PillarPosition,
  dayMaster: string,
): Pillar {
  const ganZhi: string =
    position === 'year' ? ec.getYear()
      : position === 'month' ? ec.getMonth()
        : position === 'day' ? ec.getDay()
          : ec.getTime();
  const gan = ganZhi[0];
  const zhi = ganZhi[1];
  const hideGan: string[] =
    position === 'year' ? ec.getYearHideGan()
      : position === 'month' ? ec.getMonthHideGan()
        : position === 'day' ? ec.getDayHideGan()
          : ec.getTimeHideGan();
  const diShi: DiShi =
    position === 'year' ? ec.getYearDiShi() as DiShi
      : position === 'month' ? ec.getMonthDiShi() as DiShi
        : position === 'day' ? ec.getDayDiShi() as DiShi
          : ec.getTimeDiShi() as DiShi;
  const naYin: string =
    position === 'year' ? ec.getYearNaYin()
      : position === 'month' ? ec.getMonthNaYin()
        : position === 'day' ? ec.getDayNaYin()
          : ec.getTimeNaYin();

  return {
    position,
    ganZhi,
    gan,
    zhi,
    ganWuXing: GAN_WUXING[gan],
    zhiWuXing: ZHI_WUXING[zhi],
    ganYinYang: GAN_YINYANG[gan],
    hideGan,
    hideGanShiShen: calcZhiShiShen(dayMaster, zhi),
    // 日柱天干本身标"日主"；其他柱天干按真实十神算
    // （calcShiShen 不再返回"日主"，与 lunar-javascript getXXXShiShenZhi 一致）
    ganShiShen: position === 'day' ? '日主' : calcShiShen(dayMaster, gan),
    naYin,
    naYinWuXing: nayinToWuxing(naYin),
    diShi,
  };
}

/** 从 lunar-javascript LiuNian 构建 LiuNianItem */
function buildLiuNianItem(liuNian: LunarJS.LiuNian, dayMaster: string): LiuNianItem {
  const gz = liuNian.getGanZhi();
  const gan = gz[0];
  const zhi = gz[1];
  return {
    year: liuNian.getYear(),
    age: liuNian.getAge(),
    ganZhi: gz,
    gan,
    zhi,
    ganShiShen: calcShiShen(dayMaster, gan),
    zhiShiShen: calcZhiBenQiShiShen(dayMaster, zhi),
    ganWuXing: GAN_WUXING[gan],
    zhiWuXing: ZHI_WUXING[zhi],
  };
}

/** 起运 + 默认取 10 步大运 */
const DEFAULT_DA_YUN_COUNT = 10;

/**
 * 构建八字盘
 *
 * @param birthInfo 通用出生信息（year/month/day 为公历，hour 为时辰索引）
 * @param daYunCount 大运步数（默认 10）
 * @throws 时间不合法、lunar-javascript 计算失败时抛错
 */
export function buildBaziChart(birthInfo: BirthInfo, daYunCount: number = DEFAULT_DA_YUN_COUNT): BaziChart {
  const { hour, minute } = hourIndexToTime(birthInfo.hour, birthInfo.isLateZiShi);

  // ===== 真太阳时校正 =====
  // 1. 先确定用户输入日期对应的北京时间公历年月日
  let beijingSolarYear: number;
  let beijingSolarMonth: number;
  let beijingSolarDay: number;
  if (birthInfo.calendarType === 'lunar' && birthInfo.lunarDate) {
    const { year: lunarYear, month: lunarMonth, day: lunarDay } = birthInfo.lunarDate;
    const tmpLunar = Lunar.fromYmdHms(lunarYear, lunarMonth, lunarDay, hour, minute, 0);
    const tmpSolar = tmpLunar.getSolar();
    beijingSolarYear = tmpSolar.getYear();
    beijingSolarMonth = tmpSolar.getMonth();
    beijingSolarDay = tmpSolar.getDay();
  } else {
    beijingSolarYear = birthInfo.year;
    beijingSolarMonth = birthInfo.month;
    beijingSolarDay = birthInfo.day;
  }

  // 2. 构造北京时间 Date（用本地年月日+时分，避免时区干扰）
  const beijingDate = new Date(beijingSolarYear, beijingSolarMonth - 1, beijingSolarDay, hour, minute, 0);

  // 3. 是否启用真太阳时校正
  const enableTrueSolar = birthInfo.longitude !== undefined && birthInfo.longitude !== null;
  let trueSolarDate = beijingDate;
  let offsetMinutes = 0;
  let crossedDay = false;

  if (enableTrueSolar) {
    const result = applyTrueSolarTime(beijingDate, birthInfo.longitude!);
    trueSolarDate = result.trueSolarDate;
    offsetMinutes = result.offsetMinutes;
    const beijingDayStart = new Date(beijingSolarYear, beijingSolarMonth - 1, beijingSolarDay);
    crossedDay = Math.abs(trueSolarDate.getTime() - beijingDayStart.getTime()) >= 86400000;
  }

  // 4. 根据校正后的真太阳时重新得到实际排盘时辰与日期
  const trueTime = timeToHourIndex(trueSolarDate.getHours(), trueSolarDate.getMinutes());
  const useHour = trueSolarDate.getHours();
  const useMinute = trueSolarDate.getMinutes();
  let useYear = trueSolarDate.getFullYear();
  let useMonth = trueSolarDate.getMonth() + 1;
  let useDay = trueSolarDate.getDate();

  if (crossedDay) {
    // 校正后进入前一天/后一天
    const adjusted = addDays(beijingSolarYear, beijingSolarMonth, beijingSolarDay, offsetMinutes > 0 ? 1 : -1);
    useYear = adjusted.year;
    useMonth = adjusted.month;
    useDay = adjusted.day;
  }

  // 5. 真太阳时信息（供 UI 展示）
  const beijingHourIdx = birthInfo.hour;
  const trueSolarHourIdx = trueTime.hourIdx;
  const trueSolarIsLate = trueTime.isLate;
  const trueSolarTime: TrueSolarTimeInfo = {
    enabled: enableTrueSolar,
    longitude: birthInfo.longitude,
    beijingHourIdx,
    trueSolarHourIdx,
    offsetMinutes: Math.round(offsetMinutes * 10) / 10,
    beijingTimeText: formatTime(hour, minute),
    trueSolarTimeText: formatTime(useHour, useMinute),
    crossedDay,
    useYear,
    useMonth,
    useDay,
    useHour,
    useMinute,
  };

  // 根据校正后的公历时间构造 Solar/Lunar
  let solar: LunarJS.Solar;
  let lunar: LunarJS.Lunar;
  solar = Solar.fromYmdHms(useYear, useMonth, useDay, useHour, useMinute, 0);
  lunar = solar.getLunar();
  const eightChar = lunar.getEightChar();

  // 晚子时：让时柱按当日（一日千首）排，而非次日
  if (trueSolarIsLate) {
    eightChar.setSect(1);
  }

  // 日主
  const dayGanZhi = eightChar.getDay();
  const dayMaster = dayGanZhi[0];
  const dayMasterWuXing: WuXing = GAN_WUXING[dayMaster];
  const dayMasterYinYang: YinYang = GAN_YINYANG[dayMaster];

  // 四柱
  const pillars = {
    year: buildPillar(eightChar, 'year', dayMaster),
    month: buildPillar(eightChar, 'month', dayMaster),
    day: buildPillar(eightChar, 'day', dayMaster),
    time: buildPillar(eightChar, 'time', dayMaster),
  };

  // 起运（lunar.js 约定 gender: 1=男 0=女；sect: 1=按起运日，子平通法）
  // 注意与 BirthInfo.gender 的 'male'|'female' 是反的，需手动转换
  const genderNum = birthInfo.gender === 'male' ? 1 : 0;
  const yun = eightChar.getYun(genderNum, 1);
  const startSolar = yun.getStartSolar();
  const yunStart: YunStartInfo = {
    startYear: yun.getStartYear(),
    startMonth: yun.getStartMonth(),
    startDay: yun.getStartDay(),
    startHour: yun.getStartHour(),
    forward: yun.isForward(),
    startSolarYmd: formatDate(startSolar.getYear(), startSolar.getMonth(), startSolar.getDay()),
  };

  // 大运（index 0 = 起运前段，ganZhi 为空字符串）
  const daYunList: any[] = yun.getDaYun(daYunCount);
  const daYuns: DaYunItem[] = daYunList.map((dy: any) => {
    const gz = dy.getGanZhi();
    const isEmpty = !gz;
    const gan = isEmpty ? '' : gz[0];
    const zhi = isEmpty ? '' : gz[1];
    return {
      index: dy.getIndex(),
      ganZhi: gz,
      startYear: dy.getStartYear(),
      endYear: dy.getEndYear(),
      startAge: dy.getStartAge(),
      endAge: dy.getEndAge(),
      gan,
      zhi,
      ganShiShen: isEmpty ? null : calcShiShen(dayMaster, gan),
      zhiShiShen: isEmpty ? null : calcZhiBenQiShiShen(dayMaster, zhi),
      ganWuXing: isEmpty ? null : GAN_WUXING[gan],
      zhiWuXing: isEmpty ? null : ZHI_WUXING[zhi],
    };
  });

  // 当前大运定位
  const currentYear = new Date().getFullYear();
  // 默认指向最后一步大运：兜底超龄情况（currentYear 超过所有大运 endYear）
  let currentDaYunIndex = daYuns.length - 1;
  for (let i = 1; i < daYuns.length; i++) {
    const dy = daYuns[i];
    if (currentYear >= dy.startYear && currentYear <= dy.endYear) {
      currentDaYunIndex = i;
      break;
    }
    if (currentYear < dy.startYear) {
      // 早于第一步大运，仍在起运前段
      currentDaYunIndex = 0;
      break;
    }
  }
  // 兜底：若超过所有大运 endYear，仍指向最后一步（已是默认值，此处显式标注意图）
  if (daYuns.length > 0 && currentYear > daYuns[daYuns.length - 1].endYear) {
    currentDaYunIndex = daYuns.length - 1;
  }

  // 当前流年（从当前大运的流年里找当前公历年）
  let currentLiuNian: LiuNianItem | undefined;
  const curDaYun = daYunList[currentDaYunIndex];
  if (curDaYun) {
    const liuNianList: any[] = curDaYun.getLiuNian(10);
    const found = liuNianList.find((li: any) => li.getYear() === currentYear);
    if (found) {
      currentLiuNian = buildLiuNianItem(found, dayMaster);
    }
  }

  // 神煞
  const shenShas = computeShenShas(pillars);

  // 农历年干支（立春换年版本，与八字年柱一致）
  const lunarYearGanZhi = lunar.getYearInGanZhiExact();

  // 先构造基础 chart（不含 geju/yongShen），供阶段2格局/用神计算使用
  const baseChart: BaziChart = {
    birthInfo,
    solarYear: solar.getYear(),
    solarMonth: solar.getMonth(),
    solarDay: solar.getDay(),
    solarHour: solar.getHour(),
    lunarYearGanZhi,
    pillars,
    dayMaster,
    dayMasterWuXing,
    dayMasterYinYang,
    taiYuan: eightChar.getTaiYuan(),
    mingGong: eightChar.getMingGong(),
    shenGong: eightChar.getShenGong(),
    yunStart,
    daYuns,
    currentDaYunIndex,
    currentLiuNian,
    shenShas,
    trueSolarTime,
  };

  // 阶段2：格局识别与用神计算（注入 chart，供 UI 与 prompt 使用）
  const geju = detectGeju(baseChart);
  const yongShen = computeYongShen(baseChart);

  const chartWithYongShen: BaziChart = {
    ...baseChart,
    geju,
    yongShen,
  };

  // 刑冲克害检测（依赖 yongShen/大运/流年，必须在用神计算之后）
  const clashes = detectClashes(chartWithYongShen);

  return {
    ...chartWithYongShen,
    clashes,
  };
}

/**
 * 取某一大运的流年列表（按需调用，避免每次排盘都算所有流年）
 *
 * @param chart 已构建的八字盘
 * @param daYunIndex 大运在 daYuns 数组中的索引（1 起为正式大运）
 * @param count 流年数（默认 10）
 */
export function getDaYunLiuNian(
  chart: BaziChart,
  daYunIndex: number,
  count: number = 10,
) {
  // 重新调用 lunar-javascript 取流年（chart 中只存了 DaYunItem，没存原始 DaYun 对象）
  // 若启用真太阳时，使用校正后的时间；否则按北京时间
  const useTime = chart.trueSolarTime;
  let solar: LunarJS.Solar;
  let isLate = false;
  if (useTime.enabled) {
    solar = Solar.fromYmdHms(useTime.useYear, useTime.useMonth, useTime.useDay, useTime.useHour, useTime.useMinute, 0);
    isLate = useTime.trueSolarHourIdx === 12;
  } else {
    const { hour, minute } = hourIndexToTime(chart.birthInfo.hour, chart.birthInfo.isLateZiShi);
    solar = Solar.fromYmdHms(chart.birthInfo.year, chart.birthInfo.month, chart.birthInfo.day, hour, minute, 0);
    isLate = chart.birthInfo.isLateZiShi ?? false;
  }
  const eightChar = solar.getLunar().getEightChar();
  if (isLate) eightChar.setSect(1);

  const genderNum = chart.birthInfo.gender === 'male' ? 1 : 0;
  const yun = eightChar.getYun(genderNum, 1);
  const daYunList = yun.getDaYun(Math.max(daYunIndex + 1, 10));
  const dy = daYunList[daYunIndex];
  if (!dy) return [];
  const liuNianList: any[] = dy.getLiuNian(count);
  return liuNianList.map((li: any) => buildLiuNianItem(li, chart.dayMaster));
}
