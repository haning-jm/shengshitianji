import { JUE_DATA } from './jue-data';
import { LUN_DATA } from './lun-data';
import type { ClassicSentence, MatchedSentence, PalaceName, TriggerRule } from './types';
import type { Palace, ZiweiChart, Star } from '@/core/ziwei/types';

function ruleMatches(_chart: ZiweiChart, palace: Palace, rule: TriggerRule): boolean {
  if (rule.palace && rule.palace !== (palace.name as PalaceName)) return false;
  if (rule.branch !== undefined && rule.branch !== palace.branch) return false;

  const palaceStars = palace.borrowedAllStars && palace.borrowedAllStars.length > 0
    ? palace.borrowedAllStars
    : palace.stars;
  const starNames = palaceStars.map((s) => s.name);

  if (rule.stars && !rule.stars.every((s) => starNames.includes(s))) return false;

  if (rule.brightness) {
    const hasBrightness = palaceStars.some((s) =>
      rule.brightness?.includes(s.brightness ?? 'ping'),
    );
    if (!hasBrightness) return false;
  }

  if (rule.siHua) {
    const hasSiHua = palaceStars.some((s) => s.siHua && rule.siHua?.includes(s.siHua));
    if (!hasSiHua) return false;
  }

  if (rule.sha) {
    const shaNames = palaceStars
      .filter((s) => s.type === 'sha')
      .map((s) => s.name);
    if (!rule.sha.some((s) => shaNames.includes(s))) return false;
  }

  return true;
}

function buildKeywordContext(_chart: ZiweiChart, palace: Palace): string {
  const stars = palace.borrowedAllStars && palace.borrowedAllStars.length > 0
    ? palace.borrowedAllStars
    : palace.stars;
  const starNames = stars.map((s) => s.name).join(' ');
  const brightness = stars
    .map((s) => {
      if (s.brightness === 'miao' || s.brightness === 'wang') return '庙旺';
      if (s.brightness === 'buli' || s.brightness === 'xian') return '落陷';
      return '平稳';
    })
    .join(' ');
  const siHua = stars.map((s) => (s.siHua ? `化${s.siHua}` : '')).join(' ');
  return `${palace.name} ${starNames} ${brightness} ${siHua}`;
}

function keywordMatches(chart: ZiweiChart, palace: Palace, keywords: string[]): boolean {
  const context = buildKeywordContext(chart, palace);
  return keywords.some((k) => context.includes(k));
}

function matchSentence(
  jueTitle: string,
  sentence: ClassicSentence,
  chart: ZiweiChart,
  palace: Palace,
): MatchedSentence | null {
  if (sentence.triggers) {
    for (const trigger of sentence.triggers) {
      if (ruleMatches(chart, palace, trigger)) {
        return {
          text: sentence.text,
          sourceTitle: jueTitle,
          sourceType: 'jue',
          trigger,
          matchedBy: 'rule',
          risk: sentence.risk,
        };
      }
    }
  }

  if (sentence.fallbackKeywords && keywordMatches(chart, palace, sentence.fallbackKeywords)) {
    return {
      text: sentence.text,
      sourceTitle: jueTitle,
      sourceType: 'jue',
      matchedBy: 'keyword',
      risk: sentence.risk,
    };
  }

  return null;
}

export function matchSentences(chart: ZiweiChart, palace: Palace): MatchedSentence[] {
  const palaceName = palace.name as PalaceName;
  const candidates = JUE_DATA.filter(
    (j) => j.palace === palaceName || j.tags.includes('十二宫'),
  );
  const results: MatchedSentence[] = [];

  for (const jue of candidates) {
    for (const sentence of jue.sentences) {
      const matched = matchSentence(jue.title, sentence, chart, palace);
      if (matched) {
        results.push(matched);
      }
    }
  }

  const order = { rule: 0, keyword: 1 };
  return results.sort((a, b) => order[a.matchedBy] - order[b.matchedBy]);
}

export function matchStarSentences(star: Star): MatchedSentence[] {
  const results: MatchedSentence[] = [];
  const keywords = [star.name];

  for (const jue of JUE_DATA) {
    for (const sentence of jue.sentences) {
      if (sentence.fallbackKeywords) {
        if (sentence.fallbackKeywords.some((k) => keywords.includes(k))) {
          results.push({
            text: sentence.text,
            sourceTitle: jue.title,
            sourceType: 'jue',
            matchedBy: 'keyword',
            risk: sentence.risk,
          });
        }
      } else if (sentence.text.includes(star.name)) {
        results.push({
          text: sentence.text,
          sourceTitle: jue.title,
          sourceType: 'jue',
          matchedBy: 'keyword',
          risk: sentence.risk,
        });
      }
    }
  }

  return results;
}

/**
 * 按宫位+出现星曜筛选论库原理句，作为 AI 参考上下文。
 * - 候选：j.palace === palaceName 的论条目
 * - 句子匹配：sentence.triggers 任一满足 → 命中（OR across triggers, AND within each trigger's fields）
 *   * 若 sentence 无 triggers，则按出现星曜做关键词匹配（LUN_DATA 无 fallbackKeywords，故用句文包含星名作匹配）
 * - 返回 MatchedSentence[]，sourceType: 'lun'
 */
export function matchLunSentences(chart: ZiweiChart, palace: Palace): MatchedSentence[] {
  const palaceName = palace.name as PalaceName;
  const candidates = LUN_DATA.filter((l) => l.palace === palaceName);

  const palaceStars = palace.borrowedAllStars && palace.borrowedAllStars.length > 0
    ? palace.borrowedAllStars
    : palace.stars;
  const starNames = palaceStars.map((s) => s.name);

  const results: MatchedSentence[] = [];

  for (const lun of candidates) {
    for (const sentence of lun.sentences) {
      if (sentence.triggers) {
        for (const trigger of sentence.triggers) {
          if (ruleMatches(chart, palace, trigger)) {
            results.push({
              text: sentence.text,
              sourceTitle: lun.title,
              sourceType: 'lun',
              trigger,
              matchedBy: 'rule',
              risk: sentence.risk,
            });
            break; // 一句最多命中一次
          }
        }
      } else if (starNames.length > 0) {
        // 无 triggers 时按"句首是否以该宫出现星曜开头"匹配，避免句文中列举多个星名导致误匹配。
        // 例：命宫星曜为[紫微,贪狼,凤阁]，"左辅土...若府相机昌贪狼武曲会..."句虽含"贪狼"但主语是左辅，不应匹配。
        const startsWithPresentStar = starNames.some((s) => sentence.text.startsWith(s));
        if (startsWithPresentStar) {
          results.push({
            text: sentence.text,
            sourceTitle: lun.title,
            sourceType: 'lun',
            matchedBy: 'keyword',
            risk: sentence.risk,
          });
        }
      }
    }
  }

  const order = { rule: 0, keyword: 1 };
  return results.sort((a, b) => order[a.matchedBy] - order[b.matchedBy]);
}
