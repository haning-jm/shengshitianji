// src/core/meihua/index.ts
// 正统古梅派梅花易数 — 模块总入口
// 严格遵循邵雍《梅花易数》原著

// ==================== 起卦入口 ====================
export {
  divine,
  divineByParams,
} from './methods/index';

// 12种起卦方法单独导出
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
} from './methods/index';

// ==================== 解卦入口 ====================
export {
  interpret,
  analyzeTiYong,
  analyzeWangShuai,
  analyzeHuGua,
  analyzeBianGua,
  analyzeLeiXiang,
} from './interpretation/index';

// ==================== 类型导出 ====================
export type {
  MeiHuaResult,
  MeiHuaInterpretation,
  TrigramInfo,
  DivineParams,
  DivineMethodParams,
  TimeBasedParams,
  NumberBasedParams,
  TextBasedParams,
  ObjectBasedParams,
} from './types';

export type {
  TiYongResult,
  WangShuaiResult,
  HuGuaResult,
  BianGuaResult,
  LeiXiangResult,
} from './interpretation/index';

// ==================== 常量导出 ====================
export {
  XIAN_TIAN_NUM_MAP,
  TRIGRAM_NAME_TO_NUM,
  TRIGRAM_WUXING,
  EARTH_BRANCH_NUM,
  HOUR_BRANCH_MAP,
  POSTNATAL_DIRECTION,
  DIRECTION_TO_TRIGRAM,
  MONTH_WANG_MAO,
  WAN_WU_LEI_XIANG,
  COLOR_TO_TRIGRAM,
  IDENTITY_TO_TRIGRAM,
  ACTION_TO_TRIGRAM,
  STATIC_OBJECT_TO_TRIGRAM,
  MEIHUA_METHOD_REGISTRY,
} from './foundation/constants';

export type {
  MeiHuaMethodId,
  LeiXiangCategory,
} from './foundation/constants';

// ==================== 工具函数导出 ====================
export {
  numToTrigram,
  calcMovingLine,
  buildBenGua,
  buildHuGua,
  buildBianGua,
  buildCuoGua,
  buildZongGua,
  lookupGuaName,
  calcTiYong,
  calcWangShuai,
  getTrigramSymbols,
  yaoListToTrigram,
  isSheng,
  isKe,
  monthNumToBranch,
  getTrigramNameFromYao,
  buildMeiHuaResult,
} from './foundation/utils';

// ==================== 笔画工具 ====================
export {
  getStrokeCount,
  preloadCnchar,
} from './foundation/hanzi-strokes';