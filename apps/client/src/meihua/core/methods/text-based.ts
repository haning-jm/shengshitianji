// src/core/meihua/methods/text-based.ts
// 大类3：文字字占（2种）
// 1) 单字笔画起卦  2) 多字分段起卦
// 严格按古籍笔画、字数平分规则

import type { MeiHuaResult } from '../types';
import {
  numToTrigram,
  calcMovingLine,
  buildMeiHuaResult,
  getCurrentYueLingInfo,
} from '../foundation/utils';
import { getStrokeCount } from '../foundation/hanzi-strokes';
import type { TextBasedParams } from './types';

/**
 * 单字笔画起卦
 * 上卦 = 左半笔画 % 8
 * 下卦 = 右半笔画 % 8
 * 动爻 = 总笔画 % 6
 */
export function divineBySingleChar(params: TextBasedParams): MeiHuaResult {
  const { text } = params;
  const char = text.trim().charAt(0);
  const totalStrokes = getStrokeCount(char) || 1;
  const log: string[] = [];

  // 左右结构拆分：左半≈总笔画/2取整，右半=总笔画-左半
  const leftStrokes = Math.floor(totalStrokes / 2);
  const rightStrokes = totalStrokes - leftStrokes;

  const upper = numToTrigram(leftStrokes);
  log.push(`单字"${char}"总笔画${totalStrokes}画，左半${leftStrokes}画，右半${rightStrokes}画`);
  log.push(`上卦计算：左半${leftStrokes} % 8 = ${leftStrokes % 8 || 8} → ${upper.name}卦`);

  const lower = numToTrigram(rightStrokes);
  log.push(`下卦计算：右半${rightStrokes} % 8 = ${rightStrokes % 8 || 8} → ${lower.name}卦`);

  const moving = calcMovingLine(totalStrokes);
  log.push(`动爻计算：总笔画${totalStrokes} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '单字笔画起卦',
    methodId: 'single-character', yueLing, season, originalInput: char,
  });
}

/**
 * 多字分段起卦
 * 偶数平分前后，奇数前半少1
 * 上卦 = 前半字数 % 8
 * 下卦 = 后半字数 % 8
 * 动爻 = 总字数 % 6
 */
export function divineByMultiChar(params: TextBasedParams): MeiHuaResult {
  const { text } = params;
  const chars = [...text.trim()].filter((c) => c.trim());
  const totalCount = chars.length;
  const log: string[] = [];

  // 分段：偶数平分，奇数前半少1
  let firstHalf: number;
  let secondHalf: number;
  if (totalCount % 2 === 0) {
    firstHalf = totalCount / 2;
    secondHalf = totalCount / 2;
  } else {
    firstHalf = Math.floor(totalCount / 2);
    secondHalf = totalCount - firstHalf;
  }

  log.push(`全文"${text}"共${totalCount}字，前半${firstHalf}字，后半${secondHalf}字`);

  const upper = numToTrigram(firstHalf);
  log.push(`上卦计算：前半字数${firstHalf} % 8 = ${firstHalf % 8 || 8} → ${upper.name}卦`);

  const lower = numToTrigram(secondHalf);
  log.push(`下卦计算：后半字数${secondHalf} % 8 = ${secondHalf % 8 || 8} → ${lower.name}卦`);

  const moving = calcMovingLine(totalCount);
  log.push(`动爻计算：总字数${totalCount} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '多字分段起卦',
    methodId: 'multi-character', yueLing, season, originalInput: text.trim(),
  });
}