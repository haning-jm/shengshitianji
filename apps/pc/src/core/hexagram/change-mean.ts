import { relation } from './consts';
import type { ChangeMeanResult } from './types';

// 五行相生
const generateMap: Record<string, string> = {
  '木': '火', '火': '土', '土': '金', '金': '水', '水': '木',
};

// 五行相克
const overcomeMap: Record<string, string> = {
  '木': '土', '土': '水', '水': '火', '火': '金', '金': '木',
};

// 检查两支是否六冲
function isImpact(branch1: string, branch2: string): boolean {
  return relation.impact.some(pair =>
    pair.factors.some(f => f.name === branch1) && pair.factors.some(f => f.name === branch2)
  );
}

// 检查两支是否六合
function isCombine6(branch1: string, branch2: string): boolean {
  return relation.combine6.some(pair =>
    pair.factors.some(f => f.name === branch1) && pair.factors.some(f => f.name === branch2)
  );
}

// 化进：同五行进位（参考 Vue 项目）
const huaJinPairs: [string, string][] = [
  ['亥', '子'], ['寅', '卯'], ['巳', '午'], ['申', '酉'],
  ['丑', '辰'], ['辰', '未'], ['未', '戌'], ['戌', '丑'],
];

// 化退：同五行退位
const huaTuiPairs: [string, string][] = [
  ['子', '亥'], ['卯', '寅'], ['午', '巳'], ['酉', '申'],
  ['辰', '丑'], ['未', '辰'], ['戌', '未'], ['丑', '戌'],
];

// 化绝：变爻为绝地
const huaJueMap: Record<string, string> = {
  '木': '申', '火': '亥', '金': '寅', '水': '巳',
};

// 化长生：变爻为长生地（参考 Vue 项目，土随水长生在申）
const huaChangShengMap: Record<string, string> = {
  '水': '申', '土': '申', '木': '亥', '火': '寅', '金': '巳',
};

// 化墓：变爻为墓库
const huaMuMap: Record<string, string> = {
  '木': '未', '火': '戌', '金': '丑', '水': '辰',
};

export function getChangeMean(
  originalBranch: string,
  changedBranch: string,
  originalElement: string,
  changedElement: string
): ChangeMeanResult[] {
  const results: ChangeMeanResult[] = [];

  // 反吟：主变两支六冲
  if (isImpact(originalBranch, changedBranch)) {
    results.push({ meaning: '反吟' });
  }

  // 伏吟：主变两支相同
  if (originalBranch === changedBranch) {
    results.push({ meaning: '伏吟' });
  }

  // 回头克：变爻五行克主爻五行
  if (overcomeMap[changedElement] === originalElement) {
    results.push({ meaning: '回头克' });
  }

  // 回头生：变爻五行生主爻五行
  if (generateMap[changedElement] === originalElement) {
    results.push({ meaning: '回头生' });
  }

  // 化进
  if (huaJinPairs.some(([a, b]) => a === originalBranch && b === changedBranch)) {
    results.push({ meaning: '化进' });
  }

  // 化退
  if (huaTuiPairs.some(([a, b]) => a === originalBranch && b === changedBranch)) {
    results.push({ meaning: '化退' });
  }

  // 化绝
  if (huaJueMap[originalElement] === changedBranch) {
    results.push({ meaning: '化绝' });
  }

  // 化长生
  if (huaChangShengMap[originalElement] === changedBranch) {
    results.push({ meaning: '化长生' });
  }

  // 化墓
  if (huaMuMap[originalElement] === changedBranch) {
    results.push({ meaning: '化墓' });
  }

  // 化合绊：主变两支六合
  if (isCombine6(originalBranch, changedBranch)) {
    results.push({ meaning: '化合绊' });
  }

  return results;
}
