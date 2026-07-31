/**
 * 嫁娶择日 - 八字硬性规则层
 *
 * 正统八字嫁娶择日的古法硬规则，独立于通书硬过滤（周堂/杨公忌等）。
 * 每条规则返回：规则名 + 原典依据 + 原文条件 + 实际匹配 + 判定(通过/否决/信息) + 严重度。
 *
 * 命理基准：《钦定协纪辨方书》卷四十五"嫁娶"篇 + 传统嫁娶择日通书。
 *
 * 规则清单（铁口直断，不做喜用神）：
 *   fatal   级：阴胎冲婚日 / 阳气冲婚日
 *   serious 级：夫星受克 / 天嗣受克 / 胎元冲婚日 / 婚日冲新人日柱 / 婚日刑新人日柱 / 婚日克新郎日主 / 婚日克新娘日主
 *   minor   级：婚日害新娘日柱
 *   info    项：不将日 / 天德到日 / 月德到日 / 天德合 / 月德合 / 婚日带夫星(吉) / 婚日带天嗣(吉) / 婚日生新郎日主(吉) / 婚日生新娘日主(吉)
 *
 * 【命理定义】
 *   阴胎 = 女命月柱干支（《协纪辨方书》通行解，非胎元）
 *   阳气 = 男命月柱干支
 *   夫星 = 女命正官天干（克日主的异性天干）
 *   天嗣 = 女命食神天干（日主所生的同性天干）
 *   胎元 = EightChar.getTaiYuan()（月柱后推一位：月干进一+月支进三）
 *   不将日 = 日支不冲月令且日干生扶日支（简化版，完整表后续迭代）
 */
import type { Solar as LunarJSSolar } from 'lunar-javascript';
import type { BaziChart, WuXing } from '@/core/bazi/types';
import { calcShiShen } from '@/core/bazi/ten-gods';
import { GAN, GAN_WUXING, ZHI_WUXING } from '@/core/bazi/constants';
import { isChong, isHai } from './constants';

// 地支刑对（精确版，排除丑未=六冲非刑）
// 寅巳申互刑（无恩之刑） / 丑戌刑、戌未刑（恃势之刑，丑未不刑是冲） / 子卯刑（无礼之刑）
const XING_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['寅', '巳'], ['寅', '申'], ['巳', '申'],
  ['丑', '戌'], ['戌', '未'],
  ['子', '卯'],
];
// 辰午酉亥自刑
const ZI_XING: ReadonlySet<string> = new Set(['辰', '午', '酉', '亥']);

export function isXing(a: string, b: string): boolean {
  // 自刑：辰见辰、午见午、酉见酉、亥见亥
  if (a === b && ZI_XING.has(a)) return true;
  // 互刑对
  return XING_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/** 五行相生：A生B */
const SHENG: Record<WuXing, WuXing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
/** 五行相克：A克B */
const KE: Record<WuXing, WuXing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

function ganKe(a: string, b: string): boolean {
  return KE[GAN_WUXING[a]] === GAN_WUXING[b];
}

// ===== 数据结构 =====

export type RuleVerdictLevel = 'pass' | 'fail' | 'info';
export type Severity = 'fatal' | 'serious' | 'minor';

export interface RuleVerdict {
  rule: string;          // 规则名 "阴胎冲婚日"
  source: string;        // 原典 "《协纪辨方书》卷四十五·嫁娶"
  condition: string;     // 原文条件 "婚日地支冲女命阴胎地支者大凶"
  fact: string;          // 实际匹配 "女命阴胎=甲寅，婚日地支=申，寅申冲"
  verdict: RuleVerdictLevel;
  severity?: Severity;   // fail 时的严重度
}

/** 男女八字派生数据 */
export interface BaziDerivation {
  yinTai: string;        // 女命阴胎（月柱干支）
  yangQi: string;        // 男命阳气（月柱干支）
  fuXingGan: string;     // 女命夫星天干（正官）
  tianSiGan: string;     // 女命天嗣天干（食神）
  taiYuan: string;       // 女命胎元
  brideDayZhi: string;   // 新娘日支
  brideHourZhi: string;  // 新娘时支
  groomDayZhi: string;   // 新郎日支
  groomHourZhi: string;  // 新郎时支
  brideYearZhi: string;  // 新娘年支
  groomYearZhi: string;  // 新郎年支
  groomDayMaster: string; // 新郎日主天干
  brideDayMaster: string; // 新娘日主天干
}

/** 八字规则开关 */
export interface BaziRuleOptions {
  blockYinTaiChong?: boolean;
  blockYangQiChong?: boolean;
  blockFuXingChong?: boolean;
  blockTianSiChong?: boolean;
  blockTaiYuanChong?: boolean;
  blockDayPillarChong?: boolean;
  blockDayPillarXing?: boolean;
  blockDayPillarHai?: boolean;
  /** 婚日天干克新郎日主（serious）：日干五行克新郎日主五行，不利男命 */
  blockGroomDayMasterKe?: boolean;
  /** 婚日克新娘日主（serious）：日干或日支五行克新娘日主五行，不利女命 */
  blockBrideDayMasterKe?: boolean;
}

/** 时辰吉凶 */
export interface HourLuck {
  hourIdx: number;       // 0-11 (子-亥)
  branch: string;        // "子"
  tianShen: string;      // 黄黑道神名
  tianShenType: string;  // 黄道/黑道
  yi: string[];          // 时辰宜
  ji: string[];          // 时辰忌
  chongBride: boolean;   // 冲新娘年/日/时支
  chongGroom: boolean;   // 冲新郎年/日/时支
  chongYinTai: boolean;  // 冲阴胎地支
  chongYangQi: boolean;  // 冲阳气地支
  usable: boolean;       // 该时辰是否可用
  forJieQin: boolean;    // 接亲适用（黄道+不冲新人）
  forShangXiaJiao: boolean; // 上下轿适用（黄道+不冲新娘）
  forBaiTang: boolean;   // 拜堂适用（黄道+不冲新人+不冲阴胎阳气）
}

// ===== 派生数据计算 =====

/**
 * 从男女八字盘派生嫁娶专用数据
 *
 * 夫星 = 遍历十天干，找 calcShiShen(日主, X) === '正官' 的 X
 * 天嗣 = 遍历十天干，找 calcShiShen(日主, X) === '食神' 的 X
 */
export function deriveBaziData(brideChart: BaziChart, groomChart: BaziChart): BaziDerivation {
  const brideDayMaster = brideChart.dayMaster;

  let fuXingGan = '';
  let tianSiGan = '';
  for (const g of GAN) {
    const ss = calcShiShen(brideDayMaster, g);
    if (ss === '正官' && !fuXingGan) fuXingGan = g;
    if (ss === '食神' && !tianSiGan) tianSiGan = g;
  }

  return {
    yinTai: brideChart.pillars.month.ganZhi,
    yangQi: groomChart.pillars.month.ganZhi,
    fuXingGan,
    tianSiGan,
    taiYuan: brideChart.taiYuan,
    brideDayZhi: brideChart.pillars.day.zhi,
    brideHourZhi: brideChart.pillars.time.zhi,
    groomDayZhi: groomChart.pillars.day.zhi,
    groomHourZhi: groomChart.pillars.time.zhi,
    brideYearZhi: brideChart.pillars.year.zhi,
    groomYearZhi: groomChart.pillars.year.zhi,
    groomDayMaster: groomChart.dayMaster,
    brideDayMaster: brideDayMaster,
  };
}

/** 取地支第二个字（干支字符串如"甲寅"→"寅"） */
function ganZhiToZhi(gz: string): string {
  return gz.length === 2 ? gz[1] : '';
}
function ganZhiToGan(gz: string): string {
  return gz.length === 2 ? gz[0] : '';
}

// ===== 不将日判定 =====

/**
 * 不将日判定（简化版）
 *
 * 《协纪辨方书》卷四十五"嫁娶"："凡嫁娶须用不将日。"
 * 简化条件：日支不冲月令 且 日干生扶日支（日干生日支 或 日干与日支同五行）
 *
 * 【已知限制】当前使用简化条件，非《协纪辨方书》完整不将日表（按月令阴阳逐日查表）。
 * 简化版可能产生假阳性/假阴性，待后续迭代替换为完整查表实现。
 */
export function isBuJiang(dayGan: string, dayZhi: string, monthZhi: string): boolean {
  if (isChong(dayZhi, monthZhi)) return false;
  const ganWx = GAN_WUXING[dayGan];
  const zhiWx = ZHI_WUXING[dayZhi];
  // 日干生日支 或 日干与日支同五行
  return SHENG[ganWx] === zhiWx || ganWx === zhiWx;
}

// ===== 主函数：评估单日全部八字规则 =====

/**
 * 对单日评估全部八字嫁娶硬性规则
 *
 * @returns derivation 派生数据 + verdicts 所有规则判定 + buJiang/tianDe/yueDe/tianDeHe/yueDeHe 吉神标记
 */
export function evaluateBaziRules(
  brideChart: BaziChart,
  groomChart: BaziChart,
  daySolar: LunarJSSolar,
  opts: BaziRuleOptions = {},
): {
  derivation: BaziDerivation;
  verdicts: RuleVerdict[];
  buJiang: boolean;
  tianDe: boolean;
  yueDe: boolean;
  tianDeHe: boolean;
  yueDeHe: boolean;
} {
  const derivation = deriveBaziData(brideChart, groomChart);
  const lunar = daySolar.getLunar();

  const dayGanZhi = lunar.getDayInGanZhi();
  const dayGan = ganZhiToGan(dayGanZhi);
  const dayZhi = ganZhiToZhi(dayGanZhi);
  const monthZhi = lunar.getMonthZhi();
  const jiShen: string[] = lunar.getDayJiShen();

  const verdicts: RuleVerdict[] = [];
  const o = {
    blockYinTaiChong: opts.blockYinTaiChong ?? true,
    blockYangQiChong: opts.blockYangQiChong ?? true,
    blockFuXingChong: opts.blockFuXingChong ?? true,
    blockTianSiChong: opts.blockTianSiChong ?? true,
    blockTaiYuanChong: opts.blockTaiYuanChong ?? true,
    blockDayPillarChong: opts.blockDayPillarChong ?? true,
    blockDayPillarXing: opts.blockDayPillarXing ?? true,
    blockDayPillarHai: opts.blockDayPillarHai ?? true,
    blockGroomDayMasterKe: opts.blockGroomDayMasterKe ?? true,
    blockBrideDayMasterKe: opts.blockBrideDayMasterKe ?? true,
  };

  // ===== 1. 阴胎冲婚日（fatal）=====
  const yinTaiZhi = ganZhiToZhi(derivation.yinTai);
  const yinTaiChong = isChong(dayZhi, yinTaiZhi);
  verdicts.push({
    rule: '阴胎冲婚日',
    source: '《协纪辨方书》卷四十五·嫁娶',
    condition: '婚日地支冲女命阴胎（月柱）地支者大凶',
    fact: `女命阴胎=${derivation.yinTai}（地支${yinTaiZhi}），婚日地支=${dayZhi}，${yinTaiChong ? `${yinTaiZhi}${dayZhi}冲` : '不冲'}`,
    verdict: (o.blockYinTaiChong && yinTaiChong) ? 'fail' : 'pass',
    severity: 'fatal',
  });

  // ===== 2. 阳气冲婚日（fatal）=====
  const yangQiZhi = ganZhiToZhi(derivation.yangQi);
  const yangQiChong = isChong(dayZhi, yangQiZhi);
  verdicts.push({
    rule: '阳气冲婚日',
    source: '《协纪辨方书》卷四十五·嫁娶',
    condition: '婚日地支冲男命阳气（月柱）地支者大凶',
    fact: `男命阳气=${derivation.yangQi}（地支${yangQiZhi}），婚日地支=${dayZhi}，${yangQiChong ? `${yangQiZhi}${dayZhi}冲` : '不冲'}`,
    verdict: (o.blockYangQiChong && yangQiChong) ? 'fail' : 'pass',
    severity: 'fatal',
  });

  // ===== 3. 夫星受克（serious）=====
  const fuXingKe = derivation.fuXingGan ? ganKe(dayGan, derivation.fuXingGan) : false;
  verdicts.push({
    rule: '夫星受克',
    source: '传统嫁娶通书',
    condition: '婚日天干克女命夫星（正官）天干者克婚姻',
    fact: `女命夫星=${derivation.fuXingGan || '未推得'}，婚日天干=${dayGan}，${fuXingKe ? `${dayGan}克${derivation.fuXingGan}` : '不克'}`,
    verdict: (o.blockFuXingChong && fuXingKe) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 4. 天嗣受克（serious）=====
  const tianSiKe = derivation.tianSiGan ? ganKe(dayGan, derivation.tianSiGan) : false;
  verdicts.push({
    rule: '天嗣受克',
    source: '传统嫁娶通书',
    condition: '婚日天干克女命天嗣（食神）天干者克子嗣',
    fact: `女命天嗣=${derivation.tianSiGan || '未推得'}，婚日天干=${dayGan}，${tianSiKe ? `${dayGan}克${derivation.tianSiGan}` : '不克'}`,
    verdict: (o.blockTianSiChong && tianSiKe) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 5. 胎元冲婚日（serious）=====
  const taiYuanZhi = ganZhiToZhi(derivation.taiYuan);
  const taiYuanChong = isChong(dayZhi, taiYuanZhi);
  verdicts.push({
    rule: '胎元冲婚日',
    source: '《协纪辨方书》卷四十五·嫁娶',
    condition: '婚日地支冲女命胎元地支者防流产',
    fact: `女命胎元=${derivation.taiYuan}（地支${taiYuanZhi}），婚日地支=${dayZhi}，${taiYuanChong ? `${taiYuanZhi}${dayZhi}冲` : '不冲'}`,
    verdict: (o.blockTaiYuanChong && taiYuanChong) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 6. 婚日冲新娘日柱（serious）=====
  const chongBrideDay = isChong(dayZhi, derivation.brideDayZhi);
  verdicts.push({
    rule: '婚日冲新娘日柱',
    source: '八字正统',
    condition: '婚日地支冲新娘日支者，比冲年支危害更大',
    fact: `新娘日支=${derivation.brideDayZhi}，婚日地支=${dayZhi}，${chongBrideDay ? `${derivation.brideDayZhi}${dayZhi}冲` : '不冲'}`,
    verdict: (o.blockDayPillarChong && chongBrideDay) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 7. 婚日冲新郎日柱（serious）=====
  const chongGroomDay = isChong(dayZhi, derivation.groomDayZhi);
  verdicts.push({
    rule: '婚日冲新郎日柱',
    source: '八字正统',
    condition: '婚日地支冲新郎日支者不利',
    fact: `新郎日支=${derivation.groomDayZhi}，婚日地支=${dayZhi}，${chongGroomDay ? `${derivation.groomDayZhi}${dayZhi}冲` : '不冲'}`,
    verdict: (o.blockDayPillarChong && chongGroomDay) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 8. 婚日刑新娘日柱（serious）=====
  const xingBrideDay = isXing(dayZhi, derivation.brideDayZhi);
  verdicts.push({
    rule: '婚日刑新娘日柱',
    source: '八字正统',
    condition: '婚日地支刑新娘日支者（寅巳申/丑戌未/子卯刑）主刑伤',
    fact: `新娘日支=${derivation.brideDayZhi}，婚日地支=${dayZhi}，${xingBrideDay ? '相刑' : '不刑'}`,
    verdict: (o.blockDayPillarXing && xingBrideDay) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 9. 婚日害新娘日柱（minor）=====
  const haiBrideDay = isHai(dayZhi, derivation.brideDayZhi);
  verdicts.push({
    rule: '婚日害新娘日柱',
    source: '八字正统',
    condition: '婚日地支六害新娘日支者主隔角暗伤',
    fact: `新娘日支=${derivation.brideDayZhi}，婚日地支=${dayZhi}，${haiBrideDay ? '相害' : '不相害'}`,
    verdict: (o.blockDayPillarHai && haiBrideDay) ? 'fail' : 'pass',
    severity: 'minor',
  });

  // ===== 10. 婚日克新郎日主（serious）=====
  const groomDMKe = ganKe(dayGan, derivation.groomDayMaster);
  verdicts.push({
    rule: '婚日克新郎日主',
    source: '八字正统',
    condition: '婚日天干克新郎日主者，损男命元气，大婚不宜',
    fact: `新郎日主=${derivation.groomDayMaster}（${GAN_WUXING[derivation.groomDayMaster]}），婚日天干=${dayGan}（${GAN_WUXING[dayGan]}），${groomDMKe ? `${dayGan}克${derivation.groomDayMaster}` : '不克'}`,
    verdict: (o.blockGroomDayMasterKe && groomDMKe) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 11. 婚日生新郎日主（info）=====
  const groomDMSheng = SHENG[GAN_WUXING[dayGan]] === GAN_WUXING[derivation.groomDayMaster];
  verdicts.push({
    rule: '婚日生新郎日主',
    source: '八字正统',
    condition: '婚日天干生新郎日主者，扶助男命元气，大吉',
    fact: `新郎日主=${derivation.groomDayMaster}（${GAN_WUXING[derivation.groomDayMaster]}），婚日天干=${dayGan}（${GAN_WUXING[dayGan]}），${groomDMSheng ? `${dayGan}生${derivation.groomDayMaster}（吉）` : '不生'}`,
    verdict: 'info',
  });

  // ===== 12. 婚日克新娘日主（serious）=====
  const brideDMGanKe = ganKe(dayGan, derivation.brideDayMaster);
  const brideDMZhiKe = KE[ZHI_WUXING[dayZhi]] === GAN_WUXING[derivation.brideDayMaster];
  const brideDMKe = brideDMGanKe || brideDMZhiKe;
  const brideDMKeDetail = brideDMGanKe
    ? `婚日天干${dayGan}（${GAN_WUXING[dayGan]}）克新娘日主${derivation.brideDayMaster}（${GAN_WUXING[derivation.brideDayMaster]}）`
    : brideDMZhiKe
      ? `婚日地支${dayZhi}（${ZHI_WUXING[dayZhi]}）克新娘日主${derivation.brideDayMaster}（${GAN_WUXING[derivation.brideDayMaster]}）`
      : '不克';
  verdicts.push({
    rule: '婚日克新娘日主',
    source: '八字正统',
    condition: '婚日天干或地支五行克新娘日主者，损女命元气，大婚不宜',
    fact: `新娘日主=${derivation.brideDayMaster}（${GAN_WUXING[derivation.brideDayMaster]}），婚日=${dayGanZhi}（干${GAN_WUXING[dayGan]}支${ZHI_WUXING[dayZhi]}），${brideDMKeDetail}`,
    verdict: (o.blockBrideDayMasterKe && brideDMKe) ? 'fail' : 'pass',
    severity: 'serious',
  });

  // ===== 13. 婚日生新娘日主（info）=====
  const brideDMSheng = SHENG[GAN_WUXING[dayGan]] === GAN_WUXING[derivation.brideDayMaster];
  verdicts.push({
    rule: '婚日生新娘日主',
    source: '八字正统',
    condition: '婚日天干生新娘日主者，扶助女命元气，大吉',
    fact: `新娘日主=${derivation.brideDayMaster}（${GAN_WUXING[derivation.brideDayMaster]}），婚日天干=${dayGan}（${GAN_WUXING[dayGan]}），${brideDMSheng ? `${dayGan}生${derivation.brideDayMaster}（吉）` : '不生'}`,
    verdict: 'info',
  });

  // ===== 14. 不将日（info）=====
  const buJiang = isBuJiang(dayGan, dayZhi, monthZhi);
  verdicts.push({
    rule: '不将日',
    source: '《协纪辨方书》卷四十五·嫁娶',
    condition: '日支不冲月令且日干生扶日支者为不将日，嫁娶首选用日',
    fact: `日干=${dayGan}（${GAN_WUXING[dayGan]}），日支=${dayZhi}（${ZHI_WUXING[dayZhi]}），月令=${monthZhi}，${buJiang ? '符合不将' : '非不将日'}`,
    verdict: 'info',
  });

  // ===== 15-18. 天德/月德/天德合/月德合（info）=====
  const tianDe = jiShen.includes('天德');
  const yueDe = jiShen.includes('月德');
  const tianDeHe = jiShen.includes('天德合');
  const yueDeHe = jiShen.includes('月德合');

  verdicts.push({
    rule: '天德到日',
    source: 'lunar.getDayJiShen',
    condition: '当日吉神含"天德"者，百无禁忌',
    fact: `当日吉神：${jiShen.length > 0 ? jiShen.join('、') : '无'}，${tianDe ? '天德在列' : '天德不在列'}`,
    verdict: 'info',
  });
  verdicts.push({
    rule: '月德到日',
    source: 'lunar.getDayJiShen',
    condition: '当日吉神含"月德"者，众凶解散',
    fact: `当日吉神：${jiShen.length > 0 ? jiShen.join('、') : '无'}，${yueDe ? '月德在列' : '月德不在列'}`,
    verdict: 'info',
  });
  if (tianDeHe || yueDeHe) {
    verdicts.push({
      rule: '天德合/月德合',
      source: 'lunar.getDayJiShen',
      condition: '天德合/月德合到日，吉神加权',
      fact: `天德合${tianDeHe ? '✓' : '✗'} 月德合${yueDeHe ? '✓' : '✗'}`,
      verdict: 'info',
    });
  }

  // ===== 19. 婚日带夫星（吉，info）=====
  const daiFuXing = derivation.fuXingGan ? dayGan === derivation.fuXingGan : false;
  verdicts.push({
    rule: '婚日带夫星',
    source: '传统嫁娶通书',
    condition: '婚日天干===女命夫星天干者旺夫',
    fact: `女命夫星=${derivation.fuXingGan || '未推得'}，婚日天干=${dayGan}，${daiFuXing ? '婚日带夫星（吉）' : '不带'}`,
    verdict: daiFuXing ? 'info' : 'info',
  });

  // ===== 20. 婚日带天嗣（吉，info）=====
  const daiTianSi = derivation.tianSiGan ? dayGan === derivation.tianSiGan : false;
  verdicts.push({
    rule: '婚日带天嗣',
    source: '传统嫁娶通书',
    condition: '婚日天干===女命天嗣天干者旺子嗣',
    fact: `女命天嗣=${derivation.tianSiGan || '未推得'}，婚日天干=${dayGan}，${daiTianSi ? '婚日带天嗣（吉）' : '不带'}`,
    verdict: 'info',
  });

  return {
    derivation,
    verdicts,
    buJiang,
    tianDe,
    yueDe,
    tianDeHe,
    yueDeHe,
  };
}

// ===== 时辰吉凶（结合新人四柱）=====

const HOUR_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/**
 * 评估当日 12 时辰吉凶，结合新人四柱排除冲克时辰
 *
 * 时辰可用条件：黄道 + 不冲新娘年/日/时支 + 不冲新郎年/日/时支 + 不冲阴胎 + 不冲阳气
 */
export function evaluateHours(
  brideChart: BaziChart,
  groomChart: BaziChart,
  daySolar: LunarJSSolar,
): HourLuck[] {
  const derivation = deriveBaziData(brideChart, groomChart);
  const yinTaiZhi = ganZhiToZhi(derivation.yinTai);
  const yangQiZhi = ganZhiToZhi(derivation.yangQi);

  // 新娘四支（年/日/时）
  const brideZhis = [derivation.brideYearZhi, derivation.brideDayZhi, derivation.brideHourZhi];
  const groomZhis = [derivation.groomYearZhi, derivation.groomDayZhi, derivation.groomHourZhi];

  const result: HourLuck[] = [];

  for (let i = 0; i < 12; i++) {
    const hourBranch = HOUR_BRANCHES[i];
    const lunar = daySolar.getLunar();
    // lunar.getTime(hourIdx) 返回 LunarTime 对象（类型声明见 src/types/lunar-javascript.d.ts）
    const lunarTimeAny = lunar.getTime(i);

    const tianShen = lunarTimeAny.getTianShen();
    const tianShenType = lunarTimeAny.getTianShenType();
    const yi = lunarTimeAny.getYi();
    const ji = lunarTimeAny.getJi();

    const chongBride = brideZhis.some((z) => isChong(hourBranch, z));
    const chongGroom = groomZhis.some((z) => isChong(hourBranch, z));
    const chongYinTai = isChong(hourBranch, yinTaiZhi);
    const chongYangQi = isChong(hourBranch, yangQiZhi);

    // 时辰可用：黄道 + 不冲新人四柱 + 不冲阴胎阳气
    const usable = tianShenType === '黄道' && !chongBride && !chongGroom && !chongYinTai && !chongYangQi;

    // 接亲：黄道 + 不冲新娘 + 不冲新郎
    const forJieQin = tianShenType === '黄道' && !chongBride && !chongGroom;
    // 上下轿：黄道 + 不冲新娘（新娘上下轿为主）
    const forShangXiaJiao = tianShenType === '黄道' && !chongBride;
    // 拜堂：黄道 + 不冲新人 + 不冲阴胎阳气（同 usable，最严格）
    const forBaiTang = usable;

    result.push({
      hourIdx: i,
      branch: hourBranch,
      tianShen,
      tianShenType,
      yi,
      ji,
      chongBride,
      chongGroom,
      chongYinTai,
      chongYangQi,
      usable,
      forJieQin,
      forShangXiaJiao,
      forBaiTang,
    });
  }

  return result;
}
