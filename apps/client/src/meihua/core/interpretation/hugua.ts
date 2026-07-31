// src/core/meihua/interpretation/hugua.ts
// 互卦推演过程 — 分析中间隐藏因素
// 严格遵循邵雍《梅花易数》原著
//
// 互卦术语正解：
//   体互 = 互卦中与体卦同位（同侧）的经卦，代表自身隐藏因素
//   用互 = 互卦中与用卦同位（同侧）的经卦，代表外事隐藏因素
//   体卦在上卦（动爻1-3）→ 体互=互卦上卦，用互=互卦下卦
//   体卦在下卦（动爻4-6）→ 体互=互卦下卦，用互=互卦上卦
//   生克关系：体互vs体卦（内因），用互vs用卦（外因）

import type { MeiHuaResult } from '../types';
import type { TrigramInfo } from '../foundation/utils';
import { yaoListToTrigram, isSheng, isKe } from '../foundation/utils';

export interface HuGuaResult {
  tiHuWuxing: string;       // 体互五行
  yongHuWuxing: string;     // 用互五行
  tiHuRelation: string;     // 体互与体卦生克关系
  yongHuRelation: string;   // 用互与用卦生克关系
  processJudgment: string;  // 过程中间因素
}

export function analyzeHuGua(result: MeiHuaResult): HuGuaResult {
  const { huYaoList, tiGua, yongGua, movingLine } = result;

  // 互卦下卦 = 本卦 2/3/4 爻（huYaoList[0..2]）
  const huLower = yaoListToTrigram(huYaoList.slice(0, 3));
  // 互卦上卦 = 本卦 3/4/5 爻（huYaoList[3..5]）
  const huUpper = yaoListToTrigram(huYaoList.slice(3, 6));

  // 动爻1-3 → 下卦为用、上卦为体 → 体互=互卦上卦，用互=互卦下卦
  // 动爻4-6 → 上卦为用、下卦为体 → 体互=互卦下卦，用互=互卦上卦
  const tiIsUpper = movingLine >= 1 && movingLine <= 3;
  const tiHu = tiIsUpper ? huUpper : huLower;
  const yongHu = tiIsUpper ? huLower : huUpper;

  const tiHuLabel = tiIsUpper ? '上互（体互）' : '下互（体互）';
  const yongHuLabel = tiIsUpper ? '下互（用互）' : '上互（用互）';

  const tiHuRelation = describeHuRelation(tiHu, tiGua, tiHuLabel);
  // 用互与用卦论生克（外因），非与体卦
  const yongHuRelation = describeHuRelation(yongHu, yongGua, yongHuLabel);

  const processJudgment = buildProcessJudgment(tiHu, tiGua, yongHu, yongGua);

  return {
    tiHuWuxing: tiHu.wuxing,
    yongHuWuxing: yongHu.wuxing,
    tiHuRelation,
    yongHuRelation,
    processJudgment,
  };
}

function describeHuRelation(huGua: TrigramInfo, targetGua: TrigramInfo, label: string): string {
  const huFullName = `${label}（${huGua.name}${huGua.wuxing}）`;
  const targetName = `${targetGua.name}${targetGua.wuxing}`;
  if (isSheng(huGua.wuxing, targetGua.wuxing)) {
    return `${huFullName}生${targetName}，此方有助益`;
  }
  if (isKe(huGua.wuxing, targetGua.wuxing)) {
    return `${huFullName}克${targetName}，此方有阻碍`;
  }
  if (isSheng(targetGua.wuxing, huGua.wuxing)) {
    return `${targetName}生${huFullName}，此方消耗元气`;
  }
  if (isKe(targetGua.wuxing, huGua.wuxing)) {
    return `${targetName}克${huFullName}，此方可控`;
  }
  if (huGua.wuxing === targetGua.wuxing) {
    return `${huFullName}与${targetName}比和，此方和谐`;
  }
  return `${label}关系不明`;
}

function buildProcessJudgment(
  tiHu: TrigramInfo,
  tiGua: TrigramInfo,
  yongHu: TrigramInfo,
  yongGua: TrigramInfo,
): string {
  const tiHuGood = isSheng(tiHu.wuxing, tiGua.wuxing) || tiHu.wuxing === tiGua.wuxing || isKe(tiGua.wuxing, tiHu.wuxing);
  const yongHuGood = isSheng(yongHu.wuxing, yongGua.wuxing) || yongHu.wuxing === yongGua.wuxing || isKe(yongGua.wuxing, yongHu.wuxing);

  if (tiHuGood && yongHuGood) {
    return '内外皆助，过程顺利，暗中有人相助';
  }
  if (!tiHuGood && !yongHuGood) {
    return '内外皆阻，过程坎坷，需防小人暗算';
  }
  if (tiHuGood && !yongHuGood) {
    return '内顺外阻，自身条件有利，但外部环境不佳';
  }
  return '外顺内阻，外部环境有利，但自身条件不足';
}