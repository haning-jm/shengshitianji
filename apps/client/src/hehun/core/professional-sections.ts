/**
 * 专业合婚 - 分模块（一）：喜用神合参、四柱刑冲合害、大运合参、胎元命宫身宫
 *
 * 由 professional.ts 拆分而来（原 L45-L595 区域），对外仅导出 computeProfessionalHehun 所需函数。
 */
import type { BaziChart, WuXing } from '@/shared/bazi/types';
import {
  GAN_WUXING, ZHI_WUXING, WUXING_SHENG, WUXING_KE,
} from '@/shared/bazi/constants';
import { isChong, isSanHe, isLiuHe, isHai, isXing } from '@/shared/bazi/relations';
import { computeXiyong } from './xiyong';
import type {
  XiyongSection, PillarClashSection, DaYunSection,
  ExtraPalaceSection, XiyongComplement, DaYunSync,
} from './types';
import { GAN_HE, isGanKe, zhiRel, checkSiZhuHuHuan } from './utils';

// ===== 5. 喜用神合参 =====
export function computeXiyongSection(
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
  const oneStrongOneWeak = (
    (maleStr === '身强' || maleStr === '偏强') && (femaleStr === '身弱' || femaleStr === '偏弱')
  ) || (
      (femaleStr === '身强' || femaleStr === '偏强') && (maleStr === '身弱' || maleStr === '偏弱')
    );
  const wangShuaiJudgment = (() => {
    if (oneStrongOneWeak) {
      goodPoints.push('旺衰互补（一强一弱）');
      return `男方${maleStr}，女方${femaleStr}，一强一弱，阴阳互补，互相扶持，上等匹配。`;
    } else if (maleStr === '中和' && femaleStr === '中和') {
      return `男方${maleStr}，女方${femaleStr}，双方均中和，互补性一般。`;
    } else {
      return `男方${maleStr}，女方${femaleStr}，双方旺衰相似，互补性不足。`;
    }
  })();
  narrParts.push(wangShuaiJudgment);

  // 用神
  const maleYong = [...maleResult.yongShen, ...maleResult.xiShen].filter(Boolean);
  const femaleYong = [...femaleResult.yongShen, ...femaleResult.xiShen].filter(Boolean);
  const femaleProvides = maleYong.filter((wx) => femaleCounts[wx] > 0);
  const maleProvides = femaleYong.filter((wx) => maleCounts[wx] > 0);
  const maleNeedRatio = maleYong.length > 0 ? femaleProvides.length / maleYong.length : 0.5;
  const femaleNeedRatio = femaleYong.length > 0 ? maleProvides.length / femaleYong.length : 0.5;
  const complementScore = (maleNeedRatio + femaleNeedRatio) / 2;

  const maleNeedStr = maleYong.length > 0 ? maleYong.join('、') : '无';
  const femaleProvideStr = femaleProvides.length > 0 ? femaleProvides.join('、') : '无';
  const femaleNeedStr = femaleYong.length > 0 ? femaleYong.join('、') : '无';
  const maleProvideStr = maleProvides.length > 0 ? maleProvides.join('、') : '无';

  const yongShenJudgment = (() => {
    if (complementScore >= 0.7) {
      goodPoints.push('用神高度互补');
      return `男方需${maleNeedStr}（女方提供${femaleProvideStr}），女方需${femaleNeedStr}（男方提供${maleProvideStr}）。五行高度互补，上等匹配。`;
    } else if (complementScore >= 0.4) {
      goodPoints.push('用神部分互补');
      return `男方需${maleNeedStr}（女方提供${femaleProvideStr}），女方需${femaleNeedStr}（男方提供${maleProvideStr}）。五行部分互补。`;
    } else {
      badPoints.push('用神互补不足');
      return `男方需${maleNeedStr}（女方提供${femaleProvideStr}），女方需${femaleNeedStr}（男方提供${maleProvideStr}）。五行互补度低。`;
    }
  })();
  narrParts.push(yongShenJudgment);

  // 互生
  const maleDayWx = maleChart.dayMasterWuXing;
  const femaleDayWx = femaleChart.dayMasterWuXing;
  const huShengParts: string[] = [];
  if (WUXING_SHENG[maleDayWx] === femaleDayWx) {
    huShengParts.push(`男方${maleDayWx}生女方${femaleDayWx}，男方旺女方`);
    goodPoints.push('五行互生（男→女）');
  }
  if (WUXING_SHENG[femaleDayWx] === maleDayWx) {
    huShengParts.push(`女方${femaleDayWx}生男方${maleDayWx}，女方旺男方`);
    goodPoints.push('五行互生（女→男）');
  }
  const huShengJudgment = (() => {
    if (huShengParts.length > 0) {
      return huShengParts.join('；') + '，吉。';
    } else if (WUXING_KE[maleDayWx] === femaleDayWx) {
      badPoints.push('五行相克（男克女）');
      return `男方${maleDayWx}克女方${femaleDayWx}，男方须注意克制。`;
    } else if (WUXING_KE[femaleDayWx] === maleDayWx) {
      badPoints.push('五行相克（女克男）');
      return `女方${femaleDayWx}克男方${maleDayWx}，女方须注意克制。`;
    } else {
      return '双方日主五行无生克关系，平。';
    }
  })();
  narrParts.push(huShengJudgment);

  // 忌神
  const jiShenMatch = maleResult.jiShen.filter((wx) => femaleResult.jiShen.includes(wx));
  const jiShenJudgment = (() => {
    if (jiShenMatch.length > 0) {
      badPoints.push(`忌神重合（${jiShenMatch.length}项）`);
      return `双方忌神重合（${jiShenMatch.join('、')}），易同病相怜，须注意。`;
    } else {
      goodPoints.push('忌神无重合');
      return '双方忌神无重合，不会互相加重忌神，吉。';
    }
  })();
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
export function analyzeXiyongComplement(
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

  const level: XiyongComplement['level'] = (() => {
    if (jiMatch.length > 0 || maleToFemaleJi.length > 0 || femaleToMaleJi.length > 0) {
      return '同病相枯';
    } else if (femaleProvides.length >= 2 && maleProvides.length >= 2) {
      observations.push(`互补：男得${femaleProvides.join('、')}，女得${maleProvides.join('、')}。`);
      return '高度互补';
    } else if (femaleProvides.length >= 1 || maleProvides.length >= 1) {
      observations.push(`互补：男得${femaleProvides.join('、') || '无'}，女得${maleProvides.join('、') || '无'}。`);
      return '小有补益';
    } else {
      observations.push('喜用神无明显互补，亦无冲突。');
      return '无关';
    }
  })();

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
export function computePillarClash(maleChart: BaziChart, femaleChart: BaziChart): {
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
export function computeDaYun(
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

  const qiYunJudgment = (() => {
    if (ageDiff <= 2) {
      goodPoints.push('大运起运高度同步');
      return `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运高度同步。`;
    } else if (ageDiff <= 4) {
      goodPoints.push('大运起运基本同步');
      return `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运基本同步。`;
    } else if (ageDiff <= 7) {
      return `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运差异较大。`;
    } else {
      badPoints.push('大运严重错位');
      return `男方${maleStartAge}岁起运，女方${femaleStartAge}岁起运，相差${ageDiff}岁，大运严重错位。`;
    }
  })();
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
  const daYunJiXiongJudgment = (() => {
    if (maleDaYun && femaleDaYun) {
      const maleDYGood = isDaYunGood(maleDaYun, maleChart, maleStrength);
      const femaleDYGood = isDaYunGood(femaleDaYun, femaleChart, femaleStrength);
      if (maleDYGood && femaleDYGood) {
        goodPoints.push('大运均吉');
        return '双方当前大运均吉，运势同步向好。';
      } else if (!maleDYGood && !femaleDYGood) {
        return '双方当前大运均凶，运势同步向差，须注意。';
      } else {
        return '双方当前大运一吉一凶，运势不同步。';
      }
    } else {
      return '大运数据不足，无法判断当前吉凶。';
    }
  })();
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
export function analyzeDaYunSync(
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

  const level: DaYunSync['level'] = (() => {
    if (maleDYGood && femaleDYGood) {
      observations.push('双方当前大运均吉，婚运同步向好。');
      return '同步向吉';
    } else if (!maleDYGood && !femaleDYGood) {
      observations.push('双方当前大运均凶，危机同步，婚姻压力叠加。');
      return '同步向凶';
    } else {
      observations.push('双方当前大运一吉一凶，一方可扶持另一方渡过。');
      return '互补可扛';
    }
  })();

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
export function computeExtraPalace(maleChart: BaziChart, femaleChart: BaziChart): {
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
  const taiYuanJudgment = (() => {
    if (taiYuanRel === '六合') {
      goodPoints.push('胎元六合');
      return `胎元${maleTaiYuan}与${femaleTaiYuan}六合，先天根基相合，吉。`;
    } else if (taiYuanRel === '三合') {
      goodPoints.push('胎元三合');
      return `胎元${maleTaiYuan}与${femaleTaiYuan}三合，先天根基相合，吉。`;
    } else if (taiYuanRel === '六冲') {
      badPoints.push('胎元六冲');
      return `胎元${maleTaiYuan}与${femaleTaiYuan}六冲，先天根基相冲，凶。`;
    } else if (taiYuanRel === '相刑') {
      badPoints.push('胎元相刑');
      return `胎元${maleTaiYuan}与${femaleTaiYuan}相刑，先天根基带刑。`;
    } else {
      return `胎元${maleTaiYuan}与${femaleTaiYuan}无冲合，平。`;
    }
  })();
  narrParts.push(taiYuanJudgment);

  // 命宫
  const mingGongZhi = maleMingGong[1] || '';
  const femaleMingGongZhi = femaleMingGong[1] || '';
  const mingGongRel = zhiRel(mingGongZhi, femaleMingGongZhi);
  const mingGongJudgment = (() => {
    if (mingGongRel === '六合') {
      goodPoints.push('命宫六合');
      return `命宫${maleMingGong}与${femaleMingGong}六合，命运根基相合，吉。`;
    } else if (mingGongRel === '三合') {
      goodPoints.push('命宫三合');
      return `命宫${maleMingGong}与${femaleMingGong}三合，命运根基相合，吉。`;
    } else if (mingGongRel === '六冲') {
      badPoints.push('命宫六冲');
      return `命宫${maleMingGong}与${femaleMingGong}六冲，命运根基相冲，凶。`;
    } else if (mingGongRel === '相刑') {
      badPoints.push('命宫相刑');
      return `命宫${maleMingGong}与${femaleMingGong}相刑，命运根基带刑。`;
    } else {
      return `命宫${maleMingGong}与${femaleMingGong}无冲合，平。`;
    }
  })();
  narrParts.push(mingGongJudgment);

  // 身宫
  const shenGongZhi = maleShenGong[1] || '';
  const femaleShenGongZhi = femaleShenGong[1] || '';
  const shenGongRel = zhiRel(shenGongZhi, femaleShenGongZhi);
  const shenGongJudgment = (() => {
    if (shenGongRel === '六合') {
      goodPoints.push('身宫六合');
      return `身宫${maleShenGong}与${femaleShenGong}六合，身体根基相合，吉。`;
    } else if (shenGongRel === '三合') {
      goodPoints.push('身宫三合');
      return `身宫${maleShenGong}与${femaleShenGong}三合，身体根基相合，吉。`;
    } else if (shenGongRel === '六冲') {
      badPoints.push('身宫六冲');
      return `身宫${maleShenGong}与${femaleShenGong}六冲，身体根基相冲。`;
    } else if (shenGongRel === '相刑') {
      badPoints.push('身宫相刑');
      return `身宫${maleShenGong}与${femaleShenGong}相刑，身体根基带刑。`;
    } else {
      return `身宫${maleShenGong}与${femaleShenGong}无冲合，平。`;
    }
  })();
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
