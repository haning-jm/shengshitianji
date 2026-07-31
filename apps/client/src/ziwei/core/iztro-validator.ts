/**
 * iztro 黑盒验证层（P3-19）
 *
 * 由于排盘完全依赖 iztro 黑盒无验证机制，本模块对 iztro 输出的关键
 * 计算结果进行交叉验证。发现不一致时仅 logger.warn，不抛错、不
 * 阻断排盘。
 *
 * 验证规则保守，避免误报：
 * - 命宫地支：复现传统公式（寅起正月顺数月，逆数时）
 * - 五行局：用 JU_NAMES 表交叉校验 wuxingJu 与 wuxingJuName 一致性
 * - 紫微星位置：复现 iztro getStartIndex 算法（起紫微星诀）
 * - 紫微天府对宫关系：验证 fixMod(4 - ziweiBranch, 12) = 天府branch
 *
 * 不修改 iztro 调用方式，仅读取已生成 chart 做事后校验。
 * 参考：node_modules/iztro/lib/star/location.js (getStartIndex)
 *       node_modules/iztro/lib/astro/palace.js (fixLunarMonthIndex)
 */

import type { ZiweiChart } from './types';
import { JU_NAMES } from './constants';
import { logger } from '@/shared/utils/logger';

/** 模运算（始终返回非负结果，等价于 iztro 的 fixIndex） */
function fixMod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/**
 * 复现 iztro getStartIndex 起紫微星诀算法
 * 参考 node_modules/iztro/lib/star/location.js
 *
 * 口诀：
 *   六五四三二，酉午亥辰丑，
 *   局数除日数，商数宫前走；
 *   若见数无余，便要起虎口，
 *   日数小於局，还直宫中守。
 *
 * @param ju 五行局数（2-6）
 * @param lunarDay 农历日（已按晚子时规则调整）
 * @returns 紫微星地支索引（0-11），或 null 表示无法计算
 */
function computeZiweiPos(ju: number, lunarDay: number): number | null {
  if (ju < 2 || ju > 6) return null;
  if (lunarDay < 1 || lunarDay > 30) return null;

  let offset = -1;
  let quotient = 0;
  let remainder = -1;
  let iter = 0;

  // 寻找最小的 offset 使 (lunarDay + offset) % ju === 0
  do {
    offset++;
    const divisor = lunarDay + offset;
    quotient = Math.floor(divisor / ju);
    remainder = divisor % ju;
    iter++;
  } while (remainder !== 0 && iter < 100);

  // 安全保护：理论上 ju 次迭代内必能整除
  if (remainder !== 0) return null;

  // 将商除以 12 取余数
  quotient %= 12;
  // 以商减一（因为需要从 0 开始）作为起始位置（寅相对索引）
  let ziweiIndex = quotient - 1;
  if (offset % 2 === 0) {
    // 偶数次循环：顺时针数到循环数
    ziweiIndex += offset;
  } else {
    // 奇数次循环：逆时针数到循环数
    ziweiIndex -= offset;
  }
  ziweiIndex = fixMod(ziweiIndex, 12);

  // ziweiIndex 是寅相对索引（0=寅），转回地支索引（0=子）
  return fixMod(ziweiIndex + 2, 12);
}

/**
 * 验证命宫地支
 *
 * 传统公式：命宫 = 寅起正月顺数月，逆数时
 * iztro 实现（推导自 fixLunarMonthIndex + soulIndex）：
 *   mingGongBranch = fixMod(lunarMonth + 1 + adj - timeBranchIndex, 12)
 *     其中 adj = (isLeapMonth && lunarDay > 15 && timeIndex !== 12) ? 1 : 0
 *          timeBranchIndex = isLateZiShi ? 0 : hour  （晚子时实际为子时）
 *
 * 保守策略：闰月下半月（需 adj=1）跳过验证，
 * 避免 iztro fixLeap 行为差异导致误报。
 */
function validateMingGong(chart: ZiweiChart): void {
  const { lunarInfo, birthInfo, mingGongBranch } = chart;
  const { lunarMonth, lunarDay, isLeapMonth } = lunarInfo;
  const { hour, isLateZiShi } = birthInfo;

  // 保守：闰月下半月跳过（iztro fixLeap 行为复杂，避免误报）
  if (isLeapMonth && lunarDay > 15 && !isLateZiShi) return;

  // timeBranchIndex：晚子时（timeIndex=12）实际为子时（索引0）
  const timeBranchIndex = isLateZiShi ? 0 : hour;
  // 公式：mingGongBranch = fixMod(lunarMonth + 1 + adj - timeBranchIndex, 12)
  // 上面已跳过 adj=1 的场景，此处 adj 恒为 0
  const expected = fixMod(lunarMonth + 1 - timeBranchIndex, 12);

  if (expected !== mingGongBranch) {
    logger.warn(
      '[iztro-validator]', '命宫地支',
      'expected', expected,
      'vs actual', mingGongBranch,
    );
  }
}

/**
 * 验证五行局：wuxingJu 与 wuxingJuName 一致性
 * 用 JU_NAMES 表交叉校验
 */
function validateWuxingJu(chart: ZiweiChart): void {
  const { wuxingJu, wuxingJuName } = chart;
  const expectedName = JU_NAMES[wuxingJu];
  if (!expectedName) {
    logger.warn('[iztro-validator]', '五行局数值异常', wuxingJu);
    return;
  }
  if (expectedName !== wuxingJuName) {
    logger.warn(
      '[iztro-validator]', '五行局名称',
      'expected', expectedName,
      'vs actual', wuxingJuName,
    );
  }
}

/**
 * 验证紫微星位置
 * 复现 iztro getStartIndex 算法，对比 chart.ziweiPos
 *
 * 晚子时（timeIndex=12）使 iztro 内部 lunarDay + 1（dayDivide 默认 'forward'）
 * 跨月保护：若 day 超过当月最大天数（29 或 30），iztro 会减去 maxDays，
 * 我们没有 maxDays 信息，保守跳过避免误报。
 */
function validateZiweiPos(chart: ZiweiChart): void {
  const { wuxingJu, lunarInfo, birthInfo, ziweiPos } = chart;
  const { lunarDay } = lunarInfo;
  const { isLateZiShi } = birthInfo;

  let day = lunarDay;
  if (isLateZiShi) {
    day = lunarDay + 1;
    // 跨月保护：lunarDay >= 29 时，day 可能 > maxDays，无 maxDays 信息则跳过
    if (day > 29) return;
  }

  const expected = computeZiweiPos(wuxingJu, day);
  if (expected === null) return;

  if (expected !== ziweiPos) {
    logger.warn(
      '[iztro-validator]', '紫微星位置',
      'expected', expected,
      'vs actual', ziweiPos,
    );
  }
}

/**
 * 验证紫微天府对宫关系
 *
 * 紫微与天府永远关于寅申线对称。
 * 由 iztro 源码 tianfuIndex = fixIndex(12 - ziweiIndex) 推导：
 *   tianfuBranch = fixMod(4 - ziweiBranch, 12)
 */
function validateZiweiTianfuSymmetry(chart: ZiweiChart): void {
  const { ziweiPos, palaces } = chart;
  const expectedTianfu = fixMod(4 - ziweiPos, 12);

  const tianfuPalace = palaces.find(
    p => p.stars.some(s => s.name === '天府' && s.type === 'major'),
  );
  if (!tianfuPalace) {
    logger.warn('[iztro-validator]', '天府星未找到');
    return;
  }
  if (tianfuPalace.branch !== expectedTianfu) {
    logger.warn(
      '[iztro-validator]', '紫微天府对宫关系',
      'expected 天府', expectedTianfu,
      'vs actual', tianfuPalace.branch,
    );
  }
}

/**
 * 对 iztro 输出的命盘做交叉验证
 * 仅 logger.warn，不抛错
 */
export function validateIztroOutput(chart: ZiweiChart): void {
  validateMingGong(chart);
  validateWuxingJu(chart);
  validateZiweiPos(chart);
  validateZiweiTianfuSymmetry(chart);
}
