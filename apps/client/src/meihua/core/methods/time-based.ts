// src/core/meihua/methods/time-based.ts
// 大类1：时间起卦（2种）
// 1) 年月日时起卦（原著核心，观梅占、牡丹占同款）
// 2) 终身生辰卦（测终身运势专用）

import type { MeiHuaResult } from '../types';
import {
  numToTrigram,
  calcMovingLine,
  buildMeiHuaResult,
  monthNumToBranch,
} from '../foundation/utils';
import { MONTH_WANG_MAO } from '../foundation/constants';
import type { TimeBasedParams } from './types';

/**
 * 年月日时起卦（原著核心）
 * 公式：
 * 上卦 = (年支数 + 月数 + 日数) % 8
 * 下卦 = (年支数 + 月数 + 日数 + 时支数) % 8
 * 动爻 = (年支数 + 月数 + 日数 + 时支数) % 6
 */
export function divineByDateTime(params: TimeBasedParams): MeiHuaResult {
  const { yearBranchNum, monthNum, dayNum, hourBranchNum, isLifetime } = params;
  const log: string[] = [];

  // 上卦 = (年 + 月 + 日) % 8
  const upperSum = yearBranchNum + monthNum + dayNum;
  const upper = numToTrigram(upperSum);
  log.push(`上卦计算：(${yearBranchNum}年支 + ${monthNum}月 + ${dayNum}日) = ${upperSum}，${upperSum} % 8 = ${upper.num} → ${upper.name}卦`);

  // 下卦 = (年 + 月 + 日 + 时) % 8
  const lowerSum = upperSum + hourBranchNum;
  const lower = numToTrigram(lowerSum);
  log.push(`下卦计算：(${upperSum} + ${hourBranchNum}时支) = ${lowerSum}，${lowerSum} % 8 = ${lower.num} → ${lower.name}卦`);

  // 动爻 = (年 + 月 + 日 + 时) % 6
  const moving = calcMovingLine(lowerSum);
  const remainder = lowerSum % 6;
  log.push(`动爻计算：总和${lowerSum} ÷ 6 取余，余数 = ${remainder === 0 ? 6 : remainder} → 动${moving}爻`);

  // 月令取用户指定的起卦月份，而非系统当前月份
  const yueLing = monthNumToBranch(monthNum);
  const season = MONTH_WANG_MAO[yueLing]?.season || '';

  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log,
    methodName: isLifetime ? '终身生辰卦' : '年月日时起卦',
    methodId: isLifetime ? 'lifetime-birth' : 'year-month-time',
    yueLing, season,
  });
}

/**
 * 终身生辰卦
 * 与年月日时起卦公式相同，标注"终身卦"标识
 */
export function divineByBirth(params: TimeBasedParams): MeiHuaResult {
  return divineByDateTime({ ...params, isLifetime: true });
}