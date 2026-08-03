/**
 * 地支关系（六冲 / 三合 / 六合 / 六害 / 相刑）
 *
 * 被 jiaqu（嫁娶择日）和 hehun（合婚）共同使用。
 */

// ===== 六冲 =====

export const LIU_CHONG: ReadonlyArray<readonly [string, string]> = [
  ['子', '午'], ['丑', '未'], ['寅', '申'],
  ['卯', '酉'], ['辰', '戌'], ['巳', '亥'],
];

export function isChong(a: string, b: string): boolean {
  return LIU_CHONG.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

// ===== 三合 =====

export const SAN_HE: ReadonlyArray<readonly string[]> = [
  ['申', '子', '辰'],
  ['寅', '午', '戌'],
  ['亥', '卯', '未'],
  ['巳', '酉', '丑'],
];

export function isSanHe(a: string, b: string): boolean {
  return SAN_HE.some((g) => g.includes(a) && g.includes(b));
}

// ===== 六合 =====

export const LIU_HE: ReadonlyArray<readonly [string, string]> = [
  ['子', '丑'], ['寅', '亥'], ['卯', '戌'],
  ['辰', '酉'], ['巳', '申'], ['午', '未'],
];

export function isLiuHe(a: string, b: string): boolean {
  return LIU_HE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

// ===== 六害 =====

export const LIU_HAI: ReadonlyArray<readonly [string, string]> = [
  ['子', '未'], ['丑', '午'], ['寅', '巳'],
  ['卯', '辰'], ['申', '亥'], ['酉', '戌'],
];

export function isHai(a: string, b: string): boolean {
  return LIU_HAI.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

// ===== 相刑 =====

export const XING_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['寅', '巳'], ['寅', '申'], ['巳', '申'],
  ['丑', '戌'], ['戌', '未'],
  ['子', '卯'],
];

export const ZI_XING: ReadonlySet<string> = new Set(['辰', '午', '酉', '亥']);

export function isXing(a: string, b: string): boolean {
  if (a === b && ZI_XING.has(a)) return true;
  return XING_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

// ===== 六害断语 =====

export const LIU_HAI_SAYING: Record<string, string> = {
  '子未': '羊鼠相逢一旦休',
  '未子': '羊鼠相逢一旦休',
  '丑午': '白马犯青牛',
  '午丑': '白马犯青牛',
  '寅巳': '蛇虎如刀错',
  '巳寅': '蛇虎如刀错',
  '卯辰': '龙兔泪交流',
  '辰卯': '龙兔泪交流',
  '申亥': '猪猴不到头',
  '亥申': '猪猴不到头',
  '酉戌': '金鸡怕玉犬',
  '戌酉': '金鸡怕玉犬',
};

export function getLiuHaiSaying(a: string, b: string): string | null {
  return LIU_HAI_SAYING[`${a}${b}`] ?? null;
}

// ===== 地支生肖 =====

export const ZHI_XIAO: Record<string, string> = {
  子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇',
  午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪',
};