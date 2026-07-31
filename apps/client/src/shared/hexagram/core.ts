// src/core/hexagram/core.ts
import {
  heavenStems,
  sixtyFourDiagrams,
  basicEightDiagrams,
  sixGods,
  relation,
  getBorn,
  monthBranchRate,
  dayBranchRate,
  type EarthBranch,
  type HeavenStem,
  type SixtyFourDiagram,
  type BasicEightDiagram,
} from './consts';

import { fiveElements, sixMembers, type SixMember } from './enums';

// ==================== 类型定义 ====================

export interface SixMemberInfo {
  earthBranch: EarthBranch;
  heavenStem: HeavenStem;
  sixMember: SixMember;
  rate?: number;
}

export interface DecorationResult {
  decorations: string[];
}

// ==================== 辅助函数 ====================

function convertSymbols2Booleans(symbols: number[]): boolean[] {
  if (symbols && symbols.length === 6) {
    return symbols.map((x) => x === 7 || x === 9);
  }
  return [];
}

// ==================== 核心计算对象 ====================

export const hexagramCore = {
  /**
   * 根据爻符号获取卦象
   */
  getDiagram(symbols: number[]): SixtyFourDiagram | null {
    const booleans = convertSymbols2Booleans(symbols);
    const diagrams = Object.keys(sixtyFourDiagrams);
    for (let i = 0; i < diagrams.length; i++) {
      const diagram = sixtyFourDiagrams[diagrams[i]];
      const diagramSymbols = diagram.bottom.symbols.concat(diagram.top.symbols);
      if (diagramSymbols.toString() === booleans.toString()) return diagram;
    }
    return null;
  },

  /**
   * 梅花易数专用卦名（不含六冲/六合/宫位/世卦等六爻概念）
   * 格式：上卦象名 + 下卦象名 + 卦名，如"地雷复"、"泽火革"
   */
  getMeiHuaDiagramName(diagram: SixtyFourDiagram): string {
    return (
      diagram.top.diagramElement.name +
      diagram.bottom.diagramElement.name +
      diagram.name
    );
  },

  /**
   * 获取卦名（含特殊标注如六冲、六合，六爻纳甲专用）
   */
  getDiagramName(diagram: SixtyFourDiagram): string {
    switch (diagram.name) {
      case '乾':
        return '乾为天（六冲）';
      case '坤':
        return '坤为地（六冲）';
      case '坎':
        return '坎为水（六冲）';
      case '艮':
        return '艮为山（六冲）';
      case '震':
        return '震为雷（六冲）';
      case '巽':
        return '巽为风（六冲）';
      case '离':
        return '离为火（六冲）';
      case '兑':
        return '兑为泽（六冲）';
      case '大壮':
        return '雷天大壮（六冲）';
      case '无妄':
        return '天雷无妄（六冲）';
      case '否':
        return '天地否（六合）';
      case '泰':
        return '地天泰（六合）';
      case '节':
        return '水泽节（六合）';
      case '困':
        return '泽水困（六合）';
      case '贲':
        return '山火贲（六合）';
      case '旅':
        return '火山旅（六合）';
      case '复':
        return '地雷复（六合）';
      case '豫':
        return '雷地豫（六合）';
      default:
        return (
          diagram.top.diagramElement.name +
          diagram.bottom.diagramElement.name +
          diagram.name +
          '（' +
          diagram.host.name +
          diagram.eachOther.name +
          '）'
        );
    }
  },

  /**
   * 获取世应信息
   */
  getEachOther(diagram: SixtyFourDiagram): { each: number; other: number } {
    const other = diagram.eachOther.level + 3;
    const adjustedOther = other > 5 ? other - 6 : other;
    return {
      each: diagram.eachOther.level,
      other: adjustedOther,
    };
  },

  /**
   * 获取六神
   */
  getSixGods(day: string): string[] {
    const keys = Object.keys(sixGods);
    const ret: string[] = [];
    if (day) {
      let i = Object.values(sixGods).findIndex(
        (x) => x.element === heavenStems[day[0]].element,
      );
      if (heavenStems[day[0]].name === '己') i++;
      let count = 0;
      while (count < 6) {
        if (i === keys.length) i = 0;
        ret.push(keys[i]);
        i++;
        count++;
      }
    }
    return ret;
  },

  /**
   * 变爻转换（6→7, 9→8）
   */
  changeDiagram(symbols: number[]): number[] {
    return symbols.map((x) => {
      if (x === 6) return 7;
      if (x === 9) return 8;
      return x;
    });
  },

  /**
   * 获取六亲信息
   */
  getSixMembers(
    diagram: SixtyFourDiagram,
    baseElement?: typeof fiveElements[keyof typeof fiveElements],
  ): SixMemberInfo[] {
    const branches = diagram.bottom.earthBranches
      .slice(0, 3)
      .concat(diagram.top.earthBranches.slice(3));

    const stems = diagram.bottom.heavenStems
      .slice(0, 1)
      .concat(diagram.bottom.heavenStems.slice(0, 1))
      .concat(diagram.bottom.heavenStems.slice(0, 1))
      .concat(diagram.top.heavenStems.slice(1))
      .concat(diagram.top.heavenStems.slice(1))
      .concat(diagram.top.heavenStems.slice(1));

    const ret: SixMemberInfo[] = branches.map((x, i) => {
      return {
        earthBranch: x,
        heavenStem: stems[i],
        sixMember: this.getSixMember(
          baseElement || diagram.host.element,
          x.element,
        ),
      };
    });

    return ret;
  },

  /**
   * 获取单个六亲关系
   */
  getSixMember(
    baseElement: typeof fiveElements[keyof typeof fiveElements],
    targetElement: typeof fiveElements[keyof typeof fiveElements],
  ): SixMember {
    const keys = Object.keys(fiveElements) as (keyof typeof fiveElements)[];
    const baseIndex = keys.indexOf(baseElement.name as keyof typeof fiveElements);
    const targetIndex = keys.indexOf(targetElement.name as keyof typeof fiveElements);
    const sixMemberKeys = Object.keys(sixMembers) as (keyof typeof sixMembers)[];
    const offset = targetIndex - baseIndex;
    if (offset >= 0) return sixMembers[sixMemberKeys[offset]];
    else return sixMembers[sixMemberKeys[5 + offset]];
  },

  /**
   * 随机生成爻符号（六爻用）
   */
  randomSymbols(mode: 'hexagram' | 'plumagram' = 'hexagram'): number[] {
    const ret: number[] = [];
    const change = Math.floor(Math.random() * 6);
    for (let i = 0; i < 6; i++) {
      // 三枚铜钱：正正正=老阳(9), 反反反=老阴(6), 两正一反=少阳(7), 两反一正=少阴(8)
      const coins = Math.floor(Math.random() * 4); // 0-3个正面
      const symbol = coins === 3 ? 9 : coins === 0 ? 6 : coins === 2 ? 7 : 8;

      if (mode === 'plumagram') {
        // 梅花易数：仅一爻动，其余为静爻
        if (i === change) {
          ret.push(symbol >= 7 ? 9 : 6);
        } else {
          ret.push(symbol >= 7 ? 7 : 8);
        }
      } else {
        ret.push(symbol);
      }
    }
    return ret;
  },

  /**
   * 梅花易数年月日时起卦法
   * 上卦 = (年支数 + 月数 + 日数) % 8
   * 下卦 = (年支数 + 月数 + 日数 + 时支数) % 8
   * 动爻 = (年支数 + 月数 + 日数 + 时支数) % 6
   */
  getPlumByDateTime(yearBranchNum: number, monthNum: number, dayNum: number, timeNum: number): number[] {
    const upper = ((yearBranchNum + monthNum + dayNum) % 8) || 8;
    const lower = ((yearBranchNum + monthNum + dayNum + timeNum) % 8) || 8;
    const moving = ((yearBranchNum + monthNum + dayNum + timeNum) % 6) || 6;
    return this.getPlumSymbols([upper, lower, moving]);
  },

  /**
   * 梅花易数获取爻符号
   */
  getPlumSymbols(data: number[]): number[] {
    const topNumbers = Math.floor(Math.abs(data[0] || 8) % 8) || 8;
    let topDiagram: BasicEightDiagram | undefined;
    for (const key in basicEightDiagrams) {
      if (basicEightDiagrams[key].ancientNumber === topNumbers) {
        topDiagram = basicEightDiagrams[key];
        break;
      }
    }
    const bottomNumbers = Math.floor(Math.abs(data[1] || 8) % 8) || 8;
    let bottomDiagram: BasicEightDiagram | undefined;
    for (const key in basicEightDiagrams) {
      if (basicEightDiagrams[key].ancientNumber === bottomNumbers) {
        bottomDiagram = basicEightDiagrams[key];
        break;
      }
    }

    const change = (Math.floor(Math.abs(data[2] || 6) % 6) || 6) - 1;
    const symbols: number[] = bottomDiagram!.symbols
      .concat(topDiagram!.symbols)
      .map((x) => (x ? 7 : 8));

    if (symbols[change] === 8) symbols[change] = 6;
    if (symbols[change] === 7) symbols[change] = 9;
    return symbols;
  },

  /**
   * 查找高亮关系
   */
  getHighLight(
    highlights: typeof relation.impact,
    earthBranch: EarthBranch,
  ) {
    return highlights.find((x) =>
      x.factors.includes(earthBranch),
    );
  },

  /**
   * 获取爻的装饰信息（旺衰、冲合、空亡等标记）
   */
  getDecoration(
    sixMembersArr: SixMemberInfo[],
    symbols: number[],
    monthBranch: string,
    dateBranch: string,
    dead: string[],
  ): string[] {
    const ret = ['', '', '', '', '', ''];

    for (let i = 0; i < sixMembersArr.length; i++) {
      const sixMember = sixMembersArr[i];
      if (dead.includes(sixMember.earthBranch.name)) {
        ret[i] += 'dead ';
      }

      const impactPair = relation.impact.find(
        (x) =>
          x.factors.find((f) => f.name === sixMember.earthBranch.name) !=
          null,
      );
      if (!impactPair) continue;
      const impactFactors = impactPair.factors;

      impactFactors.forEach((x) => {
        if (x.name !== sixMember.earthBranch.name) {
          if (x.name === monthBranch) {
            if ((sixMember.rate ?? 0) < 0) ret[i] += 'month-break ';
            else ret[i] += 'month-half-break ';
          }
          if (x.name === dateBranch) {
            if ((sixMember.rate ?? 0) >= 0 || ret[i].includes('dead')) {
              ret[i] += 'active ';
            } else {
              const borns = getBorn(sixMember.earthBranch);
              for (let j = 0; j < symbols.length; j++) {
                if (symbols[j] === 6 || symbols[j] === 9) {
                  if (
                    borns
                      ?.map((y) => y.name)
                      .indexOf(sixMembersArr[j].earthBranch.name) !== -1
                  ) {
                    ret[i] += 'active ';
                    break;
                  }
                }
              }
              if (symbols[i] === 6 || symbols[i] === 9)
                ret[i] += 'day-half-break ';
              else ret[i] += 'day-break ';
            }
          }
        }
      });

      // 静爻旺相被冲构成暗动
      if ((sixMember.rate ?? 0) >= 0 && !ret[i].includes('active')) {
        if (symbols[i] === 7 || symbols[i] === 8) {
          for (let j = 0; j < symbols.length; j++) {
            if (
              (symbols[j] === 6 || symbols[j] === 9) &&
              sixMember.earthBranch.name !==
              sixMembersArr[j].earthBranch.name
            ) {
              const impactPair = relation.impact.find((x) =>
                x.factors.find(
                  (y) => y.name === sixMembersArr[j].earthBranch.name,
                ),
              );
              if (!impactPair) continue;
              const factors = impactPair.factors;
              if (
                factors.find(
                  (x) => x.name === sixMember.earthBranch.name,
                )
              )
                ret[i] += 'active inner ';
            }
          }
        }
      }
    }
    return ret;
  },

  /**
   * 计算六爻旺衰
   */
  computeHexagramRate(
    sixMembersArr: SixMemberInfo[],
    noUse: number[],
    monthBranch: string,
    dateBranch: string,
  ): void {
    for (let i = 0; i < sixMembersArr.length; i++) {
      if (noUse.includes(i)) continue;
      const sixMember = sixMembersArr[i];
      let rate =
        monthBranchRate[monthBranch]?.[sixMember.earthBranch.name] ?? 0;
      rate +=
        dayBranchRate[dateBranch]?.[sixMember.earthBranch.name] ?? 0;
      sixMember.rate = rate;
    }
  },
};
