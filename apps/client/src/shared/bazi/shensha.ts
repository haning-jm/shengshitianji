/**
 * 子平八字模块 - 神煞计算
 *
 * 神煞起例（书房派通法）：
 * - 日干起：天乙贵人、文昌、羊刃、禄神
 * - 年支起：驿马、桃花（咸池）、华盖、将星、孤辰、寡宿、亡神、劫煞
 * - 日柱起：魁罡（仅日柱为庚辰/壬辰/庚戌/戊戌四组之一）
 * - 日柱起：旬空（按所在旬查空亡地支）
 *
 * 神煞落点：以四柱地支为锚。神煞应落地支若出现在某柱地支，
 * 即标记该柱带此神煞。一柱可带多个神煞。
 */
import type { Pillar, PillarPosition, ShenSha, ShenShaCategory } from './types';
import {
  TIANYI_GUIREN, WENCHANG, XUETANG, YIMA, TAOHUA, HUAGAI, JIANGXING,
  YANGREN, LUSHEN, KUIGANG, GUCHEN, GUASU, WANGSHEN, JIESHA,
  ZAISHA, DAHUAO,
  HONG_LUAN, TIAN_XI,
  HONGYAN, LIUXIA, GULUAN, BAZHUAN, JIUCHOU,
  TAIJI_GUIREN, JINYU, XUEREN,
  TIANYI_DOCTOR, TIANSH_BY_SEASON,
  TIANDE, YUEDE,
  YIN_CHA_YANG_CUO, SHI_E_DAI_BAI, SI_FEI_BY_MONTH,
  BA_BAI_DAYS,
  getXunKong,
} from './constants';

/** 神煞查表入口：单地支型（如文昌、驿马、桃花、华盖、将星、羊刃、禄神、孤辰、寡宿、亡神、劫煞） */
type SingleBranchTable = Record<string, string>;

/** 神煞查表入口：双地支型（如天乙贵人、太极贵人） */
type DualBranchTable = Record<string, string[]>;

/** 神煞查表入口：单天干型（如天德、月德） */
type SingleGanTable = Record<string, string>;

interface PillarRef {
  position: PillarPosition;
  ganZhi: string;
  gan: string;
  zhi: string;
}

/**
 * 扫描四柱地支，命中神煞起例表中"应落地支"时生成神煞项。
 *
 * @param pillars      四柱数据
 * @param triggerGan   起例触发天干（日干或年干，依神煞种类而定）
 * @param table        单地支神煞表（如 YIMA）
 * @param name         神煞名
 * @param category     神煞分类
 * @param description  简述（可选）
 */
function scanSingleBranch(
  pillars: PillarRef[],
  triggerGan: string,
  table: SingleBranchTable,
  name: string,
  category: ShenShaCategory,
  description?: string,
): ShenSha[] {
  const target = table[triggerGan];
  if (!target) return [];
  const result: ShenSha[] = [];
  for (const p of pillars) {
    if (p.zhi === target) {
      result.push({ name, category, pillar: p.position, branch: p.zhi, description });
    }
  }
  return result;
}

/**
 * 扫描四柱地支，命中双地支神煞起例（仅天乙贵人）。
 */
function scanDualBranch(
  pillars: PillarRef[],
  triggerGan: string,
  table: DualBranchTable,
  name: string,
  category: ShenShaCategory,
  description?: string,
): ShenSha[] {
  const targets = table[triggerGan];
  if (!targets) return [];
  const result: ShenSha[] = [];
  for (const p of pillars) {
    if (targets.includes(p.zhi)) {
      result.push({ name, category, pillar: p.position, branch: p.zhi, description });
    }
  }
  return result;
}

/**
 * 扫描四柱天干，命中单天干神煞起例（天德、月德）。
 */
function scanGan(
  pillars: PillarRef[],
  triggerZhi: string,
  table: SingleGanTable,
  name: string,
  category: ShenShaCategory,
  description?: string,
): ShenSha[] {
  const target = table[triggerZhi];
  if (!target) return [];
  const result: ShenSha[] = [];
  for (const p of pillars) {
    if (p.gan === target) {
      result.push({ name, category, pillar: p.position, branch: p.zhi, description });
    }
  }
  return result;
}

/**
 * 计算四柱所有基础神煞
 *
 * @param pillars 四柱完整数据（年/月/日/时）
 * @returns 神煞数组（未做去重，可能一柱带多个神煞）
 */
export function computeShenShas(pillars: {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  time: Pillar;
}): ShenSha[] {
  const refs: PillarRef[] = [
    { position: 'year', ganZhi: pillars.year.ganZhi, gan: pillars.year.gan, zhi: pillars.year.zhi },
    { position: 'month', ganZhi: pillars.month.ganZhi, gan: pillars.month.gan, zhi: pillars.month.zhi },
    { position: 'day', ganZhi: pillars.day.ganZhi, gan: pillars.day.gan, zhi: pillars.day.zhi },
    { position: 'time', ganZhi: pillars.time.ganZhi, gan: pillars.time.gan, zhi: pillars.time.zhi },
  ];

  const dayGan = pillars.day.gan;
  const yearZhi = pillars.year.zhi;
  const monthZhi = pillars.month.zhi;
  const dayGanZhi = pillars.day.ganZhi;

  const result: ShenSha[] = [];

  // ===== 贵人/文昌（日干起）=====
  result.push(...scanDualBranch(
    refs, dayGan, TIANYI_GUIREN, '天乙贵人', 'guiren',
    '日干起，主逢凶化吉、贵人相助',
  ));
  result.push(...scanDualBranch(
    refs, dayGan, TAIJI_GUIREN, '太极贵人', 'guiren',
    '日干起，主聪明好学、逢凶化吉',
  ));
  result.push(...scanSingleBranch(
    refs, dayGan, WENCHANG, '文昌', 'guiren',
    '日干起，主聪明好学、文采',
  ));
  result.push(...scanSingleBranch(
    refs, dayGan, XUETANG, '学堂', 'guiren',
    '日干起长生位，主学业功名',
  ));
  result.push(...scanSingleBranch(
    refs, dayGan, JINYU, '金舆', 'shengwang',
    '日干起，主富贵、车马、生活优渥',
  ));
  result.push(...scanGan(
    refs, monthZhi, TIANDE, '天德贵人', 'guiren',
    '月支起，主逢凶化吉、化解灾厄',
  ));
  result.push(...scanGan(
    refs, monthZhi, YUEDE, '月德贵人', 'guiren',
    '月支起，主化解灾厄、心地善良',
  ));

  // ===== 禄神/羊刃（日干起，一对，互为阴阳）=====
  result.push(...scanSingleBranch(
    refs, dayGan, LUSHEN, '禄神', 'shengwang',
    '日干临官地支，主衣食丰足',
  ));
  result.push(...scanSingleBranch(
    refs, dayGan, YANGREN, '羊刃', 'xiongsha',
    '日干帝旺地支，主刚烈、伤灾、破财',
  ));
  result.push(...scanSingleBranch(
    refs, dayGan, XUEREN, '血刃', 'xiongsha',
    '日干起，主血光、手术、意外',
  ));

  // ===== 驿马/桃花/华盖/将星（年支起）=====
  result.push(...scanSingleBranch(
    refs, yearZhi, YIMA, '驿马', 'shengwang',
    '年支起，主迁动、出行、外地发展',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, TAOHUA, '桃花', 'taohua',
    '年支起，主人缘、风流、感情纠葛',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, HONG_LUAN, '红鸾', 'taohua',
    '年支起，主婚嫁喜庆',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, TIAN_XI, '天喜', 'taohua',
    '年支起，主添丁进口、喜庆之事',
  ));
  result.push(...scanSingleBranch(
    refs, dayGan, HONGYAN, '红艳煞', 'taohua',
    '日干起，主风流多情、婚姻不稳',
  ));
  result.push(...scanSingleBranch(
    refs, dayGan, LIUXIA, '流霞煞', 'xiongsha',
    '日干起，主血光、产厄，女命尤忌',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, HUAGAI, '华盖', 'shengwang',
    '年支起，主孤高、宗教艺术、聪明内向',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, JIANGXING, '将星', 'shengwang',
    '年支起，主权柄、领导力',
  ));

  // ===== 孤辰寡宿/亡神/劫煞（年支起，凶煞）=====
  result.push(...scanSingleBranch(
    refs, yearZhi, GUCHEN, '孤辰', 'xiongsha',
    '年支起，主孤寡、婚迟',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, GUASU, '寡宿', 'xiongsha',
    '年支起，主孤寡、婚迟',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, WANGSHEN, '亡神', 'xiongsha',
    '年支起，主失意、官非、暗算',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, JIESHA, '劫煞', 'xiongsha',
    '年支起，主凶夺、破财、横祸',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, ZAISHA, '灾煞', 'xiongsha',
    '年支起，主灾祸、官非、血光',
  ));
  result.push(...scanSingleBranch(
    refs, yearZhi, DAHUAO, '大耗', 'xiongsha',
    '年支起，主破耗、损失、事多反复',
  ));

  // ===== 魁罡（仅日柱干支判定）=====
  if (KUIGANG.has(dayGanZhi)) {
    result.push({
      name: '魁罡',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: '日柱为庚辰/壬辰/庚戌/戊戌之一，主刚直、权柄、刑妻',
    });
  }

  // ===== 孤鸾/八专/九丑（仅日柱干支判定）=====
  if (GULUAN.has(dayGanZhi)) {
    result.push({
      name: '孤鸾煞',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: '日柱为孤鸾日，主婚姻不利，女命尤忌',
    });
  }
  if (BAZHUAN.has(dayGanZhi)) {
    result.push({
      name: '八专日',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: '日柱干支同气，主淫欲妨妻/克夫',
    });
  }
  if (JIUCHOU.has(dayGanZhi)) {
    result.push({
      name: '九丑日',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: '日柱为九丑日，主婚姻多波折',
    });
  }
  if (YIN_CHA_YANG_CUO.has(dayGanZhi)) {
    result.push({
      name: '阴差阳错日',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: '日柱为阴差阳错日，主婚姻不顺、夫妻不和',
    });
  }
  if (SHI_E_DAI_BAI.has(dayGanZhi)) {
    result.push({
      name: '十恶大败日',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: '日柱为十恶大败日，主破财败家、不利婚姻',
    });
  }
  if (BA_BAI_DAYS.has(dayGanZhi)) {
    result.push({
      name: '八败日',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: '日柱为八败日，女命婚姻不利，主克夫败家',
    });
  }
  // 四废日（按出生月令查）
  if (SI_FEI_BY_MONTH[monthZhi]?.has(dayGanZhi)) {
    result.push({
      name: '四废日',
      category: 'xiongsha',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: `日柱${dayGanZhi}为四废日，主做事无成、有始无终`,
    });
  }

  // ===== 天医（月支起，月支后一位）=====
  result.push(...scanSingleBranch(
    refs, monthZhi, TIANYI_DOCTOR, '天医', 'other',
    '月支起，主医药、健康、逢病得医',
  ));

  // ===== 天赦（按出生月令季节查日柱）=====
  const seasonMap: Record<string, string> = {
    寅: '春', 卯: '春', 辰: '春',
    巳: '夏', 午: '夏', 未: '夏',
    申: '秋', 酉: '秋', 戌: '秋',
    亥: '冬', 子: '冬', 丑: '冬',
  };
  const season = seasonMap[monthZhi];
  if (season && TIANSH_BY_SEASON[season].has(dayGanZhi)) {
    result.push({
      name: '天赦',
      category: 'guiren',
      pillar: 'day',
      branch: pillars.day.zhi,
      description: `日柱${dayGanZhi}为${season}季天赦日，主逢凶化吉、灾消难满`,
    });
  }

  // ===== 旬空（按日柱所在旬查空亡地支）=====
  const [kong1, kong2] = getXunKong(dayGanZhi);
  for (const p of refs) {
    if (p.zhi === kong1 || p.zhi === kong2) {
      result.push({
        name: '旬空',
        category: 'kongwang',
        pillar: p.position,
        branch: p.zhi,
        description: `日柱${dayGanZhi}所在旬空亡地支为${kong1}${kong2}`,
      });
    }
  }

  return result;
}
