/**
 * 八字解读文本生成器
 *
 * 将 BaziChart 数据格式化为 AI 可阅读的命理文本，
 * 供 AIChat 组件的 buildPayload 使用。
 */
import type { BaziChart, Pillar, WuXing } from './types';
import { HOUR_BRANCHES } from '@/types/form';

const WUXING_ORDER: WuXing[] = ['木', '火', '土', '金', '水'];

function hourLabel(idx: number): string {
  if (idx === 12) return '晚子';
  if (idx === 0) return '早子';
  const found = HOUR_BRANCHES.find((b) => b.index === idx);
  return found ? found.label : String(idx);
}

function formatPillar(p: Pillar): string {
  const parts = [
    `${p.ganZhi}（${p.gan}${p.ganYinYang}${p.ganWuXing}/${p.zhi}${p.zhiWuXing}）`,
    `天干十神：${p.ganShiShen}`,
    `藏干：${p.hideGan.map((g, i) => `${g}(${p.hideGanShiShen[i]})`).join('、')}`,
    `纳音：${p.naYin}（${p.naYinWuXing}）| 地势：${p.diShi}`,
  ];
  return parts.join('\n');
}

export function generateBaziInterpretation(chart: BaziChart, question?: string): string {
  const lines: string[] = [];
  const { birthInfo, pillars } = chart;

  if (question?.trim()) {
    lines.push('## 所问之事');
    lines.push(question.trim());
    lines.push('');
  }

  lines.push('## 命局概要');
  const genderText = birthInfo.gender === 'male' ? '男命' : '女命';
  lines.push(`**命主** ${genderText} · ${birthInfo.name || '佚名'}`);
  lines.push(`**八字** ${pillars.year.ganZhi} ${pillars.month.ganZhi} ${pillars.day.ganZhi} ${pillars.time.ganZhi}`);
  lines.push(`**日主** ${chart.dayMaster}（${chart.dayMasterYinYang}${chart.dayMasterWuXing}）`);
  lines.push('');

  if (chart.trueSolarTime.enabled) {
    lines.push('## 真太阳时校正');
    lines.push(`出生地经度：东经${chart.trueSolarTime.longitude}°`);
    lines.push(`北京时辰：${hourLabel(chart.trueSolarTime.beijingHourIdx)}时`);
    lines.push(`真太阳时：${chart.trueSolarTime.trueSolarTimeText}（偏移${chart.trueSolarTime.offsetMinutes > 0 ? '+' : ''}${chart.trueSolarTime.offsetMinutes}分钟）`);
    if (chart.trueSolarTime.crossedDay) lines.push('★ 已跨日');
    if (chart.trueSolarTime.beijingHourIdx !== chart.trueSolarTime.trueSolarHourIdx) {
      lines.push(`时辰变更：${hourLabel(chart.trueSolarTime.beijingHourIdx)}时 → ${hourLabel(chart.trueSolarTime.trueSolarHourIdx)}时`);
    }
    lines.push('');
  }

  lines.push('## 四柱详情');
  lines.push(`**年柱** ${formatPillar(pillars.year)}`);
  lines.push(`**月柱** ${formatPillar(pillars.month)}`);
  lines.push(`**日柱** ${formatPillar(pillars.day)}（日主所在）`);
  lines.push(`**时柱** ${formatPillar(pillars.time)}`);
  lines.push('');

  const ys = chart.yongShen;
  const gj = chart.geju;
  if (ys || gj) {
    lines.push('## 格局用神');
    if (gj) lines.push(`**格局** ${gj.primary}${gj.secondary ? ' + ' + gj.secondary : ''}（${gj.reason}）`);
    if (ys) {
      lines.push(`**日主强弱** ${ys.riZhuStrength}`);
      lines.push(`**用神** ${ys.yongShen}（${ys.type}） · **喜神** ${ys.xiShen} · **忌神** ${ys.jiShen} · **仇神** ${ys.chouShen}`);
    }
    lines.push('');
  }

  // 五行统计
  const wxCounts: Record<WuXing, number> = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 };
  const addWx = (wx: WuXing) => { wxCounts[wx] += 1; };
  Object.values(pillars).forEach((p) => { addWx(p.ganWuXing); addWx(p.zhiWuXing); });
  const wxStr = WUXING_ORDER.map((wx) => `${wx}${wxCounts[wx]}`).join('、');
  lines.push(`## 五行力量（四柱八位）`);
  lines.push(wxStr);
  lines.push('');

  // 大运
  if (chart.daYuns.length > 0) {
    lines.push('## 大运');
    const curDaYun = chart.daYuns[chart.currentDaYunIndex];
    if (curDaYun?.ganZhi) {
      lines.push(`**当前大运** 第${chart.currentDaYunIndex}运 · ${curDaYun.ganZhi} · ${curDaYun.startAge}-${curDaYun.endAge}岁（${curDaYun.startYear}-${curDaYun.endYear}年）`);
      if (curDaYun.ganShiShen) lines.push(`天干十神：${curDaYun.ganShiShen} | 地支十神：${curDaYun.zhiShiShen}`);
    }
    lines.push('');
  }

  // 神煞
  if (chart.shenShas.length > 0) {
    lines.push('## 神煞');
    const byPillar: Record<string, string[]> = { year: [], month: [], day: [], time: [] };
    for (const ss of chart.shenShas) {
      byPillar[ss.pillar]?.push(ss.name);
    }
    const pillarLabels: Record<string, string> = { year: '年', month: '月', day: '日', time: '时' };
    for (const [k, arr] of Object.entries(byPillar)) {
      if (arr.length > 0) lines.push(`**${pillarLabels[k]}柱** ${arr.join('、')}`);
    }
    lines.push('');
  }

  // 刑冲克害
  const clashes = chart.clashes;
  if (clashes && clashes.events.length > 0) {
    lines.push('## 刑冲克害');
    for (const e of clashes.events) {
      const sev = e.severity === 'serious' ? '重' : e.severity === 'moderate' ? '中' : '轻';
      lines.push(`- [${sev}] ${e.label}：${e.description}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
