// src/core/meihua/methods/number-based.ts
// 大类2：数字起卦（4种）
// 1) 单数字起卦  2) 双数字起卦  3) 三数字起卦  4) 外物取数

import type { MeiHuaResult } from '../types';
import {
  numToTrigram,
  calcMovingLine,
  buildMeiHuaResult,
  getCurrentYueLingInfo,
} from '../foundation/utils';
import type { NumberBasedParams } from './types';

/**
 * 单数字起卦
 * 上卦 = 数字 % 8
 * 下卦 = 时辰 % 8
 * 动爻 = (数字 + 时辰) % 6
 */
export function divineBySingleNumber(params: NumberBasedParams): MeiHuaResult {
  const num = params.numbers[0];
  const hourNum = params.hourBranchNum || 1;
  const log: string[] = [];

  const upper = numToTrigram(num);
  log.push(`上卦计算：数字${num} % 8 = ${num % 8 || 8} → ${upper.name}卦`);

  const lower = numToTrigram(hourNum);
  log.push(`下卦计算：时辰数${hourNum} % 8 = ${hourNum % 8 || 8} → ${lower.name}卦`);

  const totalSum = num + hourNum;
  const moving = calcMovingLine(totalSum);
  log.push(`动爻计算：(${num} + ${hourNum}) = ${totalSum}，${totalSum} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '单数起卦',
    methodId: 'single-number', yueLing, season, originalInput: String(num),
  });
}

/**
 * 双数字起卦
 * 上卦 = 数1 % 8
 * 下卦 = 数2 % 8
 * 动爻 = (数1 + 数2) % 6
 */
export function divineByTwoNumbers(params: NumberBasedParams): MeiHuaResult {
  const [num1, num2] = params.numbers;
  const log: string[] = [];

  const upper = numToTrigram(num1);
  log.push(`上卦计算：数字${num1} % 8 = ${num1 % 8 || 8} → ${upper.name}卦`);

  const lower = numToTrigram(num2);
  log.push(`下卦计算：数字${num2} % 8 = ${num2 % 8 || 8} → ${lower.name}卦`);

  const totalSum = num1 + num2;
  const moving = calcMovingLine(totalSum);
  log.push(`动爻计算：(${num1} + ${num2}) = ${totalSum}，${totalSum} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '两数起卦',
    methodId: 'two-number', yueLing, season, originalInput: `${num1},${num2}`,
  });
}

/**
 * 三数字起卦
 * 上卦 = 数1 % 8
 * 下卦 = 数2 % 8
 * 动爻 = 数3 % 6
 */
export function divineByThreeNumbers(params: NumberBasedParams): MeiHuaResult {
  const [num1, num2, num3] = params.numbers;
  const log: string[] = [];

  const upper = numToTrigram(num1);
  log.push(`上卦计算：第一数${num1} % 8 = ${num1 % 8 || 8} → ${upper.name}卦`);

  const lower = numToTrigram(num2);
  log.push(`下卦计算：第二数${num2} % 8 = ${num2 % 8 || 8} → ${lower.name}卦`);

  const moving = calcMovingLine(num3);
  log.push(`动爻计算：第三数${num3} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '三数起卦',
    methodId: 'three-number', yueLing, season, originalInput: `${num1},${num2},${num3}`,
  });
}

/**
 * 外物取数
 * 将页码/车牌/手机号等拆分为数字数组
 * 2个数字按双数字规则，3个及以上按三数字规则（取前3个）
 */
export function divineByExternalObject(params: NumberBasedParams): MeiHuaResult {
  const { numbers } = params;
  if (numbers.length === 1) {
    return divineBySingleNumber(params);
  }
  if (numbers.length === 2) {
    return divineByTwoNumbers(params);
  }
  // 3个及以上，取前3个
  return divineByThreeNumbers({ numbers: numbers.slice(0, 3) });
}