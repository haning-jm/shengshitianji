/**
 * 专业合婚（传统子平古法）
 *
 * 古法合婚无评分系统、无机械上中下三等。程序仅输出逐柱比对与结构化判定标准，
 * 由用户/师傅凭全局轻重下文字断语。内部 verdict 仅用于 UI 着色兜底，不下结论。
 *
 * 参考：《渊海子平》、《三命通会》
 */
import { buildBaziChart } from '@/shared/bazi/algorithm';
import { computeXiyong } from './xiyong';
import type {
  ProfessionalHehunInput, ProfessionalHehunReport,
  HehunJudgment, HehunVerdict, HehunMatchedItem,
  HehunSynthesisInput,
} from './types';
import { matchHehunClassics } from '@/shared/classics/hehun-classics';
import { countWuxing } from './utils';
import {
  computeYearPillar, computeMonthPillar, computeDayPillar, computeHourPillar,
  computeSpouseStar, analyzeIndividualFoundation, analyzeSpouseStarMutualBenefit,
} from './four-pillars';
import {
  computeXiyongSection, analyzeXiyongComplement, computePillarClash,
  computeDaYun, analyzeDaYunSync, computeExtraPalace,
} from './professional-sections';
import { computeShenSha } from './professional-shensha';
import {
  buildHehunContext, synthesizeJudgment, analyzePersonality, generateAdvice,
} from './professional-synthesis';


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
      type: spouseStar.qiXingStatus.match(/正财|偏财/)?.[0] ?? '',
      pos: spouseStar.qiXingPos === '日支藏' ? 'day' : spouseStar.qiXingPos,
    }
    : null;
  const femaleSpouseStar = spouseStar.fuXingGan
    ? {
      gan: spouseStar.fuXingGan,
      type: spouseStar.fuXingStatus.match(/正官|七杀/)?.[0] ?? '',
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
  const verdict: HehunVerdict = (() => {
    if (level.includes('上等')) {
      return '吉';
    } else if (level.includes('下等')) {
      return '凶';
    } else {
      return '平';
    }
  })();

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
