/**
 * 六爻典籍匹配器
 *
 * 根据卦象状态（用神六亲、旺衰、空亡、动爻、占问主题）
 * 从《增删卜易》论库与《卜筮正宗》诀库中匹配对应断语。
 */

import { JUE_DATA } from './jue-data';
import { LUN_DATA } from './lun-data';
import type {
  HexagramClassicSentence,
  HexagramMatchedSentence,
  HexagramTriggerRule,
  SixMember,
  WangShuai,
} from './types';

export interface HexagramMatchContext {
  sixMember?: SixMember;
  wangShuai?: WangShuai;
  kongWang?: boolean;
  hasMovingYao?: boolean;
  topic?: string;
}

function ruleMatches(ctx: HexagramMatchContext, rule: HexagramTriggerRule): boolean {
  if (rule.sixMember && ctx.sixMember) {
    if (!rule.sixMember.includes(ctx.sixMember)) return false;
  }

  if (rule.wangShuai && ctx.wangShuai) {
    if (!rule.wangShuai.includes(ctx.wangShuai)) return false;
  }

  if (rule.kongWang !== undefined && ctx.kongWang !== undefined) {
    if (rule.kongWang !== ctx.kongWang) return false;
  }

  if (rule.movingYao && rule.movingYao.length > 0) {
    if (!ctx.hasMovingYao) return false;
  }

  if (rule.topic && ctx.topic) {
    if (!rule.topic.some((t) => ctx.topic?.includes(t))) return false;
  }

  return true;
}

function buildKeywordContext(ctx: HexagramMatchContext): string {
  const parts: string[] = [];
  if (ctx.sixMember) parts.push(ctx.sixMember);
  if (ctx.wangShuai) parts.push(ctx.wangShuai);
  if (ctx.kongWang) parts.push('空亡');
  if (ctx.hasMovingYao) parts.push('动爻');
  if (ctx.topic) parts.push(ctx.topic);
  return parts.join(' ');
}

function keywordMatches(ctx: HexagramMatchContext, keywords: string[]): boolean {
  const context = buildKeywordContext(ctx);
  return keywords.some((k) => context.includes(k));
}

function matchSentence(
  sourceTitle: string,
  sourceType: 'lun' | 'jue',
  sentence: HexagramClassicSentence,
  ctx: HexagramMatchContext,
): HexagramMatchedSentence | null {
  if (sentence.triggers) {
    for (const trigger of sentence.triggers) {
      if (ruleMatches(ctx, trigger)) {
        return {
          text: sentence.text,
          sourceTitle,
          sourceType,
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
      sourceType,
      matchedBy: 'keyword',
      risk: sentence.risk,
    };
  }

  return null;
}

export function matchHexagramClassics(ctx: HexagramMatchContext): HexagramMatchedSentence[] {
  const results: HexagramMatchedSentence[] = [];
  const allData = [...LUN_DATA, ...JUE_DATA];

  for (const item of allData) {
    for (const sentence of item.sentences) {
      const matched = matchSentence(item.title, item.type, sentence, ctx);
      if (matched) {
        results.push(matched);
      }
    }
  }

  const order = { rule: 0, keyword: 1 };
  return results.sort((a, b) => order[a.matchedBy] - order[b.matchedBy]);
}
