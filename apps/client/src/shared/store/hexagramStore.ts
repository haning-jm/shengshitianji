// src/store/hexagramStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { toast } from '@/shared/components/toast';
import { hexagramCore, type SixMemberInfo as CoreSixMemberInfo } from '@/shared/hexagram/core';
import { sixtyFourDiagrams, type SixtyFourDiagram, rhythm } from '@/shared/hexagram/consts';
import { hexagramDb, type HexagramRecord } from '@/shared/hexagram/db';
import { getLunarInfo } from '@/shared/hexagram/lunar';
import { getGodEvil } from '@/shared/hexagram/god-evil';
import { getChangeMean } from '@/shared/hexagram/change-mean';
import type {
  AuxiliaryConfig,
  ChangeMeanResult,
  DivinationType,
  EachOther,
  GodEvilResult,
  LunarInfo,
} from '@/shared/hexagram/types';

const MEIHUA_TYPES = new Set([
  'year-month-time', 'lifetime-birth',
  'single-number', 'two-number', 'three-number', 'external-object',
  'single-character', 'multi-character',
  'static-object', 'visitor-identity', 'sound', 'color-action',
  'year-month-meihua', 'word-count', 'random-meihua',
]);

function isMeihuaType(type: string): boolean {
  return MEIHUA_TYPES.has(type);
}
import {
  calcGutiSchool,
  type GutiSchoolResult,
} from '@/shared/hexagram/meihua-school';

import type {
  MeiHuaResult,
  MeiHuaInterpretation,
  MeiHuaMethodId,
  DivineMethodParams,
} from '@/meihua/core';
import { divine as divineMeiHuaNew, interpret as interpretMeiHua } from '@/meihua/core';
import { buildMeiHuaResultFromSymbols } from '@/meihua/core/foundation/utils';

export type { DivinationType, AuxiliaryConfig, EachOther, LunarInfo, GodEvilResult, ChangeMeanResult } from '@/shared/hexagram/types';
export type { SixMemberInfo } from '@/shared/hexagram/core';
export type { HexagramRecord } from '@/shared/hexagram/db';
export type { GutiSchoolResult } from '@/shared/hexagram/meihua-school';
export type { MeiHuaResult, MeiHuaInterpretation, MeiHuaMethodId } from '@/meihua/core';

/** 快照类型：包含 reset() 会清空的所有字段 */
type HexagramSnapshot = Pick<HexagramState,
  'currentType' | 'question' | 'owner' | 'gender' | 'symbols' | 'lunarInfo' | 'divinationDate' |
  'mainDiagram' | 'changedDiagram' | 'hostDiagram' | 'sixMembers' | 'sixGods' |
  'eachOther' | 'decorations' | 'godEvils' | 'changeMeans' |
  'mutualSymbols' | 'wrongSymbols' | 'reversedSymbols' |
  'gutiSchoolResult' | 'meiHuaResult' | 'meiHuaInterpretation' | 'liuyaoInterpretation' | 'yongShen'
>;

export interface HexagramState {
  // 起卦状态
  currentType: DivinationType;
  question: string;
  owner: string;
  gender: 'male' | 'female' | '';
  symbols: number[];

  // 时间状态
  lunarInfo: LunarInfo | null;
  divinationDate: Date | null;

  // 计算结果
  mainDiagram: SixtyFourDiagram | null;
  changedDiagram: SixtyFourDiagram | null;
  hostDiagram: SixtyFourDiagram | null;
  sixMembers: CoreSixMemberInfo[];
  sixGods: string[];
  eachOther: EachOther | null;
  decorations: string[];
  godEvils: GodEvilResult[][];
  changeMeans: ChangeMeanResult[];

  // 纳音
  nayin: string[];

  // 梅花专属
  mutualSymbols: number[];
  wrongSymbols: number[];
  reversedSymbols: number[];

  // 梅花易数流派
  gutiSchoolResult: GutiSchoolResult | null;

  // 新梅花易数模块
  meiHuaResult: MeiHuaResult | null;
  meiHuaInterpretation: MeiHuaInterpretation | null;

  // 六爻AI解读
  liuyaoInterpretation: string | null;

  // 用神
  yongShen: string | null;

  // 卦例
  records: HexagramRecord[];

  // 错误状态
  error: string | null;

  // UI 状态
  locked: boolean;
  auxiliary: AuxiliaryConfig;
  skipNextReset: boolean;
  currentMeihuaMethod: MeiHuaMethodId;

  // 快照：六爻/梅花页面切换时保存/恢复各自状态
  liuyaoSnapshot: HexagramSnapshot | null;
  meihuaSnapshot: HexagramSnapshot | null;

  // 方法
  divine: (symbols: number[], type: DivinationType, date?: Date) => void;
  divineMeiHua: (methodId: MeiHuaMethodId, params: DivineMethodParams) => void;
  loadRecord: (record: HexagramRecord) => void;
  saveCurrentHexagram: () => Promise<string | null>;
  loadRecords: (offset?: number, limit?: number) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  reset: () => void;
  setLocked: (locked: boolean) => void;
  setAuxiliary: (config: Partial<AuxiliaryConfig>) => void;
  saveSnapshot: (page: 'liuyao' | 'meihua') => void;
  restoreSnapshot: (page: 'liuyao' | 'meihua') => boolean;
  setQuestion: (question: string) => void;
  setOwner: (owner: string) => void;
  setGender: (gender: 'male' | 'female' | '') => void;
  setLiuyaoInterpretation: (text: string | null) => void;
  setYongShen: (yongShen: string | null) => void;
  clearSkipNextReset: () => void;
  setCurrentMeihuaMethod: (method: MeiHuaMethodId) => void;
}

const DEFAULT_AUXILIARY: AuxiliaryConfig = {
  showGodEvil: true,
  showWangshuai: false,
  showNayin: false,
  showSixGod: true,
  showSixMember: true,
  showHighlight: true,
};

// 适配函数：将 core.ts SixMemberInfo 转换为 god-evil.ts 所需格式
function adaptForGodEvil(
  members: CoreSixMemberInfo[],
): { relation: string; earthBranch: string; heavenStem: string; element: string; position: number }[] {
  return members.map((m, i) => ({
    relation: m.sixMember.name,
    earthBranch: m.earthBranch.name,
    heavenStem: m.heavenStem.name,
    element: m.earthBranch.element.name,
    position: i,
  }));
}

function computeAll(symbols: number[], lunarInfo: LunarInfo) {
  const mainDiagram = hexagramCore.getDiagram(symbols);
  if (!mainDiagram) {
    throw new Error('无法获取卦象');
  }

  const eachOtherRaw = hexagramCore.getEachOther(mainDiagram);
  const eachOther: EachOther = {
    world: eachOtherRaw.each,
    response: eachOtherRaw.other,
  };

  const sixGods = hexagramCore.getSixGods(lunarInfo.day);
  const sixMembers = hexagramCore.getSixMembers(mainDiagram);
  const changedSymbols = hexagramCore.changeDiagram(symbols);
  const changedDiagram = hexagramCore.getDiagram(changedSymbols);
  const hostDiagram = mainDiagram.host ? sixtyFourDiagrams[mainDiagram.host.name] || null : null;

  // 旺衰（修改 sixMembers in place）
  hexagramCore.computeHexagramRate(
    sixMembers,
    [],
    lunarInfo.monthBranch,
    lunarInfo.dayBranch
  );

  // 装饰标记（返回 string[]，每爻一个 class 字符串）
  const decorations = hexagramCore.getDecoration(
    sixMembers,
    symbols,
    lunarInfo.monthBranch,
    lunarInfo.dayBranch,
    lunarInfo.deadBranches
  );

  // 神煞（需要适配 SixMemberInfo 格式）
  const dayStem = lunarInfo.day.charAt(0);
  const godEvils = getGodEvil(
    adaptForGodEvil(sixMembers),
    lunarInfo.monthBranch,
    lunarInfo.dayBranch,
    lunarInfo.year.charAt(1),
    lunarInfo.time.charAt(1),
    eachOther.world,
    dayStem
  );

  // 变爻含义
  const changeMeans: ChangeMeanResult[] = [];
  if (changedDiagram) {
    const changedSixMembers = hexagramCore.getSixMembers(changedDiagram);
    symbols.forEach((s, i) => {
      if (s === 6 || s === 9) {
        const original = sixMembers[i];
        const changed = changedSixMembers[i];
        const means = getChangeMean(
          original.earthBranch.name,
          changed.earthBranch.name,
          original.earthBranch.element.name,
          changed.earthBranch.element.name
        );
        changeMeans.push(...means);
      }
    });
  }

  // 纳音
  const nayin = sixMembers.map(m => {
    const key = `${m.heavenStem.name}${m.earthBranch.name}`;
    return rhythm[key] || '';
  });

  return {
    mainDiagram,
    changedDiagram,
    hostDiagram,
    sixMembers,
    sixGods,
    eachOther,
    decorations,
    godEvils,
    changeMeans,
    nayin,
  };
}

function computeMeiHuaExtra(symbols: number[]) {
  // 互卦：取主卦2/3/4爻为下卦，3/4/5爻为上卦
  const mutualSymbols = [symbols[1], symbols[2], symbols[3], symbols[2], symbols[3], symbols[4]];
  // 错卦：阴阳全反（6↔7, 8↔9）
  const wrongSymbols = symbols.map(s => {
    if (s === 6 || s === 8) return 7;
    if (s === 7 || s === 9) return 8;
    return s;
  });
  // 综卦：上下颠倒
  const reversedSymbols = [...symbols].reverse();
  return { mutualSymbols, wrongSymbols, reversedSymbols };
}

function computeSchoolResults(symbols: number[], mainDiagram: SixtyFourDiagram, lunarInfo: LunarInfo) {
  const gutiSchoolResult = calcGutiSchool(symbols, mainDiagram, lunarInfo);
  return { gutiSchoolResult };
}

export const useHexagramStore = create<HexagramState>()(
  persist(
    (set, get) => ({
      currentType: 'coin',
      question: '',
      owner: '',
      gender: '',
      symbols: [],

      lunarInfo: null,
      divinationDate: null,

      mainDiagram: null,
      changedDiagram: null,
      hostDiagram: null,
      sixMembers: [],
      sixGods: [],
      eachOther: null,
      decorations: [],
      godEvils: [],
      changeMeans: [],
      nayin: [],

      mutualSymbols: [],
      wrongSymbols: [],
      reversedSymbols: [],

      // 梅花易数流派
      gutiSchoolResult: null,

      // 新梅花易数模块
      meiHuaResult: null,
      meiHuaInterpretation: null,

      // 六爻AI解读
      liuyaoInterpretation: null,

      // 用神
      yongShen: null,

      records: [],

      error: null,

      locked: false,
      auxiliary: DEFAULT_AUXILIARY,
      skipNextReset: false,
      currentMeihuaMethod: 'year-month-time',
      liuyaoSnapshot: null,
      meihuaSnapshot: null,

      divine: (symbols, type, date) => {
        try {
          const useDate = date || new Date();
          const lunarInfo = getLunarInfo(useDate);
          const computed = computeAll(symbols, lunarInfo);
          const isMeihua = isMeihuaType(type);
          const meihuaExtra = isMeihua ? computeMeiHuaExtra(symbols) : { mutualSymbols: [], wrongSymbols: [], reversedSymbols: [] };
          const schoolResults = (isMeihua && computed.mainDiagram)
            ? computeSchoolResults(symbols, computed.mainDiagram, lunarInfo)
            : { gutiSchoolResult: null };

          // 桥接新旧系统：为旧路径同步填充新模块数据
          let meiHuaResult: MeiHuaResult | null = null;
          let meiHuaInterpretation: MeiHuaInterpretation | null = null;
          if (isMeihua) {
            meiHuaResult = buildMeiHuaResultFromSymbols(symbols, lunarInfo, type);
            meiHuaInterpretation = interpretMeiHua(meiHuaResult);
          }

          set({
            currentType: type,
            symbols,
            lunarInfo,
            divinationDate: useDate,
            error: null,
            ...computed,
            ...meihuaExtra,
            ...schoolResults,
            meiHuaResult,
            meiHuaInterpretation,
          });
        } catch (e) {
          set({ error: e instanceof Error ? e.message : '起卦失败' });
        }
      },

      divineMeiHua: (methodId, params) => {
        try {
          const result = divineMeiHuaNew(methodId, params);
          const interpretation = interpretMeiHua(result);

          // 提取 symbols 用于兼容旧逻辑
          const symbols = result.benYaoList.map((yao, i) => {
            if (i === result.movingLine - 1) {
              return yao ? 9 : 6; // 动爻：阳爻=9(老阳)，阴爻=6(老阴)
            }
            return yao ? 7 : 8; // 静爻：阳爻=7(少阳)，阴爻=8(少阴)
          });

          const lunarInfo = getLunarInfo(new Date());
          const computed = computeAll(symbols, lunarInfo);
          const meihuaExtra = computeMeiHuaExtra(symbols);
          const schoolResults = computed.mainDiagram
            ? computeSchoolResults(symbols, computed.mainDiagram, lunarInfo)
            : { gutiSchoolResult: null };

          // 将原始输入文字保存到 question 字段，供 AI 解读时引用
          const rawInput = result.originalInput || ('text' in params ? params.text : '') || '';

          set({
            currentType: methodId as unknown as DivinationType,
            symbols,
            lunarInfo,
            divinationDate: new Date(),
            error: null,
            question: rawInput,
            ...computed,
            ...meihuaExtra,
            ...schoolResults,
            meiHuaResult: result,
            meiHuaInterpretation: interpretation,
          });
        } catch (e) {
          set({ error: e instanceof Error ? e.message : '起卦失败' });
        }
      },

      loadRecord: (record) => {
        if (record.symbols.length !== 6) return;
        const storedLunar = record.lunarInfo as LunarInfo | undefined;
        const lunarInfo = storedLunar || getLunarInfo(new Date(record.createdAt));
        try {
          const computed = computeAll(record.symbols, lunarInfo);
          const isMeihua = record.type === 'plumagram';
          const meihuaExtra = isMeihua ? computeMeiHuaExtra(record.symbols) : { mutualSymbols: [], wrongSymbols: [], reversedSymbols: [] };
          const schoolResults = (isMeihua && computed.mainDiagram)
            ? computeSchoolResults(record.symbols, computed.mainDiagram, lunarInfo)
            : { gutiSchoolResult: null };

          // 回退：旧卦例可能没有 meiHuaResult，通过桥接重建
          let meiHuaResult: MeiHuaResult | null = record.meiHuaResult || null;
          let meiHuaInterpretation: MeiHuaInterpretation | null = record.meiHuaInterpretation || null;
          const methodType = (record.methodType as string) || 'year-month-time';
          if (isMeihua && !meiHuaResult) {
            meiHuaResult = buildMeiHuaResultFromSymbols(record.symbols, lunarInfo, methodType);
            meiHuaInterpretation = interpretMeiHua(meiHuaResult);
          }

          set({
            currentType: (isMeihua ? methodType : 'coin') as DivinationType,
            symbols: record.symbols,
            question: record.question || '',
            owner: (record.owner as string | undefined) || '',
            lunarInfo,
            skipNextReset: true,
            liuyaoInterpretation: !isMeihua ? (record.liuyaoInterpretation || null) : null,
            yongShen: !isMeihua ? (record.yongShen || null) : null,
            ...computed,
            ...meihuaExtra,
            ...schoolResults,
            meiHuaResult,
            meiHuaInterpretation,
          });
        } catch {
          toast('加载卦例失败', 'error');
        }
      },

      saveCurrentHexagram: async () => {
        const state = get();
        if (state.symbols.length !== 6 || !state.mainDiagram) return null;

        const isMeihua = isMeihuaType(state.currentType);

        const record: HexagramRecord = {
          id: hexagramDb.generateId(),
          question: state.question,
          owner: state.owner,
          type: isMeihua ? 'plumagram' : 'hexagram',
          methodType: isMeihua ? String(state.currentType) : undefined,
          symbols: state.symbols,
          diagramName: state.mainDiagram.name,
          changedDiagramName: state.changedDiagram?.name,
          lunarInfo: state.lunarInfo || undefined,
          createdAt: Date.now(),
          // 保存新模块数据以便恢复
          meiHuaResult: state.meiHuaResult || undefined,
          meiHuaInterpretation: state.meiHuaInterpretation || undefined,
          liuyaoInterpretation: !isMeihua ? (state.liuyaoInterpretation || undefined) : undefined,
          yongShen: !isMeihua ? (state.yongShen || undefined) : undefined,
        };

        try {
          const tableName = isMeihua ? 'plumagrams' : 'hexagrams';
          await new Promise<void>((resolve, reject) => {
            hexagramDb.save(tableName, record, true, () => resolve(), () => reject(new Error('保存失败')));
          });
          await get().loadRecords();
          return record.id;
        } catch {
          toast('卦例保存失败', 'error');
          return null;
        }
      },

      loadRecords: async (offset, limit) => {
        await hexagramDb.ready;
        if (offset !== undefined && limit !== undefined) {
          hexagramDb.queryPaged('hexagrams', offset, limit);
          hexagramDb.queryPaged('plumagrams', offset, limit);
        }
        const hexagrams = hexagramDb.hexagrams || [];
        const plumagrams = hexagramDb.plumagrams || [];
        const allRecords = [...hexagrams, ...plumagrams].sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );
        set({ records: allRecords });
      },

      deleteRecord: async (id) => {
        const state = get();
        const record = state.records.find(r => r.id === id);
        if (!record) return;

        const tableName = record.type === 'plumagram' ? 'plumagrams' : 'hexagrams';
        await new Promise<void>((resolve, reject) => {
          try {
            hexagramDb.delete(tableName, id, () => resolve());
          } catch (e) {
            reject(e);
          }
        });
        await get().loadRecords();
      },

      reset: () => {
        set({
          currentType: 'coin',
          question: '',
          owner: '',
          gender: '',
          symbols: [],
          lunarInfo: null,
          divinationDate: null,
          mainDiagram: null,
          changedDiagram: null,
          hostDiagram: null,
          sixMembers: [],
          sixGods: [],
          eachOther: null,
          decorations: [],
          godEvils: [],
          changeMeans: [],
          nayin: [],
          mutualSymbols: [],
          wrongSymbols: [],
          reversedSymbols: [],
          gutiSchoolResult: null,
          meiHuaResult: null,
          meiHuaInterpretation: null,
          liuyaoInterpretation: null,
          yongShen: null,
          error: null,
        });
      },

      setLocked: (locked) => set({ locked }),
      setAuxiliary: (config) => set(state => ({ auxiliary: { ...state.auxiliary, ...config } })),
      setQuestion: (question) => set({ question }),
      setOwner: (owner) => set({ owner }),
      setGender: (gender) => set({ gender }),
      setLiuyaoInterpretation: (text) => set({ liuyaoInterpretation: text }),
      setYongShen: (yongShen) => set({ yongShen }),
      clearSkipNextReset: () => set({ skipNextReset: false }),
      setCurrentMeihuaMethod: (method) => set({ currentMeihuaMethod: method }),

      saveSnapshot: (page) => {
        const s = get();
        const snapshot: HexagramSnapshot = {
          currentType: s.currentType, question: s.question, owner: s.owner, gender: s.gender,
          symbols: s.symbols, lunarInfo: s.lunarInfo, divinationDate: s.divinationDate,
          mainDiagram: s.mainDiagram, changedDiagram: s.changedDiagram, hostDiagram: s.hostDiagram,
          sixMembers: s.sixMembers, sixGods: s.sixGods, eachOther: s.eachOther,
          decorations: s.decorations, godEvils: s.godEvils, changeMeans: s.changeMeans,
          mutualSymbols: s.mutualSymbols, wrongSymbols: s.wrongSymbols, reversedSymbols: s.reversedSymbols,
          gutiSchoolResult: s.gutiSchoolResult,
          meiHuaResult: s.meiHuaResult, meiHuaInterpretation: s.meiHuaInterpretation,
          liuyaoInterpretation: s.liuyaoInterpretation,
          yongShen: s.yongShen,
        };
        if (page === 'liuyao') set({ liuyaoSnapshot: snapshot });
        else set({ meihuaSnapshot: snapshot });
      },

      restoreSnapshot: (page) => {
        const snapshot = page === 'liuyao' ? get().liuyaoSnapshot : get().meihuaSnapshot;
        if (!snapshot) return false;
        set({ ...snapshot });
        return true;
      },
    }),
    {
      name: 'hexagram-auxiliary',
      partialize: (state) => ({ auxiliary: state.auxiliary, locked: state.locked }),
    }
  )
);
