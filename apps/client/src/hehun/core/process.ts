/**
 * 男女合婚 - 精简结果构建
 *
 * 为 UI 婚配结果区提供各层核心结论数据。
 */
import type { ProfessionalHehunReport } from './types';

/** 精简结果条目 */
export interface CondensedLayer {
  id: string;
  title: string;
  summary: string;
  verdict: 'good' | 'fail' | 'info';
}

/** 构建精简合婚结果（各层核心结论，面向婚配结果区展示） */
export function buildCondensedResult(report: ProfessionalHehunReport): CondensedLayer[] {
  const layers: CondensedLayer[] = [];

  // 年柱：纳音 + 天干 + 地支 + 生肖 + 贵人 + 天月德 + 特殊
  const yp = report.yearPillar;
  const yearParts = [yp.nayinJudgment, yp.ganJudgment, yp.zhiJudgment, yp.shengXiaoJudgment];
  if (yp.guiRenJudgment && !yp.guiRenJudgment.includes('未见')) yearParts.push(yp.guiRenJudgment);
  if (yp.tianDeYueDeJudgment && !yp.tianDeYueDeJudgment.includes('未见')) yearParts.push(yp.tianDeYueDeJudgment);
  if (yp.specialJudgment) yearParts.push(yp.specialJudgment);
  const yearVerdict = yp.zhiJudgment.includes('合') || yp.specialJudgment.includes('天地鸳鸯合')
    ? 'good' : 'info';
  layers.push({ id: 'year', title: '年柱', summary: joinParts(yearParts), verdict: yearVerdict });

  // 月柱：提纲 + 天干 + 地支 + 纳音
  const mp = report.monthPillar;
  const monthParts = [mp.tiGangJudgment, mp.ganJudgment, mp.zhiJudgment, mp.nayinJudgment];
  const monthVerdict = mp.zhiJudgment.includes('合')
    ? 'good' : 'info';
  layers.push({ id: 'month', title: '月柱', summary: joinParts(monthParts), verdict: monthVerdict });

  // 日柱：日干 + 日支 + 特殊日 + 纳音 + 藏干 + 配偶星 + 夫妻宫
  const dp = report.dayPillar;
  const dayParts = [dp.ganJudgment, dp.zhiJudgment];
  if (dp.specialDaysJudgment && !dp.specialDaysJudgment.includes('均非特殊凶日')) dayParts.push(dp.specialDaysJudgment);
  dayParts.push(dp.nayinJudgment);
  if (dp.hideGanJudgment && !dp.hideGanJudgment.includes('无合')) dayParts.push(dp.hideGanJudgment);
  dayParts.push(dp.spouseStarJudgment, dp.fuQiGongJudgment);
  const dayVerdict = dp.ganJudgment.includes('合') || dp.zhiJudgment.includes('合')
    ? 'good' : 'info';
  layers.push({ id: 'day', title: '日柱', summary: joinParts(dayParts), verdict: dayVerdict });

  // 时柱：时支 + 时干 + 纳音
  const hp = report.hourPillar;
  const hourParts = [hp.zhiJudgment, hp.ganJudgment, hp.nayinJudgment];
  const hourVerdict = hp.zhiJudgment.includes('合')
    ? 'good' : 'info';
  layers.push({ id: 'hour', title: '时柱', summary: joinParts(hourParts), verdict: hourVerdict });

  // 喜用神：旺衰 + 用神 + 互生 + 忌神
  const xy = report.xiyong;
  const xyParts = [xy.wangShuaiJudgment, xy.yongShenJudgment, xy.huShengJudgment, xy.jiShenJudgment];
  const xyVerdict = xy.yongShenJudgment.includes('高度互补') || xy.wangShuaiJudgment.includes('互补')
    ? 'good' : 'info';
  layers.push({ id: 'xiyong', title: '喜用神', summary: joinParts(xyParts), verdict: xyVerdict });

  // 四柱刑冲合害：逐柱 + 天克地冲 + 天合地合 + 互换 + 统计（过滤良性无冲合项）
  const pl = report.pillars;
  const plParts: string[] = [];
  const pillarJudgments = [pl.yearJudgment, pl.monthJudgment, pl.dayJudgment, pl.hourJudgment];
  const benignPattern = /天干地支[均无冲合]+|无冲无合|无冲合/;
  const hasNonBenign = pillarJudgments.some((j) => !benignPattern.test(j));
  if (hasNonBenign) {
    for (const j of pillarJudgments) {
      if (!benignPattern.test(j)) plParts.push(j);
    }
  }
  if (pl.tianKeDiChong && !pl.tianKeDiChong.includes('无天克地冲')) plParts.push(pl.tianKeDiChong);
  if (pl.tianHeDiHe && !pl.tianHeDiHe.includes('无天地鸳鸯合')) plParts.push(pl.tianHeDiHe);
  if (pl.huHuanJudgment && !pl.huHuanJudgment.includes('无四柱互换')) plParts.push(pl.huHuanJudgment);
  plParts.push(pl.summary);
  const plVerdict = pl.tianHeDiHe.includes('存在')
    ? 'good' as const
    : 'info' as const;
  layers.push({ id: 'pillars', title: '四柱刑冲', summary: joinParts(plParts), verdict: plVerdict });

  // 大运：起运 + 大运干支 + 大运吉凶
  const dy = report.daYun;
  const dyParts = [dy.qiYunJudgment];
  if (dy.daYunGanZhiJudgment && !dy.daYunGanZhiJudgment.includes('数据不足')) dyParts.push(dy.daYunGanZhiJudgment);
  dyParts.push(dy.daYunJiXiongJudgment);
  const dyVerdict = dy.qiYunJudgment.includes('同步') || dy.daYunJiXiongJudgment.includes('均吉')
    ? 'good' : 'info';
  layers.push({ id: 'dayun', title: '大运', summary: joinParts(dyParts), verdict: dyVerdict });

  // 胎元命宫身宫
  const ep = report.extraPalace;
  const epParts = [ep.taiYuanJudgment, ep.mingGongJudgment, ep.shenGongJudgment];
  const epVerdict = ep.taiYuanJudgment.includes('合') || ep.mingGongJudgment.includes('合') || ep.shenGongJudgment.includes('合')
    ? 'good' : 'info';
  layers.push({ id: 'extra', title: '胎元命宫身宫', summary: joinParts(epParts), verdict: epVerdict });

  // 神煞：吉神 + 凶煞逐条列出
  const ss = report.shenSha;
  const ssParts: string[] = [];
  for (const g of ss.goodItems) {
    ssParts.push(`吉·${g.name}（${g.target}：${g.detail}）`);
  }
  for (const b of ss.badItems) {
    ssParts.push(`凶·${b.name}（${b.target}：${b.detail}）`);
  }
  if (ssParts.length === 0) ssParts.push('无特殊神煞');
  const ssVerdict = ss.goodItems.length > ss.badItems.length ? 'good' : 'info';
  layers.push({ id: 'shensha', title: '神煞', summary: ssParts.join('；'), verdict: ssVerdict });

  // 性格分析（信息层，不直接参与婚配吉凶判定）
  const persParts: string[] = [];
  if (report.personality.strengths.length > 0) persParts.push(...report.personality.strengths.map((s) => `优势：${s}`));
  if (report.personality.conflicts.length > 0) persParts.push(...report.personality.conflicts.map((c) => `短板：${c}`));
  const persSummary = persParts.length > 0 ? persParts.join('；') : '无特殊性格分析';
  layers.push({ id: 'personality', title: '性格分析', summary: persSummary, verdict: 'info' });

  // 相处建议（信息层）
  const adviceSummary = report.advice.length > 0 ? report.advice.join('；') : '无特殊建议';
  layers.push({ id: 'advice', title: '相处建议', summary: adviceSummary, verdict: 'info' });

  return layers;
}

/** 拼接多个判断句，统一清理句号/分号 */
function joinParts(parts: string[]): string {
  return parts
    .filter(Boolean)
    .map((p) => p.replace(/。+$/, '').trim())
    .join('；');
}
