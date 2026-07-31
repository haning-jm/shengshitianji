// src/core/meihua/methods/index.ts
// 起卦模块统一入口
// 根据 methodId 路由到对应的起卦方法

import type { MeiHuaResult, DivineParams, DivineMethodParams } from '../types';
import type { MeiHuaMethodId } from '../foundation/constants';
import { MEIHUA_METHOD_REGISTRY } from '../foundation/constants';

// 导入所有起卦方法
import { divineByDateTime, divineByBirth } from './time-based';
import {
  divineBySingleNumber,
  divineByTwoNumbers,
  divineByThreeNumbers,
  divineByExternalObject,
} from './number-based';
import { divineBySingleChar, divineByMultiChar } from './text-based';
import {
  divineByStaticObject,
  divineByVisitorIdentity,
  divineBySound,
  divineByColorAction,
} from './object-based';

// 方法路由表（内部实现，类型安全由 divine() 路由逻辑保证）
const METHOD_ROUTER: Record<MeiHuaMethodId, (params: DivineMethodParams) => MeiHuaResult> = {
  'year-month-time': divineByDateTime,
  'lifetime-birth': divineByBirth,
  'single-number': divineBySingleNumber,
  'two-number': divineByTwoNumbers,
  'three-number': divineByThreeNumbers,
  'external-object': divineByExternalObject,
  'single-character': divineBySingleChar,
  'multi-character': divineByMultiChar,
  'static-object': divineByStaticObject,
  'visitor-identity': divineByVisitorIdentity,
  'sound': divineBySound,
  'color-action': divineByColorAction,
} as unknown as Record<MeiHuaMethodId, (params: DivineMethodParams) => MeiHuaResult>;

/**
 * 统一起卦入口
 * @param methodId 起卦方法ID
 * @param params 起卦参数
 * @returns 统一的 MeiHuaResult 结构体
 */
export function divine(methodId: MeiHuaMethodId, params: DivineMethodParams): MeiHuaResult {
  const method = METHOD_ROUTER[methodId];
  if (!method) {
    throw new Error(`未知起卦方法: ${methodId}`);
  }
  return method(params);
}

/**
 * 从 DivineParams 联合类型起卦
 */
export function divineByParams(input: DivineParams): MeiHuaResult {
  return divine(input.method, input.params);
}

// 导出方法注册表
export { MEIHUA_METHOD_REGISTRY };

// 导出所有起卦方法（供直接调用）
export {
  divineByDateTime,
  divineByBirth,
  divineBySingleNumber,
  divineByTwoNumbers,
  divineByThreeNumbers,
  divineByExternalObject,
  divineBySingleChar,
  divineByMultiChar,
  divineByStaticObject,
  divineByVisitorIdentity,
  divineBySound,
  divineByColorAction,
};