// src/core/meihua/interpretation/biangua.ts
// 变卦定最终结局 — 判断最终结果和应期
// 严格遵循邵雍《梅花易数》原著
//
// 变卦语序：下卦在前（根基）、上卦在后（表象），自下而上

import type { MeiHuaResult } from '../types';
import type { TrigramInfo } from '../foundation/utils';
import { yaoListToTrigram, isSheng, isKe } from '../foundation/utils';

export interface BianGuaResult {
  finalRelation: string;     // 变卦与体卦关系（下卦在前，上卦在后）
  outcomeJudgment: string;   // 最终结局
  yingQi: string;            // 应期判断
}

/** 五行对应旺月旺年 */
const WUXING_YINGQI: Record<string, { months: string; years: string }> = {
  '木': { months: '寅、卯月（正月、二月）', years: '寅、卯年' },
  '火': { months: '巳、午月（四月、五月）', years: '巳、午年' },
  '金': { months: '申、酉月（七月、八月）', years: '申、酉年' },
  '水': { months: '亥、子月（十月、十一月）', years: '亥、子年' },
  '土': { months: '辰、戌、丑、未月（三、六、九、十二月）', years: '辰、戌、丑、未年' },
};

export function analyzeBianGua(result: MeiHuaResult): BianGuaResult {
  const { bianYaoList, tiGua, hexagramNames } = result;

  const bianLower = yaoListToTrigram(bianYaoList.slice(0, 3));
  const bianUpper = yaoListToTrigram(bianYaoList.slice(3, 6));

  // 语序：下卦在前（根基），上卦在后（表象）
  const lowerRelation = describeResultRelation(bianLower, tiGua, '下卦');
  const upperRelation = describeResultRelation(bianUpper, tiGua, '上卦');

  const bianName = hexagramNames.bianGua;

  const outcomeJudgment = buildOutcomeJudgment(bianLower, bianUpper, tiGua, bianName);
  const yingQi = buildYingQi(bianLower, bianUpper, tiGua);

  return {
    finalRelation: `${lowerRelation}；${upperRelation}`,
    outcomeJudgment,
    yingQi,
  };
}

function describeResultRelation(from: TrigramInfo, to: TrigramInfo, label: string): string {
  const guaLabel = label === '上卦' ? '变卦上卦' : '变卦下卦';
  if (isSheng(from.wuxing, to.wuxing)) {
    return `${guaLabel}（${from.name}${from.wuxing}）生体卦（${to.name}${to.wuxing}），${label}有利`;
  }
  if (isKe(from.wuxing, to.wuxing)) {
    return `${guaLabel}（${from.name}${from.wuxing}）克体卦（${to.name}${to.wuxing}），${label}不利`;
  }
  if (isSheng(to.wuxing, from.wuxing)) {
    return `体卦（${to.name}${to.wuxing}）生${guaLabel}（${from.name}${from.wuxing}），${label}消耗`;
  }
  if (isKe(to.wuxing, from.wuxing)) {
    return `体卦（${to.name}${to.wuxing}）克${guaLabel}（${from.name}${from.wuxing}），${label}可控`;
  }
  if (from.wuxing === to.wuxing) {
    return `${guaLabel}（${from.name}${from.wuxing}）与体卦（${to.name}${to.wuxing}）比和，${label}平稳`;
  }
  return `${label}关系不明`;
}

function buildOutcomeJudgment(
  lower: TrigramInfo,
  upper: TrigramInfo,
  tiGua: TrigramInfo,
  bianName: string,
): string {
  const uSheng = isSheng(upper.wuxing, tiGua.wuxing);
  const lSheng = isSheng(lower.wuxing, tiGua.wuxing);
  const uKe = isKe(upper.wuxing, tiGua.wuxing);
  const lKe = isKe(lower.wuxing, tiGua.wuxing);
  const uBiHe = upper.wuxing === tiGua.wuxing;
  const lBiHe = lower.wuxing === tiGua.wuxing;
  const uXie = isSheng(tiGua.wuxing, upper.wuxing);
  const lXie = isSheng(tiGua.wuxing, lower.wuxing);
  const uKong = isKe(tiGua.wuxing, upper.wuxing);
  const lKong = isKe(tiGua.wuxing, lower.wuxing);

  // 上下皆生
  if (uSheng && lSheng) return `变卦「${bianName}」上下皆生体，结局圆满，所求皆成`;
  // 上下皆克
  if (uKe && lKe) return `变卦「${bianName}」上下皆克体，结局不佳，宜早做退步打算`;
  // 上生下克
  if (uSheng && lKe) return `变卦「${bianName}」上生而下克，外顺内阻，表面有利但根基不稳`;
  // 下生上克
  if (lSheng && uKe) return `变卦「${bianName}」下生而上克，内稳外阻，自身根基固但外部不利`;
  // 上生下比和
  if (uSheng && lBiHe) return `变卦「${bianName}」上生下比和，外顺内稳，步步为营可得善果`;
  // 下生上比和
  if (lSheng && uBiHe) return `变卦「${bianName}」下生上比和，内固外平，根基稳固但外势平平`;
  // 上克下比和
  if (uKe && lBiHe) return `变卦「${bianName}」上克下比和，外阻内稳，根基尚可但外势不利`;
  // 下克上比和
  if (lKe && uBiHe) return `变卦「${bianName}」下克上比和，内阻外平，内部不稳但外势尚可`;
  // 上下皆比和
  if (uBiHe && lBiHe) return `变卦「${bianName}」上下皆与体卦比和，结局平稳，无大起大落`;
  // 上比和
  if (uBiHe) return `变卦「${bianName}」上比和下${lKe ? '克' : lXie ? '泄' : lKong ? '受制' : '不助'}，外平内阻，表面平稳但根基有患`;
  // 下比和
  if (lBiHe) return `变卦「${bianName}」下比和上${uKe ? '克' : uXie ? '泄' : uKong ? '受制' : '不助'}，内稳外不利，根基稳固但外势受阻`;
  // 上生
  if (uSheng) return `变卦「${bianName}」上生而下不助，外有助力但根基不足`;
  // 下生
  if (lSheng) return `变卦「${bianName}」下生而上不助，根基稳固但外援不足`;
  // 上克
  if (uKe) return `变卦「${bianName}」上克而下不助，外势不利，根基亦不足恃`;
  // 下克
  if (lKe) return `变卦「${bianName}」下克而上不助，根基动摇，外势亦难倚仗`;
  // 上泄
  if (uXie) return `变卦「${bianName}」上泄体卦之气，外事消耗，结局劳而少功`;
  // 下泄
  if (lXie) return `变卦「${bianName}」下泄体卦之气，内耗过多，根基受损`;
  // 上控
  if (uKong) return `变卦「${bianName}」上卦受制于体，外势可控但需费心力`;
  // 下控
  if (lKong) return `变卦「${bianName}」下卦受制于体，根基可控但需费心力`;

  return `变卦「${bianName}」与体卦交杂，结局复杂，需综合判断`;
}

function buildYingQi(
  lower: TrigramInfo,
  upper: TrigramInfo,
  tiGua: TrigramInfo,
): string {
  const tiYingQi = WUXING_YINGQI[tiGua.wuxing];
  const tiPart = tiYingQi
    ? `体卦${tiGua.name}属${tiGua.wuxing}，旺于${tiYingQi.months}（${tiYingQi.years}）`
    : '';

  // 若变卦有生体之卦，取其旺月为近期应期
  const shengParts: string[] = [];
  if (isSheng(lower.wuxing, tiGua.wuxing)) {
    const info = WUXING_YINGQI[lower.wuxing];
    if (info) shengParts.push(`下卦${lower.name}（${lower.wuxing}）生体，应于${info.months}`);
  }
  if (isSheng(upper.wuxing, tiGua.wuxing)) {
    const info = WUXING_YINGQI[upper.wuxing];
    if (info) shengParts.push(`上卦${upper.name}（${upper.wuxing}）生体，应于${info.months}`);
  }
  // 若变卦有克体之卦，取其受克之月为避期
  const keParts: string[] = [];
  if (isKe(lower.wuxing, tiGua.wuxing)) {
    const info = WUXING_YINGQI[lower.wuxing];
    if (info) keParts.push(`下卦${lower.name}（${lower.wuxing}）克体，${info.months}当避`);
  }
  if (isKe(upper.wuxing, tiGua.wuxing)) {
    const info = WUXING_YINGQI[upper.wuxing];
    if (info) keParts.push(`上卦${upper.name}（${upper.wuxing}）克体，${info.months}当避`);
  }

  const parts: string[] = [];
  if (tiPart) parts.push(tiPart);
  if (shengParts.length > 0) parts.push(`生体应期：${shengParts.join('；')}`);
  if (keParts.length > 0) parts.push(`克体避期：${keParts.join('；')}`);

  return parts.length > 0 ? parts.join('；') : '应期未定';
}