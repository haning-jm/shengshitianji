/**
 * 梅花易数典籍匹配器
 *
 * 根据起卦状态（体用关系、卦象、四季旺衰、占问主题）
 * 从《梅花易数》论库中匹配对应断语。
 *
 * 古法体用派典籍库，通过 school 字段匹配。
 */

import { LUN_DATA } from './lun-data';
import type {
  MeihuaClassicSentence,
  MeihuaMatchedSentence,
  MeihuaSchool,
  MeihuaTriggerRule,
  MeihuaClassicText,
  TiYongRelation,
  WangShuai,
} from './types';

export interface MeihuaMatchContext {
  school?: MeihuaSchool;
  relation?: TiYongRelation;
  wangShuai?: WangShuai;
  trigram?: string;
  topic?: string;
}

function ruleMatches(ctx: MeihuaMatchContext, rule: MeihuaTriggerRule): boolean {
  if (rule.school && ctx.school) {
    if (!rule.school.includes(ctx.school)) return false;
  }

  if (rule.relation && ctx.relation) {
    if (!rule.relation.includes(ctx.relation)) return false;
  }

  if (rule.wangShuai && ctx.wangShuai) {
    if (!rule.wangShuai.includes(ctx.wangShuai)) return false;
  }

  if (rule.trigram && ctx.trigram) {
    if (!rule.trigram.includes(ctx.trigram)) return false;
  }

  if (rule.topic && ctx.topic) {
    if (!rule.topic.some((t) => ctx.topic?.includes(t))) return false;
  }

  return true;
}

function buildKeywordContext(ctx: MeihuaMatchContext): string {
  const parts: string[] = [];
  if (ctx.school) parts.push(ctx.school);
  if (ctx.relation) parts.push(ctx.relation);
  if (ctx.wangShuai) parts.push(ctx.wangShuai);
  if (ctx.trigram) parts.push(ctx.trigram);
  if (ctx.topic) parts.push(ctx.topic);
  return parts.join(' ');
}

function keywordMatches(ctx: MeihuaMatchContext, keywords: string[]): boolean {
  const context = buildKeywordContext(ctx);
  return keywords.some((k) => context.includes(k));
}

function matchSentence(
  sourceTitle: string,
  sourceCategory: MeihuaClassicText['category'],
  sentence: MeihuaClassicSentence,
  ctx: MeihuaMatchContext,
): MeihuaMatchedSentence | null {
  if (sentence.triggers) {
    for (const trigger of sentence.triggers) {
      if (ruleMatches(ctx, trigger)) {
        return {
          text: sentence.text,
          sourceTitle,
          sourceCategory,
          trigger,
          matchedBy: 'rule',
          risk: sentence.risk,
        };
      }
    }
  }

  if (sentence.fallbackKeywords && keywordMatches(ctx, sentence.fallbackKeywords)) {
    return {
      text: sentence.text,
      sourceTitle,
      sourceCategory,
      matchedBy: 'keyword',
      risk: sentence.risk,
    };
  }

  return null;
}

export function matchMeihuaClassics(ctx: MeihuaMatchContext): MeihuaMatchedSentence[] {
  const results: MeihuaMatchedSentence[] = [];

  for (const item of LUN_DATA) {
    for (const sentence of item.sentences) {
      const matched = matchSentence(item.title, item.category, sentence, ctx);
      if (matched) {
        results.push(matched);
      }
    }
  }

  const order = { rule: 0, keyword: 1 };
  return results.sort((a, b) => order[a.matchedBy] - order[b.matchedBy]);
}
