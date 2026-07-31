/**
 * 嫁娶择日模块 - 核心算法
 *
 * 正统八字嫁娶四层过滤流水线：
 *   1. 通书硬过滤（一票否决）：月破、杨公十三忌、三娘煞、四离四绝、
 *      四立二分二至节气当天、嫁娶周堂夫妇位、嫁娶周堂翁姑位（翁姑在世时）、
 *      冲翁姑属相日。
 *   2. 妨月过滤：妨夫主/妨女身默认硬过滤（可配置）；妨翁姑/妨父母可选过滤。
 *   3. 八字硬性规则（一票否决）：阴胎冲/阳气冲(fatal) → 夫星受克/天嗣受克/胎元冲/
 *      婚日冲新人日柱/婚日刑新娘日柱(sarious) → 婚日害新娘日柱(minor)。
 *      不将日/天德月德/带夫星天嗣仅展示不过滤。
 *   4. 古法维度排序：不将日>天德月德>带夫星天嗣>大利月>小利月>妨翁姑>妨父母>
 *      黄道>红鸾天喜>日柱三合六合>年支三合六合>吉神多寡>日期升序。
 *
 * 命理依据：《钦定协纪辨方书》卷四十五"嫁娶"篇 + 传统嫁娶择日通书。
 * 农历/干支/节气/黄黑道/建除/神煞由 lunar-javascript 计算（标准通书算法）。
 * 八字排盘复用 src/core/bazi/algorithm.ts 的 buildBaziChart（含真太阳时校正）。
 *
 * 【年支精确性】行嫁月份表索引用立春换年的年支（brideChart.pillars.year.zhi），
 *   即 lunar.getYearInGanZhiExact() 的第二字，而非 getYearZhi()
 *   （后者按农历正月初一换年，立春前后会错位）。
 */
import { Solar, Lunar } from 'lunar-javascript';
import type * as LunarJS from 'lunar-javascript';
import type { JiaquInput, JiaquDayResult, JiaquResult, SolarDate } from './types';
import type { XingJiaMonthType } from './constants';
import {
  XINGJIA_MONTH_TABLE,
  YANGGONG_JI, SANNIANG_SHA,
  ZHOUTANG_BIG, ZHOUTANG_SMALL, ZHOUTANG_FATAL, ZHOUTANG_ELDER,
  SI_LI_JIE_QI, SI_JUE_JIE_QI,
  HONG_LUAN, TIAN_XI,
} from './constants';
import { LIU_CHONG, SAN_HE, LIU_HE, LIU_HAI, ZHI_XIAO, isChong, isSanHe, isLiuHe } from '@/shared/bazi/relations';
import { buildBaziChart } from '@/shared/bazi/algorithm';
import type { BaziChart } from '@/shared/bazi/types';
import type { BirthInfo } from '@/ziwei/core/types';
import { evaluateBaziRules, evaluateHours } from './bazi-rules';
import type { BaziRuleOptions } from './bazi-rules';

/** 八节气名（四立 + 二分二至），其当天忌嫁娶，其前一日为四离四绝 */
const EIGHT_JIE_QI: readonly string[] = [...SI_LI_JIE_QI, ...SI_JUE_JIE_QI];

/** 从 constants.ts 的数组数据构建地支关系查表（避免重复定义） */
function buildZhiMap<T>(pairs: ReadonlyArray<readonly [string, string]>): Record<string, T> {
  const map: Record<string, T> = {} as Record<string, T>;
  for (const [a, b] of pairs) {
    (map as Record<string, string>)[a] = b as unknown as string;
    (map as Record<string, string>)[b] = a as unknown as string;
  }
  return map;
}
function buildSanHeMap(groups: ReadonlyArray<readonly string[]>): Record<string, readonly string[]> {
  const map: Record<string, string[]> = {};
  for (const g of groups) {
    for (const z of g) {
      map[z] = g.filter((x) => x !== z);
    }
  }
  return map as Record<string, readonly string[]>;
}

const ZHI_CHONG = buildZhiMap<string>(LIU_CHONG);
const ZHI_LIU_HE = buildZhiMap<string>(LIU_HE);
const ZHI_HAI = buildZhiMap<string>(LIU_HAI);
const ZHI_SAN_HE = buildSanHeMap(SAN_HE);
/** 地支→三刑（被刑者列表，精确版：丑未不互刑=六冲；辰午酉亥自刑） */
const ZHI_XING: Readonly<Record<string, ReadonlyArray<string>>> = Object.freeze({
  寅:Object.freeze(['巳','申'] as const),申:Object.freeze(['寅','巳'] as const),巳:Object.freeze(['寅','申'] as const),
  丑:Object.freeze(['戌'] as const),戌:Object.freeze(['丑','未'] as const),未:Object.freeze(['戌'] as const),
  子:Object.freeze(['卯'] as const),卯:Object.freeze(['子'] as const),
  辰:Object.freeze(['辰'] as const),午:Object.freeze(['午'] as const),酉:Object.freeze(['酉'] as const),亥:Object.freeze(['亥'] as const),
});
/** 地支→嫁娶忌生肖地支（冲+害，2个/日），用于嫁娶煞忌长辈属相过滤 */
const ZHI_JIAQU_JI: Readonly<Record<string, ReadonlyArray<string>>> = Object.freeze({
  子: Object.freeze(['午', '未'] as const),  // 冲午+害未
  丑: Object.freeze(['未', '午'] as const),  // 冲未+害午
  寅: Object.freeze(['申', '巳'] as const),  // 冲申+害巳
  卯: Object.freeze(['酉', '辰'] as const),  // 冲酉+害辰
  辰: Object.freeze(['戌', '卯'] as const),  // 冲戌+害卯
  巳: Object.freeze(['亥', '寅'] as const),  // 冲亥+害寅
  午: Object.freeze(['子', '丑'] as const),  // 冲子+害丑
  未: Object.freeze(['丑', '子'] as const),  // 冲丑+害子
  申: Object.freeze(['寅', '亥'] as const),  // 冲寅+害亥
  酉: Object.freeze(['卯', '戌'] as const),  // 冲卯+害戌
  戌: Object.freeze(['辰', '酉'] as const),  // 冲辰+害酉
  亥: Object.freeze(['巳', '申'] as const),  // 冲巳+害申
});

/** 默认硬过滤的妨月类型（与 JiaquPage 默认值一致，4 项） */
const DEFAULT_BLOCK_MONTH_TYPES: XingJiaMonthType[] = ['妨夫主', '妨女身', '妨翁姑', '妨父母'];

/** 判定某公历日是否为八节气之一当天
 *  用 lunar.getJieQi() 取当日节气名（非节气日返回空串），
 *  避免 getJieQiTable() 的跨年作用域问题（冬至等年末节气会落在次年表内）。 */
function isOneOfEightJieQi(solar: LunarJS.Solar): boolean {
  const lunar = solar.getLunar();
  const name = lunar.getJieQi();
  return name !== '' && EIGHT_JIE_QI.includes(name);
}

/** 判定某公历日是否为四离四绝（即次日为八节气之一） */
function isSiLiJue(solar: LunarJS.Solar): boolean {
  const next = solar.next(1);
  return isOneOfEightJieQi(next);
}

/** 判定农历月是否为大月（30 天）：尝试构造三十日，失败即小月（29 天） */
function isLunarBigMonth(lunarYear: number, lunarMonth: number): boolean {
  try {
    Lunar.fromYmdHms(lunarYear, lunarMonth, 30, 12, 0, 0);
    return true;
  } catch {
    return false;
  }
}

/** 取嫁娶周堂方位 */
function getZhouTang(lunarMonth: number, lunarDay: number, lunarYear: number): string {
  const big = isLunarBigMonth(lunarYear, lunarMonth);
  const seq = big ? ZHOUTANG_BIG : ZHOUTANG_SMALL;
  return seq[(lunarDay - 1) % 8];
}

/** 取行嫁月份妨害类型 */
function getXingJiaMonthType(brideYearZhi: string, lunarMonth: number): XingJiaMonthType {
  const table = XINGJIA_MONTH_TABLE[brideYearZhi];
  if (!table) {
    throw new Error(`无效的女命年支: ${brideYearZhi}（须为子/丑/寅/卯/辰/巳/午/未/申/酉/戌/亥之一）`);
  }
  // 闰月归并到本气月（闰六月按六月论）
  const m = Math.abs(lunarMonth);
  for (const key of Object.keys(table) as XingJiaMonthType[]) {
    if (table[key].includes(m)) return key;
  }
  // 理论不会到（12 月均在表中）
  throw new Error(`行嫁月份表查表失败: 年支=${brideYearZhi}, 月=${m}`);
}

/** 根据婚日地支推算娶亲/送亲忌宜属相
 *  忌：冲/刑/害日支的属相
 *  宜：三合/六合日支的属相
 *  返回生肖中文名（鼠牛虎兔…），不参与择日过滤，仅结果展示 */
function computeQinChong(dayZhi: string): { yi: string[]; ji: string[] } {
  const ji = new Set<string>();
  // 冲
  const chong = ZHI_CHONG[dayZhi];
  if (chong) ji.add(ZHI_XIAO[chong]);
  // 害
  const hai = ZHI_HAI[dayZhi];
  if (hai) ji.add(ZHI_XIAO[hai]);
  // 刑
  for (const x of ZHI_XING[dayZhi] ?? []) {
    ji.add(ZHI_XIAO[x]);
  }
  // 宜：三合 + 六合
  const yi = new Set<string>();
  for (const z of ZHI_SAN_HE[dayZhi] ?? []) {
    yi.add(ZHI_XIAO[z]);
  }
  const liuHe = ZHI_LIU_HE[dayZhi];
  if (liuHe) yi.add(ZHI_XIAO[liuHe]);
  return { yi: [...yi], ji: [...ji] };
}

/** 评估单日 */
function evaluateDay(
  input: JiaquInput,
  solar: LunarJS.Solar,
  brideChart: BaziChart,
  groomChart: BaziChart,
  brideYearZhi: string,
): JiaquDayResult {
  const lunar = solar.getLunar();

  // ===== 基础数据 =====
  const lunarMonth = lunar.getMonth();            // 闰月为负
  const lunarDay = lunar.getDay();                // 1-30
  const lunarYear = lunar.getYear();              // 农历年
  const dayGanZhi = lunar.getDayInGanZhi();
  const dayZhi = lunar.getDayZhi();
  const monthGanZhi = lunar.getMonthInGanZhi();
  const monthZhi = lunar.getMonthZhi();
  const yearGanZhiExact = lunar.getYearInGanZhiExact();
  const monthInChinese = lunar.getMonthInChinese();
  const dayInChinese = lunar.getDayInChinese();

  const lunarText = `${yearGanZhiExact}年${monthInChinese}月${dayInChinese}`;

  const xingJiaType = getXingJiaMonthType(brideYearZhi, lunarMonth);
  const tianShen = lunar.getDayTianShen();
  const tianShenType = lunar.getDayTianShenType();
  const zhiXing = lunar.getZhiXing();
  const zhouTang = getZhouTang(lunarMonth, lunarDay, lunarYear);
  const yi = lunar.getDayYi();
  const ji = lunar.getDayJi();
  const jiShen = lunar.getDayJiShen();
  const xiongSha = lunar.getDayXiongSha();

  const hongLuan = HONG_LUAN[brideYearZhi] === dayZhi;
  const tianXi = TIAN_XI[brideYearZhi] === dayZhi;

  const solarDate: SolarDate = {
    year: solar.getYear(),
    month: solar.getMonth(),
    day: solar.getDay(),
    weekday: new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay()).getDay(),
  };

  // ===== 通书硬过滤（一票否决）=====
  const blockReasons: string[] = [];
  const opts = {
    blockYangGong: input.blockYangGong ?? true,
    blockSanNiang: input.blockSanNiang ?? true,
    blockSiLiJue: input.blockSiLiJue ?? true,
    blockJieQiDay: input.blockJieQiDay ?? true,
    blockZhouTangFatal: input.blockZhouTangFatal ?? true,
    blockZhouTangElder: input.blockZhouTangElder ?? true,
    blockMonthPo: input.blockMonthPo ?? true,
    blockChongElder: input.blockChongElder ?? true,
  };

  // 月破：日支冲月建
  if (opts.blockMonthPo && isChong(dayZhi, monthZhi)) {
    blockReasons.push(`月破（日支${dayZhi}冲月建${monthZhi}）`);
  }

  // 杨公十三忌
  if (opts.blockYangGong) {
    const m = Math.abs(lunarMonth);
    if (YANGGONG_JI.some(([mm, dd]) => mm === m && dd === lunarDay)) {
      blockReasons.push('杨公十三忌');
    }
  }

  // 三娘煞
  if (opts.blockSanNiang && SANNIANG_SHA.includes(lunarDay)) {
    blockReasons.push('三娘煞');
  }

  // 四离四绝
  if (opts.blockSiLiJue && isSiLiJue(solar)) {
    blockReasons.push('四离四绝');
  }

  // 八节气当天
  if (opts.blockJieQiDay && isOneOfEightJieQi(solar)) {
    blockReasons.push('节气当天（四立二分二至）');
  }

  // 嫁娶周堂：夫妇位断不可用
  if (opts.blockZhouTangFatal && ZHOUTANG_FATAL.has(zhouTang)) {
    blockReasons.push(`周堂值${zhouTang}（夫妇位，断不可用）`);
  }

  // 嫁娶周堂：翁姑位（翁姑在世则忌，无翁姑则不忌）
  if (opts.blockZhouTangElder && ZHOUTANG_ELDER.has(zhouTang)) {
    if (zhouTang === '翁' && input.fatherInLawYearZhi) {
      blockReasons.push('周堂值翁（有翁在世）');
    } else if (zhouTang === '姑' && input.motherInLawYearZhi) {
      blockReasons.push('周堂值姑（有姑在世）');
    }
  }

  // 冲双方父母属相（翁姑=男方父母 + 岳父母=女方父母；传统"嫁娶逢冲父母日"指双方父母）
  if (opts.blockChongElder) {
    if (input.fatherInLawYearZhi && isChong(dayZhi, input.fatherInLawYearZhi)) {
      blockReasons.push(`日支${dayZhi}冲翁属相${input.fatherInLawYearZhi}`);
    }
    if (input.motherInLawYearZhi && isChong(dayZhi, input.motherInLawYearZhi)) {
      blockReasons.push(`日支${dayZhi}冲姑属相${input.motherInLawYearZhi}`);
    }
    if (input.brideFatherYearZhi && isChong(dayZhi, input.brideFatherYearZhi)) {
      blockReasons.push(`日支${dayZhi}冲岳父属相${input.brideFatherYearZhi}`);
    }
    if (input.brideMotherYearZhi && isChong(dayZhi, input.brideMotherYearZhi)) {
      blockReasons.push(`日支${dayZhi}冲岳母属相${input.brideMotherYearZhi}`);
    }
  }

  // 嫁娶煞忌长辈属相：日支的冲+害生肖若含长辈属相则否决（独立于六冲过滤）
  if (input.blockJiaQuShaJi !== false) {
    const jiZhis = ZHI_JIAQU_JI[dayZhi];
    const elders: Array<{ label: string; zhi: string | undefined }> = [
      { label: '翁', zhi: input.fatherInLawYearZhi },
      { label: '姑', zhi: input.motherInLawYearZhi },
      { label: '岳父', zhi: input.brideFatherYearZhi },
      { label: '岳母', zhi: input.brideMotherYearZhi },
    ];
    for (const { label, zhi } of elders) {
      if (zhi && jiZhis.includes(zhi)) {
        blockReasons.push(`嫁娶煞忌${label}属相${ZHI_XIAO[zhi]}（日支${dayZhi}，${isChong(dayZhi, zhi) ? '冲' : '害'}${ZHI_XIAO[zhi]}）`);
      }
    }
  }

  // 冲兄弟姊妹属相（双方各自兄弟姊妹，冲任一即否决）
  if (input.blockChongSibling !== false) {
    for (const zhi of input.groomSiblingZhis ?? []) {
      if (isChong(dayZhi, zhi)) {
        blockReasons.push(`日支${dayZhi}冲男方兄弟属相${zhi}`);
      }
    }
    for (const zhi of input.brideSiblingZhis ?? []) {
      if (isChong(dayZhi, zhi)) {
        blockReasons.push(`日支${dayZhi}冲女方姊妹属相${zhi}`);
      }
    }
  }

  // 妨月硬过滤
  const blockMonthTypes = input.blockMonthTypes ?? DEFAULT_BLOCK_MONTH_TYPES;
  if (blockMonthTypes.includes(xingJiaType)) {
    blockReasons.push(`${xingJiaType}月（硬过滤）`);
  }

  // ===== 八字硬性规则（一票否决）=====
  const baziOpts: BaziRuleOptions = {
    blockYinTaiChong: input.blockYinTaiChong,
    blockYangQiChong: input.blockYangQiChong,
    blockFuXingChong: input.blockFuXingChong,
    blockTianSiChong: input.blockTianSiChong,
    blockTaiYuanChong: input.blockTaiYuanChong,
    blockDayPillarChong: input.blockDayPillarChong,
    blockDayPillarXing: input.blockDayPillarXing,
    blockDayPillarHai: input.blockDayPillarHai,
    blockGroomDayMasterKe: input.blockGroomDayMasterKe,
    blockBrideDayMasterKe: input.blockBrideDayMasterKe,
  };
  const baziResult = evaluateBaziRules(brideChart, groomChart, solar, baziOpts);
  // 复用 baziResult.derivation，避免 evaluateHours 重复调用 deriveBaziData
  const hours = evaluateHours(brideChart, groomChart, solar, baziResult.derivation);

  // 二十八宿（lunar-javascript 有 getXiu 系列，类型声明见 src/types/lunar-javascript.d.ts）
  const xiu = {
    name: lunar.getXiu(),
    luck: lunar.getXiuLuck(),
    song: lunar.getXiuSong(),
    zheng: lunar.getZheng(),
    animal: lunar.getAnimal(),
    gong: lunar.getGong(),
  };

  // 八字硬规则否决原因（verdict=fail 者）
  for (const v of baziResult.verdicts) {
    if (v.verdict === 'fail') {
      blockReasons.push(`${v.rule}：${v.fact}`);
    }
  }

  const passed = blockReasons.length === 0;

  return {
    solar: solarDate,
    lunarText,
    lunarMonth,
    lunarDay,
    dayGanZhi,
    dayZhi,
    monthGanZhi,
    monthZhi,
    xingJiaType,
    tianShen,
    tianShenType,
    zhiXing,
    zhouTang,
    yi,
    ji,
    jiShen,
    xiongSha,
    passed,
    blockReasons,
    hongLuan,
    tianXi,
    bazi: {
      derivation: baziResult.derivation,
      verdicts: baziResult.verdicts,
      buJiang: baziResult.buJiang,
      tianDe: baziResult.tianDe,
      yueDe: baziResult.yueDe,
      tianDeHe: baziResult.tianDeHe,
      yueDeHe: baziResult.yueDeHe,
      hours,
      qinSongShen: computeQinChong(dayZhi),
      xiu,
    },
  };
}

/** 行嫁月份类型古法优先级（数值小者优） */
const XINGJIA_PRIORITY: Record<XingJiaMonthType, number> = {
  '大利': 0,
  '小利': 1,
  '妨翁姑': 2,
  '妨父母': 3,
  '妨夫主': 4,
  '妨女身': 5,
};

/** 古法排序上下文（新人四柱关键支） */
interface GuFaSortCtx {
  brideYearZhi: string;
  brideDayZhi: string;
  groomDayZhi: string;
}

/** 统计婚日带夫星/天嗣命中数（fact 含"（吉）"者） */
function countDaiXing(day: JiaquDayResult): number {
  if (!day.bazi) return 0;
  let count = 0;
  for (const v of day.bazi.verdicts) {
    if ((v.rule === '婚日带夫星' || v.rule === '婚日带天嗣') && v.fact.includes('（吉）')) {
      count++;
    }
  }
  return count;
}

/**
 * 古法维度排序（仅决定可用日展示先后，非打分）：
 *   不将日 > 天德月德 > 带夫星天嗣 > 大利月 > 小利月 > 妨翁姑 > 妨父母 >
 *   黄道 > 红鸾天喜 > 日柱三合六合 > 年支三合六合 > 吉神多寡 > 日期升序
 */
function compareByGuFa(a: JiaquDayResult, b: JiaquDayResult, ctx: GuFaSortCtx): number {
  // 0. 不将日优先
  const aBuJiang = a.bazi?.buJiang ? 0 : 1;
  const bBuJiang = b.bazi?.buJiang ? 0 : 1;
  if (aBuJiang !== bBuJiang) return aBuJiang - bBuJiang;

  // 1. 天德/月德到日优先（多者优先）
  const aDe = (a.bazi?.tianDe ? 1 : 0) + (a.bazi?.yueDe ? 1 : 0);
  const bDe = (b.bazi?.tianDe ? 1 : 0) + (b.bazi?.yueDe ? 1 : 0);
  if (aDe !== bDe) return bDe - aDe;

  // 2. 婚日带夫星/天嗣优先
  const aDai = countDaiXing(a);
  const bDai = countDaiXing(b);
  if (aDai !== bDai) return bDai - aDai;

  // 3. 行嫁月份类型优先级
  const pa = XINGJIA_PRIORITY[a.xingJiaType];
  const pb = XINGJIA_PRIORITY[b.xingJiaType];
  if (pa !== pb) return pa - pb;

  // 4. 黄道优先于黑道
  const aHuang = a.tianShenType === '黄道' ? 0 : 1;
  const bHuang = b.tianShenType === '黄道' ? 0 : 1;
  if (aHuang !== bHuang) return aHuang - bHuang;

  // 5. 红鸾天喜命中数（多者优先）
  const aJi = (a.hongLuan ? 1 : 0) + (a.tianXi ? 1 : 0);
  const bJi = (b.hongLuan ? 1 : 0) + (b.tianXi ? 1 : 0);
  if (aJi !== bJi) return bJi - aJi;

  // 6. 婚日与新人日柱三合/六合
  const aHeDay = (isSanHe(a.dayZhi, ctx.brideDayZhi) || isLiuHe(a.dayZhi, ctx.brideDayZhi)
    || isSanHe(a.dayZhi, ctx.groomDayZhi) || isLiuHe(a.dayZhi, ctx.groomDayZhi)) ? 0 : 1;
  const bHeDay = (isSanHe(b.dayZhi, ctx.brideDayZhi) || isLiuHe(b.dayZhi, ctx.brideDayZhi)
    || isSanHe(b.dayZhi, ctx.groomDayZhi) || isLiuHe(b.dayZhi, ctx.groomDayZhi)) ? 0 : 1;
  if (aHeDay !== bHeDay) return aHeDay - bHeDay;

  // 7. 婚日与女方年支三合/六合
  const aHe = (isSanHe(a.dayZhi, ctx.brideYearZhi) || isLiuHe(a.dayZhi, ctx.brideYearZhi)) ? 0 : 1;
  const bHe = (isSanHe(b.dayZhi, ctx.brideYearZhi) || isLiuHe(b.dayZhi, ctx.brideYearZhi)) ? 0 : 1;
  if (aHe !== bHe) return aHe - bHe;

  // 8. 吉神多寡
  if (a.jiShen.length !== b.jiShen.length) return b.jiShen.length - a.jiShen.length;

  // 9. 日期升序
  return (
    a.solar.year - b.solar.year
    || a.solar.month - b.solar.month
    || a.solar.day - b.solar.day
  );
}

/**
 * 按是否启用真太阳时，准备传给 buildBaziChart 的 BirthInfo
 *
 * useTrueSolar=false 时清空 longitude，buildBaziChart 内部据此跳过真太阳时校正。
 */
function prepareBirthInfo(info: BirthInfo, useTrueSolar: boolean): BirthInfo {
  if (useTrueSolar) return info;
  return { ...info, longitude: undefined };
}

/**
 * 嫁娶择日主入口
 *
 * @param input 嫁娶输入（男女 BirthInfo、起止日期、过滤开关、八字规则开关等）
 * @returns 汇总结果：全部候选日 + 可用日（古法维度排序）+ 男女八字盘
 */
export function selectJiaquDates(input: JiaquInput): JiaquResult {
  // 排男女八字（daYunCount=0 跳过大运，减少体积）
  const brideChart = buildBaziChart(prepareBirthInfo(input.bride, input.useTrueSolarTime), 0);
  const groomChart = buildBaziChart(prepareBirthInfo(input.groom, input.useTrueSolarTime), 0);

  // 从八字盘派生女命年支（立春换年精确年支），用于行嫁月份表/红鸾天喜
  const brideYearZhi = brideChart.pillars.year.zhi;
  if (!XINGJIA_MONTH_TABLE[brideYearZhi]) {
    throw new Error(`无效的女命年支: ${brideYearZhi}`);
  }

  const { startDate, days } = input;
  const startSolar = Solar.fromYmdHms(startDate.year, startDate.month, startDate.day, 12, 0, 0);

  const allDays: JiaquDayResult[] = [];
  for (let i = 0; i < days; i++) {
    const s = startSolar.next(i);
    allDays.push(evaluateDay(input, s, brideChart, groomChart, brideYearZhi));
  }

  // 可用日：通过硬过滤的全部日次，按古法维度排序
  const sortCtx: GuFaSortCtx = {
    brideYearZhi,
    brideDayZhi: brideChart.pillars.day.zhi,
    groomDayZhi: groomChart.pillars.day.zhi,
  };
  const recommended = allDays
    .filter((d) => d.passed)
    .sort((a, b) => compareByGuFa(a, b, sortCtx));

  const monthGuide = XINGJIA_MONTH_TABLE[brideYearZhi];

  return {
    input,
    days: allDays,
    recommended,
    monthGuide,
    brideChart,
    groomChart,
  };
}

// 导出辅助函数供测试与 UI 使用
export {
  evaluateDay,
  getXingJiaMonthType,
  getZhouTang,
  isLunarBigMonth,
  isOneOfEightJieQi,
  isSiLiJue,
};
