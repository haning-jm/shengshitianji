/**
 * 合婚典籍匹配器
 *
 * 仿 bazi-classics/matcher.ts，针对双人八字比对调整。
 *
 * 匹配逻辑：
 *   - ruleMatches：triggers 数组中任一规则命中即触发；规则内字段 AND，字段内数组 OR
 *   - keywordMatches：退化方案，把 ctx 拼成关键词字符串再 substring 匹配
 *   - rule 优先于 keyword（matchedBy 排序）
 *   - severity=fatal 优先展示，其次 serious，再 good，最后 info
 */
import { YUAN_HAI_LUN_DATA, SAN_MING_LUN_DATA } from './lun-data';
import type {
  HehunClassicSentence,
  HehunMatchedSentence,
  HehunTriggerRule,
  HehunMatchContext,
  HehunSeverity,
} from './types';

// ===== 内部工具 =====

/** 数组交集判断 */
function intersects<T>(arr1: T[] | undefined, arr2: T[] | undefined): boolean {
  if (!arr1 || arr1.length === 0) return false;
  if (!arr2 || arr2.length === 0) return false;
  return arr1.some((x) => arr2.includes(x));
}

/** 单条规则匹配：所有列出字段 AND，字段内数组 OR */
function ruleMatches(ctx: HehunMatchContext, rule: HehunTriggerRule): boolean {
  if (rule.yearZhiRelation && !rule.yearZhiRelation.includes(ctx.relations.yearZhi)) return false;
  if (rule.yearSpecial && !rule.yearSpecial.includes(ctx.relations.yearSpecial)) return false;
  if (rule.monthZhiRelation && !rule.monthZhiRelation.includes(ctx.relations.monthZhi)) return false;
  if (rule.dayZhiRelation && !rule.dayZhiRelation.includes(ctx.relations.dayZhi)) return false;
  if (rule.hourZhiRelation && !rule.hourZhiRelation.includes(ctx.relations.hourZhi)) return false;
  if (rule.yearNayinRelation && !rule.yearNayinRelation.includes(ctx.relations.yearNayin)) return false;
  if (rule.dayGanRelation && !rule.dayGanRelation.includes(ctx.relations.dayGan)) return false;
  if (rule.hasTianKeDiChong !== undefined && rule.hasTianKeDiChong !== ctx.relations.hasTianKeDiChong) return false;
  if (rule.hasTianHeDiHe !== undefined && rule.hasTianHeDiHe !== ctx.relations.hasTianHeDiHe) return false;

  // 配偶星
  if (rule.maleSpouseStarType !== undefined) {
    if (rule.maleSpouseStarType.length === 0) {
      // 空数组表示"不显"
      if (ctx.maleSpouseStar !== null) return false;
    } else {
      if (!ctx.maleSpouseStar || !rule.maleSpouseStarType.includes(ctx.maleSpouseStar.type)) return false;
    }
  }
  if (rule.maleSpouseStarPos !== undefined && ctx.maleSpouseStar) {
    if (!rule.maleSpouseStarPos.includes(ctx.maleSpouseStar.pos)) return false;
  }
  if (rule.femaleSpouseStarType !== undefined) {
    if (rule.femaleSpouseStarType.length === 0) {
      if (ctx.femaleSpouseStar !== null) return false;
    } else {
      if (!ctx.femaleSpouseStar || !rule.femaleSpouseStarType.includes(ctx.femaleSpouseStar.type)) return false;
    }
  }
  if (rule.femaleSpouseStarPos !== undefined && ctx.femaleSpouseStar) {
    if (!rule.femaleSpouseStarPos.includes(ctx.femaleSpouseStar.pos)) return false;
  }

  // 特殊日
  if (rule.maleSpecialDay && !intersects(rule.maleSpecialDay, ctx.maleSpecialDays)) return false;
  if (rule.femaleSpecialDay && !intersects(rule.femaleSpecialDay, ctx.femaleSpecialDays)) return false;

  // 比劫/伤官重重
  if (rule.maleBiJieHeavy !== undefined && rule.maleBiJieHeavy !== (ctx.maleBiJieCount >= 3)) return false;
  if (rule.femaleShangGuanHeavy !== undefined && rule.femaleShangGuanHeavy !== (ctx.femaleShangGuanCount >= 3)) return false;

  // 孤辰寡宿/桃花
  if (rule.maleGucheng !== undefined && rule.maleGucheng !== ctx.maleGucheng) return false;
  if (rule.femaleGuasu !== undefined && rule.femaleGuasu !== ctx.femaleGuasu) return false;
  if (rule.maleTaoHua !== undefined && rule.maleTaoHua !== ctx.maleTaoHua) return false;
  if (rule.femaleTaoHua !== undefined && rule.femaleTaoHua !== ctx.femaleTaoHua) return false;

  return true;
}

/** 把上下文拼成关键词字符串 */
function buildKeywordContext(ctx: HehunMatchContext): string {
  const parts: string[] = [];
  parts.push(`年支${ctx.relations.yearZhi}`);
  parts.push(`日支${ctx.relations.dayZhi}`);
  parts.push(`月支${ctx.relations.monthZhi}`);
  parts.push(`时支${ctx.relations.hourZhi}`);
  parts.push(`纳音${ctx.relations.yearNayin}`);
  parts.push(`日干${ctx.relations.dayGan}`);
  if (ctx.maleSpouseStar) parts.push(`男方${ctx.maleSpouseStar.type}`);
  if (ctx.femaleSpouseStar) parts.push(`女方${ctx.femaleSpouseStar.type}`);
  parts.push(...ctx.maleSpecialDays.map((d) => `男方${d}`));
  parts.push(...ctx.femaleSpecialDays.map((d) => `女方${d}`));
  if (ctx.relations.hasTianKeDiChong) parts.push('天克地冲');
  if (ctx.relations.hasTianHeDiHe) parts.push('天地鸳鸯合');
  if (ctx.maleGucheng) parts.push('男方孤辰');
  if (ctx.femaleGuasu) parts.push('女方寡宿');
  if (ctx.maleTaoHua) parts.push('男方桃花');
  if (ctx.femaleTaoHua) parts.push('女方桃花');
  return parts.join(' ');
}

function keywordMatches(ctx: HehunMatchContext, keywords: string[]): boolean {
  const context = buildKeywordContext(ctx);
  return keywords.some((k) => context.includes(k));
}

/** 单条 sentence 匹配 */
function matchSentence(
  sourceTitle: string,
  source: string,
  sourceDetail: string,
  isPrimary: boolean,
  sentence: HehunClassicSentence,
  ctx: HehunMatchContext,
): HehunMatchedSentence | null {
  if (sentence.triggers && sentence.triggers.length > 0) {
    for (const trigger of sentence.triggers) {
      if (ruleMatches(ctx, trigger)) {
        return {
          text: sentence.text,
          sourceTitle,
          source,
          sourceDetail,
          severity: sentence.severity,
          isPrimary,
          trigger,
          matchedBy: 'rule',
        };
      }
    }
    // triggers 存在但未命中时不回退到关键词（关键词过于宽泛会误匹配）
    return null;
  }
  if (sentence.fallbackKeywords && sentence.fallbackKeywords.length > 0) {
    if (keywordMatches(ctx, sentence.fallbackKeywords)) {
      return {
        text: sentence.text,
        sourceTitle,
        source,
        sourceDetail,
        severity: sentence.severity,
        isPrimary,
        matchedBy: 'keyword',
      };
    }
  }
  return null;
}

// ===== 主匹配函数 =====

const SEVERITY_ORDER: Record<HehunSeverity, number> = {
  fatal: 0, serious: 1, good: 2, info: 3,
};

/**
 * 从所有合婚典籍中匹配与当前双方八字上下文相关的断语
 *
 * @param ctx 双方八字上下文
 * @returns 匹配结果数组，按 severity（fatal 优先）+ matchedBy（rule 优先）排序
 */
export function matchHehunClassics(ctx: HehunMatchContext): HehunMatchedSentence[] {
  const results: HehunMatchedSentence[] = [];
  const allData = [...YUAN_HAI_LUN_DATA, ...SAN_MING_LUN_DATA];

  for (const item of allData) {
    for (const sentence of item.sentences) {
      const matched = matchSentence(
        item.title, item.source, item.sourceDetail, item.isPrimary, sentence, ctx,
      );
      if (matched) results.push(matched);
    }
  }

  return results.sort((a, b) => {
    if (SEVERITY_ORDER[a.severity] !== SEVERITY_ORDER[b.severity]) {
      return SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    }
    const order = { rule: 0, keyword: 1 };
    return order[a.matchedBy] - order[b.matchedBy];
  });
}
