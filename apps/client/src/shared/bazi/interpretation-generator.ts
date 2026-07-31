/**
 * 八字解读生成器
 *
 * 将 BaziChart 结构化数据格式化为 AiContent 兼容的命理文本。
 * 铁口直断风格：直陈吉凶，不避讳忌。
 */
import type { BaziChart } from '@/shared/bazi/types';

const PILLAR_LABEL: Record<'year' | 'month' | 'day' | 'time', string> = {
  year: '年柱',
  month: '月柱',
  day: '日柱',
  time: '时柱',
};

export function generateBaziInterpretation(chart: BaziChart, question?: string): string {
  const lines: string[] = [];
  const { pillars, dayMaster, dayMasterWuXing, dayMasterYinYang, geju, yongShen, yunStart, daYuns, currentDaYunIndex, shenShas, clashes } = chart;

  if (question?.trim()) {
    lines.push('## 所问之事');
    lines.push(question.trim());
    lines.push('');
  }

  lines.push('## 命主概要');
  lines.push(`**日主** ${dayMaster}（${dayMasterYinYang}${dayMasterWuXing}）`);
  if (geju) {
    lines.push(`**格局** ${geju.primary}${geju.secondary ? ` · 兼 ${geju.secondary}` : ''}`);
  }
  if (yongShen) {
    lines.push(`**身强弱** ${yongShen.riZhuStrength} · **用神** ${yongShen.yongShen}（${yongShen.type}）`);
  }
  lines.push('');

  lines.push('## 四柱干支');
  (['year', 'month', 'day', 'time'] as const).forEach((pos) => {
    const p = pillars[pos];
    lines.push(`- ${PILLAR_LABEL[pos]} ${p.ganZhi}（${p.naYin}）· 天干 ${p.ganShiShen} · 地支 ${p.hideGanShiShen.join('/')} · ${p.diShi}`);
  });
  lines.push('');

  if (geju || yongShen) {
    lines.push('## 格局用神');
    if (geju) {
      lines.push(`**【格局判定】** ${geju.primary}`);
      lines.push(`月令 ${geju.monthBranch}，藏干 ${geju.monthHideGan.join('、')}，透干 ${geju.transparentGan.length ? geju.transparentGan.join('、') : '无'}`);
      if (geju.reason) lines.push(geju.reason);
    }
    if (yongShen) {
      lines.push(`**【用神判定】** ${yongShen.type}`);
      lines.push(`用神 ${yongShen.yongShen} · 喜神 ${yongShen.xiShen} · 忌神 ${yongShen.jiShen} · 仇神 ${yongShen.chouShen}`);
      if (yongShen.reason) lines.push(yongShen.reason);
    }
    lines.push('');
  }

  lines.push('## 大运流年');
  lines.push(`**起运** ${yunStart.startYear}岁${yunStart.startMonth}月 · ${yunStart.forward ? '顺行' : '逆行'}`);
  const curDaYun = daYuns[currentDaYunIndex];
  if (curDaYun && curDaYun.index > 0) {
    lines.push(`**当前大运** ${curDaYun.ganZhi}（${curDaYun.startAge}-${curDaYun.endAge}岁）`);
    if (curDaYun.ganShiShen && curDaYun.zhiShiShen) {
      lines.push(`天干 ${curDaYun.ganShiShen} · 地支 ${curDaYun.zhiShiShen}`);
    }
  }
  if (chart.currentLiuNian) {
    const ln = chart.currentLiuNian;
    lines.push(`**当前流年** ${ln.ganZhi}（${ln.age}岁）· 天干 ${ln.ganShiShen} · 地支 ${ln.zhiShiShen}`);
  }
  lines.push('');

  if (shenShas.length > 0) {
    lines.push('## 神煞');
    const byCat: Record<string, string[]> = { guiren: [], xiongsha: [], shengwang: [], taohua: [], kongwang: [], other: [] };
    shenShas.forEach((s) => byCat[s.category]?.push(`${s.name}（${PILLAR_LABEL[s.pillar]}）`));
    const catLabel: Record<string, string> = {
      guiren: '贵人', xiongsha: '凶煞', shengwang: '生旺', taohua: '桃花', kongwang: '空亡', other: '其他',
    };
    (Object.keys(byCat)).forEach((cat) => {
      if (byCat[cat].length) lines.push(`- **${catLabel[cat]}** ${byCat[cat].join('、')}`);
    });
    lines.push('');
  }

  if (clashes && clashes.events.length > 0) {
    lines.push('## 刑冲克害');
    clashes.events.forEach((ev) => {
      lines.push(`- ${ev.label}（${ev.pillars.map((p) => PILLAR_LABEL[p]).join('-')}）：${ev.description}`);
    });
    if (clashes.dayPillarClashed) lines.push('**【日支被冲】** 婚姻宫动荡，主婚变之忧。');
    if (clashes.dayPillarHarmed) lines.push('**【日支被害】** 配偶宫受损，感情多舛。');
    lines.push('');
  }

  lines.push('## 胎元命宫身宫');
  lines.push(`**胎元** ${chart.taiYuan} · **命宫** ${chart.mingGong} · **身宫** ${chart.shenGong}`);

  return lines.join('\n');
}
