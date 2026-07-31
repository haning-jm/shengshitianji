// src/core/meihua/types.ts
// 梅花易数统一类型定义
// Layer 3: 统一输出结构体，所有起卦方法返回一致

import type { MeiHuaMethodId } from './foundation/constants';

// ==================== 基础类型 ====================

/** 经卦信息 */
export interface TrigramInfo {
  num: number;      // 先天数 1-8
  name: string;     // 乾兑离震巽坎艮坤
  wuxing: string;   // 金木水火土
}

// 重新导出 foundation/utils 中的 TrigramInfo（保持一致）
export type { TrigramInfo as TrigramInfoFromUtils } from './foundation/utils';

// ==================== 统一输出结构体 ====================

/** 起卦结果（所有起卦方法返回一致） */
export interface MeiHuaResult {
  /** 起卦方式标识 */
  methodName: string;                    // "年月日时起卦"
  methodId: MeiHuaMethodId;              // "year-month-time"
  rawCalcLog: string[];                  // 演算步骤文本，展示完整计算过程

  /** 原始输入（文字起卦时保存原文，数字起卦时保存数字串，供AI解读参考） */
  originalInput?: string;

  /** 经卦基础 */
  upperTrigram: TrigramInfo;             // 上卦
  lowerTrigram: TrigramInfo;             // 下卦
  movingLine: number;                    // 动爻 1-6

  /** 卦名 */
  hexagramNames: {
    benGua: string;                      // "天水讼"（上卦象名+下卦象名+卦名）
    huGua: string;                       // "风火家人"
    bianGua: string;                     // "天水需"
    cuoGua?: string;                     // 错卦
    zongGua?: string;                    // 综卦
  };

  /** 六爻序列（自下而上，true=阳爻，false=阴爻） */
  benYaoList: boolean[];                 // 本卦（现状）
  huYaoList: boolean[];                  // 互卦（过程、隐藏内因）
  bianYaoList: boolean[];                // 变卦（最终结果）

  /** 体用 */
  tiGua: TrigramInfo;                    // 体卦（无动爻的经卦）
  yongGua: TrigramInfo;                  // 用卦（有动爻的经卦）

  /** 月令旺衰 */
  yueLing: string;                       // "卯月"
  wangShuaiInfo: {
    season: string;                      // "春"
    tiWangShuai: string;                 // 旺/相/休/囚/死
    yongWangShuai: string;               // 旺/相/休/囚/死
  };

  /** 三要十应外应记录 */
  waiYingNote?: string;
}

// ==================== 解卦分析结构体 ====================

/** 解卦分析结果 */
export interface MeiHuaInterpretation {
  /** 体用生克（第一优先级） */
  tiYongRelation: {
    relation: string;                    // "用生体（吉）" / "体克用（中吉）" / "比和（平）" / "体生用（泄气）" / "用克体（凶）"
    judgment: string;                    // 大吉/中吉/平顺/损耗/大凶
  };

  /** 旺衰修正（第二优先级） */
  wangShuaiAdjustment: {
    tiStatus: string;                    // "体卦得月令旺，吉上加吉"
    yongStatus: string;
    adjustedJudgment: string;            // 修正后结论
  };

  /** 互卦分析 */
  huGuaAnalysis: {
    tiHuRelation: string;                // 体互与体卦关系
    yongHuRelation: string;              // 用互与用卦关系
    processJudgment: string;             // 过程中间因素
  };

  /** 变卦分析 */
  bianGuaAnalysis: {
    finalRelation: string;               // 变卦与体卦关系
    outcomeJudgment: string;             // 最终结局
    yingQi: string;                      // 应期判断
  };

  /** 万物类象 */
  leiXiangReading: {
    tiGuaXiang: string[];                // 体卦类象解读（全量）
    yongGuaXiang: string[];              // 用卦类象解读（全量）
    guaNameReading: string;              // 卦名直读（含序号、卦辞、大象传）
    yaoCiReading: string;                // 动爻爻辞
    hexagramXiang: string;               // 合卦意象
  };

  /** 综合断语 */
  comprehensiveJudgment: string;
}

// ==================== 起卦方法参数类型 ====================

/** 时间起卦参数 */
export interface TimeBasedParams {
  yearBranchNum: number;   // 年支数 1-12
  monthNum: number;        // 农历月 1-12
  dayNum: number;          // 农历日 1-30
  hourBranchNum: number;   // 时支数 1-12
  isLifetime?: boolean;    // 是否为终身卦
}

/** 数字起卦参数 */
export interface NumberBasedParams {
  numbers: number[];       // 1-3个数字
  hourBranchNum?: number;  // 时支数（单数字起卦需要）
}

/** 文字起卦参数 */
export interface TextBasedParams {
  text: string;            // 汉字文本
  isSingleChar?: boolean;  // 是否单字起卦
}

/** 物象外应起卦参数 */
export interface ObjectBasedParams {
  objectType?: string;     // 物体类型（静物起卦）
  direction?: string;      // 方位（静物/来人起卦）
  identity?: string;       // 身份（来人起卦）
  soundCount?: number;     // 声音次数（声音起卦）
  color?: string;          // 颜色（颜色动作起卦）
  action?: string;         // 动作（颜色动作起卦）
  hourBranchNum: number;   // 时支数（物象必须加时辰）
}

/** 起卦方法参数联合类型 */
export type DivineParams =
  | { method: 'year-month-time' | 'lifetime-birth'; params: TimeBasedParams }
  | { method: 'single-number' | 'two-number' | 'three-number' | 'external-object'; params: NumberBasedParams }
  | { method: 'single-character' | 'multi-character'; params: TextBasedParams }
  | { method: 'static-object' | 'visitor-identity' | 'sound' | 'color-action'; params: ObjectBasedParams };

/** 所有起卦方法的参数联合类型（用于 divine 函数签名） */
export type DivineMethodParams = TimeBasedParams | NumberBasedParams | TextBasedParams | ObjectBasedParams;