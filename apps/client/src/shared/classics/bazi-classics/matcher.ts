/**
 * 子平八字典籍匹配器
 *
 * 仿照 hexagram-classics/matcher.ts 实现，针对子平八字多维上下文调整。
 *
 * 匹配逻辑：
 *   - ruleMatches：triggers 数组中任一规则命中即触发；规则内字段 AND，字段内数组 OR
 *   - keywordMatches：退化方案，把 ctx 拼成关键词字符串再 substring 匹配
 *   - rule 优先于 keyword（matchedBy 排序）
 *   - risk=true 的命中优先展示（凶优先）
 */
import { JUE_DATA } from './jue-data';
import { LUN_DATA } from './lun-data';
import type {
  BaziClassicSentence,
  BaziMatchedSentence,
  BaziTriggerRule,
} from './types';

// ===== 上下文与匹配 =====

export interface BaziMatchContext {
  /** 主题（婚姻/财运/事业/健康/六亲/大运流年） */
  theme?: import('@/shared/bazi/duanshi').DuanYuTheme;
  /** 日主天干（如"丙"） */
  dayMaster?: string;
  /** 日主五行 */
  dayMasterWx?: import('@/shared/bazi/types').WuXing;
  /** 格局 */
  geju?: import('@/shared/bazi/types').GejuCategory;
  /** 日主强弱 */
  riZhuStrength?: import('@/shared/bazi/types').RiZhuStrength;
  /** 用神五行 */
  yongShen?: import('@/shared/bazi/types').WuXing;
  /** 命局所带神煞名（与 BaziChart.shenShas[].name 对齐） */
  shenshas?: string[];
  /** 刑冲克害关键词（如["日支被冲","子午冲"]） */
  clashes?: string[];
  /** 涉及柱位 */
  pillars?: import('@/shared/bazi/types').PillarPosition[];
  /** 用户问题文本（关键词兜底） */
  topic?: string;
}

// ===== 内部工具 =====

/** 数组交集判断：arr1 中任一元素在 arr2 中存在即返回 true */
function intersects<T>(arr1: T[] | undefined, arr2: T[] | undefined): boolean {
  if (!arr1 || arr1.length === 0) return false;
  if (!arr2 || arr2.length === 0) return false;
  return arr1.some((x) => arr2.includes(x));
}

/** 单条规则匹配：所有列出字段 AND，字段内数组 OR */
function ruleMatches(ctx: BaziMatchContext, rule: BaziTriggerRule): boolean {
  if (rule.theme && ctx.theme) {
    if (!rule.theme.includes(ctx.theme)) return false;
  }
  if (rule.dayMasterWx && ctx.dayMasterWx) {
    if (!rule.dayMasterWx.includes(ctx.dayMasterWx)) return false;
  }
  if (rule.geju && ctx.geju) {
    if (!rule.geju.includes(ctx.geju)) return false;
  }
  if (rule.riZhuStrength && ctx.riZhuStrength) {
    if (!rule.riZhuStrength.includes(ctx.riZhuStrength)) return false;
  }
  if (rule.yongShen && ctx.yongShen) {
    if (!rule.yongShen.includes(ctx.yongShen)) return false;
  }
  if (rule.shenshas && rule.shenshas.length > 0) {
    if (!intersects(rule.shenshas, ctx.shenshas)) return false;
  }
  if (rule.clashes && rule.clashes.length > 0) {
    if (!intersects(rule.clashes, ctx.clashes)) return false;
  }
  if (rule.pillars && rule.pillars.length > 0) {
    if (!intersects(rule.pillars, ctx.pillars)) return false;
  }
  return true;
}

/** 把上下文拼成关键词字符串，供 substring 匹配 */
function buildKeywordContext(ctx: BaziMatchContext): string {
  const parts: string[] = [];
  if (ctx.theme) parts.push(ctx.theme);
  if (ctx.dayMaster) parts.push(ctx.dayMaster);
  if (ctx.dayMasterWx) parts.push(ctx.dayMasterWx);
  if (ctx.geju) parts.push(ctx.geju);
  if (ctx.riZhuStrength) parts.push(ctx.riZhuStrength);
  if (ctx.yongShen) parts.push(`用神${ctx.yongShen}`);
  if (ctx.shenshas && ctx.shenshas.length > 0) parts.push(ctx.shenshas.join(' '));
  if (ctx.clashes && ctx.clashes.length > 0) parts.push(ctx.clashes.join(' '));
  if (ctx.pillars && ctx.pillars.length > 0) {
    const labelMap: Record<string, string> = { year: '年柱', month: '月柱', day: '日柱', time: '时柱' };
    parts.push(ctx.pillars.map((p) => labelMap[p]).join(' '));
  }
  if (ctx.topic) parts.push(ctx.topic);
  return parts.join(' ');
}

function keywordMatches(ctx: BaziMatchContext, keywords: string[]): boolean {
  const context = buildKeywordContext(ctx);
  return keywords.some((k) => context.includes(k));
}

/** 单条 sentence 匹配 */
function matchSentence(
  sourceTitle: string,
  source: string,
  sourceType: 'lun' | 'jue',
  sentence: BaziClassicSentence,
  ctx: BaziMatchContext,
): BaziMatchedSentence | null {
  // 优先 rule 匹配
  if (sentence.triggers && sentence.triggers.length > 0) {
    for (const trigger of sentence.triggers) {
      if (ruleMatches(ctx, trigger)) {
        return {
          text: sentence.text,
          sourceTitle,
          source,
          sourceType,
          trigger,
          matchedBy: 'rule',
          risk: sentence.risk,
        };
      }
    }
  }

  // 退化 keyword 匹配
  if (sentence.fallbackKeywords && sentence.fallbackKeywords.length > 0) {
    if (keywordMatches(ctx, sentence.fallbackKeywords)) {
      return {
        text: sentence.text,
        sourceTitle,
        source,
        sourceType,
        matchedBy: 'keyword',
        risk: sentence.risk,
      };
    }
  }

  return null;
}

// ===== 主匹配函数 =====

/**
 * 从所有典籍（lun + jue）中匹配与当前命局上下文相关的断语
 *
 * @param ctx 命局上下文（theme/dayMasterWx/geju/riZhuStrength/yongShen/shenshas/clashes/pillars/topic）
 * @returns 匹配结果数组，按 rule 优先 + risk 优先排序
 */
export function matchBaziClassics(ctx: BaziMatchContext): BaziMatchedSentence[] {
  const results: BaziMatchedSentence[] = [];
  const allData = [...LUN_DATA, ...JUE_DATA];

  for (const item of allData) {
    for (const sentence of item.sentences) {
      const matched = matchSentence(item.title, item.source, item.type, sentence, ctx);
      if (matched) {
        results.push(matched);
      }
    }
  }

  // 排序：rule 优先于 keyword；同匹配方式内 risk=true 优先
  const order = { rule: 0, keyword: 1 };
  return results.sort((a, b) => {
    if (order[a.matchedBy] !== order[b.matchedBy]) {
      return order[a.matchedBy] - order[b.matchedBy];
    }
    // 同匹配方式内，risk 优先（risk=true 排前面）
    const aRisk = a.risk ? 0 : 1;
    const bRisk = b.risk ? 0 : 1;
    return aRisk - bRisk;
  });
}
