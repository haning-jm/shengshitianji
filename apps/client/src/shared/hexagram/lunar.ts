import { Solar } from 'lunar-javascript';
import { earthBranches, getSixtyYearsCycle } from './consts';
import type { LunarInfo } from './types';

/**
 * 根据日柱获取空亡（旬空）地支
 */
export function getDeadBranches(dayGanZhi: string): string[] {
  const sixtyCycle = getSixtyYearsCycle();
  // SixtyYearsCycleItem = { heavenStem: {name}, earthBranch: {name} }
  const index = sixtyCycle.findIndex(item => item.heavenStem.name + item.earthBranch.name === dayGanZhi);
  if (index === -1) return [];

  // 找到该旬的起始位置（甲开头，每10个一旬）
  const xunStart = Math.floor(index / 10) * 10;
  // 旬末为癸（第10个），其地支之后的两个地支为空亡
  const guiIndex = xunStart + 9;
  const guiBranch = sixtyCycle[guiIndex].earthBranch.name;
  const branchKeys = Object.keys(earthBranches); // ['子','丑','寅',...]
  const guiBranchIndex = branchKeys.indexOf(guiBranch);
  // 空亡 = 癸地支之后的两个地支
  const dead1 = branchKeys[(guiBranchIndex + 1) % 12];
  const dead2 = branchKeys[(guiBranchIndex + 2) % 12];
  return [dead1, dead2];
}

/**
 * 获取农历信息
 */
export function getLunarInfo(date: Date): LunarInfo {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const baZi = lunar.getBaZi(); // [年柱, 月柱, 日柱, 时柱] 字符串数组

  const year = baZi[0];
  const month = baZi[1];
  const day = baZi[2];
  const time = baZi[3];

  // 提取地支（第二个字符）
  const monthBranch = month.charAt(1);
  const dayBranch = day.charAt(1);
  const timeBranch = time.charAt(1);
  const yearBranch = year.charAt(1);

  // 计算空亡
  const deadBranches = getDeadBranches(day);

  // 农历数字（用于梅花起卦）
  const lunarYear = lunar.getYear();
  const lunarMonth = lunar.getMonth();
  const lunarDay = lunar.getDay();
  // 地支数：子=1, 丑=2, ... 亥=12
  const branchKeys = Object.keys(earthBranches);
  const timeBranchIndex = branchKeys.indexOf(timeBranch);
  const timeNum = timeBranchIndex + 1;
  const yearBranchIndex = branchKeys.indexOf(yearBranch);
  const yearBranchNum = yearBranchIndex + 1;

  return {
    year,
    month,
    day,
    time,
    monthBranch,
    dayBranch,
    deadBranches,
    yearNum: lunarYear,
    yearBranchNum,
    monthNum: lunarMonth,
    dayNum: lunarDay,
    timeNum,
  };
}

/**
 * 检查是否为晚子时（23点-24点）
 */
export function isLateNightHour(date: Date): boolean {
  return date.getHours() === 23;
}
