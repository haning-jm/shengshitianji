// src/core/meihua/methods/object-based.ts
// 大类4：物象外应起卦（4种，端法后天占）
// 1) 静物起卦  2) 来人身份起卦  3) 声音起卦  4) 颜色动作杂占
// 必须加时辰数，符合原著端法

import type { MeiHuaResult } from '../types';
import {
  numToTrigram,
  calcMovingLine,
  buildMeiHuaResult,
  getCurrentYueLingInfo,
} from '../foundation/utils';
import {
  STATIC_OBJECT_TO_TRIGRAM,
  DIRECTION_TO_TRIGRAM,
  IDENTITY_TO_TRIGRAM,
  COLOR_TO_TRIGRAM,
  ACTION_TO_TRIGRAM,
  TRIGRAM_NAME_TO_NUM,
} from '../foundation/constants';
import type { ObjectBasedParams } from './types';

/**
 * 静物起卦
 * 所见物体为上卦，物体所处方位为下卦，加时辰取动爻
 */
export function divineByStaticObject(params: ObjectBasedParams): MeiHuaResult {
  const { objectType, direction, hourBranchNum } = params;
  const log: string[] = [];

  const objectTrigram = objectType ? STATIC_OBJECT_TO_TRIGRAM[objectType] : undefined;
  if (!objectTrigram) {
    throw new Error(`未知物体类型: ${objectType}`);
  }
  const objectNum = TRIGRAM_NAME_TO_NUM[objectTrigram];
  const upper = numToTrigram(objectNum);
  log.push(`物体"${objectType}" → ${objectTrigram}卦（先天数${objectNum}）→ 上卦${upper.name}`);

  const dirTrigram = direction ? DIRECTION_TO_TRIGRAM[direction] : undefined;
  if (!dirTrigram) {
    throw new Error(`未知方位: ${direction}`);
  }
  const dirNum = TRIGRAM_NAME_TO_NUM[dirTrigram];
  const lower = numToTrigram(dirNum);
  log.push(`方位"${direction}" → ${dirTrigram}卦（先天数${dirNum}）→ 下卦${lower.name}`);

  const totalSum = objectNum + dirNum + hourBranchNum;
  const moving = calcMovingLine(totalSum);
  log.push(`动爻计算：(${objectNum} + ${dirNum} + ${hourBranchNum}时辰) = ${totalSum}，${totalSum} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '静物起卦',
    methodId: 'static-object', yueLing, season,
  });
}

/**
 * 来人身份起卦
 * 来人男女老少对应八卦为上卦，问事物象为下卦，加时辰取动爻
 */
export function divineByVisitorIdentity(params: ObjectBasedParams): MeiHuaResult {
  const { identity, direction, hourBranchNum } = params;
  const log: string[] = [];

  const idTrigram = identity ? IDENTITY_TO_TRIGRAM[identity] : undefined;
  if (!idTrigram) {
    throw new Error(`未知身份: ${identity}`);
  }
  const idNum = TRIGRAM_NAME_TO_NUM[idTrigram];
  const upper = numToTrigram(idNum);
  log.push(`身份"${identity}" → ${idTrigram}卦（先天数${idNum}）→ 上卦${upper.name}`);

  const dirTrigram = direction ? DIRECTION_TO_TRIGRAM[direction] : undefined;
  if (!dirTrigram) {
    throw new Error(`未知方位: ${direction}`);
  }
  const dirNum = TRIGRAM_NAME_TO_NUM[dirTrigram];
  const lower = numToTrigram(dirNum);
  log.push(`方位"${direction}" → ${dirTrigram}卦（先天数${dirNum}）→ 下卦${lower.name}`);

  const totalSum = idNum + dirNum + hourBranchNum;
  const moving = calcMovingLine(totalSum);
  log.push(`动爻计算：(${idNum} + ${dirNum} + ${hourBranchNum}时辰) = ${totalSum}，${totalSum} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '来人身份起卦',
    methodId: 'visitor-identity', yueLing, season,
  });
}

/**
 * 声音起卦
 * 敲门/鸟鸣/说话句数为上卦，加时辰数下卦，总和动爻
 */
export function divineBySound(params: ObjectBasedParams): MeiHuaResult {
  const { soundCount, hourBranchNum } = params;
  const log: string[] = [];

  const count = soundCount || 1;
  const upper = numToTrigram(count);
  log.push(`声音次数${count} → 上卦${upper.name}`);

  const lower = numToTrigram(hourBranchNum);
  log.push(`时辰数${hourBranchNum} → 下卦${lower.name}`);

  const totalSum = count + hourBranchNum;
  const moving = calcMovingLine(totalSum);
  log.push(`动爻计算：(${count} + ${hourBranchNum}) = ${totalSum}，${totalSum} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '声音起卦',
    methodId: 'sound', yueLing, season,
  });
}

/**
 * 颜色动作杂占
 * 所见颜色为上卦，动作对应卦为下卦，时辰定动爻
 */
export function divineByColorAction(params: ObjectBasedParams): MeiHuaResult {
  const { color, action, hourBranchNum } = params;
  const log: string[] = [];

  const colorTrigram = color ? COLOR_TO_TRIGRAM[color] : undefined;
  if (!colorTrigram) {
    throw new Error(`未知颜色: ${color}`);
  }
  const colorNum = TRIGRAM_NAME_TO_NUM[colorTrigram];
  const upper = numToTrigram(colorNum);
  log.push(`颜色"${color}" → ${colorTrigram}卦（先天数${colorNum}）→ 上卦${upper.name}`);

  const actionTrigram = action ? ACTION_TO_TRIGRAM[action] : undefined;
  if (!actionTrigram) {
    throw new Error(`未知动作: ${action}`);
  }
  const actionNum = TRIGRAM_NAME_TO_NUM[actionTrigram];
  const lower = numToTrigram(actionNum);
  log.push(`动作"${action}" → ${actionTrigram}卦（先天数${actionNum}）→ 下卦${lower.name}`);

  const totalSum = colorNum + actionNum + hourBranchNum;
  const moving = calcMovingLine(totalSum);
  log.push(`动爻计算：(${colorNum} + ${actionNum} + ${hourBranchNum}时辰) = ${totalSum}，${totalSum} ÷ 6 取余 → 动${moving}爻`);

  const { yueLing, season } = getCurrentYueLingInfo();
  return buildMeiHuaResult({
    upper, lower, movingLine: moving, log, methodName: '颜色动作起卦',
    methodId: 'color-action', yueLing, season,
  });
}