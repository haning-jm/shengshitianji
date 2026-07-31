/**
 * 嫁娶择日 - 推导过程数据结构
 *
 * 为 UI 提供 4 层折叠式过程展示数据，面向不懂命理的用户：
 *   L1 概要（默认展开）：可用性 + 主因 + 婚日干支 + 男女日柱对比
 *   L2 古法逐条判定（默认展开）：所有 RuleVerdict 逐条展示（原典/条件/实际/结论）
 *   L3 四柱比对表（默认折叠）：男女四柱 vs 婚日年月日三柱
 *   L4 时辰吉凶（默认折叠）：12 时辰黄黑道 + 冲克 + 可用标记
 *
 * buildProcessLayers 在 UI 层（DayDetailModalV2）调用，不存入 JiaquDayResult，
 * 避免序列化重复数据。
 */
import { Solar } from 'lunar-javascript';
import type { BaziChart } from '@/shared/bazi/types';
import type { JiaquDayResult } from './types';
import type { RuleVerdict } from './bazi-rules';

/** 单条过程展示项 */
export interface ProcessItem {
  /** 条目标题，如 "阴胎冲婚日" / "年柱" / "子时" */
  label: string;
  /** 判定结果，决定 UI 颜色 */
  verdict?: 'pass' | 'fail' | 'info' | 'good';
  /** 原典出处，如 "《协纪辨方书》卷四十五·嫁娶" */
  source?: string;
  /** 原文条件，如 "婚日地支冲女命阴胎地支者大凶" */
  condition?: string;
  /** 实际匹配，如 "女命阴胎=甲寅，婚日地支=申，寅申冲" */
  fact?: string;
  /** 结论文字，如 "否决（fatal）" / "通过" / "可用" */
  conclusion?: string;
}

/** 过程展示层 */
export interface ProcessLayer {
  /** 层标识 */
  id: 'summary' | 'rules' | 'pillars' | 'hours';
  /** 层标题 */
  title: string;
  /** 默认是否展开 */
  defaultOpen: boolean;
  /** 该层的展示项 */
  items: ProcessItem[];
}

/**
 * 构建 4 层推导过程数据
 *
 * @param day        单日评估结果（含 bazi 字段时 L2/L4 才有内容）
 * @param brideChart 女方八字盘
 * @param groomChart 男方八字盘
 */
export function buildProcessLayers(
  day: JiaquDayResult,
  brideChart: BaziChart,
  groomChart: BaziChart,
): ProcessLayer[] {
  const layers: ProcessLayer[] = [];

  // 婚日 Lunar（用公历年月日构造，时柱按子时占位，仅取年月日三柱）
  const solar = Solar.fromYmd(day.solar.year, day.solar.month, day.solar.day);
  const lunar = solar.getLunar();
  const dayYearGz = lunar.getYearInGanZhiExact();
  const dayMonthGz = lunar.getMonthInGanZhiExact();
  const dayDayGz = lunar.getDayInGanZhi();

  // ===== L1 概要 =====
  const summaryItems: ProcessItem[] = [
    {
      label: '可用性',
      verdict: day.passed ? 'pass' : 'fail',
      conclusion: day.passed ? '可用' : '不可用',
    },
    {
      label: '主因',
      fact: day.blockReasons.length > 0
        ? day.blockReasons.join('；')
        : '诸煞不犯，古法可用',
    },
    {
      label: '婚日干支',
      fact: `年${dayYearGz} 月${dayMonthGz} 日${dayDayGz}`,
    },
    {
      label: '日柱对比',
      fact: `新娘日柱${brideChart.pillars.day.ganZhi}（${brideChart.pillars.day.gan}${brideChart.pillars.day.zhi}） / 新郎日柱${groomChart.pillars.day.ganZhi}（${groomChart.pillars.day.gan}${groomChart.pillars.day.zhi}）`,
    },
  ];
  if (day.bazi) {
    summaryItems.push({
      label: '阴胎/阳气',
      fact: `女命阴胎=${day.bazi.derivation.yinTai} / 男命阳气=${day.bazi.derivation.yangQi}`,
    });
    summaryItems.push({
      label: '夫星/天嗣',
      fact: `夫星=${day.bazi.derivation.fuXingGan || '未推得'} / 天嗣=${day.bazi.derivation.tianSiGan || '未推得'} / 胎元=${day.bazi.derivation.taiYuan}`,
    });
    if (day.bazi.buJiang) {
      summaryItems.push({ label: '不将日', verdict: 'good', conclusion: '符合不将日，嫁娶首选用日' });
    }
  }
  layers.push({ id: 'summary', title: '概要', defaultOpen: true, items: summaryItems });

  // ===== L2 古法逐条判定 =====
  const ruleItems: ProcessItem[] = (day.bazi?.verdicts ?? []).map((v: RuleVerdict) => {
    let verdict: ProcessItem['verdict'] =
      v.verdict === 'pass' ? 'pass' : v.verdict === 'fail' ? 'fail' : 'info';
    // 带夫星/天嗣/生新郎日主 命中吉 → good
    if (v.verdict === 'info' && (v.fact.includes('（吉）') || v.rule === '婚日生新郎日主')) verdict = 'good';
    return {
      label: v.rule,
      verdict,
      source: v.source,
      condition: v.condition,
      fact: v.fact,
      conclusion: v.verdict === 'fail'
        ? `否决（${v.severity ?? 'serious'}）`
        : v.verdict === 'pass' ? '通过' : '信息',
    };
  });
  layers.push({ id: 'rules', title: '古法逐条判定', defaultOpen: true, items: ruleItems });

  // ===== L3 四柱比对表 =====
  const pillarPositions: Array<{ key: 'year' | 'month' | 'day' | 'time'; name: string }> = [
    { key: 'year', name: '年柱' },
    { key: 'month', name: '月柱' },
    { key: 'day', name: '日柱' },
    { key: 'time', name: '时柱' },
  ];
  const weddingGz: Record<string, string> = {
    year: dayYearGz,
    month: dayMonthGz,
    day: dayDayGz,
    time: '行礼时辰定',
  };
  const pillarItems: ProcessItem[] = pillarPositions.map((pos) => ({
    label: pos.name,
    fact: `新娘 ${brideChart.pillars[pos.key].ganZhi} / 新郎 ${groomChart.pillars[pos.key].ganZhi} / 婚日 ${weddingGz[pos.key]}`,
  }));
  layers.push({ id: 'pillars', title: '四柱比对表', defaultOpen: false, items: pillarItems });

  // ===== L4 时辰吉凶 =====
  const hourItems: ProcessItem[] = (day.bazi?.hours ?? []).map((h) => {
    const chongs = [
      h.chongBride ? '冲新娘' : '',
      h.chongGroom ? '冲新郎' : '',
      h.chongYinTai ? '冲阴胎' : '',
      h.chongYangQi ? '冲阳气' : '',
    ].filter(Boolean).join('，');
    const activities: string[] = [];
    if (h.forJieQin) activities.push('接亲');
    if (h.forShangXiaJiao) activities.push('上下轿');
    if (h.forBaiTang) activities.push('拜堂');
    return {
      label: `${h.branch}时`,
      verdict: h.usable ? 'good' : 'fail',
      fact: `${h.tianShenType}·${h.tianShen}｜宜：${h.yi.length ? h.yi.join('、') : '无'}｜忌：${h.ji.length ? h.ji.join('、') : '无'}${chongs ? '｜' + chongs : ''}`,
      conclusion: activities.length > 0 ? `宜：${activities.join('·')}` : '不宜',
    };
  });
  layers.push({ id: 'hours', title: '时辰吉凶', defaultOpen: false, items: hourItems });

  return layers;
}
