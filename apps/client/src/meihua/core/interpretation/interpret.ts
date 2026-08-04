// src/core/meihua/interpretation/interpret.ts
// 综合解卦入口 — 串联四层断卦逻辑
// 严格遵循邵雍《梅花易数》原著

import type { MeiHuaResult, MeiHuaInterpretation } from '../types';
import { analyzeTiYong } from './tiyong';
import { analyzeWangShuai } from './wangshuai';
import { analyzeHuGua } from './hugua';
import { analyzeBianGua } from './biangua';
import { analyzeLeiXiang } from './leixiang';

/**
 * 综合解卦入口
 * 串联四层断卦逻辑，输出完整 MeiHuaInterpretation
 * 
 * 断卦优先级：
 * 1. 体用生克核心吉凶（第一优先级）
 * 2. 卦气旺衰修正（第二优先级）
 * 3. 互卦推演过程
 * 4. 变卦定最终结局
 * 5. 万物类象细节直读
 */
export function interpret(result: MeiHuaResult): MeiHuaInterpretation {
  const tiYongRelation = analyzeTiYong(result.tiGua.wuxing, result.yongGua.wuxing);
  const wangShuaiAdjustment = analyzeWangShuai(result);
  const huGuaAnalysis = analyzeHuGua(result);
  const bianGuaAnalysis = analyzeBianGua(result);
  const leiXiangReading = analyzeLeiXiang(result);
  const comprehensiveJudgment = buildComprehensiveJudgment(
    tiYongRelation,
    wangShuaiAdjustment,
    huGuaAnalysis,
    bianGuaAnalysis,
    leiXiangReading,
    {
      hexagramNames: result.hexagramNames,
      yueLing: result.yueLing,
      tiGua: result.tiGua,
      yongGua: result.yongGua,
    },
  );

  return {
    tiYongRelation,
    wangShuaiAdjustment,
    huGuaAnalysis,
    bianGuaAnalysis,
    leiXiangReading,
    comprehensiveJudgment,
  };
}

/**
 * 综合断语
 * 融合四层分析，去冗余，生成精炼断语
 * 含趋避化解与应期分层，不重复各层已独立展示的细节
 */
function buildComprehensiveJudgment(
  tiYong: ReturnType<typeof analyzeTiYong>,
  wangShuai: ReturnType<typeof analyzeWangShuai>,
  huGua: ReturnType<typeof analyzeHuGua>,
  bianGua: ReturnType<typeof analyzeBianGua>,
  _leiXiang: ReturnType<typeof analyzeLeiXiang>,
  meiHuaResult?: { hexagramNames: { benGua: string; huGua: string; bianGua: string }; yueLing: string; tiGua: { name: string; wuxing: string }; yongGua: { name: string; wuxing: string } },
): string {
  const parts: string[] = [];

  // 总判（一语定乾坤）
  const overall = buildOverallJudgment(tiYong, wangShuai);
  parts.push(`【总判】${overall}`);

  // 趋避化解
  const avoid = buildAvoidAdvice(tiYong, wangShuai, huGua, bianGua);
  if (avoid) parts.push(`【趋避化解】${avoid}`);

  // 应期分层
  if (meiHuaResult) {
    const yingQi = buildLayeredYingQi(meiHuaResult.yueLing, meiHuaResult.tiGua.wuxing, bianGua.yingQi);
    parts.push(`【应期分层】${yingQi}`);
  }

  return parts.join('\n');
}

/** 总判：融合体用+旺衰，一句话定吉凶 */
function buildOverallJudgment(
  tiYong: ReturnType<typeof analyzeTiYong>,
  wangShuai: ReturnType<typeof analyzeWangShuai>,
): string {
  const isGood = tiYong.judgment === '大吉' || tiYong.judgment === '中吉';
  const isBad = tiYong.judgment === '大凶' || tiYong.judgment === '损耗';
  const adjGood = wangShuai.adjustedJudgment.includes('吉者愈吉') || wangShuai.adjustedJudgment.includes('体强');
  const adjBad = wangShuai.adjustedJudgment.includes('需加倍谨慎') || wangShuai.adjustedJudgment.includes('谋事艰难');

  if (isGood && adjGood) return '体用得位，卦气得时，大事可谋，小事必成';
  if (isGood && adjBad) return '体用虽吉，然卦气不济，谋事可成但需待时，不宜急进';
  if (isBad && adjGood) return '体用失位，幸卦气得时，凶中有救，宜守不宜攻';
  if (isBad && adjBad) return '体用失位，卦气又衰，大事勿为，小事谨慎，宜静待时运转换';
  return '体用平顺，卦气中和，谋事可成，但需步步为营';
}

/** 趋避化解建议 — 依体用/旺衰/互卦/变卦综合给出具体建议 */
function buildAvoidAdvice(
  tiYong: ReturnType<typeof analyzeTiYong>,
  wangShuai: ReturnType<typeof analyzeWangShuai>,
  huGua: ReturnType<typeof analyzeHuGua>,
  bianGua: ReturnType<typeof analyzeBianGua>,
): string {
  const advices: string[] = [];

  // 体用层面
  if (tiYong.judgment === '大凶') {
    advices.push('体用大凶，大事勿为，宜静不宜动，切勿强求冒进');
  } else if (tiYong.judgment === '损耗') {
    advices.push('体生用泄气，付出多而回报少，宜节制投入，守住根本');
  } else if (tiYong.judgment === '大吉') {
    advices.push('体用得位，宜顺势而为，把握时机主动出击');
  } else if (tiYong.judgment === '中吉') {
    advices.push('体克用可成，但需亲力亲为，不可假手他人');
  }

  // 旺衰层面
  if (wangShuai.adjustedJudgment.includes('宜守')) {
    advices.push('卦气不足，宜保守经营，暂缓扩张，静待时运转换');
  }
  if (wangShuai.adjustedJudgment.includes('同党帮扶')) {
    advices.push('卦中同党有根，可借同道之力，寻同五行属性之人为助');
  }

  // 互卦层面
  if (huGua.processJudgment.includes('阻') || huGua.processJudgment.includes('小人')) {
    advices.push('过程多阻，谨防小人暗算，宜低调行事，重要决策留书面凭证');
  }
  if (huGua.processJudgment.includes('助') || huGua.processJudgment.includes('顺')) {
    advices.push('过程有贵人暗助，可主动拜访长辈或上级，借力而行');
  }

  // 变卦层面
  if (bianGua.outcomeJudgment.includes('不佳') || bianGua.outcomeJudgment.includes('退步')) {
    advices.push('结局有险，宜早做退步打算，预留后路，切忌孤注一掷');
  }
  if (bianGua.outcomeJudgment.includes('圆满') || bianGua.outcomeJudgment.includes('皆成')) {
    advices.push('结局向好，稳健推进即可，但不可因顺境而松懈');
  }

  return advices.join('；');
}

/** 应期分层 */
function buildLayeredYingQi(yueLing: string, tiWuxing: string, baseYingQi: string): string {
  const seasonMap: Record<string, string> = {
    '寅': '春', '卯': '春', '辰': '春末',
    '巳': '夏', '午': '夏', '未': '夏末',
    '申': '秋', '酉': '秋', '戌': '秋末',
    '亥': '冬', '子': '冬', '丑': '冬末',
  };
  const currentSeason = seasonMap[yueLing] || '未知';

  const wuxingMonthMap: Record<string, string> = {
    '木': '寅卯月（正月、二月）',
    '火': '巳午月（四月、五月）',
    '金': '申酉月（七月、八月）',
    '水': '亥子月（十月、十一月）',
    '土': '辰戌丑未月（三、六、九、十二月）',
  };

  const lines: string[] = [];
  lines.push(`当前月令：${yueLing}月（${currentSeason}）`);
  lines.push(`体卦${tiWuxing}旺月：${wuxingMonthMap[tiWuxing] || '未定'}，届时体卦得令，谋事最宜`);
  lines.push(`远期应期：${baseYingQi}`);

  return lines.join('；');
}

// 导出各层分析函数（供单独调用）
export { analyzeTiYong } from './tiyong';
export { analyzeWangShuai } from './wangshuai';
export { analyzeHuGua } from './hugua';
export { analyzeBianGua } from './biangua';
export { analyzeLeiXiang } from './leixiang';

// 导出类型
export type { TiYongResult } from './tiyong';
export type { WangShuaiResult } from './wangshuai';
export type { HuGuaResult } from './hugua';
export type { BianGuaResult } from './biangua';
export type { LeiXiangResult } from './leixiang';
