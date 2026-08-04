/**
 * 四柱合参计算模块
 *
 * 年柱、月柱、日柱、时柱的合婚分析
 */
import type { BaziChart } from '@/shared/bazi/types';
import { calcShiShen } from '@/shared/bazi/ten-gods';
import {
  GAN_WUXING, ZHI_HIDE_GAN, NAYIN_TABLE, nayinToWuxing,
  WUXING_SHENG, WUXING_KE, TIANYI_GUIREN, YANGREN, KUIGANG,
  YIN_CHA_YANG_CUO, SHI_E_DAI_BAI, SI_FEI_BY_MONTH,
} from '@/shared/bazi/constants';
import { ZHI_XIAO, isChong, isHai, getLiuHaiSaying, isXing } from '@/shared/bazi/relations';
import {
  GAN_HE, GAN_HE_HUA,
  isGanKe, zhiRel, checkTianDe, checkYueDe, checkHideGanHe, checkTianHeDiHe, checkTianKeDiChong,
} from './utils';
import type {
  YearPillarSection, MonthPillarSection, DayPillarSection, HourPillarSection,
  IndividualFoundation, SpouseStarMutual,
} from './types';

// ===== 年柱合参 =====
export function computeYearPillar(maleChart: BaziChart, femaleChart: BaziChart): {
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
  const nayinJudgment = (() => {
    if (maleNayinWx === femaleNayinWx) {
      goodPoints.push('年柱纳音比和');
      return `纳音比和（${maleNayin}配${femaleNayin}），年命相配，吉。`;
    } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx) {
      goodPoints.push('年柱纳音相生（男→女）');
      return `男命纳音${maleNayin}生女命${femaleNayin}，吉。`;
    } else if (WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
      return `女命纳音${femaleNayin}生男命${maleNayin}，次吉。`;
    } else if (WUXING_KE[maleNayinWx] === femaleNayinWx) {
      badPoints.push('年柱纳音相克（男克女）');
      return `男命纳音${maleNayin}克女命${femaleNayin}，次凶。`;
    } else {
      badPoints.push('年柱纳音相克（女克男）');
      return `女命纳音${femaleNayin}克男命${maleNayin}，凶。`;
    }
  })();
  narrParts.push(nayinJudgment);

  // 天干
  const ganHe = GAN_HE[maleGan] === femaleGan;
  const ganJudgment = (() => {
    if (ganHe) {
      const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
      goodPoints.push('年干五合');
      return `天干${maleGan}${femaleGan}相合，化${hua}，为夫妻正合。`;
    } else if (isGanKe(maleGan, femaleGan) || isGanKe(femaleGan, maleGan)) {
      const kePair = isGanKe(maleGan, femaleGan) ? `${maleGan}克${femaleGan}` : `${femaleGan}克${maleGan}`;
      badPoints.push('年干相克');
      return `天干${kePair}，祖上不睦，须注意。`;
    } else {
      return `天干${maleGan}${femaleGan}无合无克，平。`;
    }
  })();
  narrParts.push(ganJudgment);

  // 地支
  const zhiRelResult = zhiRel(maleZhi, femaleZhi);
  const zhiJudgment = (() => {
    if (zhiRelResult === '六合') {
      goodPoints.push('年支六合');
      return `地支${maleZhi}${femaleZhi}六合，根基稳固。`;
    } else if (zhiRelResult === '三合') {
      goodPoints.push('年支三合');
      return `地支${maleZhi}${femaleZhi}三合，根基相投。`;
    } else if (zhiRelResult === '六冲') {
      badPoints.push('年支六冲');
      return `地支${maleZhi}${femaleZhi}六冲，根基相冲，大凶。`;
    } else if (zhiRelResult === '相刑') {
      badPoints.push('年支相刑');
      return `地支${maleZhi}${femaleZhi}相刑，根基带刑。`;
    } else if (zhiRelResult === '相害') {
      const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
      badPoints.push('年支相害');
      return `地支${maleZhi}${femaleZhi}相害，根基暗伤。俗云「${haiSaying}」。`;
    } else {
      return `地支${maleZhi}${femaleZhi}无冲无合，平。`;
    }
  })();
  narrParts.push(zhiJudgment);

  // 生肖
  const sx = ZHI_XIAO[maleZhi] ?? '';
  const sxF = ZHI_XIAO[femaleZhi] ?? '';
  const shengXiaoJudgment = (() => {
    if (zhiRelResult === '六合') {
      return `生肖${sx}${sxF}六合，夫妻同心。`;
    } else if (zhiRelResult === '三合') {
      return `生肖${sx}${sxF}三合，夫妻投缘。`;
    } else if (zhiRelResult === '六冲') {
      return `生肖${sx}${sxF}六冲，性格冲突。`;
    } else if (zhiRelResult === '相刑') {
      return `生肖${sx}${sxF}相刑，口角是非。`;
    } else {
      return `生肖${sx}${sxF}无冲无合，平。`;
    }
  })();

  // 天乙贵人
  const maleGuiRen = TIANYI_GUIREN[maleGan] ?? [];
  const femaleGuiRen = TIANYI_GUIREN[femaleGan] ?? [];
  const hasTianYi = maleGuiRen.includes(femaleZhi) || femaleGuiRen.includes(maleZhi);
  const guiRenJudgment = (() => {
    if (hasTianYi) {
      goodPoints.push('年支天乙贵人');
      return '年支互为天乙贵人，婚姻有福，吉。';
    } else {
      return '年支未见天乙贵人。';
    }
  })();

  // 天德月德
  const hasTianDe = checkTianDe(maleGan, femaleChart.pillars.month.zhi) || checkTianDe(femaleGan, maleChart.pillars.month.zhi);
  const hasYueDe = checkYueDe(maleGan, femaleChart.pillars.month.zhi) || checkYueDe(femaleGan, maleChart.pillars.month.zhi);
  const deParts: string[] = [];
  if (hasTianDe) { deParts.push('天德'); goodPoints.push('年柱带天德'); }
  if (hasYueDe) { deParts.push('月德'); goodPoints.push('年柱带月德'); }
  const tianDeYueDeJudgment = deParts.length > 0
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

// ===== 月柱合参 =====
export function computeMonthPillar(maleChart: BaziChart, femaleChart: BaziChart): {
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
  const tiGangClash = isChong(maleZhi, femaleZhi);
  const tiGangJudgment = (() => {
    if (tiGangClash) {
      badPoints.push('月柱提纲逢冲');
      return `月令提纲逢冲（${maleZhi}冲${femaleZhi}），家宅不宁，大凶。`;
    } else {
      goodPoints.push('月柱提纲无冲');
      return '月令提纲无冲，家宅安宁。';
    }
  })();
  narrParts.push(tiGangJudgment);

  // 月干
  const ganHe = GAN_HE[maleGan] === femaleGan;
  const ganJudgment = (() => {
    if (ganHe) {
      const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
      goodPoints.push('月干五合');
      return `天干${maleGan}${femaleGan}相合，化${hua}，父母和睦。`;
    } else if (maleGan === femaleGan) {
      return `天干${maleGan}${femaleGan}比和，家庭和谐。`;
    } else {
      return `天干${maleGan}${femaleGan}无合，平。`;
    }
  })();
  narrParts.push(ganJudgment);

  // 月支
  const zhiRelResult = zhiRel(maleZhi, femaleZhi);
  const zhiJudgment = (() => {
    if (zhiRelResult === '六合') {
      goodPoints.push('月支六合');
      return `月支${maleZhi}${femaleZhi}六合，家庭和睦。`;
    } else if (zhiRelResult === '三合') {
      goodPoints.push('月支三合');
      return `月支${maleZhi}${femaleZhi}三合，家庭融洽。`;
    } else if (zhiRelResult === '六冲') {
      badPoints.push('月支六冲');
      return `月支${maleZhi}${femaleZhi}六冲，月令提纲相冲，家宅不宁，大凶。`;
    } else if (zhiRelResult === '相刑') {
      badPoints.push('月支相刑');
      return `月支${maleZhi}${femaleZhi}相刑，家庭易生是非。`;
    } else if (zhiRelResult === '相害') {
      const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
      badPoints.push('月支相害');
      return `月支${maleZhi}${femaleZhi}相害，家庭有隔阂。俗云「${haiSaying}」。`;
    } else {
      return `月支${maleZhi}${femaleZhi}无冲合，平。`;
    }
  })();
  narrParts.push(zhiJudgment);

  // 纳音
  const maleNayin = NAYIN_TABLE[maleGZ] ?? '';
  const femaleNayin = NAYIN_TABLE[femaleGZ] ?? '';
  const maleNayinWx = nayinToWuxing(maleNayin);
  const femaleNayinWx = nayinToWuxing(femaleNayin);
  const nayinJudgment = (() => {
    if (maleNayinWx === femaleNayinWx) {
      return `月柱纳音比和（${maleNayin}），家庭根基稳。`;
    } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx) {
      return `月柱纳音相生（${maleNayin}生${femaleNayin}），家庭根基尚可。`;
    } else if (WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
      return `月柱纳音相生（${femaleNayin}生${maleNayin}），家庭根基尚可。`;
    } else if (WUXING_KE[maleNayinWx] === femaleNayinWx) {
      badPoints.push('月柱纳音相克（男克女）');
      return `月柱纳音相克（${maleNayin}克${femaleNayin}），家庭根基不稳。`;
    } else {
      badPoints.push('月柱纳音相克（女克男）');
      return `月柱纳音相克（${femaleNayin}克${maleNayin}），家庭根基不稳。`;
    }
  })();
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

// ===== 日柱合参 =====
export function computeDayPillar(maleChart: BaziChart, femaleChart: BaziChart): {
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
  const ganHe = GAN_HE[maleGan] === femaleGan;
  const ganJudgment = (() => {
    if (ganHe) {
      const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
      goodPoints.push('日干五合（夫妻之合）');
      return `日干${maleGan}${femaleGan}相合，化${hua}，为夫妻之合，上等婚配之兆，二人心意相通。`;
    } else if (maleGan === femaleGan) {
      goodPoints.push('日干比和');
      return `日干${maleGan}${femaleGan}比和，夫妻同心。`;
    } else {
      return `日干${maleGan}${femaleGan}无合，夫妻之合不足。`;
    }
  })();
  narrParts.push(ganJudgment);

  // 日支
  const zhiRelResult = zhiRel(maleZhi, femaleZhi);
  const zhiJudgment = (() => {
    if (zhiRelResult === '六合') {
      goodPoints.push('日支六合');
      return `日支${maleZhi}${femaleZhi}六合，夫妻宫相合，婚姻根基稳固，夫妻恩爱。`;
    } else if (zhiRelResult === '三合') {
      goodPoints.push('日支三合');
      return `日支${maleZhi}${femaleZhi}三合，夫妻宫相合，婚姻根基较好。`;
    } else if (zhiRelResult === '六冲') {
      badPoints.push('日支六冲（夫妻宫逢冲）');
      return `日支${maleZhi}${femaleZhi}六冲，夫妻宫逢冲，婚姻根基不稳，大凶。`;
    } else if (zhiRelResult === '相刑') {
      badPoints.push('日支相刑');
      return `日支${maleZhi}${femaleZhi}相刑，夫妻宫带刑，婚姻多口角是非。`;
    } else if (zhiRelResult === '相害') {
      const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
      badPoints.push('日支相害');
      return `日支${maleZhi}${femaleZhi}相害，夫妻宫暗伤，感情易生隔阂。俗云「${haiSaying}」。`;
    } else {
      goodPoints.push('日支无冲无合');
      return `日支${maleZhi}${femaleZhi}无冲无合，夫妻宫安。`;
    }
  })();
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
  const nayinJudgment = (() => {
    if (maleNayinWx === femaleNayinWx) {
      return `日柱纳音比和（${maleNayin}），夫妻根基相合。`;
    } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx || WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
      return `日柱纳音相生，夫妻根基尚可。`;
    } else {
      badPoints.push('日柱纳音相克');
      return `日柱纳音相克（${maleNayin}克${femaleNayin}），夫妻根基不合。`;
    }
  })();
  narrParts.push(nayinJudgment);

  // 藏干
  const hideGanRel = checkHideGanHe(maleChart.pillars.day.hideGan, femaleChart.pillars.day.hideGan);
  const hideGanJudgment = (() => {
    if (hideGanRel !== '无') {
      goodPoints.push('日支藏干相合');
      return `日支藏干相合（${hideGanRel}），内心深处相互吸引。`;
    } else {
      return '日支藏干无合。';
    }
  })();
  narrParts.push(hideGanJudgment);

  // 配偶星
  const spouseStar = computeSpouseStar(maleChart, femaleChart);
  const spouseStarJudgment = (() => {
    if (spouseStar.qiXingGan && spouseStar.fuXingGan) {
      goodPoints.push('双方配偶星得位');
      return `男命妻星${spouseStar.qiXingGan}（${spouseStar.qiXingStatus}），女命夫星${spouseStar.fuXingGan}（${spouseStar.fuXingStatus}），配偶星得位。`;
    } else if (spouseStar.qiXingGan) {
      badPoints.push('女方夫星不显');
      return `男命妻星${spouseStar.qiXingGan}（${spouseStar.qiXingStatus}），女命夫星不显，夫缘薄弱。`;
    } else if (spouseStar.fuXingGan) {
      badPoints.push('男方妻星不显');
      return `男命妻星不显，妻缘薄弱。女命夫星${spouseStar.fuXingGan}（${spouseStar.fuXingStatus}）。`;
    } else {
      badPoints.push('双方配偶星不显');
      return '双方配偶星均不显，婚姻缘分薄弱。';
    }
  })();
  narrParts.push(spouseStarJudgment);

  // 夫妻宫综合评价
  const fuQiParts: string[] = [];
  if (zhiRelResult === '六冲') fuQiParts.push('逢冲');
  if (zhiRelResult === '相刑') fuQiParts.push('带刑');
  if (zhiRelResult === '相害') fuQiParts.push('暗伤');
  const fuQiGongJudgment = (() => {
    if (fuQiParts.length === 0) {
      return '日支无冲无刑无害，婚姻根基稳固。';
    } else {
      return `日支${fuQiParts.join('、')}，婚姻根基受损，须注意。`;
    }
  })();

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

// ===== 时柱合参 =====
export function computeHourPillar(maleChart: BaziChart, femaleChart: BaziChart): {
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
  const zhiJudgment = (() => {
    if (zhiRelResult === '六合') {
      goodPoints.push('时支六合');
      return `时支${maleZhi}${femaleZhi}六合，子女宫相合，利于子嗣。`;
    } else if (zhiRelResult === '三合') {
      goodPoints.push('时支三合');
      return `时支${maleZhi}${femaleZhi}三合，子女宫相合，子嗣有缘。`;
    } else if (zhiRelResult === '六冲') {
      badPoints.push('时支六冲');
      return `时支${maleZhi}${femaleZhi}六冲，子女宫逢冲，不利于嗣。`;
    } else if (zhiRelResult === '相刑') {
      badPoints.push('时支相刑');
      return `时支${maleZhi}${femaleZhi}相刑，子女宫带刑，不利于嗣。`;
    } else if (zhiRelResult === '相害') {
      const haiSaying = getLiuHaiSaying(maleZhi, femaleZhi);
      badPoints.push('时支相害');
      return `时支${maleZhi}${femaleZhi}相害，子女宫暗伤。俗云「${haiSaying}」。`;
    } else {
      return `时支${maleZhi}${femaleZhi}无冲无合，子女宫安。`;
    }
  })();
  narrParts.push(zhiJudgment);

  // 时干
  const ganHe = GAN_HE[maleGan] === femaleGan;
  const ganJudgment = (() => {
    if (ganHe) {
      const hua = GAN_HE_HUA[`${maleGan}${femaleGan}`] ?? '?';
      goodPoints.push('时干五合');
      return `天干${maleGan}${femaleGan}相合，化${hua}，子女缘分好。`;
    } else if (maleGan === femaleGan) {
      return `天干${maleGan}${femaleGan}比和，子嗣有缘。`;
    } else {
      return `天干${maleGan}${femaleGan}无合，平。`;
    }
  })();
  narrParts.push(ganJudgment);

  // 纳音
  const maleNayin = NAYIN_TABLE[maleGZ] ?? '';
  const femaleNayin = NAYIN_TABLE[femaleGZ] ?? '';
  const maleNayinWx = nayinToWuxing(maleNayin);
  const femaleNayinWx = nayinToWuxing(femaleNayin);
  const nayinJudgment = (() => {
    if (maleNayinWx === femaleNayinWx) {
      return `时柱纳音比和（${maleNayin}），子女根基稳。`;
    } else if (WUXING_SHENG[maleNayinWx] === femaleNayinWx) {
      return `时柱纳音相生（${maleNayin}生${femaleNayin}），子女根基尚可。`;
    } else if (WUXING_SHENG[femaleNayinWx] === maleNayinWx) {
      return `时柱纳音相生（${femaleNayin}生${maleNayin}），子女根基尚可。`;
    } else if (WUXING_KE[maleNayinWx] === femaleNayinWx) {
      badPoints.push('时柱纳音相克（男克女）');
      return `时柱纳音相克（${maleNayin}克${femaleNayin}），子女根基不稳。`;
    } else {
      badPoints.push('时柱纳音相克（女克男）');
      return `时柱纳音相克（${femaleNayin}克${maleNayin}），子女根基不稳。`;
    }
  })();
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

// ===== 配偶星辅助 =====
export function computeSpouseStar(maleChart: BaziChart, femaleChart: BaziChart): {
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
export function analyzeIndividualFoundation(maleChart: BaziChart, femaleChart: BaziChart): IndividualFoundation {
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
export function analyzeSpouseStarMutualBenefit(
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

  const level: SpouseStarMutual['level'] = (() => {
    if (maleGood && femaleGood) return '最佳';
    else if ((maleGood && !maleBad && !femaleBad) || (femaleGood && !maleBad && !femaleBad)) return '互益';
    else if (maleBad || femaleBad) return '慎配';
    else return '有瑕';
  })();

  return {
    level,
    maleToFemale: maleToFemale.text,
    femaleToMale: femaleToMale.text,
    observations: [maleToFemale.text, femaleToMale.text],
  };
}

export function findSpouseStarGan(chart: BaziChart, gender: 'male' | 'female'): string {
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

  const rel = (() => {
    if (fromWx === toWx) return '同我';
    else if (WUXING_SHENG[fromWx] === toWx) return '我生';
    else if (WUXING_KE[fromWx] === toWx) return '我克';
    else if (WUXING_SHENG[toWx] === fromWx) return '生我';
    else return '克我';
  })();

  const text = (() => {
    if (rel === '我生' || rel === '同我') {
      return `${fromLabel}方日主${fromWx}${rel === '我生' ? '生' : '比和'}对方${toLabel}（${toSpouseStarGan}，${toWx}），旺其配偶星。`;
    } else if (rel === '生我') {
      return `${fromLabel}方日主${fromWx}受对方${toLabel}（${toSpouseStarGan}，${toWx}）所生，得配偶助力。`;
    } else if (rel === '我克') {
      return `${fromLabel}方日主${fromWx}克对方${toLabel}（${toSpouseStarGan}，${toWx}），耗损配偶缘分。`;
    } else {
      return `${fromLabel}方日主${fromWx}被对方${toLabel}（${toSpouseStarGan}，${toWx}）所克，配偶星受压。`;
    }
  })();
  return { rel, text };
}
