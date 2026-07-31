/**
 * 专业合婚（传统子平古法）
 *
 * 古法合婚无评分系统、无机械上中下三等。程序仅输出逐柱比对与结构化判定标准，
 * 由用户/师傅凭全局轻重下文字断语。内部 verdict 仅用于 UI 着色兜底，不下结论。
 *
 * 参考：《渊海子平》、《三命通会》
 */
import { buildBaziChart } from '@/core/bazi/algorithm';
import { calcShiShen } from '@/core/bazi/ten-gods';
import type { BaziChart, WuXing } from '@/core/bazi/types';
import {
  GAN_WUXING, ZHI_WUXING, ZHI_HIDE_GAN, NAYIN_TABLE, nayinToWuxing,
  WUXING_SHENG, WUXING_KE, TIANYI_GUIREN, TIANDE, YUEDE,
  YANGREN, TAOHUA, GUCHEN, GUASU, KUIGANG,
  YIN_CHA_YANG_CUO, SHI_E_DAI_BAI, SI_FEI_BY_MONTH,
  HONG_LUAN, TIAN_XI, WENCHANG, XUETANG,
  GULUAN, HONGYAN, LIUXIA, BAZHUAN, JIUCHOU, BA_BAI_DAYS,
  TAIJI_GUIREN, JINYU, XUEREN,
  TIANYI_DOCTOR, TIANSH_BY_SEASON,
  ZAISHA, DAHUAO,
} from '@/core/bazi/constants';
import { ZHI_XIAO, isChong, isSanHe, isLiuHe, isHai, getLiuHaiSaying } from '@/core/bazi/jiaqu/constants';
import { isXing } from '@/core/bazi/jiaqu/bazi-rules';
import { computeXiyong, judgeStrength } from './xiyong';
import type {
  ProfessionalHehunInput, ProfessionalHehunReport,
  HehunJudgment, HehunVerdict, HehunMatchedItem,
  YearPillarSection, MonthPillarSection, DayPillarSection, HourPillarSection,
  XiyongSection, PillarClashSection, DaYunSection,
  ExtraPalaceSection, ShenShaSection,
  IndividualFoundation, SpouseStarMutual, XiyongComplement, DaYunSync, HehunSynthesisInput,
} from './types';
import { matchHehunClassics } from '@/core/classics/hehun-classics';
import type { HehunMatchContext, PillarRelation, YearSpecial, NayinRelation, GanRelation } from '@/core/classics/hehun-classics';

// ===== 天干五合 =====
const GAN_HE: Record<string, string> = {
  甲: '己', 己: '甲', 乙: '庚', 庚: '乙',
  丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊',
};
const GAN_HE_HUA: Record<string, string> = {
  甲己: '土', 己甲: '土', 乙庚: '金', 庚乙: '金',
  丙辛: '水', 辛丙: '水', 丁壬: '木', 壬丁: '木', 戊癸: '火', 癸戊: '火',
};

// 八专日（依《三命通会》卷七）
const BA_ZHUAN = new Set(['甲寅', '乙卯', '丁未', '己未', '庚申', '辛酉', '癸亥']);
// 九丑日（依《三命通会》卷七）
const JIU_CHOU = new Set(['壬子', '壬午', '戊子', '戊午', '乙酉', '辛卯', '己卯', '癸卯', '己酉']);

function isGanKe(a: string, b: string): boolean {
  const awx = GAN_WUXING[a];
  const bwx = GAN_WUXING[b];
  return awx !== undefined && bwx !== undefined && WUXING_KE[awx] === bwx;
}

function countWuxing(pillars: BaziChart['pillars']): Record<WuXing, number> {
  const counts: Record<WuXing, number> = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 };
  for (const pos of ['year', 'month', 'day', 'time'] as const) {
    counts[pillars[pos].ganWuXing] = (counts[pillars[pos].ganWuXing] || 0) + 1;
    counts[pillars[pos].zhiWuXing] = (counts[pillars[pos].zhiWuXing] || 0) + 1;
  }
  return counts;
}

function zhiRel(a: string, b: string): string {
  if (isLiuHe(a, b)) return '六合';
  if (isSanHe(a, b)) return '三合';
  if (isChong(a, b)) return '六冲';
  if (isXing(a, b)) return '相刑';
  if (isHai(a, b)) return '相害';
  return '无';
}

function checkTianDe(gan: string, monthZhi: string): boolean {
  return TIANDE[monthZhi] === gan;
}

function checkYueDe(gan: string, monthZhi: string): boolean {
  return YUEDE[monthZhi] === gan;
}

function checkHideGanHe(maleHideGan: string[], femaleHideGan: string[]): string {
  const parts: string[] = [];
  for (const mg of maleHideGan) {
    for (const fg of femaleHideGan) {
      if (GAN_HE[mg] === fg) {
        parts.push(`${mg}${fg}合化${GAN_HE_HUA[`${mg}${fg}`] ?? '?'}`);
      }
    }
  }
  return parts.length > 0 ? parts.join('；') : '无';
}

function checkTianKeDiChong(maleGanZhi: string, femaleGanZhi: string): boolean {
  if (maleGanZhi.length < 2 || femaleGanZhi.length < 2) return false;
  const ganClash = isGanKe(maleGanZhi[0], femaleGanZhi[0]) || isGanKe(femaleGanZhi[0], maleGanZhi[0]);
  return ganClash && isChong(maleGanZhi[1], femaleGanZhi[1]);
}

function checkTianHeDiHe(maleGanZhi: string, femaleGanZhi: string): boolean {
  if (maleGanZhi.length < 2 || femaleGanZhi.length < 2) return false;
  return GAN_HE[maleGanZhi[0]] === femaleGanZhi[0] && isLiuHe(maleGanZhi[1], femaleGanZhi[1]);
}

function checkSiZhuHuHuan(maleChart: BaziChart, femaleChart: BaziChart): string[] {
  const result: string[] = [];
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  const posLabels: Record<string, string> = { year: '年柱', month: '月柱', day: '日柱', time: '时柱' };
  for (const mp of positions) {
    for (const fp of positions) {
      if (mp === fp) continue;
      if (maleChart.pillars[mp].ganZhi === femaleChart.pillars[fp].ganZhi) {
        result.push(`男${posLabels[mp]}${maleChart.pillars[mp].ganZhi}=女${posLabels[fp]}${femaleChart.pillars[fp].ganZhi}`);
      }
    }
  }
  return result;
}

// ===== 1. 年柱合参 =====
function computeYearPillar(maleChart: BaziChart, femaleChart: BaziChart): {
  section: YearPillarSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const maleGZ = maleChart.pillars.year.ganZhi;
  const femaleGZ = femaleChart.pillars.year.ganZhi;
  const maleGan = maleChart.pillars.year.gan;
  const femaleGan = femaleChart.pillars.year.gan;
  const maleZhi = maleChart.pillars.year.zhi;
  const femaleZhi = femaleChart.pillars.year.zhi;
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const narrParts: string[] = [];

  narrParts.push(`男命${maleGZ}，女命${femaleGZ}。`);

  // 纳音
  const maleNayin = NAYIN_TABLE[maleGZ] ?? '海中金';
  const femaleNayin = NAYIN_TABLE[femaleGZ] ?? '海中金';
  const maleNayinWx = nayinToWuxing(maleNayin);
  const femaleNayinWx = nayinToWuxing(femaleNayin);
  let nayinJudgment: string;
  if (maleNayinWx === femaleNayinWx) {
    nayinJudgment = `纳音比和（${maleNayin}配${femaleNayin}），年命相配，吉。`;
    goodPoints.push('年柱纳音比和');
  } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx) {
    nayinJudgment = `男命纳音${maleNayin}生女命${femaleNayin}，吉。`;
    goodPoints.push('年柱纳音相生（男→女）');
  } else if (WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
    nayinJudgment = `女命纳音${femaleNayin}生男命${maleNayin}，次吉。`;
  } else if (WUXING_KE[maleNayinWx] === femaleNayinWx) {
    nayinJudgment = `男命纳音${maleNayin}克女命${femaleNayin}，次凶。`;
    badPoints.push('年柱纳音相克（男克女）');
  } else {
    nayinJudgment = `女命纳音${femaleNayin}克男命${maleNayin}，凶。`;
    badPoints.push('年柱纳音相克（女克男）');
  }
  narrParts.push(nayinJudgment);

  // 天干
  let ganJudgment: string;
  const ganHe = GAN_HE[maleGan] === femaleGan;
  if (ganHe) {
    const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
    ganJudgment = `天干${maleGan}${femaleGan}相合，化${hua}，为夫妻正合。`;
    goodPoints.push('年干五合');
  } else if (isGanKe(maleGan, femaleGan) || isGanKe(femaleGan, maleGan)) {
    const kePair = isGanKe(maleGan, femaleGan) ? `${maleGan}克${femaleGan}` : `${femaleGan}克${maleGan}`;
    ganJudgment = `天干${kePair}，祖上不睦，须注意。`;
    badPoints.push('年干相克');
  } else {
    ganJudgment = `天干${maleGan}${femaleGan}无合无克，平。`;
  }
  narrParts.push(ganJudgment);

  // 地支
  const zhiRelResult = zhiRel(maleZhi, femaleZhi);
  let zhiJudgment: string;
  if (zhiRelResult === '六合') {
    zhiJudgment = `地支${maleZhi}${femaleZhi}六合，根基稳固。`;
    goodPoints.push('年支六合');
  } else if (zhiRelResult === '三合') {
    zhiJudgment = `地支${maleZhi}${femaleZhi}三合，根基相投。`;
    goodPoints.push('年支三合');
  } else if (zhiRelResult === '六冲') {
    zhiJudgment = `地支${maleZhi}${femaleZhi}六冲，根基相冲，大凶。`;
    badPoints.push('年支六冲');
  } else if (zhiRelResult === '相刑') {
    zhiJudgment = `地支${maleZhi}${femaleZhi}相刑，根基带刑。`;
    badPoints.push('年支相刑');
  } else if (zhiRelResult === '相害') {
    const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
    zhiJudgment = `地支${maleZhi}${femaleZhi}相害，根基暗伤。俗云「${haiSaying}」。`;
    badPoints.push('年支相害');
  } else {
    zhiJudgment = `地支${maleZhi}${femaleZhi}无冲无合，平。`;
  }
  narrParts.push(zhiJudgment);

  // 生肖
  let shengXiaoJudgment: string;
  const sx = ZHI_XIAO[maleZhi] ?? '';
  const sxF = ZHI_XIAO[femaleZhi] ?? '';
  if (zhiRelResult === '六合') {
    shengXiaoJudgment = `生肖${sx}${sxF}六合，夫妻同心。`;
  } else if (zhiRelResult === '三合') {
    shengXiaoJudgment = `生肖${sx}${sxF}三合，夫妻投缘。`;
  } else if (zhiRelResult === '六冲') {
    shengXiaoJudgment = `生肖${sx}${sxF}六冲，性格冲突。`;
  } else if (zhiRelResult === '相刑') {
    shengXiaoJudgment = `生肖${sx}${sxF}相刑，口角是非。`;
  } else {
    shengXiaoJudgment = `生肖${sx}${sxF}无冲无合，平。`;
  }

  // 天乙贵人
  let guiRenJudgment: string;
  const maleGuiRen = TIANYI_GUIREN[maleGan] ?? [];
  const femaleGuiRen = TIANYI_GUIREN[femaleGan] ?? [];
  const hasTianYi = maleGuiRen.includes(femaleZhi) || femaleGuiRen.includes(maleZhi);
  if (hasTianYi) {
    guiRenJudgment = '年支互为天乙贵人，婚姻有福，吉。';
    goodPoints.push('年支天乙贵人');
  } else {
    guiRenJudgment = '年支未见天乙贵人。';
  }

  // 天德月德
  let tianDeYueDeJudgment: string;
  const hasTianDe = checkTianDe(maleGan, femaleChart.pillars.month.zhi) || checkTianDe(femaleGan, maleChart.pillars.month.zhi);
  const hasYueDe = checkYueDe(maleGan, femaleChart.pillars.month.zhi) || checkYueDe(femaleGan, maleChart.pillars.month.zhi);
  const deParts: string[] = [];
  if (hasTianDe) { deParts.push('天德'); goodPoints.push('年柱带天德'); }
  if (hasYueDe) { deParts.push('月德'); goodPoints.push('年柱带月德'); }
  tianDeYueDeJudgment = deParts.length > 0
    ? `年柱带${deParts.join('、')}贵人，化解灾厄，吉。`
    : '年柱未见天德月德。';

  // 特殊：天地鸳鸯合/天克地冲
  const specialParts: string[] = [];
  const isTianHeDiHe = checkTianHeDiHe(maleGZ, femaleGZ);
  const isTianKeDiChong = checkTianKeDiChong(maleGZ, femaleGZ);
  if (isTianHeDiHe) {
    specialParts.push('年柱存在天地鸳鸯合（天干五合+地支六合），大吉之兆');
    goodPoints.push('年柱天地鸳鸯合');
  }
  if (isTianKeDiChong) {
    specialParts.push('年柱存在天克地冲（天干相克+地支六冲），根基动摇，大凶');
    badPoints.push('年柱天克地冲');
  }
  const specialJudgment = specialParts.length > 0 ? specialParts.join('；') + '。' : '';

  return {
    section: {
      maleGanZhi: maleGZ, femaleGanZhi: femaleGZ,
      maleNayin, femaleNayin,
      nayinJudgment, ganJudgment, zhiJudgment,
      shengXiaoJudgment, guiRenJudgment, tianDeYueDeJudgment, specialJudgment,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 2. 月柱合参 =====
function computeMonthPillar(maleChart: BaziChart, femaleChart: BaziChart): {
  section: MonthPillarSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const maleGZ = maleChart.pillars.month.ganZhi;
  const femaleGZ = femaleChart.pillars.month.ganZhi;
  const maleGan = maleChart.pillars.month.gan;
  const femaleGan = femaleChart.pillars.month.gan;
  const maleZhi = maleChart.pillars.month.zhi;
  const femaleZhi = femaleChart.pillars.month.zhi;
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const narrParts: string[] = [];

  narrParts.push(`男命${maleGZ}，女命${femaleGZ}。`);

  // 提纲冲
  let tiGangJudgment: string;
  const tiGangClash = isChong(maleZhi, femaleZhi);
  if (tiGangClash) {
    tiGangJudgment = `月令提纲逢冲（${maleZhi}冲${femaleZhi}），家宅不宁，大凶。`;
    badPoints.push('月柱提纲逢冲');
  } else {
    tiGangJudgment = '月令提纲无冲，家宅安宁。';
    goodPoints.push('月柱提纲无冲');
  }
  narrParts.push(tiGangJudgment);

  // 月干
  let ganJudgment: string;
  const ganHe = GAN_HE[maleGan] === femaleGan;
  if (ganHe) {
    const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
    ganJudgment = `天干${maleGan}${femaleGan}相合，化${hua}，父母和睦。`;
    goodPoints.push('月干五合');
  } else if (maleGan === femaleGan) {
    ganJudgment = `天干${maleGan}${femaleGan}比和，家庭和谐。`;
  } else {
    ganJudgment = `天干${maleGan}${femaleGan}无合，平。`;
  }
  narrParts.push(ganJudgment);

  // 月支
  const zhiRelResult = zhiRel(maleZhi, femaleZhi);
  let zhiJudgment: string;
  if (zhiRelResult === '六合') {
    zhiJudgment = `月支${maleZhi}${femaleZhi}六合，家庭和睦。`;
    goodPoints.push('月支六合');
  } else if (zhiRelResult === '三合') {
    zhiJudgment = `月支${maleZhi}${femaleZhi}三合，家庭融洽。`;
    goodPoints.push('月支三合');
  } else if (zhiRelResult === '六冲') {
    zhiJudgment = `月支${maleZhi}${femaleZhi}六冲，月令提纲相冲，家宅不宁，大凶。`;
    badPoints.push('月支六冲');
  } else if (zhiRelResult === '相刑') {
    zhiJudgment = `月支${maleZhi}${femaleZhi}相刑，家庭易生是非。`;
    badPoints.push('月支相刑');
  } else if (zhiRelResult === '相害') {
    const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
    zhiJudgment = `月支${maleZhi}${femaleZhi}相害，家庭有隔阂。俗云「${haiSaying}」。`;
    badPoints.push('月支相害');
  } else {
    zhiJudgment = `月支${maleZhi}${femaleZhi}无冲合，平。`;
  }
  narrParts.push(zhiJudgment);

  // 纳音
  const maleNayin = NAYIN_TABLE[maleGZ] ?? '';
  const femaleNayin = NAYIN_TABLE[femaleGZ] ?? '';
  const maleNayinWx = nayinToWuxing(maleNayin);
  const femaleNayinWx = nayinToWuxing(femaleNayin);
  let nayinJudgment: string;
  if (maleNayinWx === femaleNayinWx) {
    nayinJudgment = `月柱纳音比和（${maleNayin}），家庭根基稳。`;
  } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx) {
    nayinJudgment = `月柱纳音相生（${maleNayin}生${femaleNayin}），家庭根基尚可。`;
  } else if (WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
    nayinJudgment = `月柱纳音相生（${femaleNayin}生${maleNayin}），家庭根基尚可。`;
  } else if (WUXING_KE[maleNayinWx] === femaleNayinWx) {
    nayinJudgment = `月柱纳音相克（${maleNayin}克${femaleNayin}），家庭根基不稳。`;
    badPoints.push('月柱纳音相克（男克女）');
  } else {
    nayinJudgment = `月柱纳音相克（${femaleNayin}克${maleNayin}），家庭根基不稳。`;
    badPoints.push('月柱纳音相克（女克男）');
  }
  narrParts.push(nayinJudgment);

  return {
    section: {
      maleGanZhi: maleGZ, femaleGanZhi: femaleGZ,
      tiGangJudgment, ganJudgment, zhiJudgment, nayinJudgment,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 3. 日柱合参 =====
function computeDayPillar(maleChart: BaziChart, femaleChart: BaziChart): {
  section: DayPillarSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const maleGZ = maleChart.pillars.day.ganZhi;
  const femaleGZ = femaleChart.pillars.day.ganZhi;
  const maleGan = maleChart.pillars.day.gan;
  const femaleGan = femaleChart.pillars.day.gan;
  const maleZhi = maleChart.pillars.day.zhi;
  const femaleZhi = femaleChart.pillars.day.zhi;
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const narrParts: string[] = [];

  narrParts.push(`男命${maleGZ}，女命${femaleGZ}。`);

  // 日干
  let ganJudgment: string;
  const ganHe = GAN_HE[maleGan] === femaleGan;
  if (ganHe) {
    const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
    ganJudgment = `日干${maleGan}${femaleGan}相合，化${hua}，为夫妻之合，上等婚配之兆，二人心意相通。`;
    goodPoints.push('日干五合（夫妻之合）');
  } else if (maleGan === femaleGan) {
    ganJudgment = `日干${maleGan}${femaleGan}比和，夫妻同心。`;
    goodPoints.push('日干比和');
  } else {
    ganJudgment = `日干${maleGan}${femaleGan}无合，夫妻之合不足。`;
  }
  narrParts.push(ganJudgment);

  // 日支
  const zhiRelResult = zhiRel(maleZhi, femaleZhi);
  let zhiJudgment: string;
  if (zhiRelResult === '六合') {
    zhiJudgment = `日支${maleZhi}${femaleZhi}六合，夫妻宫相合，婚姻根基稳固，夫妻恩爱。`;
    goodPoints.push('日支六合');
  } else if (zhiRelResult === '三合') {
    zhiJudgment = `日支${maleZhi}${femaleZhi}三合，夫妻宫相合，婚姻根基较好。`;
    goodPoints.push('日支三合');
  } else if (zhiRelResult === '六冲') {
    zhiJudgment = `日支${maleZhi}${femaleZhi}六冲，夫妻宫逢冲，婚姻根基不稳，大凶。`;
    badPoints.push('日支六冲（夫妻宫逢冲）');
  } else if (zhiRelResult === '相刑') {
    zhiJudgment = `日支${maleZhi}${femaleZhi}相刑，夫妻宫带刑，婚姻多口角是非。`;
    badPoints.push('日支相刑');
  } else if (zhiRelResult === '相害') {
    const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
    zhiJudgment = `日支${maleZhi}${femaleZhi}相害，夫妻宫暗伤，感情易生隔阂。俗云「${haiSaying}」。`;
    badPoints.push('日支相害');
  } else {
    zhiJudgment = `日支${maleZhi}${femaleZhi}无冲无合，夫妻宫安。`;
    goodPoints.push('日支无冲无合');
  }
  narrParts.push(zhiJudgment);

  // 特殊日柱
  const specialParts: string[] = [];
  const maleIsYinCha = YIN_CHA_YANG_CUO.has(maleGZ);
  const femaleIsYinCha = YIN_CHA_YANG_CUO.has(femaleGZ);
  const maleIsKuiGang = KUIGANG.has(maleGZ);
  const femaleIsKuiGang = KUIGANG.has(femaleGZ);
  const maleIsShiEDaiBai = SHI_E_DAI_BAI.has(maleGZ);
  const femaleIsShiEDaiBai = SHI_E_DAI_BAI.has(femaleGZ);
  const maleSiFeiSet = SI_FEI_BY_MONTH[maleChart.pillars.month.zhi];
  const femaleSiFeiSet = SI_FEI_BY_MONTH[femaleChart.pillars.month.zhi];
  const maleIsSiFei = maleSiFeiSet ? maleSiFeiSet.has(maleGZ) : false;
  const femaleIsSiFei = femaleSiFeiSet ? femaleSiFeiSet.has(femaleGZ) : false;

  if (maleIsYinCha) {
    specialParts.push(`男命日柱${maleGZ}为阴差阳错日，婚姻不顺之兆`);
  }
  if (femaleIsYinCha) {
    specialParts.push(`女命日柱${femaleGZ}为阴差阳错日，婚姻不顺之兆`);
  }
  if (maleIsKuiGang) {
    specialParts.push(`男命日柱${maleGZ}为魁罡日，性格刚强，须注意克制`);
  }
  if (femaleIsKuiGang) {
    specialParts.push(`女命日柱${femaleGZ}为魁罡日，性格刚强，须注意以柔克刚`);
  }
  if (maleIsShiEDaiBai) {
    specialParts.push(`男命日柱${maleGZ}为十恶大败日，不利家运`);
  }
  if (femaleIsShiEDaiBai) {
    specialParts.push(`女命日柱${femaleGZ}为十恶大败日，不利家运`);
  }
  if (maleIsSiFei) {
    specialParts.push(`男命日柱${maleGZ}为四废日，精力不足，婚姻易乏`);
  }
  if (femaleIsSiFei) {
    specialParts.push(`女命日柱${femaleGZ}为四废日，精力不足，婚姻易乏`);
  }
  const specialDaysJudgment = specialParts.length > 0
    ? specialParts.join('；') + '。'
    : '双方日柱均非特殊凶日。';
  if (specialParts.length === 0) {
    goodPoints.push('双方日柱无特殊凶日');
  }
  narrParts.push(specialDaysJudgment);

  // 纳音
  const maleNayin = NAYIN_TABLE[maleGZ] ?? '';
  const femaleNayin = NAYIN_TABLE[femaleGZ] ?? '';
  const maleNayinWx = nayinToWuxing(maleNayin);
  const femaleNayinWx = nayinToWuxing(femaleNayin);
  let nayinJudgment: string;
  if (maleNayinWx === femaleNayinWx) {
    nayinJudgment = `日柱纳音比和（${maleNayin}），夫妻根基相合。`;
  } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx || WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
    nayinJudgment = `日柱纳音相生，夫妻根基尚可。`;
  } else {
    nayinJudgment = `日柱纳音相克（${maleNayin}克${femaleNayin}），夫妻根基不合。`;
    badPoints.push('日柱纳音相克');
  }
  narrParts.push(nayinJudgment);

  // 藏干
  const hideGanRel = checkHideGanHe(maleChart.pillars.day.hideGan, femaleChart.pillars.day.hideGan);
  let hideGanJudgment: string;
  if (hideGanRel !== '无') {
    hideGanJudgment = `日支藏干相合（${hideGanRel}），内心深处相互吸引。`;
    goodPoints.push('日支藏干相合');
  } else {
    hideGanJudgment = '日支藏干无合。';
  }
  narrParts.push(hideGanJudgment);

  // 配偶星
  const spouseStar = computeSpouseStar(maleChart, femaleChart);
  let spouseStarJudgment: string;
  if (spouseStar.qiXingGan && spouseStar.fuXingGan) {
    spouseStarJudgment = `男命妻星${spouseStar.qiXingGan}（${spouseStar.qiXingStatus}），女命夫星${spouseStar.fuXingGan}（${spouseStar.fuXingStatus}），配偶星得位。`;
    goodPoints.push('双方配偶星得位');
  } else if (spouseStar.qiXingGan) {
    spouseStarJudgment = `男命妻星${spouseStar.qiXingGan}（${spouseStar.qiXingStatus}），女命夫星不显，夫缘薄弱。`;
    badPoints.push('女方夫星不显');
  } else if (spouseStar.fuXingGan) {
    spouseStarJudgment = `男命妻星不显，妻缘薄弱。女命夫星${spouseStar.fuXingGan}（${spouseStar.fuXingStatus}）。`;
    badPoints.push('男方妻星不显');
  } else {
    spouseStarJudgment = '双方配偶星均不显，婚姻缘分薄弱。';
    badPoints.push('双方配偶星不显');
  }
  narrParts.push(spouseStarJudgment);

  // 夫妻宫综合评价
  const fuQiParts: string[] = [];
  if (zhiRelResult === '六冲') fuQiParts.push('逢冲');
  if (zhiRelResult === '相刑') fuQiParts.push('带刑');
  if (zhiRelResult === '相害') fuQiParts.push('暗伤');
  let fuQiGongJudgment: string;
  if (fuQiParts.length === 0) {
    fuQiGongJudgment = '日支无冲无刑无害，婚姻根基稳固。';
  } else {
    fuQiGongJudgment = `日支${fuQiParts.join('、')}，婚姻根基受损，须注意。`;
  }

  return {
    section: {
      maleGanZhi: maleGZ, femaleGanZhi: femaleGZ,
      ganJudgment, zhiJudgment, specialDaysJudgment,
      nayinJudgment, hideGanJudgment, spouseStarJudgment, fuQiGongJudgment,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 配偶星辅助 =====
// 古法：男命正财为妻星，女命正官为夫星。正星不显时，以偏财/七杀为备选，
// 并在判语中明确标注为偏星，避免与正配混淆。
function computeSpouseStar(maleChart: BaziChart, femaleChart: BaziChart): {
  qiXingGan: string; qiXingStatus: string; qiXingPos: string;
  fuXingGan: string; fuXingStatus: string; fuXingPos: string;
} {
  let maleZhengCai = '', maleZhengCaiPos = '';
  let malePianCai = '', malePianCaiPos = '';
  const mPositions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  for (const pos of mPositions) {
    const ss = calcShiShen(maleChart.dayMaster, maleChart.pillars[pos].gan);
    if (ss === '正财' && !maleZhengCai) { maleZhengCai = maleChart.pillars[pos].gan; maleZhengCaiPos = pos; }
    else if (ss === '偏财' && !malePianCai) { malePianCai = maleChart.pillars[pos].gan; malePianCaiPos = pos; }
  }
  if (!maleZhengCaiPos && !malePianCaiPos) {
    for (const hg of maleChart.pillars.day.hideGan) {
      const ss = calcShiShen(maleChart.dayMaster, hg);
      if (ss === '正财' && !maleZhengCai) { maleZhengCaiPos = '日支藏'; maleZhengCai = hg; }
      else if (ss === '偏财' && !malePianCai) { malePianCaiPos = '日支藏'; malePianCai = hg; }
    }
  }
  const maleQiXingGan = maleZhengCai || malePianCai;
  const maleQiXingPos = maleZhengCaiPos || malePianCaiPos;
  const maleQiXingType = maleZhengCai ? '正财' : malePianCai ? '偏财' : '';

  let femaleZhengGuan = '', femaleZhengGuanPos = '';
  let femaleQiSha = '', femaleQiShaPos = '';
  const fPositions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  for (const pos of fPositions) {
    const ss = calcShiShen(femaleChart.dayMaster, femaleChart.pillars[pos].gan);
    if (ss === '正官' && !femaleZhengGuan) { femaleZhengGuan = femaleChart.pillars[pos].gan; femaleZhengGuanPos = pos; }
    else if (ss === '七杀' && !femaleQiSha) { femaleQiSha = femaleChart.pillars[pos].gan; femaleQiShaPos = pos; }
  }
  if (!femaleZhengGuanPos && !femaleQiShaPos) {
    for (const hg of femaleChart.pillars.day.hideGan) {
      const ss = calcShiShen(femaleChart.dayMaster, hg);
      if (ss === '正官' && !femaleZhengGuan) { femaleZhengGuanPos = '日支藏'; femaleZhengGuan = hg; }
      else if (ss === '七杀' && !femaleQiSha) { femaleQiShaPos = '日支藏'; femaleQiSha = hg; }
    }
  }
  const femaleFuXingGan = femaleZhengGuan || femaleQiSha;
  const femaleFuXingPos = femaleZhengGuanPos || femaleQiShaPos;
  const femaleFuXingType = femaleZhengGuan ? '正官' : femaleQiSha ? '七杀' : '';

  const qiXingStatus = maleQiXingGan
    ? (maleQiXingPos === '日支藏' || maleQiXingPos === 'day' ? `得位（${maleQiXingType}）` : `透干（${maleQiXingType}）`)
    : '无';
  const fuXingStatus = femaleFuXingGan
    ? (femaleFuXingPos === '日支藏' || femaleFuXingPos === 'day' ? `得位（${femaleFuXingType}）` : `透干（${femaleFuXingType}）`)
    : '无';

  return { qiXingGan: maleQiXingGan, qiXingStatus, qiXingPos: maleQiXingPos, fuXingGan: femaleFuXingGan, fuXingStatus, fuXingPos: femaleFuXingPos };
}

// ===== 单人婚姻根基审定 =====
function analyzeIndividualFoundation(maleChart: BaziChart, femaleChart: BaziChart): IndividualFoundation {
  const mPositions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];

  // 男命财星
  let maleZhengCai = '', malePianCai = '';
  let maleCaiPos = '';
  for (const pos of mPositions) {
    const ss = calcShiShen(maleChart.dayMaster, maleChart.pillars[pos].gan);
    if (ss === '正财' && !maleZhengCai) { maleZhengCai = maleChart.pillars[pos].gan; maleCaiPos = pos; }
    else if (ss === '偏财' && !malePianCai) { malePianCai = maleChart.pillars[pos].gan; if (!maleCaiPos) maleCaiPos = pos; }
  }
  // 藏干找财
  if (!maleZhengCai && !malePianCai) {
    for (const hg of maleChart.pillars.day.hideGan) {
      const ss = calcShiShen(maleChart.dayMaster, hg);
      if (ss === '正财' && !maleZhengCai) { maleZhengCai = hg; maleCaiPos = '日支藏'; }
      else if (ss === '偏财' && !malePianCai) { malePianCai = hg; if (!maleCaiPos) maleCaiPos = '日支藏'; }
    }
  }
  const maleCaiGan = maleZhengCai || malePianCai;
  const maleCaiType = maleZhengCai ? '正财' : malePianCai ? '偏财' : '';

  // 女命官星
  let femaleZhengGuan = '', femaleQiSha = '';
  let femaleGuanPos = '';
  for (const pos of mPositions) {
    const ss = calcShiShen(femaleChart.dayMaster, femaleChart.pillars[pos].gan);
    if (ss === '正官' && !femaleZhengGuan) { femaleZhengGuan = femaleChart.pillars[pos].gan; femaleGuanPos = pos; }
    else if (ss === '七杀' && !femaleQiSha) { femaleQiSha = femaleChart.pillars[pos].gan; if (!femaleGuanPos) femaleGuanPos = pos; }
  }
  if (!femaleZhengGuan && !femaleQiSha) {
    for (const hg of femaleChart.pillars.day.hideGan) {
      const ss = calcShiShen(femaleChart.dayMaster, hg);
      if (ss === '正官' && !femaleZhengGuan) { femaleZhengGuan = hg; femaleGuanPos = '日支藏'; }
      else if (ss === '七杀' && !femaleQiSha) { femaleQiSha = hg; if (!femaleGuanPos) femaleGuanPos = '日支藏'; }
    }
  }
  const femaleGuanGan = femaleZhengGuan || femaleQiSha;
  const femaleGuanType = femaleZhengGuan ? '正官' : femaleQiSha ? '七杀' : '';

  const PILLAR_LABEL: Record<string, string> = { year: '年', month: '月', day: '日', time: '时' };

  // 评估男命财星质量
  const maleObservations: string[] = [];
  let caiQuality: IndividualFoundation['male']['caiQuality'] = '稳固';
  if (!maleCaiGan) {
    caiQuality = '破损';
    maleObservations.push('男命财星不显，妻缘薄弱。');
  } else {
    maleObservations.push(`男命${maleCaiType}${maleCaiGan}透于${maleCaiPos === '日支藏' ? '日支藏干' : PILLAR_LABEL[maleCaiPos] + '柱'}。`);
    // 正偏财混杂
    if (maleZhengCai && malePianCai) {
      caiQuality = '有瑕';
      maleObservations.push('男命正偏财混杂，感情多绪。');
    }
    // 财星坐月令或通根
    const caiZhi = maleCaiPos === '日支藏' ? maleChart.pillars.day.zhi : maleChart.pillars[maleCaiPos as 'year' | 'month' | 'day' | 'time'].zhi;
    const caiHide = ZHI_HIDE_GAN[caiZhi] ?? [];
    const hasRoot = caiHide.some((hg) => GAN_WUXING[hg] === GAN_WUXING[maleCaiGan]);
    if (maleCaiPos === 'month' || hasRoot) {
      maleObservations.push('财星有根气，妻星不弱。');
    } else {
      caiQuality = caiQuality === '稳固' ? '有瑕' : caiQuality;
      maleObservations.push('财星根气不足，妻星虚浮。');
    }
    // 比劫夺财
    const biJieCount = mPositions.filter((pos) => {
      const ss = calcShiShen(maleChart.dayMaster, maleChart.pillars[pos].gan);
      return ss === '比肩' || ss === '劫财';
    }).length;
    if (biJieCount >= 2) {
      caiQuality = '破损';
      maleObservations.push(`男命比劫重重（${biJieCount}个），夺财克妻。`);
    }
  }

  // 评估女命官星质量
  const femaleObservations: string[] = [];
  let guanQuality: IndividualFoundation['female']['guanQuality'] = '稳固';
  if (!femaleGuanGan) {
    guanQuality = '破损';
    femaleObservations.push('女命官星不显，夫缘薄弱。');
  } else {
    femaleObservations.push(`女命${femaleGuanType}${femaleGuanGan}透于${femaleGuanPos === '日支藏' ? '日支藏干' : PILLAR_LABEL[femaleGuanPos] + '柱'}。`);
    if (femaleZhengGuan && femaleQiSha) {
      guanQuality = '破损';
      femaleObservations.push('女命官杀混杂，夫星不清。');
    }
    const guanZhi = femaleGuanPos === '日支藏' ? femaleChart.pillars.day.zhi : femaleChart.pillars[femaleGuanPos as 'year' | 'month' | 'day' | 'time'].zhi;
    const guanHide = ZHI_HIDE_GAN[guanZhi] ?? [];
    const hasRoot = guanHide.some((hg) => GAN_WUXING[hg] === GAN_WUXING[femaleGuanGan]);
    if (femaleGuanPos === 'month' || hasRoot) {
      femaleObservations.push('官星有根气，夫星不弱。');
    } else {
      guanQuality = guanQuality === '稳固' ? '有瑕' : guanQuality;
      femaleObservations.push('官星根气不足，夫星虚浮。');
    }
    // 伤官克官
    const shangGuanCount = mPositions.filter((pos) => {
      const ss = calcShiShen(femaleChart.dayMaster, femaleChart.pillars[pos].gan);
      return ss === '伤官';
    }).length;
    if (shangGuanCount >= 1) {
      guanQuality = guanQuality === '稳固' ? '有瑕' : guanQuality;
      femaleObservations.push('女命伤官透干，不利夫星。');
    }
    if (shangGuanCount >= 2) {
      guanQuality = '破损';
      femaleObservations.push('女命伤官重重，克夫严重。');
    }
  }

  // 夫妻宫（日支）评估
  const maleGongQuality = evaluateFuQiGong(maleChart, 'male');
  const femaleGongQuality = evaluateFuQiGong(femaleChart, 'female');

  return {
    male: { caiQuality, gongQuality: maleGongQuality.quality, observations: [...maleObservations, ...maleGongQuality.observations] },
    female: { guanQuality, gongQuality: femaleGongQuality.quality, observations: [...femaleObservations, ...femaleGongQuality.observations] },
  };
}

/** 评估单人夫妻宫（日支）稳定性 */
function evaluateFuQiGong(chart: BaziChart, gender: 'male' | 'female'): { quality: '稳固' | '有瑕' | '破损'; observations: string[] } {
  const dayZhi = chart.pillars.day.zhi;
  const otherZhis = [chart.pillars.year.zhi, chart.pillars.month.zhi, chart.pillars.time.zhi];
  const observations: string[] = [];
  let quality: '稳固' | '有瑕' | '破损' = '稳固';

  // 被冲刑害
  let clashCount = 0;
  for (const z of otherZhis) {
    if (isChong(dayZhi, z)) { observations.push(`${gender === 'male' ? '妻' : '夫'}宫${dayZhi}被${z}冲。`); clashCount++; }
    else if (isXing(dayZhi, z)) { observations.push(`${gender === 'male' ? '妻' : '夫'}宫${dayZhi}被${z}刑。`); clashCount++; }
    else if (isHai(dayZhi, z)) { observations.push(`${gender === 'male' ? '妻' : '夫'}宫${dayZhi}被${z}害。`); clashCount++; }
  }
  if (clashCount >= 2) quality = '破损';
  else if (clashCount === 1) quality = '有瑕';

  // 日支坐孤鸾/羊刃
  const dayGanZhi = chart.pillars.day.ganZhi;
  if (['甲寅', '乙卯', '丁未', '己未', '庚申', '辛酉', '癸亥'].includes(dayGanZhi)) {
    observations.push(`${gender === 'male' ? '妻' : '夫'}宫坐八专日，主夫妻不和。`);
    quality = quality === '稳固' ? '有瑕' : quality;
  }
  const yangRenZhi = YANGREN[chart.dayMaster];
  if (dayZhi === yangRenZhi) {
    observations.push(`${gender === 'male' ? '妻' : '夫'}宫坐羊刃，婚姻多争。`);
    quality = quality === '稳固' ? '有瑕' : quality;
  }

  // 日支藏配偶星本位
  const hideGan = chart.pillars.day.hideGan;
  const targetShiShen = gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀'];
  const hasSpouseStarInGong = hideGan.some((hg) => targetShiShen.includes(calcShiShen(chart.dayMaster, hg)));
  if (hasSpouseStarInGong) {
    observations.push(`${gender === 'male' ? '妻' : '夫'}宫藏${gender === 'male' ? '财' : '官'}星，配偶顾家。`);
  }

  if (observations.length === 0) observations.push(`${gender === 'male' ? '妻' : '夫'}宫安稳，无冲刑。`);
  return { quality, observations };
}

// ===== 夫妻星互益分析 =====
function analyzeSpouseStarMutualBenefit(
  maleChart: BaziChart,
  femaleChart: BaziChart,
): SpouseStarMutual {
  const maleCaiGan = findSpouseStarGan(maleChart, 'male');
  const femaleGuanGan = findSpouseStarGan(femaleChart, 'female');

  const maleToFemale = evaluateOneWay(maleChart.dayMaster, femaleGuanGan, '男', '女官星');
  const femaleToMale = evaluateOneWay(femaleChart.dayMaster, maleCaiGan, '女', '男财星');

  const maleGood = maleToFemale.rel === '生我' || maleToFemale.rel === '同我';
  const femaleGood = femaleToMale.rel === '生我' || femaleToMale.rel === '同我';
  const maleBad = maleToFemale.rel === '克我';
  const femaleBad = femaleToMale.rel === '克我';

  let level: SpouseStarMutual['level'];
  if (maleGood && femaleGood) level = '最佳';
  else if ((maleGood && !maleBad && !femaleBad) || (femaleGood && !maleBad && !femaleBad)) level = '互益';
  else if (maleBad || femaleBad) level = '慎配';
  else level = '有瑕';

  return {
    level,
    maleToFemale: maleToFemale.text,
    femaleToMale: femaleToMale.text,
    observations: [maleToFemale.text, femaleToMale.text],
  };
}

function findSpouseStarGan(chart: BaziChart, gender: 'male' | 'female'): string {
  const target = gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀'];
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  for (const pos of positions) {
    const ss = calcShiShen(chart.dayMaster, chart.pillars[pos].gan);
    if (target.includes(ss)) return chart.pillars[pos].gan;
  }
  for (const hg of chart.pillars.day.hideGan) {
    const ss = calcShiShen(chart.dayMaster, hg);
    if (target.includes(ss)) return hg;
  }
  return '';
}

function evaluateOneWay(fromDayMaster: string, toSpouseStarGan: string, fromLabel: string, toLabel: string): { rel: string; text: string } {
  if (!toSpouseStarGan) {
    return { rel: '无', text: `${fromLabel}方日主无法作用于对方${toLabel}（对方配偶星不显）。` };
  }
  const fromWx = GAN_WUXING[fromDayMaster];
  const toWx = GAN_WUXING[toSpouseStarGan];
  if (!fromWx || !toWx) return { rel: '无', text: `${fromLabel}方日主五行不明。` };

  let rel: string;
  if (fromWx === toWx) rel = '同我';
  else if (WUXING_SHENG[fromWx] === toWx) rel = '我生';
  else if (WUXING_KE[fromWx] === toWx) rel = '我克';
  else if (WUXING_SHENG[toWx] === fromWx) rel = '生我';
  else rel = '克我';

  let text: string;
  if (rel === '我生' || rel === '同我') {
    text = `${fromLabel}方日主${fromWx}${rel === '我生' ? '生' : '比和'}对方${toLabel}（${toSpouseStarGan}，${toWx}），旺其配偶星。`;
  } else if (rel === '生我') {
    text = `${fromLabel}方日主${fromWx}受对方${toLabel}（${toSpouseStarGan}，${toWx}）所生，得配偶助力。`;
  } else if (rel === '我克') {
    text = `${fromLabel}方日主${fromWx}克对方${toLabel}（${toSpouseStarGan}，${toWx}），耗损配偶缘分。`;
  } else {
    text = `${fromLabel}方日主${fromWx}被对方${toLabel}（${toSpouseStarGan}，${toWx}）所克，配偶星受压。`;
  }
  return { rel, text };
}

// ===== 4. 时柱合参 =====
function computeHourPillar(maleChart: BaziChart, femaleChart: BaziChart): {
  section: HourPillarSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const maleGZ = maleChart.pillars.time.ganZhi;
  const femaleGZ = femaleChart.pillars.time.ganZhi;
  const maleGan = maleChart.pillars.time.gan;
  const femaleGan = femaleChart.pillars.time.gan;
  const maleZhi = maleChart.pillars.time.zhi;
  const femaleZhi = femaleChart.pillars.time.zhi;
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const narrParts: string[] = [];

  narrParts.push(`男命${maleGZ}，女命${femaleGZ}。`);

  // 时支
  const zhiRelResult = zhiRel(maleZhi, femaleZhi);
  let zhiJudgment: string;
  if (zhiRelResult === '六合') {
    zhiJudgment = `时支${maleZhi}${femaleZhi}六合，子女宫相合，利于子嗣。`;
    goodPoints.push('时支六合');
  } else if (zhiRelResult === '三合') {
    zhiJudgment = `时支${maleZhi}${femaleZhi}三合，子女宫相合，子嗣有缘。`;
    goodPoints.push('时支三合');
  } else if (zhiRelResult === '六冲') {
    zhiJudgment = `时支${maleZhi}${femaleZhi}六冲，子女宫逢冲，不利于嗣。`;
    badPoints.push('时支六冲');
  } else if (zhiRelResult === '相刑') {
    zhiJudgment = `时支${maleZhi}${femaleZhi}相刑，子女宫带刑，不利于嗣。`;
    badPoints.push('时支相刑');
  } else if (zhiRelResult === '相害') {
    const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
    zhiJudgment = `时支${maleZhi}${femaleZhi}相害，子女宫暗伤。俗云「${haiSaying}」。`;
    badPoints.push('时支相害');
  } else {
    zhiJudgment = `时支${maleZhi}${femaleZhi}无冲无合，子女宫安。`;
  }
  narrParts.push(zhiJudgment);

  // 时干
  let ganJudgment: string;
  const ganHe = GAN_HE[maleGan] === femaleGan;
  if (ganHe) {
    const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
    ganJudgment = `天干${maleGan}${femaleGan}相合，化${hua}，子女缘分好。`;
    goodPoints.push('时干五合');
  } else if (maleGan === femaleGan) {
    ganJudgment = `天干${maleGan}${femaleGan}比和，子嗣有缘。`;
  } else {
    ganJudgment = `天干${maleGan}${femaleGan}无合，平。`;
  }
  narrParts.push(ganJudgment);

  // 纳音
  const maleNayin = NAYIN_TABLE[maleGZ] ?? '';
  const femaleNayin = NAYIN_TABLE[femaleGZ] ?? '';
  const maleNayinWx = nayinToWuxing(maleNayin);
  const femaleNayinWx = nayinToWuxing(femaleNayin);
  let nayinJudgment: string;
  if (maleNayinWx === femaleNayinWx) {
    nayinJudgment = `时柱纳音比和（${maleNayin}），子女根基稳。`;
  } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx) {
    nayinJudgment = `时柱纳音相生（${maleNayin}生${femaleNayin}），子女根基尚可。`;
  } else if (WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
    nayinJudgment = `时柱纳音相生（${femaleNayin}生${maleNayin}），子女根基尚可。`;
  } else if (WUXING_KE[maleNayinWx] === femaleNayinWx) {
    nayinJudgment = `时柱纳音相克（${maleNayin}克${femaleNayin}），子女根基不稳。`;
    badPoints.push('时柱纳音相克（男克女）');
  } else {
    nayinJudgment = `时柱纳音相克（${femaleNayin}克${maleNayin}），子女根基不稳。`;
    badPoints.push('时柱纳音相克（女克男）');
  }
  narrParts.push(nayinJudgment);

  return {
    section: {
      maleGanZhi: maleGZ, femaleGanZhi: femaleGZ,
      zhiJudgment, ganJudgment, nayinJudgment,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 5. 喜用神合参 =====
function computeXiyongSection(
  maleChart: BaziChart, femaleChart: BaziChart,
  maleCounts: Record<WuXing, number>, femaleCounts: Record<WuXing, number>,
  _maleResult = computeXiyong(maleChart), _femaleResult = computeXiyong(femaleChart),
): { section: XiyongSection; goodPoints: string[]; badPoints: string[] } {
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const narrParts: string[] = [];

  const maleResult = _maleResult;
  const femaleResult = _femaleResult;

  const maleStr = maleResult.strength;
  const femaleStr = femaleResult.strength;

  // 旺衰
  let wangShuaiJudgment: string;
  const oneStrongOneWeak = (
    (maleStr === '身强' || maleStr === '偏强') && (femaleStr === '身弱' || femaleStr === '偏弱')
  ) || (
      (femaleStr === '身强' || femaleStr === '偏强') && (maleStr === '身弱' || maleStr === '偏弱')
    );
  if (oneStrongOneWeak) {
    wangShuaiJudgment = `男方${maleStr}，女方${femaleStr}，一强一弱，阴阳互补，互相扶持，上等匹配。`;
    goodPoints.push('旺衰互补（一强一弱）');
  } else if (maleStr === '中和' && femaleStr === '中和') {
    wangShuaiJudgment = `男方${maleStr}，女方${femaleStr}，双方均中和，互补性一般。`;
  } else {
    wangShuaiJudgment = `男方${maleStr}，女方${femaleStr}，双方旺衰相似，互补性不足。`;
  }
  narrParts.push(wangShuaiJudgment);

  // 用神
  const maleYong = [...maleResult.yongShen, ...maleResult.xiShen].filter(Boolean);
  const femaleYong = [...femaleResult.yongShen, ...femaleResult.xiShen].filter(Boolean);
  const femaleProvides = maleYong.filter((wx) => femaleCounts[wx] > 0);
  const maleProvides = femaleYong.filter((wx) => maleCounts[wx] > 0);
  const maleNeedRatio = maleYong.length > 0 ? femaleProvides.length / maleYong.length : 0.5;
  const femaleNeedRatio = femaleYong.length > 0 ? maleProvides.length / femaleYong.length : 0.5;
  const complementScore = (maleNeedRatio + femaleNeedRatio) / 2;

  let yongShenJudgment: string;
  const maleNeedStr = maleYong.length > 0 ? maleYong.join('、') : '无';
  const femaleProvideStr = femaleProvides.length > 0 ? femaleProvides.join('、') : '无';
  const femaleNeedStr = femaleYong.length > 0 ? femaleYong.join('、') : '无';
  const maleProvideStr = maleProvides.length > 0 ? maleProvides.join('、') : '无';

  if (complementScore >= 0.7) {
    yongShenJudgment = `男方需${maleNeedStr}（女方提供${femaleProvideStr}），女方需${femaleNeedStr}（男方提供${maleProvideStr}）。五行高度互补，上等匹配。`;
    goodPoints.push('用神高度互补');
  } else if (complementScore >= 0.4) {
    yongShenJudgment = `男方需${maleNeedStr}（女方提供${femaleProvideStr}），女方需${femaleNeedStr}（男方提供${maleProvideStr}）。五行部分互补。`;
    goodPoints.push('用神部分互补');
  } else {
    yongShenJudgment = `男方需${maleNeedStr}（女方提供${femaleProvideStr}），女方需${femaleNeedStr}（男方提供${maleProvideStr}）。五行互补度低。`;
    badPoints.push('用神互补不足');
  }
  narrParts.push(yongShenJudgment);

  // 互生
  const maleDayWx = maleChart.dayMasterWuXing;
  const femaleDayWx = femaleChart.dayMasterWuXing;
  let huShengJudgment: string;
  const huShengParts: string[] = [];
  if (WUXING_SHENG[maleDayWx] === femaleDayWx) {
    huShengParts.push(`男方${maleDayWx}生女方${femaleDayWx}，男方旺女方`);
    goodPoints.push('五行互生（男→女）');
  }
  if (WUXING_SHENG[femaleDayWx] === maleDayWx) {
    huShengParts.push(`女方${femaleDayWx}生男方${maleDayWx}，女方旺男方`);
    goodPoints.push('五行互生（女→男）');
  }
  if (huShengParts.length > 0) {
    huShengJudgment = huShengParts.join('；') + '，吉。';
  } else if (WUXING_KE[maleDayWx] === femaleDayWx) {
    huShengJudgment = `男方${maleDayWx}克女方${femaleDayWx}，男方须注意克制。`;
    badPoints.push('五行相克（男克女）');
  } else if (WUXING_KE[femaleDayWx] === maleDayWx) {
    huShengJudgment = `女方${femaleDayWx}克男方${maleDayWx}，女方须注意克制。`;
    badPoints.push('五行相克（女克男）');
  } else {
    huShengJudgment = '双方日主五行无生克关系，平。';
  }
  narrParts.push(huShengJudgment);

  // 忌神
  const jiShenMatch = maleResult.jiShen.filter((wx) => femaleResult.jiShen.includes(wx));
  let jiShenJudgment: string;
  if (jiShenMatch.length > 0) {
    jiShenJudgment = `双方忌神重合（${jiShenMatch.join('、')}），易同病相怜，须注意。`;
    badPoints.push(`忌神重合（${jiShenMatch.length}项）`);
  } else {
    jiShenJudgment = '双方忌神无重合，不会互相加重忌神，吉。';
    goodPoints.push('忌神无重合');
  }
  narrParts.push(jiShenJudgment);

  return {
    section: {
      maleStrength: maleStr, femaleStrength: femaleStr,
      maleYongShen: maleResult.yongShen, femaleYongShen: femaleResult.yongShen,
      maleXiShen: maleResult.xiShen, femaleXiShen: femaleResult.xiShen,
      maleJiShen: maleResult.jiShen, femaleJiShen: femaleResult.jiShen,
      wangShuaiJudgment, yongShenJudgment, huShengJudgment, jiShenJudgment,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 喜用神互补定性分析 =====
function analyzeXiyongComplement(
  maleChart: BaziChart,
  femaleChart: BaziChart,
  maleCounts: Record<WuXing, number>,
  femaleCounts: Record<WuXing, number>,
  _maleResult = computeXiyong(maleChart), _femaleResult = computeXiyong(femaleChart),
): XiyongComplement {
  const maleResult = _maleResult;
  const femaleResult = _femaleResult;
  const maleYong = [...new Set([...maleResult.yongShen, ...maleResult.xiShen].filter(Boolean))];
  const femaleYong = [...new Set([...femaleResult.yongShen, ...femaleResult.xiShen].filter(Boolean))];
  const maleJi = maleResult.jiShen;
  const femaleJi = femaleResult.jiShen;

  const femaleProvides = maleYong.filter((wx) => femaleCounts[wx] > 0);
  const maleProvides = femaleYong.filter((wx) => maleCounts[wx] > 0);

  const observations: string[] = [];
  observations.push(`男方${maleResult.strength}，喜${maleYong.join('、') || '无'}，忌${maleJi.join('、') || '无'}。`);
  observations.push(`女方${femaleResult.strength}，喜${femaleYong.join('、') || '无'}，忌${femaleJi.join('、') || '无'}。`);

  const jiMatch = maleJi.filter((wx) => femaleJi.includes(wx));
  if (jiMatch.length > 0) {
    observations.push(`忌神重合：${jiMatch.join('、')}。`);
  }

  // 仅提示“一方忌神为另一方命局旺气”且尚未在忌神重合中说明的情况，避免重复
  const maleToFemaleJi = maleJi.filter((wx) => femaleCounts[wx] > 0 && !femaleJi.includes(wx));
  const femaleToMaleJi = femaleJi.filter((wx) => maleCounts[wx] > 0 && !maleJi.includes(wx));
  if (maleToFemaleJi.length > 0 || femaleToMaleJi.length > 0) {
    observations.push(`忌神互见：男忌${maleToFemaleJi.join('、')}见于女命，女忌${femaleToMaleJi.join('、')}见于男命。`);
  }

  let level: XiyongComplement['level'];
  if (jiMatch.length > 0 || maleToFemaleJi.length > 0 || femaleToMaleJi.length > 0) {
    level = '同病相枯';
  } else if (femaleProvides.length >= 2 && maleProvides.length >= 2) {
    level = '高度互补';
    observations.push(`互补：男得${femaleProvides.join('、')}，女得${maleProvides.join('、')}。`);
  } else if (femaleProvides.length >= 1 || maleProvides.length >= 1) {
    level = '小有补益';
    observations.push(`互补：男得${femaleProvides.join('、') || '无'}，女得${maleProvides.join('、') || '无'}。`);
  } else {
    level = '无关';
    observations.push('喜用神无明显互补，亦无冲突。');
  }

  return {
    level,
    observations,
    maleXi: maleYong,
    maleYong: maleResult.yongShen,
    maleJi: maleJi,
    femaleXi: femaleYong,
    femaleYong: femaleResult.yongShen,
    femaleJi: femaleJi,
    femaleProvides,
    maleProvides,
    jiMatch,
  };
}

// ===== 6. 四柱刑冲合害 =====
function computePillarClash(maleChart: BaziChart, femaleChart: BaziChart): {
  section: PillarClashSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  const posLabel: Record<string, string> = { year: '年柱', month: '月柱', day: '日柱', time: '时柱' };

  let totalChong = 0, totalHe = 0, totalXing = 0, totalHai = 0;
  const tianHeDiHeLayers: string[] = [];
  const tianKeDiChongLayers: string[] = [];
  const judgments: Record<string, string> = {};

  const narrParts: string[] = [];

  for (const pos of positions) {
    const mzhi = maleChart.pillars[pos].zhi;
    const fzhi = femaleChart.pillars[pos].zhi;
    const mgan = maleChart.pillars[pos].gan;
    const fgan = femaleChart.pillars[pos].gan;
    const mgz = maleChart.pillars[pos].ganZhi;
    const fgz = femaleChart.pillars[pos].ganZhi;

    const parts: string[] = [];
    const hasChong = isChong(mzhi, fzhi);
    const hasLiuHe = isLiuHe(mzhi, fzhi);
    const hasSanHe = isSanHe(mzhi, fzhi);
    const hasXing = isXing(mzhi, fzhi);
    const hasHai = isHai(mzhi, fzhi);

    if (hasChong) { parts.push('冲'); totalChong++; }
    if (hasLiuHe) { parts.push('六合'); totalHe++; }
    if (hasSanHe) { parts.push('三合'); totalHe++; }
    if (hasXing) { parts.push('刑'); totalXing++; }
    if (hasHai) { parts.push('害'); totalHai++; }

    // 天地鸳鸯合/天克地冲必须发生在同一柱
    const ganHe = GAN_HE[mgan] === fgan;
    const ganKe = isGanKe(mgan, fgan) || isGanKe(fgan, mgan);

    if (ganHe && hasLiuHe) tianHeDiHeLayers.push(posLabel[pos]);
    if (ganKe && hasChong) tianKeDiChongLayers.push(posLabel[pos]);

    let judgment: string;
    if (parts.length > 0) {
      judgment = `${posLabel[pos]}：男${mgz}女${fgz}，${parts.join('')}`;
      if (hasChong) judgment += '，凶';
      else if (hasLiuHe || hasSanHe) judgment += '，吉';
      else judgment += '，次凶';
    } else {
      judgment = `${posLabel[pos]}：男${mgz}女${fgz}，无冲合，平`;
    }
    judgments[pos] = judgment;
    narrParts.push(judgment + '。');
  }

  // 天克地冲
  let tianKeDiChongStr = '';
  if (tianKeDiChongLayers.length > 0) {
    tianKeDiChongStr = `${tianKeDiChongLayers.join('、')}存在天克地冲（天干相克+地支相冲同时出现），凶上加凶。`;
    badPoints.push('天克地冲');
  } else {
    tianKeDiChongStr = '无天克地冲。';
  }
  narrParts.push(tianKeDiChongStr);

  // 天地鸳鸯合
  let tianHeDiHeStr = '';
  if (tianHeDiHeLayers.length > 0) {
    tianHeDiHeStr = `${tianHeDiHeLayers.join('、')}存在天地鸳鸯合（天干五合+地支六合同时出现），吉上加吉。`;
    goodPoints.push('天地鸳鸯合');
  } else {
    tianHeDiHeStr = '无天地鸳鸯合。';
  }
  narrParts.push(tianHeDiHeStr);

  // 四柱互换
  const huHuan = checkSiZhuHuHuan(maleChart, femaleChart);
  let huHuanJudgment = '';
  if (huHuan.length > 0) {
    huHuanJudgment = `四柱互换：${huHuan.join('；')}，缘分深厚，吉。`;
    goodPoints.push('四柱互换');
  } else {
    huHuanJudgment = '无四柱互换。';
  }
  narrParts.push(huHuanJudgment);

  const summary = `四柱合参：冲${totalChong}处，合${totalHe}处，刑${totalXing}处，害${totalHai}处。`;
  narrParts.push(summary);

  return {
    section: {
      yearJudgment: judgments.year, monthJudgment: judgments.month,
      dayJudgment: judgments.day, hourJudgment: judgments.time,
      tianKeDiChong: tianKeDiChongStr, tianHeDiHe: tianHeDiHeStr,
      huHuanJudgment, summary,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 大运吉凶共享工具 =====
function getDaYunScore(dyWx: WuXing, dayWx: WuXing, strength: string): number {
  const isBiJie = dyWx === dayWx;
  const isYinXing = WUXING_SHENG[dyWx] === dayWx;
  const isShiShang = WUXING_SHENG[dayWx] === dyWx;
  const isCaiXing = WUXING_KE[dayWx] === dyWx;
  const isGuanSha = WUXING_KE[dyWx] === dayWx;
  if (strength === '身强' || strength === '偏强') {
    if (isGuanSha || isShiShang || isCaiXing) return 1;
    if (isBiJie || isYinXing) return -1;
  } else {
    if (isBiJie || isYinXing) return 1;
    if (isGuanSha || isShiShang || isCaiXing) return -1;
  }
  return 0;
}

function isDaYunGood(dyGanZhi: string, chart: BaziChart, strength: string): boolean {
  const dyGan = dyGanZhi[0];
  const dyZhi = dyGanZhi[1];
  const dyGanWx = GAN_WUXING[dyGan];
  const dyZhiWx = ZHI_WUXING[dyZhi];
  if (!dyGanWx || !dyZhiWx) return false;
  const dayWx = chart.dayMasterWuXing;
  const ganScore = getDaYunScore(dyGanWx, dayWx, strength);
  const zhiScore = getDaYunScore(dyZhiWx, dayWx, strength);
  return ganScore + zhiScore * 1.5 > 0;
}

// ===== 7. 大运合参 =====
function computeDaYun(
  maleChart: BaziChart, femaleChart: BaziChart,
  maleStrength: string, femaleStrength: string,
): {
  section: DaYunSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const narrParts: string[] = [];

  const maleStartAge = maleChart.yunStart?.startYear ?? 0;
  const femaleStartAge = femaleChart.yunStart?.startYear ?? 0;
  const ageDiff = Math.abs(maleStartAge - femaleStartAge);

  let qiYunJudgment: string;
  if (ageDiff <= 2) {
    qiYunJudgment = `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运高度同步。`;
    goodPoints.push('大运起运高度同步');
  } else if (ageDiff <= 4) {
    qiYunJudgment = `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运基本同步。`;
    goodPoints.push('大运起运基本同步');
  } else if (ageDiff <= 7) {
    qiYunJudgment = `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运差异较大。`;
  } else {
    qiYunJudgment = `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运严重错位。`;
    badPoints.push('大运严重错位');
  }
  narrParts.push(qiYunJudgment);

  const maleDaYun = maleChart.daYuns?.[maleChart.currentDaYunIndex]?.ganZhi ?? '';
  const femaleDaYun = femaleChart.daYuns?.[femaleChart.currentDaYunIndex]?.ganZhi ?? '';

  let daYunGanZhiJudgment = '';
  if (maleDaYun && femaleDaYun) {
    const maleDYGan = maleDaYun[0];
    const femaleDYGan = femaleDaYun[0];
    const maleDYZhi = maleDaYun[1];
    const femaleDYZhi = femaleDaYun[1];

    const dyParts: string[] = [];
    if (GAN_HE[maleDYGan] === femaleDYGan) {
      dyParts.push(`大运天干${maleDYGan}${femaleDYGan}五合，运势同步极佳`);
      goodPoints.push('大运天干五合');
    }
    if (isLiuHe(maleDYZhi, femaleDYZhi)) {
      dyParts.push(`大运地支${maleDYZhi}${femaleDYZhi}六合，运势同步极佳`);
      goodPoints.push('大运地支六合');
    }
    if (dyParts.length === 0) {
      const maleDYWx = GAN_WUXING[maleDYGan];
      const femaleDYWx = GAN_WUXING[femaleDYGan];
      if (maleDYWx && femaleDYWx && WUXING_SHENG[maleDYWx] === femaleDYWx) {
        dyParts.push(`男方大运${maleDYWx}生女方${femaleDYWx}，运势相助`);
        goodPoints.push('大运相生');
      } else if (maleDYWx && femaleDYWx && WUXING_SHENG[femaleDYWx] === maleDYWx) {
        dyParts.push(`女方大运${femaleDYWx}生男方${maleDYWx}，运势相助`);
        goodPoints.push('大运相生');
      } else if (maleDYWx && femaleDYWx && (WUXING_KE[maleDYWx] === femaleDYWx || WUXING_KE[femaleDYWx] === maleDYWx)) {
        const kePair = WUXING_KE[maleDYWx] === femaleDYWx
          ? `男方大运${maleDYWx}克女方${femaleDYWx}`
          : `女方大运${femaleDYWx}克男方${maleDYWx}`;
        dyParts.push(`${kePair}，运势相克`);
        badPoints.push('大运相克');
      }
    }
    daYunGanZhiJudgment = dyParts.length > 0
      ? dyParts.join('；') + '。'
      : '双方大运无特殊冲合关系。';
  } else {
    daYunGanZhiJudgment = '大运数据不足，无法比对。';
  }
  narrParts.push(daYunGanZhiJudgment);

  // 大运吉凶：结合日主旺衰判断
  let daYunJiXiongJudgment: string;
  if (maleDaYun && femaleDaYun) {

    const maleDYGood = isDaYunGood(maleDaYun, maleChart, maleStrength);
    const femaleDYGood = isDaYunGood(femaleDaYun, femaleChart, femaleStrength);
    if (maleDYGood && femaleDYGood) {
      daYunJiXiongJudgment = '双方当前大运均吉，运势同步向好。';
      goodPoints.push('大运均吉');
    } else if (!maleDYGood && !femaleDYGood) {
      daYunJiXiongJudgment = '双方当前大运均凶，运势同步向差，须注意。';
    } else {
      daYunJiXiongJudgment = '双方当前大运一吉一凶，运势不同步。';
    }
  } else {
    daYunJiXiongJudgment = '大运数据不足，无法判断当前吉凶。';
  }
  narrParts.push(daYunJiXiongJudgment);

  return {
    section: {
      maleStartAge, femaleStartAge,
      maleCurrentDaYun: maleDaYun, femaleCurrentDaYun: femaleDaYun,
      qiYunJudgment, daYunGanZhiJudgment, daYunJiXiongJudgment,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 大运同步定性分析 =====
function analyzeDaYunSync(
  maleChart: BaziChart,
  femaleChart: BaziChart,
  maleStrength: string,
  femaleStrength: string,
): DaYunSync {
  const maleDaYun = maleChart.daYuns?.[maleChart.currentDaYunIndex]?.ganZhi ?? '';
  const femaleDaYun = femaleChart.daYuns?.[femaleChart.currentDaYunIndex]?.ganZhi ?? '';
  const observations: string[] = [];

  if (!maleDaYun || !femaleDaYun) {
    return { level: '走势无关', observations: ['大运数据不足，无法判断同步性。'] };
  }

  const maleStartAge = maleChart.yunStart?.startYear ?? 0;
  const femaleStartAge = femaleChart.yunStart?.startYear ?? 0;
  observations.push(`男方${maleStartAge}岁起运，当前大运${maleDaYun}；女方${femaleStartAge}岁起运，当前大运${femaleDaYun}。`);

  const maleDYGood = isDaYunGood(maleDaYun, maleChart, maleStrength);
  const femaleDYGood = isDaYunGood(femaleDaYun, femaleChart, femaleStrength);

  let level: DaYunSync['level'];
  if (maleDYGood && femaleDYGood) {
    level = '同步向吉';
    observations.push('双方当前大运均吉，婚运同步向好。');
  } else if (!maleDYGood && !femaleDYGood) {
    level = '同步向凶';
    observations.push('双方当前大运均凶，危机同步，婚姻压力叠加。');
  } else {
    level = '互补可扛';
    observations.push('双方当前大运一吉一凶，一方可扶持另一方渡过。');
  }

  return {
    level,
    observations,
    maleCurrentDaYun: maleDaYun,
    femaleCurrentDaYun: femaleDaYun,
    maleStartAge,
    femaleStartAge,
  };
}

// ===== 8. 胎元命宫身宫 =====
function computeExtraPalace(maleChart: BaziChart, femaleChart: BaziChart): {
  section: ExtraPalaceSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const goodPoints: string[] = [];
  const badPoints: string[] = [];
  const narrParts: string[] = [];

  const maleTaiYuan = maleChart.taiYuan;
  const femaleTaiYuan = femaleChart.taiYuan;
  const maleMingGong = maleChart.mingGong;
  const femaleMingGong = femaleChart.mingGong;
  const maleShenGong = maleChart.shenGong;
  const femaleShenGong = femaleChart.shenGong;

  // 胎元
  const taiYuanZhi = maleTaiYuan[1] || '';
  const femaleTaiYuanZhi = femaleTaiYuan[1] || '';
  const taiYuanRel = zhiRel(taiYuanZhi, femaleTaiYuanZhi);
  let taiYuanJudgment: string;
  if (taiYuanRel === '六合') {
    taiYuanJudgment = `胎元${maleTaiYuan}与${femaleTaiYuan}六合，先天根基相合，吉。`;
    goodPoints.push('胎元六合');
  } else if (taiYuanRel === '三合') {
    taiYuanJudgment = `胎元${maleTaiYuan}与${femaleTaiYuan}三合，先天根基相合，吉。`;
    goodPoints.push('胎元三合');
  } else if (taiYuanRel === '六冲') {
    taiYuanJudgment = `胎元${maleTaiYuan}与${femaleTaiYuan}六冲，先天根基相冲，凶。`;
    badPoints.push('胎元六冲');
  } else if (taiYuanRel === '相刑') {
    taiYuanJudgment = `胎元${maleTaiYuan}与${femaleTaiYuan}相刑，先天根基带刑。`;
    badPoints.push('胎元相刑');
  } else {
    taiYuanJudgment = `胎元${maleTaiYuan}与${femaleTaiYuan}无冲合，平。`;
  }
  narrParts.push(taiYuanJudgment);

  // 命宫
  const mingGongZhi = maleMingGong[1] || '';
  const femaleMingGongZhi = femaleMingGong[1] || '';
  const mingGongRel = zhiRel(mingGongZhi, femaleMingGongZhi);
  let mingGongJudgment: string;
  if (mingGongRel === '六合') {
    mingGongJudgment = `命宫${maleMingGong}与${femaleMingGong}六合，命运根基相合，吉。`;
    goodPoints.push('命宫六合');
  } else if (mingGongRel === '三合') {
    mingGongJudgment = `命宫${maleMingGong}与${femaleMingGong}三合，命运根基相合，吉。`;
    goodPoints.push('命宫三合');
  } else if (mingGongRel === '六冲') {
    mingGongJudgment = `命宫${maleMingGong}与${femaleMingGong}六冲，命运根基相冲，凶。`;
    badPoints.push('命宫六冲');
  } else if (mingGongRel === '相刑') {
    mingGongJudgment = `命宫${maleMingGong}与${femaleMingGong}相刑，命运根基带刑。`;
    badPoints.push('命宫相刑');
  } else {
    mingGongJudgment = `命宫${maleMingGong}与${femaleMingGong}无冲合，平。`;
  }
  narrParts.push(mingGongJudgment);

  // 身宫
  const shenGongZhi = maleShenGong[1] || '';
  const femaleShenGongZhi = femaleShenGong[1] || '';
  const shenGongRel = zhiRel(shenGongZhi, femaleShenGongZhi);
  let shenGongJudgment: string;
  if (shenGongRel === '六合') {
    shenGongJudgment = `身宫${maleShenGong}与${femaleShenGong}六合，身体根基相合，吉。`;
    goodPoints.push('身宫六合');
  } else if (shenGongRel === '三合') {
    shenGongJudgment = `身宫${maleShenGong}与${femaleShenGong}三合，身体根基相合，吉。`;
    goodPoints.push('身宫三合');
  } else if (shenGongRel === '六冲') {
    shenGongJudgment = `身宫${maleShenGong}与${femaleShenGong}六冲，身体根基相冲。`;
    badPoints.push('身宫六冲');
  } else if (shenGongRel === '相刑') {
    shenGongJudgment = `身宫${maleShenGong}与${femaleShenGong}相刑，身体根基带刑。`;
    badPoints.push('身宫相刑');
  } else {
    shenGongJudgment = `身宫${maleShenGong}与${femaleShenGong}无冲合，平。`;
  }
  narrParts.push(shenGongJudgment);

  return {
    section: {
      maleTaiYuan, femaleTaiYuan, taiYuanJudgment,
      maleMingGong, femaleMingGong, mingGongJudgment,
      maleShenGong, femaleShenGong, shenGongJudgment,
      narrative: narrParts.join(''),
    },
    goodPoints, badPoints,
  };
}

// ===== 9. 神煞总览 =====
function computeShenSha(maleChart: BaziChart, femaleChart: BaziChart): {
  section: ShenShaSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const goodItems: { name: string; target: string; detail: string }[] = [];
  const badItems: { name: string; target: string; detail: string }[] = [];
  const goodPoints: string[] = [];
  const badPoints: string[] = [];

  const maleYearZhi = maleChart.pillars.year.zhi;
  const femaleYearZhi = femaleChart.pillars.year.zhi;
  const maleDayZhi = maleChart.pillars.day.zhi;
  const femaleDayZhi = femaleChart.pillars.day.zhi;
  const maleTimeZhi = maleChart.pillars.time.zhi;
  const femaleTimeZhi = femaleChart.pillars.time.zhi;
  const maleDayGan = maleChart.pillars.day.gan;
  const femaleDayGan = femaleChart.pillars.day.gan;
  const maleMonthZhi = maleChart.pillars.month.zhi;
  const femaleMonthZhi = femaleChart.pillars.month.zhi;

  // 辅助：检查某人四柱地支是否见某支、四柱天干是否见某天干
  function zhiInPillars(chart: BaziChart, zhi: string): boolean {
    return chart.pillars.year.zhi === zhi
      || chart.pillars.month.zhi === zhi
      || chart.pillars.day.zhi === zhi
      || chart.pillars.time.zhi === zhi;
  }
  function ganInPillars(chart: BaziChart, gan: string): boolean {
    return chart.pillars.year.gan === gan
      || chart.pillars.month.gan === gan
      || chart.pillars.day.gan === gan
      || chart.pillars.time.gan === gan;
  }

  // 桃花
  const maleTaohua = TAOHUA[maleYearZhi];
  if (maleTaohua && (maleDayZhi === maleTaohua || maleTimeZhi === maleTaohua)) {
    badItems.push({ name: '桃花', target: '男方', detail: '日/时柱见桃花，须注意婚外桃花' });
    badPoints.push('男方见桃花');
  }
  const femaleTaohua = TAOHUA[femaleYearZhi];
  if (femaleTaohua && (femaleDayZhi === femaleTaohua || femaleTimeZhi === femaleTaohua)) {
    badItems.push({ name: '桃花', target: '女方', detail: '日/时柱见桃花，须注意婚外桃花' });
    badPoints.push('女方见桃花');
  }

  // 孤辰
  const maleGuChen = GUCHEN[maleYearZhi];
  if (maleGuChen && (maleDayZhi === maleGuChen || maleTimeZhi === maleGuChen)) {
    badItems.push({ name: '孤辰', target: '男方', detail: '性格偏孤，须注意夫妻沟通' });
    badPoints.push('男方见孤辰');
  }
  const femaleGuChen = GUCHEN[femaleYearZhi];
  if (femaleGuChen && (femaleDayZhi === femaleGuChen || femaleTimeZhi === femaleGuChen)) {
    badItems.push({ name: '孤辰', target: '女方', detail: '性格偏冷，须注意夫妻沟通' });
    badPoints.push('女方见孤辰');
  }

  // 寡宿
  const maleGuasu = GUASU[maleYearZhi];
  if (maleGuasu && (maleDayZhi === maleGuasu || maleTimeZhi === maleGuasu)) {
    badItems.push({ name: '寡宿', target: '男方', detail: '性格孤僻，须注意夫妻沟通' });
    badPoints.push('男方见寡宿');
  }
  const femaleGuasu = GUASU[femaleYearZhi];
  if (femaleGuasu && (femaleDayZhi === femaleGuasu || femaleTimeZhi === femaleGuasu)) {
    badItems.push({ name: '寡宿', target: '女方', detail: '性格孤僻，须注意夫妻沟通' });
    badPoints.push('女方见寡宿');
  }

  // 阴差阳错
  if (YIN_CHA_YANG_CUO.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '阴差阳错', target: '男方', detail: '日柱为阴差阳错日，婚姻不顺' });
    badPoints.push('男方阴差阳错日');
  }
  if (YIN_CHA_YANG_CUO.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '阴差阳错', target: '女方', detail: '日柱为阴差阳错日，婚姻不顺' });
    badPoints.push('女方阴差阳错日');
  }

  // 魁罡
  if (KUIGANG.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '魁罡', target: '男方', detail: '日柱为魁罡，性格刚强' });
    badPoints.push('男方魁罡日');
  }
  if (KUIGANG.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '魁罡', target: '女方', detail: '日柱为魁罡，性格刚强' });
    badPoints.push('女方魁罡日');
  }

  // 十恶大败
  if (SHI_E_DAI_BAI.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '十恶大败', target: '男方', detail: '日柱为十恶大败日，不利家运' });
    badPoints.push('男方十恶大败日');
  }
  if (SHI_E_DAI_BAI.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '十恶大败', target: '女方', detail: '日柱为十恶大败日，不利家运' });
    badPoints.push('女方十恶大败日');
  }

  // 四废
  const maleSiFei = SI_FEI_BY_MONTH[maleChart.pillars.month.zhi];
  if (maleSiFei?.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '四废', target: '男方', detail: '日柱为四废日，精力不足' });
    badPoints.push('男方四废日');
  }
  const femaleSiFei = SI_FEI_BY_MONTH[femaleChart.pillars.month.zhi];
  if (femaleSiFei?.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '四废', target: '女方', detail: '日柱为四废日，精力不足' });
    badPoints.push('女方四废日');
  }

  // 红鸾/天喜（吉）
  const maleHL = HONG_LUAN[maleYearZhi];
  if (maleHL && (maleDayZhi === maleHL || maleTimeZhi === maleHL)) {
    goodItems.push({ name: '红鸾', target: '男方', detail: '红鸾星到，主婚嫁喜庆' });
    goodPoints.push('男方红鸾');
  }
  const femaleHL = HONG_LUAN[femaleYearZhi];
  if (femaleHL && (femaleDayZhi === femaleHL || femaleTimeZhi === femaleHL)) {
    goodItems.push({ name: '红鸾', target: '女方', detail: '红鸾星到，主婚嫁喜庆' });
    goodPoints.push('女方红鸾');
  }
  const maleTX = TIAN_XI[maleYearZhi];
  if (maleTX && (maleDayZhi === maleTX || maleTimeZhi === maleTX)) {
    goodItems.push({ name: '天喜', target: '男方', detail: '天喜星到，主添丁进口' });
    goodPoints.push('男方天喜');
  }
  const femaleTX = TIAN_XI[femaleYearZhi];
  if (femaleTX && (femaleDayZhi === femaleTX || femaleTimeZhi === femaleTX)) {
    goodItems.push({ name: '天喜', target: '女方', detail: '天喜星到，主添丁进口' });
    goodPoints.push('女方天喜');
  }

  // 天乙贵人
  const maleGuiRen = TIANYI_GUIREN[maleDayGan] ?? [];
  if (maleGuiRen.includes(maleDayZhi)) {
    goodItems.push({ name: '天乙贵人', target: '男方', detail: '日支坐天乙贵人，婚姻有贵人相助' });
    goodPoints.push('男方天乙贵人');
  }
  const femaleGuiRen = TIANYI_GUIREN[femaleDayGan] ?? [];
  if (femaleGuiRen.includes(femaleDayZhi)) {
    goodItems.push({ name: '天乙贵人', target: '女方', detail: '日支坐天乙贵人，婚姻有贵人相助' });
    goodPoints.push('女方天乙贵人');
  }

  // 羊刃
  const maleYangRen = YANGREN[maleChart.dayMaster];
  if (maleYangRen && maleDayZhi === maleYangRen) {
    badItems.push({ name: '羊刃', target: '男方', detail: '日支坐羊刃，性格刚烈，须注意克制' });
    badPoints.push('男方羊刃');
  }
  const femaleYangRen = YANGREN[femaleChart.dayMaster];
  if (femaleYangRen && femaleDayZhi === femaleYangRen) {
    badItems.push({ name: '羊刃', target: '女方', detail: '日支坐羊刃，性格刚强，须注意以柔克刚' });
    badPoints.push('女方羊刃');
  }

  // 天德贵人（以月令查四柱天干）
  const maleTianDeGan = TIANDE[maleMonthZhi];
  if (maleTianDeGan && ganInPillars(maleChart, maleTianDeGan)) {
    goodItems.push({ name: '天德贵人', target: '男方', detail: `月令${maleMonthZhi}见天德${maleTianDeGan}，逢凶化吉` });
    goodPoints.push('男方天德贵人');
  }
  const femaleTianDeGan = TIANDE[femaleMonthZhi];
  if (femaleTianDeGan && ganInPillars(femaleChart, femaleTianDeGan)) {
    goodItems.push({ name: '天德贵人', target: '女方', detail: `月令${femaleMonthZhi}见天德${femaleTianDeGan}，逢凶化吉` });
    goodPoints.push('女方天德贵人');
  }

  // 月德贵人（以月令查四柱天干）
  const maleYueDeGan = YUEDE[maleMonthZhi];
  if (maleYueDeGan && ganInPillars(maleChart, maleYueDeGan)) {
    goodItems.push({ name: '月德贵人', target: '男方', detail: `月令${maleMonthZhi}见月德${maleYueDeGan}，化解灾厄` });
    goodPoints.push('男方月德贵人');
  }
  const femaleYueDeGan = YUEDE[femaleMonthZhi];
  if (femaleYueDeGan && ganInPillars(femaleChart, femaleYueDeGan)) {
    goodItems.push({ name: '月德贵人', target: '女方', detail: `月令${femaleMonthZhi}见月德${femaleYueDeGan}，化解灾厄` });
    goodPoints.push('女方月德贵人');
  }

  // 文昌贵人（以日干查四柱地支）
  const maleWenchangZhi = WENCHANG[maleDayGan];
  if (maleWenchangZhi && zhiInPillars(maleChart, maleWenchangZhi)) {
    goodItems.push({ name: '文昌贵人', target: '男方', detail: '四柱见文昌，聪明有文才' });
    goodPoints.push('男方文昌贵人');
  }
  const femaleWenchangZhi = WENCHANG[femaleDayGan];
  if (femaleWenchangZhi && zhiInPillars(femaleChart, femaleWenchangZhi)) {
    goodItems.push({ name: '文昌贵人', target: '女方', detail: '四柱见文昌，聪明有文才' });
    goodPoints.push('女方文昌贵人');
  }

  // 学堂（以日干查四柱地支）
  const maleXuetangZhi = XUETANG[maleDayGan];
  if (maleXuetangZhi && zhiInPillars(maleChart, maleXuetangZhi)) {
    goodItems.push({ name: '学堂', target: '男方', detail: '四柱见学堂，主学业功名' });
    goodPoints.push('男方学堂');
  }
  const femaleXuetangZhi = XUETANG[femaleDayGan];
  if (femaleXuetangZhi && zhiInPillars(femaleChart, femaleXuetangZhi)) {
    goodItems.push({ name: '学堂', target: '女方', detail: '四柱见学堂，主学业功名' });
    goodPoints.push('女方学堂');
  }

  // 太极贵人（以日干查四柱地支）
  const maleTaijiZhis = TAIJI_GUIREN[maleDayGan] ?? [];
  if (maleTaijiZhis.some((z) => zhiInPillars(maleChart, z))) {
    goodItems.push({ name: '太极贵人', target: '男方', detail: '四柱见太极贵人，主聪明好学、逢凶化吉' });
    goodPoints.push('男方太极贵人');
  }
  const femaleTaijiZhis = TAIJI_GUIREN[femaleDayGan] ?? [];
  if (femaleTaijiZhis.some((z) => zhiInPillars(femaleChart, z))) {
    goodItems.push({ name: '太极贵人', target: '女方', detail: '四柱见太极贵人，主聪明好学、逢凶化吉' });
    goodPoints.push('女方太极贵人');
  }

  // 金舆（以日干查四柱地支）
  const maleJinyuZhi = JINYU[maleDayGan];
  if (maleJinyuZhi && zhiInPillars(maleChart, maleJinyuZhi)) {
    goodItems.push({ name: '金舆', target: '男方', detail: '四柱见金舆，主富贵、车马、生活优渥' });
    goodPoints.push('男方金舆');
  }
  const femaleJinyuZhi = JINYU[femaleDayGan];
  if (femaleJinyuZhi && zhiInPillars(femaleChart, femaleJinyuZhi)) {
    goodItems.push({ name: '金舆', target: '女方', detail: '四柱见金舆，主富贵、车马、生活优渥' });
    goodPoints.push('女方金舆');
  }

  // 血刃（以日干查四柱地支）
  const maleXuerenZhi = XUEREN[maleDayGan];
  if (maleXuerenZhi && zhiInPillars(maleChart, maleXuerenZhi)) {
    badItems.push({ name: '血刃', target: '男方', detail: '四柱见血刃，主血光、手术、意外' });
    badPoints.push('男方血刃');
  }
  const femaleXuerenZhi = XUEREN[femaleDayGan];
  if (femaleXuerenZhi && zhiInPillars(femaleChart, femaleXuerenZhi)) {
    badItems.push({ name: '血刃', target: '女方', detail: '四柱见血刃，主血光、产厄' });
    badPoints.push('女方血刃');
  }

  // 灾煞（以年支查四柱地支）
  const maleZaiShaZhi = ZAISHA[maleYearZhi];
  if (maleZaiShaZhi && zhiInPillars(maleChart, maleZaiShaZhi)) {
    badItems.push({ name: '灾煞', target: '男方', detail: '四柱见灾煞，主灾祸、官非、血光' });
    badPoints.push('男方灾煞');
  }
  const femaleZaiShaZhi = ZAISHA[femaleYearZhi];
  if (femaleZaiShaZhi && zhiInPillars(femaleChart, femaleZaiShaZhi)) {
    badItems.push({ name: '灾煞', target: '女方', detail: '四柱见灾煞，主灾祸、官非、血光' });
    badPoints.push('女方灾煞');
  }

  // 大耗（以年支查四柱地支）
  const maleDaHaoZhi = DAHUAO[maleYearZhi];
  if (maleDaHaoZhi && zhiInPillars(maleChart, maleDaHaoZhi)) {
    badItems.push({ name: '大耗', target: '男方', detail: '四柱见大耗，主破耗、损失、事多反复' });
    badPoints.push('男方大耗');
  }
  const femaleDaHaoZhi = DAHUAO[femaleYearZhi];
  if (femaleDaHaoZhi && zhiInPillars(femaleChart, femaleDaHaoZhi)) {
    badItems.push({ name: '大耗', target: '女方', detail: '四柱见大耗，主破耗、损失、事多反复' });
    badPoints.push('女方大耗');
  }

  // 天医（以月支查四柱地支）
  const maleTianyiZhi = TIANYI_DOCTOR[maleMonthZhi];
  if (maleTianyiZhi && zhiInPillars(maleChart, maleTianyiZhi)) {
    goodItems.push({ name: '天医', target: '男方', detail: '月令见天医，主医药、健康、逢病得医' });
    goodPoints.push('男方天医');
  }
  const femaleTianyiZhi = TIANYI_DOCTOR[femaleMonthZhi];
  if (femaleTianyiZhi && zhiInPillars(femaleChart, femaleTianyiZhi)) {
    goodItems.push({ name: '天医', target: '女方', detail: '月令见天医，主医药、健康、逢病得医' });
    goodPoints.push('女方天医');
  }

  // 天赦（按出生月令季节查日柱）
  const seasonMap: Record<string, string> = {
    寅: '春', 卯: '春', 辰: '春',
    巳: '夏', 午: '夏', 未: '夏',
    申: '秋', 酉: '秋', 戌: '秋',
    亥: '冬', 子: '冬', 丑: '冬',
  };
  const maleSeason = seasonMap[maleMonthZhi];
  if (maleSeason && TIANSH_BY_SEASON[maleSeason].has(maleChart.pillars.day.ganZhi)) {
    goodItems.push({ name: '天赦', target: '男方', detail: `日柱${maleChart.pillars.day.ganZhi}为${maleSeason}季天赦日，主逢凶化吉、灾消难满` });
    goodPoints.push('男方天赦');
  }
  const femaleSeason = seasonMap[femaleMonthZhi];
  if (femaleSeason && TIANSH_BY_SEASON[femaleSeason].has(femaleChart.pillars.day.ganZhi)) {
    goodItems.push({ name: '天赦', target: '女方', detail: `日柱${femaleChart.pillars.day.ganZhi}为${femaleSeason}季天赦日，主逢凶化吉、灾消难满` });
    goodPoints.push('女方天赦');
  }

  // 孤鸾煞（日柱见之，婚姻不利）
  if (GULUAN.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '孤鸾煞', target: '男方', detail: '日柱为孤鸾煞，婚姻不利，须注意沟通' });
    badPoints.push('男方孤鸾煞');
  }
  if (GULUAN.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '孤鸾煞', target: '女方', detail: '日柱为孤鸾煞，婚姻不利，须注意沟通' });
    badPoints.push('女方孤鸾煞');
  }

  // 红艳煞（以日干查四柱地支）
  const maleHongyanZhi = HONGYAN[maleDayGan];
  if (maleHongyanZhi && zhiInPillars(maleChart, maleHongyanZhi)) {
    badItems.push({ name: '红艳煞', target: '男方', detail: '四柱见红艳煞，主风流多情，须防感情不专' });
    badPoints.push('男方红艳煞');
  }
  const femaleHongyanZhi = HONGYAN[femaleDayGan];
  if (femaleHongyanZhi && zhiInPillars(femaleChart, femaleHongyanZhi)) {
    badItems.push({ name: '红艳煞', target: '女方', detail: '四柱见红艳煞，主风流多情，须防感情不专' });
    badPoints.push('女方红艳煞');
  }

  // 流霞煞（以日干查四柱地支）
  const maleLiuxiaZhi = LIUXIA[maleDayGan];
  if (maleLiuxiaZhi && zhiInPillars(maleChart, maleLiuxiaZhi)) {
    badItems.push({ name: '流霞煞', target: '男方', detail: '四柱见流霞煞，主血光之灾，须注意安全' });
    badPoints.push('男方流霞煞');
  }
  const femaleLiuxiaZhi = LIUXIA[femaleDayGan];
  if (femaleLiuxiaZhi && zhiInPillars(femaleChart, femaleLiuxiaZhi)) {
    badItems.push({ name: '流霞煞', target: '女方', detail: '四柱见流霞煞，主产厄血光，须注意安全' });
    badPoints.push('女方流霞煞');
  }

  // 八专日
  if (BAZHUAN.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '八专日', target: '男方', detail: '日柱为八专日，主淫欲妨妻，须修身养性' });
    badPoints.push('男方八专日');
  }
  if (BAZHUAN.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '八专日', target: '女方', detail: '日柱为八专日，主淫欲妨夫，须修身养性' });
    badPoints.push('女方八专日');
  }

  // 九丑日
  if (JIUCHOU.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '九丑日', target: '男方', detail: '日柱为九丑日，婚姻多波折，须慎重' });
    badPoints.push('男方九丑日');
  }
  if (JIUCHOU.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '九丑日', target: '女方', detail: '日柱为九丑日，婚姻多波折，须慎重' });
    badPoints.push('女方九丑日');
  }

  const narrative = `吉神${goodItems.length}项，凶煞${badItems.length}项。`;

  return {
    section: { goodItems, badItems, narrative },
    goodPoints, badPoints,
  };
}

// ===== 综合断语 =====
// 古法判级：构建 matcher 上下文 → 匹配经典条目 → 按 severity 归纳三档断语

/** 取配偶星十神名称（正财/偏财 或 正官/七杀） */
function getSpouseStarType(chart: BaziChart, gender: 'male' | 'female'): string {
  const gan = findSpouseStarGan(chart, gender);
  if (!gan) return gender === 'male' ? '正财' : '正官';
  return calcShiShen(chart.dayMaster, gan);
}

/** 判断天干是否有指定十神类型 */
function hasShiShenTypes(chart: BaziChart, types: string[]): boolean {
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  return positions.some((pos) => types.includes(calcShiShen(chart.dayMaster, chart.pillars[pos].gan)));
}

function countShiShenGan(chart: BaziChart, type: string): number {
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  return positions.filter((pos) => calcShiShen(chart.dayMaster, chart.pillars[pos].gan) === type).length;
}

/** 按男女拆分凶神煞名称 */
function extractBadShenShaByTarget(observations: string[]): { male: string[]; female: string[] } {
  const badSet = new Set([
    '桃花', '红艳', '孤鸾煞', '流霞煞', '八专日', '九丑日', '阴差阳错',
    '魁罡', '羊刃', '孤辰', '寡宿', '大耗', '血刃', '灾煞',
  ]);
  const result = { male: [] as string[], female: [] as string[] };
  for (const obs of observations) {
    if (obs.startsWith('男方')) {
      result.male.push(...obs.replace(/^男方/, '').split('、').map((s) => s.trim()).filter((s) => badSet.has(s)));
    } else if (obs.startsWith('女方')) {
      result.female.push(...obs.replace(/^女方/, '').split('、').map((s) => s.trim()).filter((s) => badSet.has(s)));
    }
  }
  return result;
}

/** 把单性别凶神煞组合成风险句 */
function buildTargetShenShaRisk(names: string[], target: '男方' | '女方'): string | null {
  const parts: string[] = [];
  if (names.includes('九丑日')) {
    parts.push('九丑日生人，主情欲重、自控力弱，易因异性、色欲惹是非、感情风波，容易主动招惹烂桃花');
  }
  if (names.includes('桃花') || names.includes('红艳')) {
    parts.push(`${names.includes('红艳') ? '红艳' : '桃花'}叠加，异性缘过旺，社交边界感容易模糊，容易引发伴侣猜忌`);
  }
  if (names.includes('八专日')) {
    parts.push(target === '男方' ? '八专日生人，主淫欲妨妻、夫妻不和' : '八专日生人，主淫欲妨夫、夫妻不和');
  }
  if (names.includes('阴差阳错')) {
    parts.push('阴差阳错日，婚姻易生误解、波折');
  }
  if (names.includes('孤鸾煞')) {
    parts.push('孤鸾煞，婚姻不利');
  }
  if (names.some((n) => n === '大耗' || n === '血刃' || n === '灾煞' || n === '流霞煞')) {
    parts.push('搭配大耗/血刃/灾煞/流霞，易有破耗、血光、灾厄');
  }
  if (names.includes('魁罡') || names.includes('羊刃')) {
    parts.push('命带魁罡/羊刃，性格刚强，吵架不肯退让');
  }
  if (names.includes('孤辰') || names.includes('寡宿')) {
    parts.push('孤辰/寡宿，性格孤僻，不利夫妻沟通');
  }
  return parts.length > 0 ? `${target}：${parts.join('；')}。` : null;
}

/** 取两个天干之间的五行生克关系 */
function getWuxingRel(fromGan: string, toGan: string): '同我' | '我生' | '生我' | '我克' | '克我' {
  const fromWx = GAN_WUXING[fromGan];
  const toWx = GAN_WUXING[toGan];
  if (!fromWx || !toWx) return '同我';
  if (fromWx === toWx) return '同我';
  if (WUXING_SHENG[fromWx] === toWx) return '我生';
  if (WUXING_KE[fromWx] === toWx) return '我克';
  if (WUXING_SHENG[toWx] === fromWx) return '生我';
  return '克我';
}

/** 查找配偶星的详细信息（干支、十神、位置、通根） */
function findSpouseStarDetail(chart: BaziChart, gender: 'male' | 'female'): { gan: string; type: string; pos: string; hasRoot: boolean } | null {
  const target = gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀'];
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  for (const pos of positions) {
    const ss = calcShiShen(chart.dayMaster, chart.pillars[pos].gan);
    if (target.includes(ss)) {
      const zhi = chart.pillars[pos].zhi;
      const hide = ZHI_HIDE_GAN[zhi] ?? [];
      const hasRoot = hide.some((hg) => GAN_WUXING[hg] === GAN_WUXING[chart.pillars[pos].gan]);
      return { gan: chart.pillars[pos].gan, type: ss, pos, hasRoot };
    }
  }
  for (const hg of chart.pillars.day.hideGan) {
    const ss = calcShiShen(chart.dayMaster, hg);
    if (target.includes(ss)) {
      const zhi = chart.pillars.day.zhi;
      const hide = ZHI_HIDE_GAN[zhi] ?? [];
      const hasRoot = hide.some((h) => GAN_WUXING[h] === GAN_WUXING[hg]);
      return { gan: hg, type: ss, pos: '日支藏', hasRoot };
    }
  }
  return null;
}

/** 查找指定十神的天干（四柱天干中第一个） */
function findShiShenGan(chart: BaziChart, type: string): string {
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  for (const pos of positions) {
    if (calcShiShen(chart.dayMaster, chart.pillars[pos].gan) === type) {
      return chart.pillars[pos].gan;
    }
  }
  for (const hg of chart.pillars.day.hideGan) {
    if (calcShiShen(chart.dayMaster, hg) === type) return hg;
  }
  return '';
}

/** 构建“夫妻星互损”详细白话 */
function buildSpouseMutualHarmDetail(ctx: HehunSynthesisInput): string {
  if (!ctx.charts) return '';
  const maleDm = ctx.charts.male.dayMaster;
  const femaleDm = ctx.charts.female.dayMaster;
  const femaleGuan = findSpouseStarGan(ctx.charts.female, 'female');
  const maleCai = findSpouseStarGan(ctx.charts.male, 'male');

  const sub: string[] = [];
  if (femaleGuan) {
    const rel = getWuxingRel(maleDm, femaleGuan);
    if (rel === '克我') {
      sub.push(`男方${maleDm}日主，被女方夫星${femaleGuan}克制：女方性格强势、管束欲重，容易压制男方，男方长期觉得压抑、不被尊重`);
    } else if (rel === '我克') {
      sub.push(`男方${maleDm}日主，克女方夫星${femaleGuan}：男方容易不自觉消耗女方精力、情感，女方付出多、获得感低`);
    }
  }
  if (maleCai) {
    const rel = getWuxingRel(femaleDm, maleCai);
    if (rel === '克我') {
      sub.push(`女方${femaleDm}日主，被男方妻星${maleCai}克制：男方性格强势、容易压制女方，女方长期委屈、不被尊重`);
    } else if (rel === '我克') {
      sub.push(`女方${femaleDm}日主，克男方妻星${maleCai}：女方容易不自觉消耗男方精力、财力，男方付出多、获得感低`);
    }
  }

  if (sub.length === 0) return '';
  return `夫妻星互损，互相消耗缘分（最大硬伤）。\n${sub.join('；\n')}；\n命理叫星气相战、缘分互耗，相爱但互相拖累，付出很难对等，容易累积怨气。`;
}

/** 构建“男方财星瑕疵”详细白话 */
function buildMaleCaiFlaw(ctx: HehunSynthesisInput): string {
  if (!ctx.charts) return '';
  const chart = ctx.charts.male;
  const hasZheng = hasShiShenTypes(chart, ['正财']);
  const hasPian = hasShiShenTypes(chart, ['偏财']);
  const zhengCount = countShiShenGan(chart, '正财');
  const pianCount = countShiShenGan(chart, '偏财');
  const detail = findSpouseStarDetail(chart, 'male');

  const parts: string[] = [];
  let title = '财星有瑕';

  const zhengGan = findShiShenGan(chart, '正财');
  const pianGan = findShiShenGan(chart, '偏财');

  if (!detail) {
    parts.push('男命财星不显，妻缘薄弱');
  } else if (zhengCount >= 1 && pianCount >= 1) {
    title = '正偏财混杂，财星有瑕';
    parts.push(`男命正财${zhengGan}与偏财${pianGan}同透，异性缘旺盛，内心容易摇摆，面对外界诱惑定力不足，容易暧昧、分心，感情难专一`);
    parts.push(detail.hasRoot ? '虽财有根、妻子能力不差，但男方感情思绪繁杂，容易让伴侣缺乏安全感' : '财星虚浮，感情根基不牢，易因外界诱惑动摇');
  } else if (hasPian && !hasZheng) {
    title = '以偏财为妻，财星有瑕';
    parts.push(`男命以偏财${pianGan}为妻，偏星主不正之缘，感情中易有杂念，稳定性不足`);
  } else if (!detail.hasRoot) {
    parts.push(`男命正财${zhengGan}虚浮无根，妻星力量弱，感情中缺乏持久定力`);
  }

  const biJieCount = countShiShen(chart, ['比肩', '劫财']);
  if (biJieCount >= 3) {
    parts.push(`比劫重重（${biJieCount}个），夺财克妻，婚姻易受兄弟朋友或竞争关系拖累`);
  }

  if (parts.length === 0) return '';
  return `男方问题：${title}\n${parts.join('；')}。`;
}

/** 构建“女命官星瑕疵”详细白话 */
function buildFemaleGuanFlaw(ctx: HehunSynthesisInput): string {
  if (!ctx.charts) return '';
  const chart = ctx.charts.female;
  const hasZheng = hasShiShenTypes(chart, ['正官']);
  const hasSha = hasShiShenTypes(chart, ['七杀']);
  const zhengCount = countShiShenGan(chart, '正官');
  const shaCount = countShiShenGan(chart, '七杀');
  const shangGuanCount = countShiShenGan(chart, '伤官');
  const detail = findSpouseStarDetail(chart, 'female');

  const parts: string[] = [];
  let title = '官星有瑕';

  const zhengGan = findShiShenGan(chart, '正官');
  const shaGan = findShiShenGan(chart, '七杀');

  if (!detail) {
    parts.push('女命官星不显，夫缘薄弱');
  } else if (zhengCount >= 1 && shaCount >= 1) {
    title = '官杀混杂，夫星不清';
    parts.push(`女命正官${zhengGan}与七杀${shaGan}同透，官杀混杂，夫星不清，感情中容易出现多段缘分或三角关系`);
  } else if (hasSha && !hasZheng) {
    title = '以七杀为夫，官星有瑕';
    parts.push(`女命以七杀${shaGan}为夫，偏星主不正之缘，伴侣脾气急躁或关系多波折`);
  } else if (!detail.hasRoot) {
    title = '官星虚浮，夫星无力';
    parts.push(`正官${zhengGan}根气不足，丈夫在她命局里力量弱，女方很难发自内心崇拜、包容伴侣，总觉得对方不够优秀`);
  }

  if (shangGuanCount >= 1) {
    title = title === '官星有瑕' ? '伤官透干，天生克夫星' : `${title}、伤官透干`;
    parts.push('伤官透干是女命婚姻大忌，伤官专门克制官星（丈夫），日常爱挑剔、抬杠、言语伤人，习惯性否定另一半，嘴上不留情，极易引发争吵');
  }

  const shensha = ctx.shensha.observations;
  if (shensha.some((o) => o.includes('女方桃花') || o.includes('女方红艳'))) {
    parts.push('自带桃花/红艳，自带吸引力，异性来往多，需刻意避嫌，防婚外纠葛');
  }

  if (parts.length === 0) return '';
  return `女方问题：${title}\n${parts.join('；')}。`;
}

/** 构建“喜用神同病相枯”详细白话 */
function buildXiyongOverlapDetail(ctx: HehunSynthesisInput): string {
  const { xiyong } = ctx;
  const maleXiSet = new Set([...(xiyong.maleXi ?? []), ...(xiyong.maleYong ?? [])]);
  const maleJiSet = new Set(xiyong.maleJi ?? []);
  const femaleXiSet = new Set([...(xiyong.femaleXi ?? []), ...(xiyong.femaleYong ?? [])]);
  const femaleJiSet = new Set(xiyong.femaleJi ?? []);
  // 喜用与忌神重合时，以忌神为准，避免同一五行同时出现在喜用与忌神中
  for (const j of maleJiSet) maleXiSet.delete(j);
  for (const j of femaleJiSet) femaleXiSet.delete(j);

  const maleXi = [...maleXiSet].join('、');
  const femaleXi = [...femaleXiSet].join('、');
  const jiMatch = (xiyong.jiMatch ?? []).join('、');
  const maleJi = (xiyong.maleJi ?? []).join('、');
  const femaleJi = (xiyong.femaleJi ?? []).join('、');
  const jiStr = jiMatch || (maleJi && femaleJi ? `${maleJi}、${femaleJi}` : maleJi || femaleJi || '无');

  return `喜忌完全重合，同病相枯，无互补之力。\n男女二人喜用神完全一致：${maleXi || femaleXi || '无'}；忌神完全相同：${jiStr}，属于“同气相求但互不补益”的格局。\n利好：喜好、追求一致，赚钱、生活目标同步；\n致命短板：双方缺的五行一样，谁都补不了对方短板；遇到低谷（忌神流年${jiStr}），两人会同步走衰，同时缺钱、情绪低落、事业受挫，没人能拉对方一把，容易一起陷入焦虑、互相指责。\n理想婚配是你喜的五行恰好是对方旺气，彼此兜底；此组合只能同享福，难共患难。`;
}

/** 构建按男女拆分的神煞隐患白话 */
function buildDetailedShenShaRisk(ctx: HehunSynthesisInput): string {
  const byTarget = extractBadShenShaByTarget(ctx.shensha.observations);
  const maleRisk = buildTargetShenShaRisk(byTarget.male, '男方');
  const femaleRisk = buildTargetShenShaRisk(byTarget.female, '女方');

  const hasMaleTaiji = ctx.shensha.observations.some((o) => o.includes('男方太极贵人'));
  const hasFemaleTaiji = ctx.shensha.observations.some((o) => o.includes('女方太极贵人'));
  let taijiPart = '';
  if (hasMaleTaiji && hasFemaleTaiji) {
    taijiPart = '双方均带太极贵人，都爱较真、讲道理，吵架不肯退让，不懂示弱求和';
  } else if (hasMaleTaiji) {
    taijiPart = '男方带太极贵人，遇事爱较真、讲道理，吵架不易退让';
  } else if (hasFemaleTaiji) {
    taijiPart = '女方带太极贵人，遇事爱较真、讲道理，吵架不易退让';
  }

  const parts: string[] = [];
  if (maleRisk) parts.push(maleRisk);
  if (femaleRisk) parts.push(femaleRisk);
  if (taijiPart) parts.push(taijiPart + '。');

  if (parts.length === 0) return '';
  return `神煞带来的感情波折隐患。\n${parts.join('\n')}`;
}

/** 从神煞观察句中提取吉/凶神煞名称 */
function extractShenSha(observations: string[], good: boolean): string[] {
  const goodSet = new Set([
    '天乙贵人', '天德贵人', '月德贵人', '文昌贵人', '学堂', '太极贵人',
    '金舆', '天医', '天赦', '红鸾', '天喜',
  ]);
  const badSet = new Set([
    '桃花', '红艳', '孤鸾煞', '流霞煞', '八专日', '九丑日', '阴差阳错',
    '魁罡', '羊刃', '孤辰', '寡宿', '大耗', '血刃', '灾煞',
  ]);
  const result: string[] = [];
  for (const obs of observations) {
    const names = obs.replace(/^男方|^女方/, '').split('、').map((s) => s.trim()).filter(Boolean);
    for (const n of names) {
      if (good && goodSet.has(n) && !result.includes(n)) result.push(n);
      if (!good && badSet.has(n) && !result.includes(n)) result.push(n);
    }
  }
  return result;
}

/** 构建“婚姻根基优势” */
function buildAdvantages(ctx: HehunSynthesisInput): string[] {
  const adv: string[] = [];
  const { male, female } = ctx.individual;
  const charts = ctx.charts;
  const maleDayGan = charts?.male.pillars.day.gan ?? '';
  const femaleDayGan = charts?.female.pillars.day.gan ?? '';
  const maleDayZhi = charts?.male.pillars.day.zhi ?? '';
  const femaleDayZhi = charts?.female.pillars.day.zhi ?? '';

  // 1. 夫妻宫
  if (male.gongQuality === '稳固' && female.gongQuality === '稳固') {
    adv.push(`夫妻宫双双稳固，婚姻底盘扎实。\n男命日支${maleDayZhi}妻宫无冲刑、女命日支${femaleDayZhi}夫宫无冲刑，夫妻宫是婚姻的“家宅”，宫不动则婚姻不会轻易破裂、分居、离异。哪怕二人争吵不断，内心都不会真的想分开，不会一闹就提离婚。`);
  } else if (male.gongQuality === '稳固' || female.gongQuality === '稳固') {
    const ok = male.gongQuality === '稳固'
      ? `男命日支${maleDayZhi}妻宫安稳`
      : `女命日支${femaleDayZhi}夫宫安稳`;
    adv.push(`一方夫妻宫稳固，婚姻有一定底盘。\n${ok}，但另一方夫妻宫有动，需多用心经营。`);
  }

  // 2. 日干
  if (ctx.dayPillar.ganRelation.includes('五合')) {
    adv.push(`日干${maleDayGan}${femaleDayGan}五合，精神高度同频。\n天干${maleDayGan}${femaleDayGan}相合，为夫妻之合，二人懂彼此想法，遇事能同心，属于精神伴侣。`);
  } else if (maleDayGan === femaleDayGan) {
    const wx = GAN_WUXING[maleDayGan] ?? '';
    adv.push(`日干同气${maleDayGan}${femaleDayGan}比肩，精神高度同频。\n双方日主都是${maleDayGan}（${wx}），性情、三观、共情力高度契合，日常有共同话题，很少出现完全无法沟通的僵局。`);
  }

  // 3. 日支
  const dayZhiRel = ctx.dayPillar.zhiRelation;
  if (dayZhiRel.includes('六合') || dayZhiRel.includes('三合')) {
    adv.push(`日支${maleDayZhi}${femaleDayZhi}${dayZhiRel}，家庭内部无内耗。\n夫妻宫地支${dayZhiRel}，二人不会因为家庭琐事、长辈、财产长期对立，家里少有持续冷战、互相算计的情况。`);
  } else if (!dayZhiRel.includes('冲') && !dayZhiRel.includes('刑') && !dayZhiRel.includes('害')) {
    adv.push(`日支${maleDayZhi}${femaleDayZhi}无冲无合，家庭内部无内耗。\n夫妻宫地支不冲不刑不害，二人不会因为家庭琐事、长辈、财产长期对立，家里少有持续冷战、互相算计的情况。`);
  }

  // 4. 年命/月令/时支
  if (charts) {
    const yearRel = zhiRel(charts.male.pillars.year.zhi, charts.female.pillars.year.zhi);
    const monthRel = zhiRel(charts.male.pillars.month.zhi, charts.female.pillars.month.zhi);
    const hourRel = zhiRel(charts.male.pillars.time.zhi, charts.female.pillars.time.zhi);
    const heParts: string[] = [];
    if (yearRel === '六合' || yearRel === '三合') {
      const z = charts.male.pillars.year.zhi === charts.female.pillars.year.zhi
        ? `双${charts.male.pillars.year.zhi}`
        : `${charts.male.pillars.year.zhi}${charts.female.pillars.year.zhi}`;
      heParts.push(`年支${z}${yearRel}`);
    }
    if (monthRel === '六合' || monthRel === '三合') {
      const z = charts.male.pillars.month.zhi === charts.female.pillars.month.zhi
        ? `双${charts.male.pillars.month.zhi}`
        : `${charts.male.pillars.month.zhi}${charts.female.pillars.month.zhi}`;
      heParts.push(`月支${z}${monthRel}`);
    }
    if (hourRel === '六合' || hourRel === '三合') {
      const z = charts.male.pillars.time.zhi === charts.female.pillars.time.zhi
        ? `双${charts.male.pillars.time.zhi}`
        : `${charts.male.pillars.time.zhi}${charts.female.pillars.time.zhi}`;
      heParts.push(`时支${z}${hourRel}`);
    }
    const maleNayin = NAYIN_TABLE[charts.male.pillars.year.ganZhi] ?? '';
    const femaleNayin = NAYIN_TABLE[charts.female.pillars.year.ganZhi] ?? '';
    const mwx = nayinToWuxing(maleNayin);
    const fwx = nayinToWuxing(femaleNayin);
    const nayinGood = mwx === fwx || WUXING_SHENG[mwx] === fwx || WUXING_SHENG[fwx] === mwx;
    const monthClash = monthRel === '六冲';
    if (nayinGood && !monthClash && heParts.length > 0) {
      adv.push(`年命纳音相生、月令无冲、年月时地支多合，家庭氛围和顺。\n年柱纳音${maleNayin}与${femaleNayin}相生/比和，两家长辈缘分尚可，婆媳/翁婿矛盾较轻；${heParts.join('、')}，家族、子女缘分深厚，婚后容易攒下家业，子嗣缘分足，子女根基安稳。`);
    } else if (nayinGood && !monthClash) {
      adv.push(`年命相生、月令无冲，家庭氛围和顺。\n年柱纳音${maleNayin}与${femaleNayin}相生/比和，两家长辈缘分尚可，婆媳/翁婿矛盾较轻。`);
    }
  }

  // 5. 大运
  if (ctx.dayun.level === '同步向吉' && ctx.dayun.maleCurrentDaYun && ctx.dayun.femaleCurrentDaYun) {
    adv.push(`当下大运同步吉利，现阶段婚运向好。\n男行${ctx.dayun.maleCurrentDaYun}、女行${ctx.dayun.femaleCurrentDaYun}大运，两步运均为喜用大运，当下感情、事业同步走高，适合成婚、稳固家庭，短期无婚变危机。`);
  }

  // 6. 配偶星
  if (male.caiQuality === '稳固' && female.guanQuality === '稳固' && charts) {
    const maleCaiGan = findSpouseStarGan(charts.male, 'male');
    const femaleGuanGan = findSpouseStarGan(charts.female, 'female');
    const maleCaiType = getSpouseStarType(charts.male, 'male');
    const femaleGuanType = getSpouseStarType(charts.female, 'female');
    adv.push(`配偶星各得正位。\n男${maleCaiType}${maleCaiGan}透干为妻、女${femaleGuanType}${femaleGuanGan}透干为夫，二人心中都认定对方是正缘，不会把彼此当成短暂过客，有长久相守的本心。`);
  }

  return adv;
}

/** 构建“核心隐患” */
function buildRisks(ctx: HehunSynthesisInput, badPoints: string[]): string[] {
  const risks: string[] = [];
  const { male, female } = ctx.individual;

  // 1. 夫妻星互损（最大硬伤）
  if (ctx.spouseMutual.level === '慎配') {
    const mutualHarm = buildSpouseMutualHarmDetail(ctx);
    if (mutualHarm) risks.push(mutualHarm);
  } else if (ctx.spouseMutual.level === '有瑕') {
    risks.push('夫妻星互益有瑕，助力有限。');
  }

  // 2. 配偶星皆有瑕疵
  const maleFlaw = buildMaleCaiFlaw(ctx);
  const femaleFlaw = buildFemaleGuanFlaw(ctx);
  if (maleFlaw || femaleFlaw) {
    const parts = ['配偶星皆有瑕疵，双方感情自带杂念。'];
    if (maleFlaw) parts.push(maleFlaw);
    if (femaleFlaw) parts.push(femaleFlaw);
    risks.push(parts.join('\n'));
  }

  // 3. 夫妻宫
  if (male.gongQuality === '破损' || female.gongQuality === '破损') {
    risks.push('夫妻宫破损，婚姻根基动摇。');
  } else if (male.gongQuality === '有瑕' || female.gongQuality === '有瑕') {
    risks.push('夫妻宫有瑕，婚姻稳定性不足。');
  }

  // 4. 日支交互
  const dayZhiRel = ctx.dayPillar.zhiRelation;
  if (dayZhiRel.includes('六冲')) risks.push('日支六冲，夫妻宫逢冲，主婚姻不稳。');
  if (dayZhiRel.includes('相刑')) risks.push('日支相刑，口角是非多。');
  if (dayZhiRel.includes('相害')) risks.push('日支相害，感情易生隔膜。');

  // 5. 喜用神同病相枯
  if (ctx.xiyong.level === '同病相枯' || badPoints.some((b) => b.includes('忌神重合'))) {
    const xiyongDetail = buildXiyongOverlapDetail(ctx);
    if (xiyongDetail) risks.push(xiyongDetail);
  }

  // 6. 大运走势
  if (ctx.dayun.level === '同步向凶') {
    risks.push('当前大运同步向凶，婚姻压力叠加。');
  } else if (ctx.dayun.level === '互补可扛') {
    risks.push('当前大运一吉一凶，不同步，一方易拖累另一方。');
  }

  // 7. 年/月/时柱冲克
  const badOther = ctx.yearMonthHour.observations.filter((o) =>
    o.includes('天克地冲') || o.includes('提纲逢冲') || o.includes('相克') ||
    o.includes('六冲') || o.includes('相刑') || o.includes('相害'),
  );
  for (const o of badOther) {
    risks.push(o.replace(/。；/g, '；').replace(/。+$/, '').trim() + '。');
  }

  // 8. 神煞
  const shenshaRisk = buildDetailedShenShaRisk(ctx);
  if (shenshaRisk) risks.push(shenshaRisk);

  return risks;
}

/** 构建“综合整体判定” */
function buildOverall(ctx: HehunSynthesisInput): string {
  const severe =
    ctx.spouseMutual.level === '慎配' ||
    ctx.xiyong.level === '同病相枯' ||
    ctx.individual.male.caiQuality === '破损' ||
    ctx.individual.female.guanQuality === '破损' ||
    ctx.dayPillar.zhiRelation.includes('六冲') ||
    ctx.yearMonthHour.observations.some((o) => o.includes('天克地冲')) ||
    ctx.dayun.level === '同步向凶';

  const stable =
    ctx.individual.male.gongQuality === '稳固' &&
    ctx.individual.female.gongQuality === '稳固';

  if (!severe && stable) {
    return '婚姻根基扎实，隐患较少，属于良缘宜成之象；后天保持尊重与沟通，即可长久安稳。';
  }
  if (severe && stable) {
    return '婚姻底盘尚稳，但存在明显隐患，属于有瑕可配、须趋避的搭配；若放任不管，矛盾会逐步累积。';
  }
  if (severe && !stable) {
    return '婚姻根基与结构均有明显破损，先天压力较大，属于多凶少吉、慎配的搭配；除非后天大力修补，否则难以安稳。';
  }
  return '婚姻根基一般，无明显大起大落的因素，幸福与否主要取决于后天经营。';
}

/** 构建“化解建议” */
function buildRemedies(ctx: HehunSynthesisInput, badPoints: string[]): string[] {
  const remedies: string[] = [];

  if (ctx.spouseMutual.level === '慎配') {
    remedies.push('化解夫妻星互耗：男方多主动担责、减少与异性单独往来；女方克制管控欲、少指责多肯定，避免过度克制对方。');
  }

  if (ctx.xiyong.level === '同病相枯' || badPoints.some((b) => b.includes('忌神重合'))) {
    remedies.push('弥补用神短板：避免共同投资高风险行业，财运低谷期分开规划资产，减少同步衰败带来的矛盾。');
  }

  const dayZhiRel = ctx.dayPillar.zhiRelation;
  if (dayZhiRel.includes('冲') || dayZhiRel.includes('刑') || dayZhiRel.includes('害')) {
    remedies.push('稳固夫妻宫：多做共同活动增进感情，避免长期冷战或一闹就提离婚。');
  }

  const badShenSha = extractShenSha(ctx.shensha.observations, false);
  if (badShenSha.some((n) => n === '桃花' || n === '红艳' || n === '九丑日' || n === '八专日')) {
    remedies.push('化解桃花/九丑/八专情煞：减少异性单独往来，卧室避免大面积红、绿植，多用土金色调稳定气场。');
  }
  if (badShenSha.some((n) => n === '魁罡' || n === '羊刃')) {
    remedies.push('规避性格硬碰硬：约定不翻旧账、不言语攻击，遇事分开冷静再沟通，不要当场硬碰硬。');
  }

  if (ctx.dayun.level === '同步向凶') {
    remedies.push('大运同步向凶：现阶段低调守成，重大决定延后，夫妻同心共度低谷。');
  }

  if (ctx.individual.male.caiQuality === '破损' || ctx.individual.female.guanQuality === '破损') {
    remedies.push('配偶星破损：婚后尤须注意专一与沟通，以实际行动补足缘分，避免冷战或分居。');
  }

  const badOther = ctx.yearMonthHour.observations.some((o) =>
    o.includes('天克地冲') || o.includes('提纲逢冲'),
  );
  if (badOther) {
    remedies.push('根基冲克：婚后尽量保持独立小家庭空间，避免卷入双方家族纷争。');
  }

  if (remedies.length === 0) {
    remedies.push('无特殊化解需要，日常互相尊重、坦诚沟通即可。');
  }

  return remedies;
}

/** 把结构化判定标准转换为四分白话解读 */
function buildVernacularInterpretation(
  ctx: HehunSynthesisInput,
  badPoints: string[],
): string {
  const adv = buildAdvantages(ctx);
  const risks = buildRisks(ctx, badPoints);
  const overall = buildOverall(ctx);
  const remedies = buildRemedies(ctx, badPoints);

  const lines: string[] = [];
  lines.push('一、婚姻根基优势（稳得住、能长久的核心利好）');
  if (adv.length === 0) {
    lines.push('无明显根基优势。');
  } else {
    adv.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  }

  lines.push('二、核心隐患（感情矛盾、相处压力的根源）');
  if (risks.length === 0) {
    lines.push('无明显结构性隐患。');
  } else {
    risks.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  }

  lines.push('三、综合整体判定');
  lines.push(overall);

  lines.push('四、针对性化解改善方案');
  if (remedies.length === 0) {
    lines.push('无特殊化解需要，日常互相尊重即可。');
  } else {
    remedies.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  }

  return lines.join('\n');
}

/** 收集特殊日（阴差阳错/十恶大败/八专/九丑） */
function collectSpecialDays(chart: BaziChart): string[] {
  const days: string[] = [];
  const dayGZ = chart.pillars.day.ganZhi;
  if (YIN_CHA_YANG_CUO.has(dayGZ)) days.push('阴差阳错');
  if (SHI_E_DAI_BAI.has(dayGZ)) days.push('十恶大败');
  if (BA_ZHUAN.has(dayGZ)) days.push('八专');
  if (JIU_CHOU.has(dayGZ)) days.push('九丑');
  if (BA_BAI_DAYS.has(dayGZ)) days.push('八败');
  return days;
}

/** 统计十神数量 */
function countShiShen(chart: BaziChart, targets: string[]): number {
  let count = 0;
  for (const pos of ['year', 'month', 'day', 'time'] as const) {
    const ss = calcShiShen(chart.dayMaster, chart.pillars[pos].gan);
    if (targets.includes(ss)) count++;
  }
  return count;
}

/** 构建 matcher 上下文 */
function buildHehunContext(
  maleChart: BaziChart, femaleChart: BaziChart,
  maleSpouseStar: { gan: string; type: string; pos: string } | null,
  femaleSpouseStar: { gan: string; type: string; pos: string } | null,
): HehunMatchContext {
  const mY = maleChart.pillars.year, fY = femaleChart.pillars.year;
  const mM = maleChart.pillars.month, fM = femaleChart.pillars.month;
  const mD = maleChart.pillars.day, fD = femaleChart.pillars.day;
  const mT = maleChart.pillars.time, fT = femaleChart.pillars.time;

  const yearZhi = zhiRel(mY.zhi, fY.zhi) as PillarRelation;
  const monthZhi = zhiRel(mM.zhi, fM.zhi) as PillarRelation;
  const dayZhi = zhiRel(mD.zhi, fD.zhi) as PillarRelation;
  const hourZhi = zhiRel(mT.zhi, fT.zhi) as PillarRelation;

  const yearSpecial = (checkTianKeDiChong(mY.ganZhi, fY.ganZhi) ? '天克地冲'
    : checkTianHeDiHe(mY.ganZhi, fY.ganZhi) ? '天地鸳鸯合' : '无') as YearSpecial;

  // 年柱纳音关系
  const mNayin = NAYIN_TABLE[mY.ganZhi] ?? '海中金';
  const fNayin = NAYIN_TABLE[fY.ganZhi] ?? '海中金';
  const mNayinWx = nayinToWuxing(mNayin);
  const fNayinWx = nayinToWuxing(fNayin);
  const yearNayin = (mNayinWx === fNayinWx ? '比和'
    : WUXING_SHENG[mNayinWx] === fNayinWx || WUXING_SHENG[fNayinWx] === mNayinWx ? '相生'
      : WUXING_KE[mNayinWx] === fNayinWx || WUXING_KE[fNayinWx] === mNayinWx ? '相克' : '无') as NayinRelation;

  // 日干关系
  const dayGan = (GAN_HE[mD.gan] === fD.gan ? '五合'
    : isGanKe(mD.gan, fD.gan) || isGanKe(fD.gan, mD.gan) ? '相克'
      : mD.gan === fD.gan ? '比和' : '无') as GanRelation;

  // 四柱层面天克地冲/天地鸳鸯合
  const positions = [mY, mM, mD, mT];
  const fPositions = [fY, fM, fD, fT];
  let hasTianKeDiChong = false, hasTianHeDiHe = false;
  for (let i = 0; i < 4; i++) {
    if (checkTianKeDiChong(positions[i].ganZhi, fPositions[i].ganZhi)) hasTianKeDiChong = true;
    if (checkTianHeDiHe(positions[i].ganZhi, fPositions[i].ganZhi)) hasTianHeDiHe = true;
  }

  // 孤辰寡宿（以年支起，男孤辰、女寡宿）
  const maleGuchengZhi = GUCHEN[mY.zhi] ?? '';
  const maleGucheng = maleGuchengZhi !== '' && [mY.zhi, mM.zhi, mD.zhi, mT.zhi].includes(maleGuchengZhi);
  const femaleGuasuZhi = GUASU[fY.zhi] ?? '';
  const femaleGuasu = femaleGuasuZhi !== '' && [fY.zhi, fM.zhi, fD.zhi, fT.zhi].includes(femaleGuasuZhi);

  // 桃花（咸池，以日支起，查其他三柱，避免日支自比）
  const maleTaoHuaZhi = TAOHUA[mD.zhi] ?? '';
  const maleTaoHua = maleTaoHuaZhi !== '' && [mY.zhi, mM.zhi, mT.zhi].includes(maleTaoHuaZhi);
  const femaleTaoHuaZhi = TAOHUA[fD.zhi] ?? '';
  const femaleTaoHua = femaleTaoHuaZhi !== '' && [fY.zhi, fM.zhi, fT.zhi].includes(femaleTaoHuaZhi);

  return {
    maleChart, femaleChart,
    relations: { yearZhi, yearSpecial, monthZhi, dayZhi, hourZhi, yearNayin, dayGan, hasTianKeDiChong, hasTianHeDiHe },
    maleSpouseStar, femaleSpouseStar,
    maleSpecialDays: collectSpecialDays(maleChart),
    femaleSpecialDays: collectSpecialDays(femaleChart),
    maleBiJieCount: countShiShen(maleChart, ['比肩', '劫财']),
    femaleShangGuanCount: countShiShen(femaleChart, ['伤官']),
    maleGucheng, femaleGuasu, maleTaoHua, femaleTaoHua,
  };
}

/** 基于 matcher 结果归纳三档断语 */
function synthesizeJudgment(ctx: HehunSynthesisInput, matched: HehunMatchedItem[]): HehunJudgment {
  // 程序不下吉凶结论，只整理判定标准。内部 verdict 仅用于 UI 着色兜底。
  const goodPoints: string[] = [];
  const badPoints: string[] = [];

  // 1. 单人根基
  if (ctx.individual.male.caiQuality === '稳固') goodPoints.push('男命财星稳固。');
  if (ctx.individual.male.caiQuality === '破损') badPoints.push('男命财星破损。');
  if (ctx.individual.male.gongQuality === '稳固') goodPoints.push('男命妻宫安稳。');
  if (ctx.individual.male.gongQuality === '破损') badPoints.push('男命妻宫破损。');
  if (ctx.individual.female.guanQuality === '稳固') goodPoints.push('女命官星稳固。');
  if (ctx.individual.female.guanQuality === '破损') badPoints.push('女命官星破损。');
  if (ctx.individual.female.gongQuality === '稳固') goodPoints.push('女命夫宫安稳。');
  if (ctx.individual.female.gongQuality === '破损') badPoints.push('女命夫宫破损。');

  // 2. 夫妻星互益
  if (ctx.spouseMutual.level === '最佳' || ctx.spouseMutual.level === '互益') {
    goodPoints.push(`夫妻星互益：${ctx.spouseMutual.level}。`);
  } else if (ctx.spouseMutual.level === '慎配') {
    badPoints.push('夫妻星互损。');
  }

  // 3. 日柱交互
  if (ctx.dayPillar.zhiRelation.includes('六合') || ctx.dayPillar.zhiRelation.includes('三合')) {
    goodPoints.push(`日支${ctx.dayPillar.zhiRelation}。`);
  }
  if (ctx.dayPillar.zhiRelation.includes('冲') || ctx.dayPillar.zhiRelation.includes('刑') || ctx.dayPillar.zhiRelation.includes('害')) {
    badPoints.push(`日支${ctx.dayPillar.zhiRelation}。`);
  }

  // 4. 用神互补
  if (ctx.xiyong.level === '高度互补') goodPoints.push('喜用神高度互补。');
  if (ctx.xiyong.level === '同病相枯') badPoints.push('喜用神同病相枯。');

  // 内部 verdict 仅用于 UI 着色，不下结论文字
  let verdict: HehunVerdict = '平';
  const hasMutualBenefit = ctx.spouseMutual.level === '最佳' || ctx.spouseMutual.level === '互益';
  const hasMutualHarm = ctx.spouseMutual.level === '慎配';
  const bothFoundationBroken = ctx.individual.male.caiQuality === '破损' && ctx.individual.female.guanQuality === '破损';

  if (hasMutualBenefit && badPoints.length === 0 && ctx.xiyong.level !== '同病相枯') {
    verdict = '吉';
  } else if (hasMutualHarm || bothFoundationBroken || ctx.xiyong.level === '同病相枯') {
    verdict = '凶';
  }
  // 其余保守归为平

  return {
    verdict,
    summary: buildVernacularInterpretation(ctx, badPoints),
    matchedItems: matched,
    goodPoints,
    badPoints,
  };
}

// ===== 性格分析 =====
// 综合考虑日支冲合（夫妻宫性格匹配）、日主五行气质、十神偏重、旺衰强弱四个维度
function analyzePersonality(maleChart: BaziChart, femaleChart: BaziChart): {
  strengths: string[]; conflicts: string[];
} {
  const strengths: string[] = [];
  const conflicts: string[] = [];
  const maleDayZhi = maleChart.pillars.day.zhi;
  const femaleDayZhi = femaleChart.pillars.day.zhi;

  // 1. 夫妻宫性格匹配（日支冲合）
  if (isLiuHe(maleDayZhi, femaleDayZhi)) {
    strengths.push('日支六合，夫妻性格互补，天性互相吸引');
  } else if (isSanHe(maleDayZhi, femaleDayZhi)) {
    strengths.push('日支三合，夫妻性格相投，易形成默契');
  }
  if (isChong(maleDayZhi, femaleDayZhi)) {
    conflicts.push('日支六冲，双方核心价值观差异大，需加倍磨合');
  }
  if (isXing(maleDayZhi, femaleDayZhi)) {
    conflicts.push('日支相刑，双方生活习惯与处事方式冲突明显');
  }
  if (isHai(maleDayZhi, femaleDayZhi)) {
    conflicts.push('日支相害，感情易生隔膜，需多加沟通');
  }

  // 2. 日主五行气质分析（依《滴天髓》五行性情）
  const maleDayWx = maleChart.dayMasterWuXing;
  const femaleDayWx = femaleChart.dayMasterWuXing;
  const wxTraits: Record<WuXing, string> = {
    木: '仁慈正直，上进好学',
    火: '热情有礼，急躁外露',
    土: '忠厚守信，保守固执',
    金: '刚毅果断，重义轻财',
    水: '聪明智慧，善变多情',
  };
  strengths.push(`男方日主${maleDayWx}，性情${wxTraits[maleDayWx]}`);
  strengths.push(`女方日主${femaleDayWx}，性情${wxTraits[femaleDayWx]}`);

  // 3. 日主五行生克对性格的影响
  if (WUXING_SHENG[maleDayWx] === femaleDayWx) {
    strengths.push(`男命${maleDayWx}生女命${femaleDayWx}，男方自然愿意迁就女方，性格互补`);
  } else if (WUXING_SHENG[femaleDayWx] === maleDayWx) {
    strengths.push(`女命${femaleDayWx}生男命${maleDayWx}，女方自然愿意扶持男方，性格相投`);
  } else if (WUXING_KE[maleDayWx] === femaleDayWx) {
    conflicts.push(`男命${maleDayWx}克女命${femaleDayWx}，男方易对女方过于强势，须克制`);
  } else if (WUXING_KE[femaleDayWx] === maleDayWx) {
    conflicts.push(`女命${femaleDayWx}克男命${maleDayWx}，女方易对男方过于挑剔，须让步`);
  } else if (maleDayWx === femaleDayWx) {
    strengths.push('双方日主同五行，性情相近，志趣相投');
  }

  // 4. 旺衰强弱对性格的影响
  const maleStrength = judgeStrength(maleChart);
  const femaleStrength = judgeStrength(femaleChart);
  const strengthTraits: Record<string, string> = {
    身强: '性格独立，主观意识强，做事果断',
    偏强: '性格较独立，有自己的主见',
    中和: '性格平和，处事中庸，易与人相处',
    偏弱: '性格温和，依赖性较强，需人扶持',
    身弱: '性格柔弱，优柔寡断，易受他人影响',
  };
  strengths.push(`男方${maleStrength}，${strengthTraits[maleStrength]}`);
  strengths.push(`女方${femaleStrength}，${strengthTraits[femaleStrength]}`);

  // 旺衰互补
  const oneStrongOneWeak = (
    (maleStrength === '身强' || maleStrength === '偏强') && (femaleStrength === '身弱' || femaleStrength === '偏弱')
  ) || (
      (femaleStrength === '身强' || femaleStrength === '偏强') && (maleStrength === '身弱' || maleStrength === '偏弱')
    );
  if (oneStrongOneWeak) {
    strengths.push('双方旺衰一强一弱，性格互补，互为依凭');
  } else if (maleStrength === femaleStrength) {
    conflicts.push(`双方均${maleStrength}，性格相似，缺少互补，易生摩擦`);
  }

  // 5. 十神偏重对性格的影响（仅统计最显著的十神）
  function getDominantShiShen(chart: BaziChart): { name: string; count: number } | null {
    const counts: Record<string, number> = {};
    const positions: Array<'year' | 'month' | 'time'> = ['year', 'month', 'time'];
    for (const pos of positions) {
      const ss = chart.pillars[pos].ganShiShen;
      if (ss && ss !== '日主') {
        counts[ss] = (counts[ss] || 0) + 2;  // 天干权重
      }
    }
    // 藏干本气十神
    for (const pos of ['year', 'month', 'day', 'time'] as const) {
      const ss = chart.pillars[pos].hideGanShiShen[0];
      if (ss) counts[ss] = (counts[ss] || 0) + 1;
    }
    let max: { name: string; count: number } | null = null;
    for (const [name, count] of Object.entries(counts)) {
      if (!max || count > max.count) max = { name, count };
    }
    return max;
  }

  const maleDom = getDominantShiShen(maleChart);
  const femaleDom = getDominantShiShen(femaleChart);
  const ssTraits: Record<string, string> = {
    比肩: '性格独立，自尊心强',
    劫财: '热情仗义，易冲动花钱',
    食神: '温和宽厚，有艺术天赋',
    伤官: '聪明机敏，口才好但傲气',
    偏财: '慷慨大方，擅交际',
    正财: '勤恳务实，重经济',
    七杀: '果断有魄力，易急躁',
    正官: '端正守规，重名誉',
    偏印: '内向多思，多才多艺',
    正印: '善良慈悲，依赖心强',
  };
  if (maleDom && ssTraits[maleDom.name]) {
    strengths.push(`男方偏${maleDom.name}，${ssTraits[maleDom.name]}`);
  }
  if (femaleDom && ssTraits[femaleDom.name]) {
    strengths.push(`女方偏${femaleDom.name}，${ssTraits[femaleDom.name]}`);
  }

  if (strengths.length === 0) strengths.push('双方性格互有长短，需耐心磨合');
  if (conflicts.length === 0) conflicts.push('无明显性格冲突，相处较为融洽');
  return { strengths, conflicts };
}

// ===== 相处建议 =====
function generateAdvice(
  maleChart: BaziChart, femaleChart: BaziChart,
  allBad: string[],
): string[] {
  const advice: string[] = [];
  const maleDayWx = maleChart.dayMasterWuXing;
  const femaleDayWx = femaleChart.dayMasterWuXing;

  // 1. 日主五行相克的相处建议
  if (WUXING_KE[maleDayWx] === femaleDayWx) {
    advice.push(`男方日主${maleDayWx}克女方日主${femaleDayWx}，男方须注意克制强势，多倾听女方意见，遇事多商议。`);
  } else if (WUXING_KE[femaleDayWx] === maleDayWx) {
    advice.push(`女方日主${femaleDayWx}克男方日主${maleDayWx}，女方须注意克制强势，多尊重男方意见，避免针锋相对。`);
  }

  // 2. 旺衰互补的相处建议
  const maleStrength = judgeStrength(maleChart);
  const femaleStrength = judgeStrength(femaleChart);
  const maleStrong = maleStrength === '身强' || maleStrength === '偏强';
  const femaleStrong = femaleStrength === '身强' || femaleStrength === '偏强';
  const maleWeak = maleStrength === '身弱' || maleStrength === '偏弱';
  const femaleWeak = femaleStrength === '身弱' || femaleStrength === '偏弱';
  if (maleStrong && femaleStrong) {
    advice.push('双方均旺，性格都较强势，须学会轮流让步，避免硬碰硬。');
  } else if (maleWeak && femaleWeak) {
    advice.push('双方均弱，性格都较柔弱，须互相扶持，共同决策，避免优柔寡断。');
  } else if (maleStrong && femaleWeak) {
    advice.push('男方强女方弱，男方宜多包容女方，女方宜独立自主，避免过度依赖。');
  } else if (femaleStrong && maleWeak) {
    advice.push('女方强男方弱，女方宜控制强势，男方宜增强主见，建立平等关系。');
  }

  // 3. 桃花
  if (allBad.some((b) => b.includes('桃花'))) {
    advice.push('命带桃花，双方须在感情专一性上互相给予安全感，避免异性暧昧。');
  }

  // 4. 魁罡/羊刃
  if (allBad.some((b) => b.includes('魁罡') || b.includes('羊刃'))) {
    advice.push('命带魁罡或羊刃者性格刚强，遇事须多沟通，不宜意气用事，学会以柔克刚。');
  }

  // 5. 阴差阳错
  if (allBad.some((b) => b.includes('阴差阳错'))) {
    advice.push('日柱阴差阳错，婚姻易生误解，须特别注意坦诚相待，避免猜疑。');
  }

  // 6. 忌神重合
  if (allBad.some((b) => b.startsWith('忌神重合'))) {
    advice.push('双方忌神重合，易在同一方面遇到困顿，须互相体谅，避免共同陷入负面情绪。');
  }

  // 7. 日支冲刑
  if (allBad.some((b) => b.includes('日支六冲') || b.includes('日支相刑') || b.includes('日支相害'))) {
    advice.push('夫妻宫逢冲刑害，婚姻根基受损，须特别注意经营感情，多做共同活动增进感情。');
  }

  if (advice.length === 0) {
    advice.push('双方五行匹配较好，婚姻相处中保持相互尊重、坦诚沟通即可。');
  }

  return advice;
}

// ===== 主入口 =====
export function computeProfessionalHehun(input: ProfessionalHehunInput): ProfessionalHehunReport {
  // 合婚需要大运数据，使用默认 10 步大运
  const maleChart = buildBaziChart(input.male);
  const femaleChart = buildBaziChart(input.female);

  const maleCounts = countWuxing(maleChart.pillars);
  const femaleCounts = countWuxing(femaleChart.pillars);

  const allGood: string[] = [];
  const allBad: string[] = [];

  const yearResult = computeYearPillar(maleChart, femaleChart);
  allGood.push(...yearResult.goodPoints);
  allBad.push(...yearResult.badPoints);

  const monthResult = computeMonthPillar(maleChart, femaleChart);
  allGood.push(...monthResult.goodPoints);
  allBad.push(...monthResult.badPoints);

  const dayResult = computeDayPillar(maleChart, femaleChart);
  allGood.push(...dayResult.goodPoints);
  allBad.push(...dayResult.badPoints);

  const hourResult = computeHourPillar(maleChart, femaleChart);
  allGood.push(...hourResult.goodPoints);
  allBad.push(...hourResult.badPoints);

  // 用神计算一次，传递给两个函数避免重复计算
  const maleXiyongResult = computeXiyong(maleChart);
  const femaleXiyongResult = computeXiyong(femaleChart);

  const xiyongResult = computeXiyongSection(maleChart, femaleChart, maleCounts, femaleCounts, maleXiyongResult, femaleXiyongResult);
  // 喜用神互补为子平核心维度，参与综合判定

  const pillarResult = computePillarClash(maleChart, femaleChart);
  allGood.push(...pillarResult.goodPoints);
  allBad.push(...pillarResult.badPoints);

  const daYunResult = computeDaYun(
    maleChart, femaleChart,
    xiyongResult.section.maleStrength, xiyongResult.section.femaleStrength,
  );
  // 大运同步为子平辅助维度，参与综合判定

  const extraResult = computeExtraPalace(maleChart, femaleChart);
  // 胎元命宫身宫为辅助参考，参与综合判定

  const shenShaResult = computeShenSha(maleChart, femaleChart);
  allGood.push(...shenShaResult.goodPoints);
  allBad.push(...shenShaResult.badPoints);

  // 正统子平合婚：先审单人根基，再看夫妻星互益、用神互补、大运同步，最后综合
  const individual = analyzeIndividualFoundation(maleChart, femaleChart);
  const spouseMutual = analyzeSpouseStarMutualBenefit(maleChart, femaleChart);
  const xiyongComplement = analyzeXiyongComplement(maleChart, femaleChart, maleCounts, femaleCounts, maleXiyongResult, femaleXiyongResult);
  const dayunSync = analyzeDaYunSync(
    maleChart, femaleChart,
    xiyongResult.section.maleStrength, xiyongResult.section.femaleStrength,
  );

  const dayPillarObservations: string[] = [];
  dayPillarObservations.push(dayResult.section.ganJudgment);
  dayPillarObservations.push(dayResult.section.zhiJudgment);
  if (dayResult.section.spouseStarJudgment) dayPillarObservations.push(dayResult.section.spouseStarJudgment);
  if (dayResult.section.fuQiGongJudgment) dayPillarObservations.push(dayResult.section.fuQiGongJudgment);
  const dayZhiRel = [dayResult.section.zhiJudgment]
    .map(s => {
      if (s.includes('六合')) return '六合';
      if (s.includes('三合')) return '三合';
      if (s.includes('六冲')) return '六冲';
      if (s.includes('相刑')) return '相刑';
      if (s.includes('相害')) return '相害';
      return '无特殊关系';
    })[0] ?? '无特殊关系';

  // 其他参考：仅保留有实质冲合/克害的年、月、时柱信息，避免全文冗长
  const yearMonthHourObservations: string[] = [];
  if (yearResult.section.specialJudgment) {
    yearMonthHourObservations.push(`年柱${yearResult.section.specialJudgment}`);
  } else {
    if (!yearResult.section.zhiJudgment.includes('无冲无合')) yearMonthHourObservations.push(yearResult.section.zhiJudgment);
    if (yearResult.section.ganJudgment.includes('克')) yearMonthHourObservations.push(yearResult.section.ganJudgment);
    if (yearResult.section.nayinJudgment.includes('克')) yearMonthHourObservations.push(yearResult.section.nayinJudgment);
  }
  if (!monthResult.section.zhiJudgment.includes('无冲无合') || monthResult.section.tiGangJudgment.includes('逢冲')) {
    yearMonthHourObservations.push(`${monthResult.section.tiGangJudgment}；${monthResult.section.zhiJudgment}`);
  }
  if (!hourResult.section.zhiJudgment.includes('无冲无合') || hourResult.section.nayinJudgment.includes('克')) {
    yearMonthHourObservations.push(`${hourResult.section.zhiJudgment}；${hourResult.section.nayinJudgment}`);
  }

  // 神煞参考：仅列名称，详情留在神煞层展示
  const shenshaObservations: string[] = [];
  const maleShenSha = shenShaResult.section.goodItems.filter(i => i.target === '男方').map(i => i.name)
    .concat(shenShaResult.section.badItems.filter(i => i.target === '男方').map(i => i.name));
  const femaleShenSha = shenShaResult.section.goodItems.filter(i => i.target === '女方').map(i => i.name)
    .concat(shenShaResult.section.badItems.filter(i => i.target === '女方').map(i => i.name));
  if (maleShenSha.length > 0) shenshaObservations.push(`男方${maleShenSha.join('、')}`);
  if (femaleShenSha.length > 0) shenshaObservations.push(`女方${femaleShenSha.join('、')}`);

  const synthesisInput: HehunSynthesisInput = {
    individual,
    spouseMutual,
    dayPillar: { ganRelation: dayResult.section.ganJudgment, zhiRelation: dayZhiRel, observations: dayPillarObservations },
    xiyong: xiyongComplement,
    dayun: dayunSync,
    yearMonthHour: { observations: yearMonthHourObservations },
    shensha: { observations: shenshaObservations },
    charts: { male: maleChart, female: femaleChart },
  };

  // 典籍条目仅作展示引用，不纳入判级
  const spouseStar = computeSpouseStar(maleChart, femaleChart);
  const maleSpouseStar = spouseStar.qiXingGan
    ? {
      gan: spouseStar.qiXingGan,
      type: spouseStar.qiXingStatus.match(/正财|偏财/)![0],
      pos: spouseStar.qiXingPos === '日支藏' ? 'day' : spouseStar.qiXingPos,
    }
    : null;
  const femaleSpouseStar = spouseStar.fuXingGan
    ? {
      gan: spouseStar.fuXingGan,
      type: spouseStar.fuXingStatus.match(/正官|七杀/)![0],
      pos: spouseStar.fuXingPos === '日支藏' ? 'day' : spouseStar.fuXingPos,
    }
    : null;
  const ctx = buildHehunContext(maleChart, femaleChart, maleSpouseStar, femaleSpouseStar);
  const matched = matchHehunClassics(ctx);
  const matchedItems: HehunMatchedItem[] = matched.map(m => ({
    text: m.text,
    sourceTitle: m.sourceTitle,
    source: m.source,
    sourceDetail: m.sourceDetail,
    severity: m.severity,
    isPrimary: m.isPrimary,
  }));
  const judgment = synthesizeJudgment(synthesisInput, matchedItems);
  const personality = analyzePersonality(maleChart, femaleChart);
  const advice = generateAdvice(maleChart, femaleChart, allBad);

  return {
    input,
    maleChart,
    femaleChart,
    judgment,
    yearPillar: yearResult.section,
    monthPillar: monthResult.section,
    dayPillar: dayResult.section,
    hourPillar: hourResult.section,
    xiyong: xiyongResult.section,
    pillars: pillarResult.section,
    daYun: daYunResult.section,
    extraPalace: extraResult.section,
    shenSha: shenShaResult.section,
    personality,
    advice,
  };
}

/**
 * 旧存档兼容：将旧 level（上等/中等/下等）映射为 verdict（吉/平/凶）
 *
 * 旧存档 judgment 结构：{ level, summary, ... }
 * 新结构：{ verdict, summary, matchedItems, goodPoints, badPoints }
 *
 * 映射规则（依设计 6.3）：上等→吉、中等→平、下等→凶
 */
export function normalizeLegacyJudgment(judgment: unknown): HehunJudgment {
  if (!judgment || typeof judgment !== 'object') {
    return {
      verdict: '平',
      summary: '旧存档数据缺失，无法还原断语。',
      matchedItems: [],
      goodPoints: [],
      badPoints: [],
    };
  }
  const j = judgment as Record<string, unknown>;

  // 新结构已有 verdict
  if (j.verdict === '吉' || j.verdict === '平' || j.verdict === '凶') {
    return {
      verdict: j.verdict,
      summary: typeof j.summary === 'string' ? j.summary : '',
      matchedItems: Array.isArray(j.matchedItems) ? (j.matchedItems as HehunMatchedItem[]) : [],
      goodPoints: Array.isArray(j.goodPoints) ? (j.goodPoints as string[]) : [],
      badPoints: Array.isArray(j.badPoints) ? (j.badPoints as string[]) : [],
    };
  }

  // 旧结构：level → verdict 映射
  const level = typeof j.level === 'string' ? j.level : '';
  let verdict: HehunVerdict;
  if (level.includes('上等')) {
    verdict = '吉';
  } else if (level.includes('下等')) {
    verdict = '凶';
  } else {
    verdict = '平';
  }

  return {
    verdict,
    summary: typeof j.summary === 'string'
      ? j.summary
      : `此婚${verdict === '吉' ? '大吉，宜成' : verdict === '凶' ? '大凶，不宜成' : '多瑕，须慎'}。`,
    matchedItems: [],
    goodPoints: [],
    badPoints: [],
  };
}