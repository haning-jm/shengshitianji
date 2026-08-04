// src/core/meihua/methods/divine.ts
// 起卦模块统一入口
// 根据 methodId 路由到对应的起卦方法

import type { MeiHuaResult, DivineParams, DivineMethodParams } from '../types';
import type { MeiHuaMethodId } from '../foundation/constants';
import { MEIHUA_METHOD_REGISTRY } from '../foundation/constants';

// 导入所有起卦方法
import { divineByDateTime } from './time-based';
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

// 方法路由表（内部实现）
// 用 satisfies 做编译期键完整性校验：新增起卦方法（MeiHuaMethodId）漏注册时这里会报“缺少属性”，
// 避免 as unknown as 双重断言绕过 registry 与 router 的一致性检查。
// 各起卦函数仅接受各自的具体参数子类型，调用处以 DivineMethodParams 统一断言一次（见 divine()）。
const METHOD_ROUTER = {
  'year-month-time': divineByDateTime,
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
} satisfies Record<MeiHuaMethodId, unknown>;

/**
 * 统一起卦入口
 * @param methodId 起卦方法ID
 * @param params 起卦参数
 * @returns 统一的 MeiHuaResult 结构体
 */
export function divine(methodId: MeiHuaMethodId, params: DivineMethodParams): MeiHuaResult {
  const method = METHOD_ROUTER[methodId] as (params: DivineMethodParams) => MeiHuaResult;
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
