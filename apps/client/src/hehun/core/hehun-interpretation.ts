/**
 * 合婚解读生成器
 *
 * 将 ProfessionalHehunReport 结构化数据格式化为 AiContent 兼容的命理文本。
 * 依据四柱配合、喜用神、大运同步，铁口直断。
 */
import type { ProfessionalHehunReport } from '@/hehun/core/types';

export function generateHehunInterpretation(report: ProfessionalHehunReport, question?: string): string {
  const lines: string[] = [];
  const { maleChart, femaleChart, judgment, yearPillar, monthPillar, dayPillar, hourPillar, xiyong, daYun, advice } = report;

  if (question?.trim()) {
    lines.push('## 所问之事');
    lines.push(question.trim());
    lines.push('');
  }

  lines.push('## 合婚概要');
  lines.push(`**乾造日主** ${maleChart.dayMaster}（${maleChart.dayMasterYinYang}${maleChart.dayMasterWuXing}）`);
  lines.push(`**坤造日主** ${femaleChart.dayMaster}（${femaleChart.dayMasterYinYang}${femaleChart.dayMasterWuXing}）`);
  if (judgment?.summary) lines.push(`**综合断语** ${judgment.summary}`);
  lines.push('');

  lines.push('## 四柱配合');
  if (yearPillar?.narrative) {
    lines.push(`**【年柱】** ${yearPillar.narrative}`);
  }
  if (monthPillar?.narrative) {
    lines.push(`**【月柱】** ${monthPillar.narrative}`);
  }
  if (dayPillar?.narrative) {
    lines.push(`**【日柱】** ${dayPillar.narrative}`);
  }
  if (hourPillar?.narrative) {
    lines.push(`**【时柱】** ${hourPillar.narrative}`);
  }
  lines.push('');

  if (xiyong?.narrative) {
    lines.push('## 喜用神配合');
    lines.push(xiyong.narrative);
    lines.push('');
  }

  if (daYun?.narrative) {
    lines.push('## 大运同步');
    lines.push(daYun.narrative);
    lines.push('');
  }

  if (advice && advice.length > 0) {
    lines.push('## 合婚建议');
    advice.forEach((a) => lines.push(`- ${a}`));
    lines.push('');
  }

  lines.push('## 断语总纲');
  lines.push('合婚之法，首重日柱相生相合，次看四柱干支互补，再察喜用神是否相济，大运是否同步。日柱相冲相刑，婚姻难久；喜用互补，则百年好合。');

  return lines.join('\n');
}
