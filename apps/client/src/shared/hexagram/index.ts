// src/core/hexagram/index.ts
// 六爻梅花核心模块统一导出

// ==================== 枚举常量（enums） ====================
export { direction, familyLevel, eachOther, fiveElements, sixMembers, diagramElement } from './enums';
export type { Direction, FamilyLevel, FiveElement, SixMember, DiagramElement } from './enums';

// ==================== 基础数据与常量（consts） ====================
export {
  heavenStems,
  earthBranches,
  relation,
  basicEightDiagrams,
  eightDiagrams,
  sixtyFourDiagrams,
  getSixtyYearsCycle,
  sixGods,
  getBorn,
  monthBranchRate,
  dayBranchRate,
  rhythm,
} from './consts';
export type {
  HeavenStem,
  EarthBranch,
  RelationFactor,
  Relation,
  BasicEightDiagram,
  EightDiagram,
  SixtyFourDiagram,
  SixtyYearsCycleItem,
  SixGod,
} from './consts';

// ==================== 核心计算（core） ====================
export { hexagramCore } from './core';
export type { SixMemberInfo, DecorationResult } from './core';

// ==================== 数据库（db） ====================
export { HexagramDb, hexagramDb } from './db';
export type { HexagramRecord } from './db';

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
