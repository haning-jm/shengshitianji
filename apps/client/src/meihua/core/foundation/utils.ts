// src/core/meihua/foundation/utils.ts
// 梅花易数通用工具函数
// 严格遵循邵雍《梅花易数》原著古法

import type { MeiHuaResult } from '../types';
import type { MeiHuaMethodId } from './constants';
import type { LunarInfo } from '@/shared/hexagram/types';
import {
  XIAN_TIAN_NUM_MAP,
  TRIGRAM_NAME_TO_NUM,
  TRIGRAM_WUXING,
  TRIGRAM_TO_XIANG,
  MONTH_WANG_MAO,
} from './constants';
import { sixtyFourDiagrams, type SixtyFourDiagram } from '@/shared/hexagram/consts';
import { getLunarInfo } from '@/shared/hexagram/lunar';

// ==================== 类型定义 ====================

export interface TrigramInfo {
  num: number;      // 先天数 1-8
  name: string;     // 乾兑离震巽坎艮坤
  wuxing: string;   // 金木水火土
}

// ==================== 经卦三爻符号表 ====================
// 自下而上（初爻→上爻），true=阳爻，false=阴爻
const TRIGRAM_SYMBOLS: Record<string, boolean[]> = {
  '乾': [true, true, true],    // ☰
  '兑': [true, true, false],   // ☱
  '离': [true, false, true],   // ☲
  '震': [true, false, false],  // ☳
  '巽': [false, true, true],   // ☴
  '坎': [false, true, false],  // ☵
  '艮': [false, false, true],  // ☶
  '坤': [false, false, false], // ☷
};

// ==================== 工具函数 ====================

/**
 * 数字转经卦
 * 余数0自动等于8（坤）
 * 古梅统一规则：所有起卦共用
 */
export function numToTrigram(num: number): TrigramInfo {
  const remainder = num % 8 || 8;
  const name = XIAN_TIAN_NUM_MAP[remainder];
  return {
    num: remainder,
    name,
    wuxing: TRIGRAM_WUXING[name],
  };
}

/**
 * 动爻计算
 * 总和÷6取余，余0=6爻动
 * 古梅统一规则：所有起卦共用
 */
export function calcMovingLine(total: number): number {
  return total % 6 || 6;
}

/**
 * 拼接上下卦，生成本卦六爻数组
 * 自下而上：初爻(下卦初爻)→上爻(上卦上爻)
 * 下卦三爻在前，上卦三爻在后
 */
export function buildBenGua(upper: TrigramInfo, lower: TrigramInfo): boolean[] {
  const lowerSymbols = TRIGRAM_SYMBOLS[lower.name];
  const upperSymbols = TRIGRAM_SYMBOLS[upper.name];
  return [...lowerSymbols, ...upperSymbols];
}

/**
 * 从本卦提取互卦六爻数组
 * 互卦下卦 = 本卦 2/3/4 爻（索引1/2/3）
 * 互卦上卦 = 本卦 3/4/5 爻（索引2/3/4）
 * 返回：互卦六爻 [互卦下卦三爻, 互卦上卦三爻]
 */
export function buildHuGua(benYao: boolean[]): boolean[] {
  // 互卦下卦 = 本卦第2,3,4爻（索引1,2,3）
  // 互卦上卦 = 本卦第3,4,5爻（索引2,3,4）
  return [
    benYao[1], benYao[2], benYao[3],  // 互卦下卦
    benYao[2], benYao[3], benYao[4],  // 互卦上卦
  ];
}

/**
 * 动爻阴阳翻转生成变卦
 * movingLine: 1-6（从初爻到上爻）
 * 索引 = movingLine - 1
 */
export function buildBianGua(benYao: boolean[], movingLine: number): boolean[] {
  const idx = movingLine - 1;
  return benYao.map((yao, i) => (i === idx ? !yao : yao));
}

/**
 * 错卦：六爻阴阳全反
 */
export function buildCuoGua(benYao: boolean[]): boolean[] {
  return benYao.map((yao) => !yao);
}

/**
 * 综卦：上下颠倒
 */
export function buildZongGua(benYao: boolean[]): boolean[] {
  return [...benYao].reverse();
}

/**
 * 根据上下卦名和六十四卦表查找卦名
 * 返回格式：上卦象名 + 下卦象名 + 卦名，如"天水讼"（非"乾坎讼"）
 */
export function lookupGuaName(
  upperName: string,
  lowerName: string,
  diagramDict: Record<string, SixtyFourDiagram> = sixtyFourDiagrams,
): string {
  const upperXiang = TRIGRAM_TO_XIANG[upperName] || upperName;
  const lowerXiang = TRIGRAM_TO_XIANG[lowerName] || lowerName;
  for (const key of Object.keys(diagramDict)) {
    const diagram = diagramDict[key];
    if (
      diagram.top.name === upperName &&
      diagram.bottom.name === lowerName
    ) {
      return upperXiang + lowerXiang + diagram.name;
    }
  }
  return upperXiang + lowerXiang;
}

/**
 * 分体卦、用卦
 * 有动爻的经卦为用，无动的为体
 * 动爻1-3在下卦（下卦为用），动爻4-6在上卦（上卦为用）
 */
export function calcTiYong(
  upper: TrigramInfo,
  lower: TrigramInfo,
  movingLine: number,
): { ti: TrigramInfo; yong: TrigramInfo } {
  if (movingLine >= 1 && movingLine <= 3) {
    // 动爻在下卦，下卦为用，上卦为体
    return { ti: upper, yong: lower };
  }
  // 动爻在上卦，上卦为用，下卦为体
  return { ti: lower, yong: upper };
}

/**
 * 计算卦气旺衰
 * 根据月令判断五行旺衰等级：旺→相→休→囚→死
 */
export function calcWangShuai(wuxing: string, yueLing: string): string {
  const monthInfo = MONTH_WANG_MAO[yueLing];
  if (!monthInfo) return '平';
  if (monthInfo.wang === wuxing) return '旺';
  if (monthInfo.xiang === wuxing) return '相';
  if (monthInfo.xiu === wuxing) return '休';
  if (monthInfo.qiu === wuxing) return '囚';
  if (monthInfo.si === wuxing) return '死';
  return '平';
}

/**
 * 获取经卦的三爻符号
 */
export function getTrigramSymbols(name: string): boolean[] {
  return TRIGRAM_SYMBOLS[name] || [false, false, false];
}

/**
 * 三爻转经卦：根据3个爻（自下而上）查找对应的经卦
 * 用于互卦和变卦分析中从爻列表提取经卦
 */
export function yaoListToTrigram(yaoList: boolean[]): TrigramInfo {
  for (const name of Object.keys(TRIGRAM_SYMBOLS)) {
    const symbols = TRIGRAM_SYMBOLS[name];
    if (
      symbols[0] === yaoList[0] &&
      symbols[1] === yaoList[1] &&
      symbols[2] === yaoList[2]
    ) {
      return {
        num: TRIGRAM_NAME_TO_NUM[name] || 8,
        name,
        wuxing: TRIGRAM_WUXING[name],
      };
    }
  }
  return { num: 8, name: '坤', wuxing: '土' };
}

/**
 * 五行生克判断
 * 生: 木→火→土→金→水→木
 * 克: 木→土→水→火→金→木
 */
export function isSheng(from: string, to: string): boolean {
  const shengMap: Record<string, string> = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  return shengMap[from] === to;
}

export function isKe(from: string, to: string): boolean {
  const keMap: Record<string, string> = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  return keMap[from] === to;
}

/**
 * 获取当前真实农历月令
 * 凡占皆以问事当月月建定卦气强弱，无例外
 * 用于非时间起卦方式（三数/文字/物象），起卦逻辑不需要时间，
 * 但解卦旺衰必须读取起卦瞬间的真实月令
 */
export function getCurrentYueLingInfo(): { yueLing: string; season: string } {
  try {
    const lunarInfo = getLunarInfo(new Date());
    const yueLing = lunarInfo.monthBranch;
    const season = MONTH_WANG_MAO[yueLing]?.season || '';
    return { yueLing, season };
  } catch {
    // 极端情况（离线/万年历不可用）回退午月仲夏
    return { yueLing: '午', season: '夏' };
  }
}

// ==================== 共享工具函数（各起卦方法共用） ====================

/** 农历月数 → 地支（正月寅=1 → 丑=12） */
export function monthNumToBranch(monthNum: number): string {
  const branches = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
  return branches[(monthNum - 1) % 12] || '子';
}

/** 从三爻boolean数组推断卦名 */
export function getTrigramNameFromYao(yao: boolean[]): string {
  const map: Record<string, string> = {
    '111': '乾', '110': '兑', '101': '离', '100': '震',
    '011': '巽', '010': '坎', '001': '艮', '000': '坤',
  };
  return map[yao.map((y) => (y ? '1' : '0')).join('')] || '坤';
}

/**
 * 共享起卦结果构建函数（所有起卦方法共用）
 * 消除各方法文件中重复的 buildResult 逻辑
 */
export function buildMeiHuaResult(params: {
  upper: TrigramInfo;
  lower: TrigramInfo;
  movingLine: number;
  log: string[];
  methodName: string;
  methodId: MeiHuaMethodId;
  yueLing: string;
  season: string;
  originalInput?: string;
}): MeiHuaResult {
  const { upper, lower, movingLine, log, methodName, methodId, yueLing, season, originalInput } = params;

  const benYao = buildBenGua(upper, lower);
  const huYao = buildHuGua(benYao);
  const bianYao = buildBianGua(benYao, movingLine);
  const { ti, yong } = calcTiYong(upper, lower, movingLine);
  const names = computeHexagramNames(benYao, huYao, bianYao, upper.name, lower.name);

  return {
    methodName,
    methodId,
    rawCalcLog: log,
    originalInput,
    upperTrigram: upper,
    lowerTrigram: lower,
    movingLine,
    hexagramNames: names,
    benYaoList: benYao,
    huYaoList: huYao,
    bianYaoList: bianYao,
    tiGua: ti,
    yongGua: yong,
    yueLing,
    wangShuaiInfo: {
      season,
      tiWangShuai: calcWangShuai(ti.wuxing, yueLing),
      yongWangShuai: calcWangShuai(yong.wuxing, yueLing),
    },
  };
}

/** 计算五卦名称（本卦、互卦、变卦、错卦、综卦） */
function computeHexagramNames(
  benYao: boolean[],
  huYao: boolean[],
  bianYao: boolean[],
  upperName: string,
  lowerName: string,
): { benGua: string; huGua: string; bianGua: string; cuoGua: string; zongGua: string } {
  const cuoYao = buildCuoGua(benYao);
  const zongYao = buildZongGua(benYao);

  return {
    benGua: lookupGuaName(upperName, lowerName),
    huGua: lookupGuaName(
      getTrigramNameFromYao(huYao.slice(3, 6)),
      getTrigramNameFromYao(huYao.slice(0, 3)),
    ),
    bianGua: lookupGuaName(
      getTrigramNameFromYao(bianYao.slice(3, 6)),
      getTrigramNameFromYao(bianYao.slice(0, 3)),
    ),
    cuoGua: lookupGuaName(
      getTrigramNameFromYao(cuoYao.slice(3, 6)),
      getTrigramNameFromYao(cuoYao.slice(0, 3)),
    ),
    zongGua: lookupGuaName(
      getTrigramNameFromYao(zongYao.slice(3, 6)),
      getTrigramNameFromYao(zongYao.slice(0, 3)),
    ),
  };
}

/**
 * 从旧系统 symbols + lunarInfo 构建 MeiHuaResult（桥接新旧系统）
 * 当旧 divine() 路径被调用时，同步填充新模块数据，确保 UI 能正常展示解卦结果
 */
export function buildMeiHuaResultFromSymbols(
  symbols: number[],
  lunarInfo: LunarInfo,
  type: string,
): MeiHuaResult {
  // 将 symbols (6/7/8/9) 转为 boolean 数组
  // 6=老阴(阴), 7=少阳(阳), 8=少阴(阴), 9=老阳(阳)
  const benYao = symbols.map((s) => s === 7 || s === 9);
  // 找动爻：6 或 9 的位置（梅花易数永远只有1个动爻）
  const movingIdx = symbols.findIndex((s) => s === 6 || s === 9);
  const movingLine = movingIdx >= 0 ? movingIdx + 1 : 1;
  const huYao = buildHuGua(benYao);
  const bianYao = buildBianGua(benYao, movingLine);

  const lower = yaoListToTrigram(benYao.slice(0, 3));
  const upper = yaoListToTrigram(benYao.slice(3, 6));
  const { ti, yong } = calcTiYong(upper, lower, movingLine);
  const names = computeHexagramNames(benYao, huYao, bianYao, upper.name, lower.name);

  const yueLing = lunarInfo.monthBranch;
  const season = MONTH_WANG_MAO[yueLing]?.season || '';

  // 生成演算日志（桥接路径无法重建完整原始参数，生成基础步骤）
  const log: string[] = [];
  if (movingIdx < 0) {
    log.push('⚠ 警告：symbols 中未检测到动爻（无6或9），已回退为第1爻动');
  }
  log.push(`上卦：${upper.name}（${upper.wuxing}，先天数${upper.num}）`);
  log.push(`下卦：${lower.name}（${lower.wuxing}，先天数${lower.num}）`);
  log.push(`动爻：第${movingLine}爻动（${movingLine <= 3 ? '下卦' : '上卦'}用事）`);
  log.push(`体卦：${ti.name}（${ti.wuxing}），用卦：${yong.name}（${yong.wuxing}）`);
  log.push(`月令：${yueLing}月（${season}），体卦${ti.wuxing}逢${calcWangShuai(ti.wuxing, yueLing)}，用卦${yong.wuxing}逢${calcWangShuai(yong.wuxing, yueLing)}`);

  // 旧类型 → 新 methodId 映射
  const methodIdMap: Record<string, MeiHuaMethodId> = {
    'year-month-meihua': 'year-month-time',
    'single-number': 'single-number',
    'two-number': 'two-number',
    'three-number': 'three-number',
    'word-count': 'multi-character',
    'random-meihua': 'external-object',
  };

  return {
    methodName: type,
    methodId: methodIdMap[type] || 'year-month-time',
    rawCalcLog: log,
    upperTrigram: upper,
    lowerTrigram: lower,
    movingLine,
    hexagramNames: names,
    benYaoList: benYao,
    huYaoList: huYao,
    bianYaoList: bianYao,
    tiGua: ti,
    yongGua: yong,
    yueLing,
    wangShuaiInfo: {
      season,
      tiWangShuai: calcWangShuai(ti.wuxing, yueLing),
      yongWangShuai: calcWangShuai(yong.wuxing, yueLing),
    },
  };
}