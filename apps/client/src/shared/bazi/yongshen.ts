/**
 * 子平八字模块 - 用神规则引擎
 *
 * 依据《穷通宝典》（调候）、《滴天髓》（通关）、《子平真诠》（扶抑）三法合一。
 * 优先级：调候 > 通关 > 病药 > 扶抑（病药阶段2 暂不实现，留接口）
 *
 * 核心算法：
 *   1. calcRiZhuStrength - 日主强弱（得令40% + 得地30% + 得势30%）
 *   2. tiaoHou - 调候用神（冬月火暖，夏月水凉）
 *   3. tongGuan - 通关用神（两神相战取通关之神调和）
 *   4. 扶抑 - 身强用官杀（克我），身弱用印（生我），中和取月令本气
 *
 * 喜忌仇神（铁口直断式）：
 *   喜神 = 生用神之神（生用即助用）
 *   忌神 = 克用神之神（克用即败事）
 *   仇神 = 生忌神之神（生忌即帮凶）
 *
 * 注：阶段2 实现调候/通关/扶抑三法；病药法留接口待阶段3 实现。
 */
import type {
  BaziChart, YongShenResult, YongShenType, RiZhuStrength, WuXing,
} from './types';
import {
  GAN_WUXING, ZHI_HIDE_GAN, WUXING_SHENG, WUXING_KE, getWuxingRelation,
} from './constants';

// ===== 用神旺衰评分阈值 =====
/** 月令本气与日主同我时的得令分值 */
const DELING_SCORE_TONGWO = 40;
/** 月令本气生日主时的得令分值 */
const DELING_SCORE_SHENGWO = 20;
/** 得令判定阈值（≥此值视为得令） */
const DELING_THRESHOLD = 20;
/** 得地：比劫/印根数 ≥ 此值得满分 */
const DEDI_ROOT_FOR_FULL = 2;
/** 得地满分 */
const DEDI_SCORE_FULL = 30;
/** 得地半分（1 处根） */
const DEDI_SCORE_HALF = 15;
/** 得势：比劫 ≥2 个的加分 */
const DESHI_BIJIAN_FULL = 22.5;
/** 得势：比劫 1 个的加分 */
const DESHI_BIJIAN_HALF = 11.25;
/** 得势：印星 ≥2 个的加分 */
const DESHI_YIN_FULL = 15;
/** 得势：印星 1 个的加分 */
const DESHI_YIN_HALF = 7.5;
/** 得势：比劫/印星数 ≥ 此值时给满分 */
const DESHI_COUNT_FOR_FULL = 2;
/** 得势判定阈值（≥此值视为得势） */
const DESHI_THRESHOLD = 22.5;
/** 强弱等级阈值 */
const STRENGTH_THRESHOLDS = { 身强: 70, 偏强: 55, 中和: 45, 偏弱: 30 } as const;

// ===== 五行反查辅助 =====

/** 找出生 target 的五行（生我之神，印星） */
function findShengWuXing(target: WuXing): WuXing {
  for (const k of ['金', '木', '水', '火', '土'] as WuXing[]) {
    if (WUXING_SHENG[k] === target) return k;
  }
  throw new Error(`找不到生${target}的五行，WUXING_SHENG 数据异常`);
}

/** 找出克 target 的五行（克我之神，官杀） */
function findKeWuXing(target: WuXing): WuXing {
  for (const k of ['金', '木', '水', '火', '土'] as WuXing[]) {
    if (WUXING_KE[k] === target) return k;
  }
  throw new Error(`找不到克${target}的五行，WUXING_KE 数据异常`);
}

// ===== 月令季节判定 =====

/** 冬月地支（亥子丑，寒极） */
const WINTER_BRANCHES = new Set(['亥', '子', '丑']);
/** 夏月地支（巳午未，热极） */
const SUMMER_BRANCHES = new Set(['巳', '午', '未']);

/**
 * 日主强弱判定
 *
 * 三法加权（书房派通法）：
 *   得令：月令本气为比劫（同我）+40，为印（生我）+20，其他 +0
 *   得地：四柱地支藏干中比劫/印根数 ≥2处 +30，1处 +15，0处 +0
 *   得势：四柱天干（除日主）中比劫数 ≥2个 +30，1个 +15，0个 +0
 *
 * 评分等级：
 *   ≥70 身强 / ≥55 偏强 / ≥45 中和 / ≥30 偏弱 / <30 身弱
 *
 * @returns 强弱 + 评分 + 三得详情 + 理由
 */
export function calcRiZhuStrength(chart: BaziChart): {
  strength: RiZhuStrength;
  score: number;
  deLing: boolean;
  deDi: boolean;
  deShi: boolean;
  reason: string;
} {
  const dayMasterWx = chart.dayMasterWuXing;
  const monthZhi = chart.pillars.month.zhi;
  const monthHideGan = ZHI_HIDE_GAN[monthZhi] ?? [];
  const monthBenQi = monthHideGan[0] ?? '';

  // ===== 1. 得令（月令本气与日主关系）=====
  let deLingScore = 0;
  let deLingReason = '';
  if (monthBenQi) {
    const benQiWx = GAN_WUXING[monthBenQi];
    const rel = getWuxingRelation(dayMasterWx, benQiWx);
    if (rel === '同我') {
      deLingScore = DELING_SCORE_TONGWO;
      deLingReason = `月令本气${monthBenQi}(${benQiWx})与日主同我，得令`;
    } else if (rel === '生我') {
      deLingScore = DELING_SCORE_SHENGWO;
      deLingReason = `月令本气${monthBenQi}(${benQiWx})生日主，次得令`;
    } else {
      deLingReason = `月令本气${monthBenQi}(${benQiWx})与日主${rel}，失令`;
    }
  }
  const deLing = deLingScore >= DELING_THRESHOLD;

  // ===== 2. 得地（地支藏干比劫/印根数）=====
  let rootCount = 0;
  const allZhi = [
    chart.pillars.year.zhi,
    chart.pillars.month.zhi,
    chart.pillars.day.zhi,
    chart.pillars.time.zhi,
  ];
  for (const zhi of allZhi) {
    const hideGan = ZHI_HIDE_GAN[zhi] ?? [];
    for (const gan of hideGan) {
      const ganWx = GAN_WUXING[gan];
      const rel = getWuxingRelation(dayMasterWx, ganWx);
      if (rel === '同我' || rel === '生我') {
        rootCount++;
      }
    }
  }
  let deDiScore = 0;
  if (rootCount >= DEDI_ROOT_FOR_FULL) deDiScore = DEDI_SCORE_FULL;
  else if (rootCount === 1) deDiScore = DEDI_SCORE_HALF;
  const deDi = deDiScore >= DEDI_SCORE_FULL;

  // ===== 3. 得势（天干比劫+印星；比劫帮身+=22.5，印星生身+=15）=====
  let bijianCount = 0;
  let yinCount = 0;
  const otherGans = [
    chart.pillars.year.gan,
    chart.pillars.month.gan,
    chart.pillars.time.gan,
  ];
  for (const gan of otherGans) {
    const ganWx = GAN_WUXING[gan];
    const rel = getWuxingRelation(dayMasterWx, ganWx);
    if (rel === '同我') bijianCount++;
    else if (rel === '生我') yinCount++;
  }
  let deShiScore = 0;
  if (bijianCount >= DESHI_COUNT_FOR_FULL) deShiScore += DESHI_BIJIAN_FULL;
  else if (bijianCount === 1) deShiScore += DESHI_BIJIAN_HALF;
  if (yinCount >= DESHI_COUNT_FOR_FULL) deShiScore += DESHI_YIN_FULL;
  else if (yinCount === 1) deShiScore += DESHI_YIN_HALF;
  const deShi = deShiScore >= DESHI_THRESHOLD;

  // ===== 总分 → 强弱等级 =====
  const totalScore = deLingScore + deDiScore + deShiScore;
  let strength: RiZhuStrength;
  if (totalScore >= STRENGTH_THRESHOLDS.身强) strength = '身强';
  else if (totalScore >= STRENGTH_THRESHOLDS.偏强) strength = '偏强';
  else if (totalScore >= STRENGTH_THRESHOLDS.中和) strength = '中和';
  else if (totalScore >= STRENGTH_THRESHOLDS.偏弱) strength = '偏弱';
  else strength = '身弱';

  const reason =
    `${deLingReason}；` +
    `地支${rootCount}处比劫/印根${deDi ? '得地' : '失地'}(+${deDiScore})；` +
    `天干${bijianCount}比劫${yinCount}印星${deShi ? '得势' : '失势'}(+${deShiScore})；` +
    `总分${totalScore} → ${strength}`;

  return {
    strength,
    score: totalScore,
    deLing, deDi, deShi,
    reason,
  };
}

/**
 * 调候用神判定（《穷通宝典》通法）
 *
 * 冬月（亥子丑）寒极 → 调候用火（暖局）
 * 夏月（巳午未）热极 → 调候用水（凉局）
 * 春秋月令已有木金调和 → 无调候
 *
 * 简化版：阶段2 只按月令季节定调候五行，不区分日主。
 * 阶段4 引入《穷通宝典》逐月逐日主精细表后再细化。
 *
 * @param dayMasterWx 日主五行（暂未用，预留精细版）
 * @param monthBranch 月令地支
 * @returns 调候五行 或 null（无需调候）
 */
export function tiaoHou(dayMasterWx: WuXing, monthBranch: string): WuXing | null {
  // dayMasterWx 预留用于《穷通宝典》逐月逐日主精细调候表（阶段4）
  void dayMasterWx;
  if (WINTER_BRANCHES.has(monthBranch)) return '火';
  if (SUMMER_BRANCHES.has(monthBranch)) return '水';
  return null;
}

/**
 * 通关用神判定（《滴天髓》通法）
 *
 * 日主五行与月令本气五行相克时，取通关之神调和。
 *   金克木 → 水通关（金生水生木）
 *   木克土 → 火通关（木生火生土）
 *   土克水 → 金通关（土生金生水）
 *   水克火 → 木通关（水生木生火）
 *   火克金 → 土通关（火生土生金）
 *
 * 通关五行 = 克者生之神 = 被克者生我之神
 *
 * @param dayMasterWx  日主五行
 * @param monthBenQiWx 月令本气五行
 * @returns 通关五行 或 null（无需通关）
 */
export function tongGuan(
  dayMasterWx: WuXing,
  monthBenQiWx: WuXing,
): WuXing | null {
  // 日主克月令本气：通关 = 日主生之神（必生月令本气）
  if (WUXING_KE[dayMasterWx] === monthBenQiWx) {
    return WUXING_SHENG[dayMasterWx];
  }
  // 月令本气克日主：通关 = 月令本气生之神（必生日主）
  if (WUXING_KE[monthBenQiWx] === dayMasterWx) {
    return WUXING_SHENG[monthBenQiWx];
  }
  return null;
}

/**
 * 用神规则引擎主函数
 *
 * 优先级：调候 > 通关 > 扶抑（病药阶段2 未实现）
 *
 *   1. 调候：冬月火、夏月水 → 优先定用神（寒热燥湿难其他法补）
 *   2. 通关：日主与月令本气相克 → 取通关之神（两神相战必先通关）
 *   3. 扶抑：
 *      身强/偏强 → 用官杀（克我之神）
 *      身弱/偏弱 → 用印（生我之神）
 *      中和     → 取月令本气五行（顺月令取用）
 *
 * 喜忌仇神：
 *   喜神 = 生用神之神（findShengWuXing）
 *   忌神 = 克用神之神（findKeWuXing）
 *   仇神 = 生忌神之神（生忌即帮凶克用）
 */
export function computeYongShen(chart: BaziChart): YongShenResult {
  const dayMasterWx = chart.dayMasterWuXing;
  const monthBranch = chart.pillars.month.zhi;
  const monthHideGan = ZHI_HIDE_GAN[monthBranch] ?? [];
  const monthBenQi = monthHideGan[0] ?? '';
  const monthBenQiWx: WuXing = GAN_WUXING[monthBenQi] ?? '土';

  const strengthInfo = calcRiZhuStrength(chart);

  // ===== 1. 调候 =====
  const tiaoHouWx = tiaoHou(dayMasterWx, monthBranch);

  // ===== 2. 通关 =====
  const tongGuanWx = tongGuan(dayMasterWx, monthBenQiWx);

  // ===== 3. 扶抑 =====
  let fuYiWx: WuXing;
  let fuYiReason: string;
  if (strengthInfo.strength === '身强' || strengthInfo.strength === '偏强') {
    // 身强：用官杀（克我之神）抑之
    fuYiWx = findKeWuXing(dayMasterWx);
    fuYiReason = `日主${strengthInfo.strength}，用官杀(${fuYiWx})克之抑之`;
  } else if (strengthInfo.strength === '身弱' || strengthInfo.strength === '偏弱') {
    // 身弱：用印（生我之神）扶之
    fuYiWx = findShengWuXing(dayMasterWx);
    fuYiReason = `日主${strengthInfo.strength}，用印(${fuYiWx})生之扶之`;
  } else {
    // 中和：顺月令本气取用
    fuYiWx = monthBenQiWx;
    fuYiReason = `日主中和，顺月令本气${monthBenQi}(${monthBenQiWx})取用`;
  }

  // ===== 按优先级选取最终用神 =====
  let yongShen: WuXing;
  let type: YongShenType;
  let reason: string;

  if (tiaoHouWx) {
    yongShen = tiaoHouWx;
    type = '调候';
    const season = WINTER_BRANCHES.has(monthBranch) ? '冬月寒极' : '夏月热极';
    reason = `日主${strengthInfo.strength}，月令${monthBranch}为${season}，调候为急，用${yongShen}。`;
  } else if (tongGuanWx) {
    yongShen = tongGuanWx;
    type = '通关';
    const keRelation =
      WUXING_KE[dayMasterWx] === monthBenQiWx
        ? `日主${dayMasterWx}克月令本气${monthBenQi}(${monthBenQiWx})`
        : `月令本气${monthBenQi}(${monthBenQiWx})克日主${dayMasterWx}`;
    reason = `日主${strengthInfo.strength}，${keRelation}，取${yongShen}通关。`;
  } else {
    yongShen = fuYiWx;
    type = '扶抑';
    reason = `【扶抑】${fuYiReason}。`;
  }

  // ===== 喜忌仇神 =====
  const xiShen = findShengWuXing(yongShen);  // 生用之神
  const jiShen = findKeWuXing(yongShen);      // 克用之神
  const chouShen = findShengWuXing(jiShen);  // 生忌之神（仇）

  return {
    type,
    yongShen,
    xiShen,
    jiShen,
    chouShen,
    reason,
    riZhuStrength: strengthInfo.strength,
  };
}
