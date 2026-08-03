import type { MeiHuaResult, MeiHuaInterpretation } from '@/meihua/core/types';

// 六亲纳甲信息
export interface SixMemberInfo {
  relation: string;        // 六亲：兄弟/子孙/妻财/官鬼/父母
  earthBranch: string;     // 地支
  heavenStem: string;      // 天干
  element: string;         // 五行
  position: number;        // 爻位 0-5
}

// 爻装饰标记（旺衰/空亡/月破等）
export interface DecorationResult {
  dead: boolean;           // 旬空
  deadFilled: boolean;     // 旬空填实
  monthBreak: boolean;     // 月破
  monthHalfBreak: boolean; // 月破可解
  dayBreak: boolean;       // 日破
  dayHalfBreak: boolean;   // 假日破
  active: boolean;         // 暗动
  activeInner: boolean;    // 卦内暗动
  rate: number;            // 旺衰分数
}

// 神煞结果
export interface GodEvilResult {
  name: string;            // "驿马"
  branch: string;          // "寅"
  category: 'day' | 'month' | 'year' | 'body';
  nature: 'good' | 'bad' | 'neutral'; // 吉凶性质
}

// 变爻含义结果
export interface ChangeMeanResult {
  meaning: string;         // "回头克"
  detail?: string;         // 详细说明
}

// 农历信息
export interface LunarInfo {
  year: string;            // 年柱 "甲子"
  month: string;           // 月柱
  day: string;             // 日柱
  time: string;            // 时柱
  monthBranch: string;     // 月令地支 "午"
  dayBranch: string;       // 日建地支 "子"
  deadBranches: string[];  // 空亡 ["戌","亥"]
  yearNum: number;         // 农历年数字
  yearBranchNum: number;   // 年支数 子=1...亥=12（用于梅花年月日时起卦）
  monthNum: number;        // 农历月数字
  dayNum: number;          // 农历日数字
  timeNum: number;         // 时辰数字 子=1...亥=12
}

// 卦例记录
export interface HexagramRecord {
  id: string;
  question?: string;
  owner?: string;
  type: 'hexagram' | 'plumagram';
  /** 梅花易数具体起卦方法ID（卦例恢复用，如 'year-month-time'） */
  methodType?: string;
  symbols: number[];
  diagramName?: string;
  changedDiagramName?: string;
  lunarInfo?: LunarInfo;
  remark?: string;
  createdAt: number;
  updatedAt?: number;
  /** 梅花易数新模块起卦结果（卦例恢复用） */
  meiHuaResult?: MeiHuaResult;
  /** 梅花易数新模块解卦结果（卦例恢复用） */
  meiHuaInterpretation?: MeiHuaInterpretation;
  /** 六爻AI解读结果（卦例恢复用，避免重复消耗API） */
  liuyaoInterpretation?: string;
  /** 用神（六亲名称，如"官鬼"、"妻财"等） */
  yongShen?: string;
}

// 辅助显示配置
export interface AuxiliaryConfig {
  showGodEvil: boolean;
  showWangshuai: boolean;
  showNayin: boolean;
  showSixGod: boolean;
  showSixMember: boolean;
  showHighlight: boolean;
}

// 起卦类型
// 火珠林古法仅认铜钱起卦（coin），其他为梅花易数
export type DivinationType =
  | 'coin'               // 铜钱起卦（六爻·火珠林正统）
  | 'year-month-time'    // 年月日时（梅花新模块）
  | 'lifetime-birth'     // 终身生辰（梅花新模块）
  | 'year-month-meihua'  // 年月日时（梅花·旧）
  | 'single-number'      // 单数起卦（梅花·古法）
  | 'two-number'         // 两数起卦（梅花·古法）
  | 'three-number'       // 三数起卦（梅花·古法）
  | 'external-object'    // 外物取数（梅花新模块）
  | 'single-character'   // 单字笔画（梅花新模块）
  | 'multi-character'    // 多字分段（梅花新模块）
  | 'static-object'      // 静物起卦（梅花新模块）
  | 'visitor-identity'   // 来人身份（梅花新模块）
  | 'sound'              // 声音起卦（梅花新模块）
  | 'color-action'       // 颜色动作（梅花新模块）
  | 'word-count'         // 字数起卦（梅花·旧）
  | 'random-meihua';     // 随机起卦（梅花·旧）

// 世应位置
export interface EachOther {
  world: number;      // 世爻位置 0-5
  response: number;   // 应爻位置 0-5
}
