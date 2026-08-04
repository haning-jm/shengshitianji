/**
 * 专业合婚 - 分模块（四）：综合判定（经典匹配上下文、三档断语、性格分析、相处建议）
 *
 * 由 professional.ts 拆分而来（原 L1526-L1858 区域），
 * 对外导出 buildHehunContext / synthesizeJudgment / analyzePersonality / generateAdvice，
 * countShiShen 供 professional-narrative.ts 复用。
 */
import type { BaziChart, WuXing } from '@/shared/bazi/types';
import { calcShiShen } from '@/shared/bazi/ten-gods';
import {
  WUXING_SHENG, WUXING_KE, NAYIN_TABLE, nayinToWuxing,
  YIN_CHA_YANG_CUO, SHI_E_DAI_BAI, BA_BAI_DAYS,
  GUCHEN, GUASU, TAOHUA,
} from '@/shared/bazi/constants';
import { isChong, isSanHe, isLiuHe, isHai, isXing } from '@/shared/bazi/relations';
import { judgeStrength } from './xiyong';
import {
  GAN_HE, BA_ZHUAN, JIU_CHOU, isGanKe, zhiRel,
  checkTianKeDiChong, checkTianHeDiHe,
} from './utils';
import type {
  HehunSynthesisInput, HehunJudgment, HehunVerdict, HehunMatchedItem,
} from './types';
import type {
  HehunMatchContext, PillarRelation, YearSpecial, NayinRelation, GanRelation,
} from '@/shared/classics/hehun-classics';
import { buildVernacularInterpretation } from './professional-narrative';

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
export function countShiShen(chart: BaziChart, targets: string[]): number {
  let count = 0;
  for (const pos of ['year', 'month', 'day', 'time'] as const) {
    const ss = calcShiShen(chart.dayMaster, chart.pillars[pos].gan);
    if (targets.includes(ss)) count++;
  }
  return count;
}

/** 构建 matcher 上下文 */
export function buildHehunContext(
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
export function synthesizeJudgment(ctx: HehunSynthesisInput, matched: HehunMatchedItem[]): HehunJudgment {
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
export function analyzePersonality(maleChart: BaziChart, femaleChart: BaziChart): {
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
export function generateAdvice(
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
