// src/core/hexagram/index.ts
// 六爻梅花核心模块统一导出

export * from './enums';
export * from './consts';
export * from './core';
export * from './db';

// 新增模块导出（避免与 core.ts/db.ts 的类型冲突，仅导出新类型）
export type {
  GodEvilResult,
  ChangeMeanResult,
  LunarInfo,
  AuxiliaryConfig,
  DivinationType,
  EachOther,
} from './types';
export { getLunarInfo, getDeadBranches, isLateNightHour } from './lunar';
export { getGodEvil } from './god-evil';
export { getChangeMean } from './change-mean';

