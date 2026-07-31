// src/core/meihua/interpretation/wangshuai.ts
// 卦气旺衰修正 — 第二优先级断卦
// 严格遵循邵雍《梅花易数》原著《体用总诀》：
//   "体卦虽衰，得互卦生扶，不以全凶论"
//   "用卦虽旺，体卦得令，凶减其半"
//   "体卦逢死，若卦中同党帮扶，尚有转机，不可遽断为绝"

import type { MeiHuaResult } from '../types';
import { yaoListToTrigram, isSheng } from '../foundation/utils';

export interface WangShuaiResult {
  tiStatus: string;
  yongStatus: string;
  adjustedJudgment: string;
}

/** 旺衰等级权重 */
const WANG_LEVEL: Record<string, number> = {
  '旺': 2, '相': 1, '休': 0, '囚': -1, '死': -2,
};

/**
 * 综合卦中帮扶分析（互卦 + 变卦中与体卦同五行/生体者）
 * 党：同五行者为"同党"，生体者为"生党"
 */
function getGuaSupport(result: MeiHuaResult): { huSupport: string; bianSupport: string; hasParty: boolean } {
  const { huYaoList, bianYaoList, tiGua } = result;
  const tiWx = tiGua.wuxing;

  const huSupports: string[] = [];
  if (huYaoList && huYaoList.length >= 6) {
    const huLower = yaoListToTrigram(huYaoList.slice(0, 3));
    const huUpper = yaoListToTrigram(huYaoList.slice(3, 6));
    if (huLower.wuxing === tiWx) huSupports.push(`互下${huLower.name}（${huLower.wuxing}）与体卦比和`);
    else if (isSheng(huLower.wuxing, tiWx)) huSupports.push(`互下${huLower.name}（${huLower.wuxing}）生体卦`);
    if (huUpper.wuxing === tiWx) huSupports.push(`互上${huUpper.name}（${huUpper.wuxing}）与体卦比和`);
    else if (isSheng(huUpper.wuxing, tiWx)) huSupports.push(`互上${huUpper.name}（${huUpper.wuxing}）生体卦`);
  }

  const bianSupports: string[] = [];
  if (bianYaoList && bianYaoList.length >= 6) {
    const bianLower = yaoListToTrigram(bianYaoList.slice(0, 3));
    const bianUpper = yaoListToTrigram(bianYaoList.slice(3, 6));
    if (bianLower.wuxing === tiWx) bianSupports.push(`变下${bianLower.name}（${bianLower.wuxing}）与体卦比和`);
    else if (isSheng(bianLower.wuxing, tiWx)) bianSupports.push(`变下${bianLower.name}（${bianLower.wuxing}）生体卦`);
    if (bianUpper.wuxing === tiWx) bianSupports.push(`变上${bianUpper.name}（${bianUpper.wuxing}）与体卦比和`);
    else if (isSheng(bianUpper.wuxing, tiWx)) bianSupports.push(`变上${bianUpper.name}（${bianUpper.wuxing}）生体卦`);
  }

  // 同党：五行相同者 ≥ 2（含体卦自身），为"党"势
  const allSame = huSupports.filter(s => s.includes('比和')).length + bianSupports.filter(s => s.includes('比和')).length;
  const hasParty = allSame >= 1;

  const huSupport = huSupports.length > 0
    ? `互卦中${huSupports.join('、')}`
    : '';
  const bianSupport = bianSupports.length > 0
    ? `变卦中${bianSupports.join('、')}`
    : '';

  return { huSupport, bianSupport, hasParty };
}

export function analyzeWangShuai(result: MeiHuaResult): WangShuaiResult {
  const tiStatus = result.wangShuaiInfo.tiWangShuai;
  const yongStatus = result.wangShuaiInfo.yongWangShuai;
  const tiLevel = WANG_LEVEL[tiStatus] ?? 0;

  const { huSupport, bianSupport, hasParty } = getGuaSupport(result);

  let tiDesc: string;
  let adjustment: string;

  // —— 体卦旺衰描述 ——
  if (tiStatus === '旺' || tiStatus === '相') {
    tiDesc = `体卦${result.tiGua.name}（${result.tiGua.wuxing}）得${result.yueLing}月令${tiStatus}，根基稳固`;
    if (yongStatus === '死' || yongStatus === '囚') {
      adjustment = '体强用弱，吉者愈吉，凶者减半';
    } else {
      adjustment = '体卦有气，谋事可成，但需防用卦亦旺';
    }
  } else if (tiStatus === '休') {
    tiDesc = `体卦${result.tiGua.name}（${result.tiGua.wuxing}）逢${result.yueLing}月令${tiStatus}，气力稍欠`;
    adjustment = '体卦休气，生扶力度减弱，宜守不宜攻';
  } else if (tiStatus === '囚') {
    tiDesc = `体卦${result.tiGua.name}（${result.tiGua.wuxing}）逢${result.yueLing}月令${tiStatus}，受制于月令`;
    adjustment = '体卦被囚，诸事多阻，静待时运转换';
  } else {
    // 死 — 依《体用总诀》不得遽断为绝
    tiDesc = `体卦${result.tiGua.name}（${result.tiGua.wuxing}）逢${result.yueLing}月令${tiStatus}，气运衰微`;
    adjustment = '体卦逢死地，气运衰微，谋事艰难';
  }

  // —— 卦中帮扶补述 ——
  const supportParts: string[] = [];
  if (huSupport) supportParts.push(huSupport);
  if (bianSupport) supportParts.push(bianSupport);
  if (supportParts.length > 0) {
    tiDesc += `；然${supportParts.join('，')}`;
    if (hasParty && tiLevel < 0) {
      tiDesc += `，卦中${result.tiGua.wuxing}党有根，可补体卦之气`;
      adjustment += '；然卦中同党帮扶，尚存转机，非全无希望';
    } else if (tiLevel < 0) {
      tiDesc += '，可补体卦之气';
      adjustment += '；卦中有生扶，虽衰不孤，尚有斡旋余地';
    }
  }

  // —— 用卦旺衰 ——
  let yongDesc: string;
  if (yongStatus === '旺' || yongStatus === '相') {
    yongDesc = `用卦${result.yongGua.name}（${result.yongGua.wuxing}）得${result.yueLing}月令${yongStatus}，其势正盛`;
    if (tiLevel < 0) {
      adjustment += '；用卦强旺，克制之力倍增，需加倍谨慎';
    }
  } else {
    yongDesc = `用卦${result.yongGua.name}（${result.yongGua.wuxing}）逢${result.yueLing}月令${yongStatus}，其力有限`;
  }

  return { tiStatus: tiDesc, yongStatus: yongDesc, adjustedJudgment: adjustment };
}