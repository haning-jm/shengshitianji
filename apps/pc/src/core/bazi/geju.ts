/**
 * 子平八字模块 - 格局识别
 *
 * 依据《渊海子平》《子平真诠》通法：
 *   1. 先判建禄月刃：月令为日主临官/帝旺地支 → 直接定建禄/月刃格
 *      （即使月令有其他藏干透出，仍以建禄月刃为格）
 *   2. 否则看月令藏干透出：本气透 > 中气透 > 余气透
 *      - 本气透：以本气十神定格局
 *      - 本气未透、中气透：以中气十神定格局
 *      - 都未透：取本气十神定格局（辰戌丑未杂气月令 → 杂气格）
 *   3. 月令为辰戌丑未（杂气月令）：藏干透出定杂气财官印食伤格
 *
 * 八大正格：正官/七杀/正财/偏财/正印/偏印/食神/伤官
 * 月刃建禄：月令为日主帝旺（羊刃）/临官（禄）
 *
 * 注：兼格（如官印相生）阶段2 暂不判定，阶段3 加。
 */
import type { BaziChart, GejuResult, GejuCategory, ShiShen } from './types';
import { ZHI_HIDE_GAN, LUSHEN, YANGREN } from './constants';
import { calcShiShen } from './ten-gods';

/** 辰戌丑未四库月令（杂气月令） */
const MIXED_QI_BRANCHES = new Set(['辰', '戌', '丑', '未']);

/** 十神 → 正格名（用于非杂气月令） */
function shiShenToGeju(shiShen: ShiShen): GejuCategory {
  switch (shiShen) {
    case '正官': return '正官格';
    case '七杀': return '七杀格';
    case '正财': return '正财格';
    case '偏财': return '偏财格';
    case '正印': return '正印格';
    case '偏印': return '偏印格';
    case '食神': return '食神格';
    case '伤官': return '伤官格';
    // 比肩/劫财理论上不会到这里（已被建禄月刃拦截）
    case '比肩': return '建禄格';
    case '劫财': return '月刃格';
    default: return '无格无局';
  }
}

/** 十神 → 杂气格名（辰戌丑未月令藏干透出定） */
function mixedQiGeju(shiShen: ShiShen): GejuCategory {
  switch (shiShen) {
    case '正官': case '七杀':
    case '正财': case '偏财':
      return '杂气财官格';
    case '正印': case '偏印':
      return '杂气印格';
    case '食神': case '伤官':
      return '杂气食伤格';
    default:
      return '无格无局';
  }
}

/**
 * 识别八字格局
 *
 * @param chart 已构建的八字盘
 * @returns 格局判定结果
 */
export function detectGeju(chart: BaziChart): GejuResult {
  const dayMaster = chart.dayMaster;
  const monthBranch = chart.pillars.month.zhi;
  const monthHideGan: string[] = ZHI_HIDE_GAN[monthBranch] ?? [];

  // 四柱天干（年/月/时三柱天干；日柱天干为日主本身，不算透出）
  const otherGans: string[] = [
    chart.pillars.year.gan,
    chart.pillars.month.gan,
    chart.pillars.time.gan,
  ];

  // 月令藏干透出情况：按本气→中气→余气顺序，记录已透出的藏干
  const transparentGan: string[] = [];
  const transparentShiShen: ShiShen[] = [];
  for (const hideGan of monthHideGan) {
    if (otherGans.includes(hideGan)) {
      transparentGan.push(hideGan);
      transparentShiShen.push(calcShiShen(dayMaster, hideGan));
    }
  }

  // 建禄月刃判定
  const isRiZhuLinGuan = LUSHEN[dayMaster] === monthBranch;
  const isRiZhuDiWang = YANGREN[dayMaster] === monthBranch;
  const isMixedQi = MIXED_QI_BRANCHES.has(monthBranch);

  let primary: GejuCategory;
  let reason: string;

  // 1. 建禄月刃优先（即使有其他藏干透出仍定建禄月刃）
  if (isRiZhuLinGuan) {
    primary = '建禄格';
    reason = `月令${monthBranch}为日主${dayMaster}之临官（建禄），不论藏干透干，定为建禄格`;
  } else if (isRiZhuDiWang) {
    primary = '月刃格';
    reason = `月令${monthBranch}为日主${dayMaster}之帝旺（羊刃），不论藏干透干，定为月刃格`;
  } else if (transparentShiShen.length === 0) {
    // 月令藏干未透：取本气定格局
    const benQi = monthHideGan[0];
    const benQiShiShen = calcShiShen(dayMaster, benQi);
    if (isMixedQi) {
      primary = mixedQiGeju(benQiShiShen);
      reason = `月令${monthBranch}为辰戌丑未杂气，藏干（${monthHideGan.join('')}）均未透干，取本气${benQi}（${benQiShiShen}）定为${primary}`;
    } else {
      primary = shiShenToGeju(benQiShiShen);
      reason = `月令${monthBranch}藏干（${monthHideGan.join('')}）均未透干，取本气${benQi}（${benQiShiShen}）定为${primary}`;
    }
  } else {
    // 月令藏干有透出：按本气→中气→余气优先级取
    let primaryHideGan: string | undefined;
    let primaryShiShen: ShiShen | undefined;
    for (const hideGan of monthHideGan) {
      if (transparentGan.includes(hideGan)) {
        primaryHideGan = hideGan;
        primaryShiShen = calcShiShen(dayMaster, hideGan);
        break;
      }
    }
    if (primaryShiShen) {
      primary = isMixedQi ? mixedQiGeju(primaryShiShen) : shiShenToGeju(primaryShiShen);
      reason = `月令${monthBranch}藏干${primaryHideGan}透出天干（${primaryShiShen}），定为${primary}`;
    } else {
      primary = '无格无局';
      reason = `月令${monthBranch}藏干均未透干且非建禄月刃，无格可取`;
    }
  }

  return {
    primary,
    monthBranch,
    monthHideGan,
    transparentGan,
    transparentShiShen,
    isRiZhuLinGuan,
    isRiZhuDiWang,
    isMixedQi,
    reason,
  };
}
