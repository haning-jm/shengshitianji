import { earthBranches } from './consts';
import type { SixMemberInfo, GodEvilResult } from './types';

// 地支名称列表（按顺序：子丑寅卯辰巳午未申酉戌亥）
const branchKeys = Object.keys(earthBranches);

function getBranchIndex(branch: string): number {
  return branchKeys.indexOf(branch);
}

// 按偏移量移动地支
function shiftBranch(branch: string, offset: number): string {
  const index = getBranchIndex(branch);
  if (index < 0) return '';
  return branchKeys[(index + offset + branchKeys.length * 12) % branchKeys.length];
}

// ==================== 日支神煞（基于三合局） ====================

// 驿马：日支三合第一支的对冲
// 寅午戌→申, 巳酉丑→亥, 亥卯未→巳, 申子辰→寅
function getYiMa(dayBranch: string): string {
  const map: Record<string, string> = {
    '寅': '申', '午': '申', '戌': '申',
    '巳': '亥', '酉': '亥', '丑': '亥',
    '亥': '巳', '卯': '巳', '未': '巳',
    '申': '寅', '子': '寅', '辰': '寅',
  };
  return map[dayBranch] || '';
}

// 桃花：日支三合中间支的帝旺后一位
// 寅午戌→卯, 巳酉丑→午, 亥卯未→子, 申子辰→酉
function getTaoHua(dayBranch: string): string {
  const map: Record<string, string> = {
    '寅': '卯', '午': '卯', '戌': '卯',
    '巳': '午', '酉': '午', '丑': '午',
    '亥': '子', '卯': '子', '未': '子',
    '申': '酉', '子': '酉', '辰': '酉',
  };
  return map[dayBranch] || '';
}

// 华盖：日支三合最后支（墓库）
// 寅午戌→戌, 巳酉丑→丑, 亥卯未→未, 申子辰→辰
function getHuaGai(dayBranch: string): string {
  const map: Record<string, string> = {
    '寅': '戌', '午': '戌', '戌': '戌',
    '巳': '丑', '酉': '丑', '丑': '丑',
    '亥': '未', '卯': '未', '未': '未',
    '申': '辰', '子': '辰', '辰': '辰',
  };
  return map[dayBranch] || '';
}

// 将星：日支三合中间支（帝旺）
// 寅午戌→午, 巳酉丑→酉, 亥卯未→卯, 申子辰→子
function getJiangXing(dayBranch: string): string {
  const map: Record<string, string> = {
    '寅': '午', '午': '午', '戌': '午',
    '巳': '酉', '酉': '酉', '丑': '酉',
    '亥': '卯', '卯': '卯', '未': '卯',
    '申': '子', '子': '子', '辰': '子',
  };
  return map[dayBranch] || '';
}

// 谋星：日支三合墓库的对冲
// 寅午戌→辰, 巳酉丑→未, 亥卯未→丑, 申子辰→戌
function getMouXing(dayBranch: string): string {
  const map: Record<string, string> = {
    '寅': '辰', '午': '辰', '戌': '辰',
    '巳': '未', '酉': '未', '丑': '未',
    '亥': '丑', '卯': '丑', '未': '丑',
    '申': '戌', '子': '戌', '辰': '戌',
  };
  return map[dayBranch] || '';
}

// 劫煞：日支三合第一支的前三位
// 寅午戌→亥, 巳酉丑→寅, 亥卯未→申, 申子辰→巳
function getJieSha(dayBranch: string): string {
  const map: Record<string, string> = {
    '寅': '亥', '午': '亥', '戌': '亥',
    '巳': '寅', '酉': '寅', '丑': '寅',
    '亥': '申', '卯': '申', '未': '申',
    '申': '巳', '子': '巳', '辰': '巳',
  };
  return map[dayBranch] || '';
}

// 灾煞：劫煞的后一位
// 寅午戌→子, 巳酉丑→卯, 亥卯未→酉, 申子辰→午
function getZaiSha(dayBranch: string): string {
  const map: Record<string, string> = {
    '寅': '子', '午': '子', '戌': '子',
    '巳': '卯', '酉': '卯', '丑': '卯',
    '亥': '酉', '卯': '酉', '未': '酉',
    '申': '午', '子': '午', '辰': '午',
  };
  return map[dayBranch] || '';
}

// 破碎：按日支类别
// 寅申巳亥→酉, 子午卯酉→巳, 辰戌丑未→丑
function getPoSui(dayBranch: string): string {
  if (['寅', '申', '巳', '亥'].includes(dayBranch)) return '酉';
  if (['子', '午', '卯', '酉'].includes(dayBranch)) return '巳';
  if (['辰', '戌', '丑', '未'].includes(dayBranch)) return '丑';
  return '';
}

// ==================== 日干神煞 ====================

// 禄神：日干对应地支
function getLuShen(dayStem: string): string {
  const map: Record<string, string> = {
    '甲': '寅', '乙': '卯', '丙': '巳', '丁': '午',
    '戊': '巳', '己': '午', '庚': '申', '辛': '酉',
    '壬': '亥', '癸': '子',
  };
  return map[dayStem] || '';
}

// 羊刃：日干帝旺地支
function getYangRen(dayStem: string): string {
  const map: Record<string, string> = {
    '甲': '卯', '乙': '寅', '丙': '午', '丁': '巳',
    '戊': '午', '己': '巳', '庚': '酉', '辛': '申',
    '壬': '子', '癸': '亥',
  };
  return map[dayStem] || '';
}

// 文昌：日干对应地支
function getWenChang(dayStem: string): string {
  const map: Record<string, string> = {
    '甲': '巳', '乙': '午', '丙': '申', '丁': '酉',
    '戊': '申', '己': '酉', '庚': '亥', '辛': '子',
    '壬': '寅', '癸': '卯',
  };
  return map[dayStem] || '';
}

// 贵人：日干对应地支（昼夜两位）
function getGuiRen(dayStem: string): string[] {
  const map: Record<string, string[]> = {
    '甲': ['丑', '未'], '戊': ['丑', '未'],
    '乙': ['子', '申'], '己': ['子', '申'],
    '丙': ['酉', '亥'], '丁': ['酉', '亥'],
    '壬': ['卯', '巳'], '癸': ['卯', '巳'],
    '庚': ['午', '寅'], '辛': ['午', '寅'],
  };
  return map[dayStem] || [];
}

// ==================== 月支神煞 ====================

// 天医：月支后一位（-1）
function getTianYi(monthBranch: string): string {
  return shiftBranch(monthBranch, -1);
}

// 地医：月支后七位（-7，即+5）
function getDiYi(monthBranch: string): string {
  return shiftBranch(monthBranch, -7);
}

// 天马：月支对应（branches[index*2+2]）
function getTianMa(monthBranch: string): string {
  const index = getBranchIndex(monthBranch);
  if (index < 0) return '';
  return branchKeys[(index * 2 + 2) % 12];
}

// 生气：月支后两位（-2）
function getShengQi(monthBranch: string): string {
  return shiftBranch(monthBranch, -2);
}

// 死气：月支后八位（-8，即+4）
function getSiQi(monthBranch: string): string {
  return shiftBranch(monthBranch, -8);
}

// 血支：月支后一位（-1）
function getXueZhi(monthBranch: string): string {
  return shiftBranch(monthBranch, -1);
}

// 天喜：月支对应
// 亥子丑→未, 寅卯辰→戌, 巳午未→丑, 申酉戌→辰
function getTianXi(monthBranch: string): string {
  const map: Record<string, string> = {
    '亥': '未', '子': '未', '丑': '未',
    '寅': '戌', '卯': '戌', '辰': '戌',
    '巳': '丑', '午': '丑', '未': '丑',
    '申': '辰', '酉': '辰', '戌': '辰',
  };
  return map[monthBranch] || '';
}

// ==================== 年支神煞 ====================

// 孤辰寡宿：年支对应
function getGuGua(yearBranch: string): { gu: string; gua: string } {
  const map: Record<string, { gu: string; gua: string }> = {
    '亥': { gu: '寅', gua: '戌' }, '子': { gu: '寅', gua: '戌' }, '丑': { gu: '寅', gua: '戌' },
    '寅': { gu: '巳', gua: '丑' }, '卯': { gu: '巳', gua: '丑' }, '辰': { gu: '巳', gua: '丑' },
    '巳': { gu: '申', gua: '辰' }, '午': { gu: '申', gua: '辰' }, '未': { gu: '申', gua: '辰' },
    '申': { gu: '亥', gua: '未' }, '酉': { gu: '亥', gua: '未' }, '戌': { gu: '亥', gua: '未' },
  };
  return map[yearBranch] || { gu: '', gua: '' };
}

// 病符：年支后一位（-1）
function getBingFu(yearBranch: string): string {
  return shiftBranch(yearBranch, -1);
}

// 丧门：年前两位（+2）
function getSangMen(yearBranch: string): string {
  return shiftBranch(yearBranch, 2);
}

// 吊客：年支后两位（-2）
function getDiaoKe(yearBranch: string): string {
  return shiftBranch(yearBranch, -2);
}

// 大耗：年支前六位（+6）
function getDaHao(yearBranch: string): string {
  return shiftBranch(yearBranch, 6);
}

// 小耗：年支前五位（+5）
function getXiaoHao(yearBranch: string): string {
  return shiftBranch(yearBranch, 5);
}

/**
 * 获取所有神煞
 * @param sixMembers 六爻信息数组
 * @param monthBranch 月令地支
 * @param dayBranch 日建地支
 * @param yearBranch 年支
 * @param dayStem 日干
 * @returns 每爻对应的神煞数组
 */
export function getGodEvil(
  sixMembers: SixMemberInfo[],
  monthBranch: string,
  dayBranch: string,
  yearBranch: string,
  dayStem: string,
): GodEvilResult[][] {
  // 日神煞（基于日支和日干）
  const dayGodEvils: { name: string; branch: string; nature: GodEvilResult['nature'] }[] = [
    { name: '驿马', branch: getYiMa(dayBranch), nature: 'neutral' },
    { name: '桃花', branch: getTaoHua(dayBranch), nature: 'neutral' },
    { name: '华盖', branch: getHuaGai(dayBranch), nature: 'neutral' },
    { name: '将星', branch: getJiangXing(dayBranch), nature: 'good' },
    { name: '谋星', branch: getMouXing(dayBranch), nature: 'good' },
    { name: '劫煞', branch: getJieSha(dayBranch), nature: 'bad' },
    { name: '灾煞', branch: getZaiSha(dayBranch), nature: 'bad' },
    { name: '破碎', branch: getPoSui(dayBranch), nature: 'bad' },
    { name: '禄神', branch: getLuShen(dayStem), nature: 'good' },
    { name: '羊刃', branch: getYangRen(dayStem), nature: 'bad' },
    { name: '文昌', branch: getWenChang(dayStem), nature: 'good' },
  ];

  // 贵人（昼夜）
  const guiRens = getGuiRen(dayStem);
  guiRens.forEach(b => dayGodEvils.push({ name: '贵人', branch: b, nature: 'good' }));

  // 月神煞
  const monthGodEvils: { name: string; branch: string; nature: GodEvilResult['nature'] }[] = [
    { name: '天医', branch: getTianYi(monthBranch), nature: 'good' },
    { name: '地医', branch: getDiYi(monthBranch), nature: 'good' },
    { name: '天马', branch: getTianMa(monthBranch), nature: 'good' },
    { name: '生气', branch: getShengQi(monthBranch), nature: 'good' },
    { name: '死气', branch: getSiQi(monthBranch), nature: 'bad' },
    { name: '血支', branch: getXueZhi(monthBranch), nature: 'bad' },
    { name: '天喜', branch: getTianXi(monthBranch), nature: 'good' },
  ];

  // 年神煞
  const { gu, gua } = getGuGua(yearBranch);
  const yearGodEvils: { name: string; branch: string; nature: GodEvilResult['nature'] }[] = [
    { name: '孤辰', branch: gu, nature: 'bad' },
    { name: '寡宿', branch: gua, nature: 'bad' },
    { name: '病符', branch: getBingFu(yearBranch), nature: 'bad' },
    { name: '丧门', branch: getSangMen(yearBranch), nature: 'bad' },
    { name: '吊客', branch: getDiaoKe(yearBranch), nature: 'bad' },
    { name: '大耗', branch: getDaHao(yearBranch), nature: 'bad' },
    { name: '小耗', branch: getXiaoHao(yearBranch), nature: 'bad' },
  ];

  const allGodEvils: (Omit<GodEvilResult, 'category'> & { _category: 'day' | 'month' | 'year' })[] = [
    ...dayGodEvils.map(g => ({ ...g, _category: 'day' as const })),
    ...monthGodEvils.map(g => ({ ...g, _category: 'month' as const })),
    ...yearGodEvils.map(g => ({ ...g, _category: 'year' as const })),
  ];

  // 将神煞分配到各爻
  return sixMembers.map(member => {
    const result: GodEvilResult[] = [];
    allGodEvils.forEach(g => {
      if (g.branch === member.earthBranch) {
        const { _category, ...rest } = g;
        result.push({ ...rest, category: _category });
      }
    });
    return result;
  });
}
