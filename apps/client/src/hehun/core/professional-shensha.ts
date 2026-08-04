/**
 * 专业合婚 - 分模块（二）：神煞总览与配偶星十神辅助
 *
 * 由 professional.ts 拆分而来（原 L597-L1026 区域），
 * 其中 getSpouseStarType / hasShiShenTypes / countShiShenGan / extractBadShenShaByTarget /
 * buildTargetShenShaRisk 供 professional-narrative.ts 复用。
 */
import type { BaziChart } from '@/shared/bazi/types';
import { calcShiShen } from '@/shared/bazi/ten-gods';
import {
  TAOHUA, GUCHEN, GUASU, YIN_CHA_YANG_CUO, KUIGANG,
  SHI_E_DAI_BAI, SI_FEI_BY_MONTH, HONG_LUAN, TIAN_XI,
  TIANYI_GUIREN, YANGREN, TIANDE, YUEDE, WENCHANG, XUETANG,
  TAIJI_GUIREN, JINYU, XUEREN, ZAISHA, DAHUAO,
  TIANYI_DOCTOR, TIANSH_BY_SEASON, GULUAN, HONGYAN, LIUXIA,
  BAZHUAN, JIUCHOU,
} from '@/shared/bazi/constants';
import { findSpouseStarGan } from './four-pillars';
import type { ShenShaSection } from './types';

// ===== 9. 神煞总览 =====
export function computeShenSha(maleChart: BaziChart, femaleChart: BaziChart): {
  section: ShenShaSection;
  goodPoints: string[];
  badPoints: string[];
} {
  const goodItems: { name: string; target: string; detail: string }[] = [];
  const badItems: { name: string; target: string; detail: string }[] = [];
  const goodPoints: string[] = [];
  const badPoints: string[] = [];

  const maleYearZhi = maleChart.pillars.year.zhi;
  const femaleYearZhi = femaleChart.pillars.year.zhi;
  const maleDayZhi = maleChart.pillars.day.zhi;
  const femaleDayZhi = femaleChart.pillars.day.zhi;
  const maleTimeZhi = maleChart.pillars.time.zhi;
  const femaleTimeZhi = femaleChart.pillars.time.zhi;
  const maleDayGan = maleChart.pillars.day.gan;
  const femaleDayGan = femaleChart.pillars.day.gan;
  const maleMonthZhi = maleChart.pillars.month.zhi;
  const femaleMonthZhi = femaleChart.pillars.month.zhi;

  // 预构建 Set：将天干地支查询从 O(4*N) 降为 O(1*N)
  function pillarSets(chart: BaziChart) {
    const p = chart.pillars;
    return {
      zhis: new Set([p.year.zhi, p.month.zhi, p.day.zhi, p.time.zhi]),
      gans: new Set([p.year.gan, p.month.gan, p.day.gan, p.time.gan]),
    };
  }
  const malePillar = pillarSets(maleChart);
  const femalePillar = pillarSets(femaleChart);
  function zhiInPillars(chart: 'male' | 'female', zhi: string): boolean {
    return (chart === 'male' ? malePillar : femalePillar).zhis.has(zhi);
  }
  function ganInPillars(chart: 'male' | 'female', gan: string): boolean {
    return (chart === 'male' ? malePillar : femalePillar).gans.has(gan);
  }

  // 桃花
  const maleTaohua = TAOHUA[maleYearZhi];
  if (maleTaohua && (maleDayZhi === maleTaohua || maleTimeZhi === maleTaohua)) {
    badItems.push({ name: '桃花', target: '男方', detail: '日/时柱见桃花，须注意婚外桃花' });
    badPoints.push('男方见桃花');
  }
  const femaleTaohua = TAOHUA[femaleYearZhi];
  if (femaleTaohua && (femaleDayZhi === femaleTaohua || femaleTimeZhi === femaleTaohua)) {
    badItems.push({ name: '桃花', target: '女方', detail: '日/时柱见桃花，须注意婚外桃花' });
    badPoints.push('女方见桃花');
  }

  // 孤辰
  const maleGuChen = GUCHEN[maleYearZhi];
  if (maleGuChen && (maleDayZhi === maleGuChen || maleTimeZhi === maleGuChen)) {
    badItems.push({ name: '孤辰', target: '男方', detail: '性格偏孤，须注意夫妻沟通' });
    badPoints.push('男方见孤辰');
  }
  const femaleGuChen = GUCHEN[femaleYearZhi];
  if (femaleGuChen && (femaleDayZhi === femaleGuChen || femaleTimeZhi === femaleGuChen)) {
    badItems.push({ name: '孤辰', target: '女方', detail: '性格偏冷，须注意夫妻沟通' });
    badPoints.push('女方见孤辰');
  }

  // 寡宿
  const maleGuasu = GUASU[maleYearZhi];
  if (maleGuasu && (maleDayZhi === maleGuasu || maleTimeZhi === maleGuasu)) {
    badItems.push({ name: '寡宿', target: '男方', detail: '性格孤僻，须注意夫妻沟通' });
    badPoints.push('男方见寡宿');
  }
  const femaleGuasu = GUASU[femaleYearZhi];
  if (femaleGuasu && (femaleDayZhi === femaleGuasu || femaleTimeZhi === femaleGuasu)) {
    badItems.push({ name: '寡宿', target: '女方', detail: '性格孤僻，须注意夫妻沟通' });
    badPoints.push('女方见寡宿');
  }

  // 阴差阳错
  if (YIN_CHA_YANG_CUO.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '阴差阳错', target: '男方', detail: '日柱为阴差阳错日，婚姻不顺' });
    badPoints.push('男方阴差阳错日');
  }
  if (YIN_CHA_YANG_CUO.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '阴差阳错', target: '女方', detail: '日柱为阴差阳错日，婚姻不顺' });
    badPoints.push('女方阴差阳错日');
  }

  // 魁罡
  if (KUIGANG.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '魁罡', target: '男方', detail: '日柱为魁罡，性格刚强' });
    badPoints.push('男方魁罡日');
  }
  if (KUIGANG.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '魁罡', target: '女方', detail: '日柱为魁罡，性格刚强' });
    badPoints.push('女方魁罡日');
  }

  // 十恶大败
  if (SHI_E_DAI_BAI.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '十恶大败', target: '男方', detail: '日柱为十恶大败日，不利家运' });
    badPoints.push('男方十恶大败日');
  }
  if (SHI_E_DAI_BAI.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '十恶大败', target: '女方', detail: '日柱为十恶大败日，不利家运' });
    badPoints.push('女方十恶大败日');
  }

  // 四废
  const maleSiFei = SI_FEI_BY_MONTH[maleChart.pillars.month.zhi];
  if (maleSiFei?.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '四废', target: '男方', detail: '日柱为四废日，精力不足' });
    badPoints.push('男方四废日');
  }
  const femaleSiFei = SI_FEI_BY_MONTH[femaleChart.pillars.month.zhi];
  if (femaleSiFei?.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '四废', target: '女方', detail: '日柱为四废日，精力不足' });
    badPoints.push('女方四废日');
  }

  // 红鸾/天喜（吉）
  const maleHL = HONG_LUAN[maleYearZhi];
  if (maleHL && (maleDayZhi === maleHL || maleTimeZhi === maleHL)) {
    goodItems.push({ name: '红鸾', target: '男方', detail: '红鸾星到，主婚嫁喜庆' });
    goodPoints.push('男方红鸾');
  }
  const femaleHL = HONG_LUAN[femaleYearZhi];
  if (femaleHL && (femaleDayZhi === femaleHL || femaleTimeZhi === femaleHL)) {
    goodItems.push({ name: '红鸾', target: '女方', detail: '红鸾星到，主婚嫁喜庆' });
    goodPoints.push('女方红鸾');
  }
  const maleTX = TIAN_XI[maleYearZhi];
  if (maleTX && (maleDayZhi === maleTX || maleTimeZhi === maleTX)) {
    goodItems.push({ name: '天喜', target: '男方', detail: '天喜星到，主添丁进口' });
    goodPoints.push('男方天喜');
  }
  const femaleTX = TIAN_XI[femaleYearZhi];
  if (femaleTX && (femaleDayZhi === femaleTX || femaleTimeZhi === femaleTX)) {
    goodItems.push({ name: '天喜', target: '女方', detail: '天喜星到，主添丁进口' });
    goodPoints.push('女方天喜');
  }

  // 天乙贵人
  const maleGuiRen = TIANYI_GUIREN[maleDayGan] ?? [];
  if (maleGuiRen.includes(maleDayZhi)) {
    goodItems.push({ name: '天乙贵人', target: '男方', detail: '日支坐天乙贵人，婚姻有贵人相助' });
    goodPoints.push('男方天乙贵人');
  }
  const femaleGuiRen = TIANYI_GUIREN[femaleDayGan] ?? [];
  if (femaleGuiRen.includes(femaleDayZhi)) {
    goodItems.push({ name: '天乙贵人', target: '女方', detail: '日支坐天乙贵人，婚姻有贵人相助' });
    goodPoints.push('女方天乙贵人');
  }

  // 羊刃
  const maleYangRen = YANGREN[maleChart.dayMaster];
  if (maleYangRen && maleDayZhi === maleYangRen) {
    badItems.push({ name: '羊刃', target: '男方', detail: '日支坐羊刃，性格刚烈，须注意克制' });
    badPoints.push('男方羊刃');
  }
  const femaleYangRen = YANGREN[femaleChart.dayMaster];
  if (femaleYangRen && femaleDayZhi === femaleYangRen) {
    badItems.push({ name: '羊刃', target: '女方', detail: '日支坐羊刃，性格刚强，须注意以柔克刚' });
    badPoints.push('女方羊刃');
  }

  // 天德贵人（以月令查四柱天干）
  const maleTianDeGan = TIANDE[maleMonthZhi];
  if (maleTianDeGan && ganInPillars('male', maleTianDeGan)) {
    goodItems.push({ name: '天德贵人', target: '男方', detail: `月令${maleMonthZhi}见天德${maleTianDeGan}，逢凶化吉` });
    goodPoints.push('男方天德贵人');
  }
  const femaleTianDeGan = TIANDE[femaleMonthZhi];
  if (femaleTianDeGan && ganInPillars('female', femaleTianDeGan)) {
    goodItems.push({ name: '天德贵人', target: '女方', detail: `月令${femaleMonthZhi}见天德${femaleTianDeGan}，逢凶化吉` });
    goodPoints.push('女方天德贵人');
  }

  // 月德贵人（以月令查四柱天干）
  const maleYueDeGan = YUEDE[maleMonthZhi];
  if (maleYueDeGan && ganInPillars('male', maleYueDeGan)) {
    goodItems.push({ name: '月德贵人', target: '男方', detail: `月令${maleMonthZhi}见月德${maleYueDeGan}，化解灾厄` });
    goodPoints.push('男方月德贵人');
  }
  const femaleYueDeGan = YUEDE[femaleMonthZhi];
  if (femaleYueDeGan && ganInPillars('female', femaleYueDeGan)) {
    goodItems.push({ name: '月德贵人', target: '女方', detail: `月令${femaleMonthZhi}见月德${femaleYueDeGan}，化解灾厄` });
    goodPoints.push('女方月德贵人');
  }

  // 文昌贵人（以日干查四柱地支）
  const maleWenchangZhi = WENCHANG[maleDayGan];
  if (maleWenchangZhi && zhiInPillars('male', maleWenchangZhi)) {
    goodItems.push({ name: '文昌贵人', target: '男方', detail: '四柱见文昌，聪明有文才' });
    goodPoints.push('男方文昌贵人');
  }
  const femaleWenchangZhi = WENCHANG[femaleDayGan];
  if (femaleWenchangZhi && zhiInPillars('female', femaleWenchangZhi)) {
    goodItems.push({ name: '文昌贵人', target: '女方', detail: '四柱见文昌，聪明有文才' });
    goodPoints.push('女方文昌贵人');
  }

  // 学堂（以日干查四柱地支）
  const maleXuetangZhi = XUETANG[maleDayGan];
  if (maleXuetangZhi && zhiInPillars('male', maleXuetangZhi)) {
    goodItems.push({ name: '学堂', target: '男方', detail: '四柱见学堂，主学业功名' });
    goodPoints.push('男方学堂');
  }
  const femaleXuetangZhi = XUETANG[femaleDayGan];
  if (femaleXuetangZhi && zhiInPillars('female', femaleXuetangZhi)) {
    goodItems.push({ name: '学堂', target: '女方', detail: '四柱见学堂，主学业功名' });
    goodPoints.push('女方学堂');
  }

  // 太极贵人（以日干查四柱地支）
  const maleTaijiZhis = TAIJI_GUIREN[maleDayGan] ?? [];
  if (maleTaijiZhis.some((z) => zhiInPillars('male', z))) {
    goodItems.push({ name: '太极贵人', target: '男方', detail: '四柱见太极贵人，主聪明好学、逢凶化吉' });
    goodPoints.push('男方太极贵人');
  }
  const femaleTaijiZhis = TAIJI_GUIREN[femaleDayGan] ?? [];
  if (femaleTaijiZhis.some((z) => zhiInPillars('female', z))) {
    goodItems.push({ name: '太极贵人', target: '女方', detail: '四柱见太极贵人，主聪明好学、逢凶化吉' });
    goodPoints.push('女方太极贵人');
  }

  // 金舆（以日干查四柱地支）
  const maleJinyuZhi = JINYU[maleDayGan];
  if (maleJinyuZhi && zhiInPillars('male', maleJinyuZhi)) {
    goodItems.push({ name: '金舆', target: '男方', detail: '四柱见金舆，主富贵、车马、生活优渥' });
    goodPoints.push('男方金舆');
  }
  const femaleJinyuZhi = JINYU[femaleDayGan];
  if (femaleJinyuZhi && zhiInPillars('female', femaleJinyuZhi)) {
    goodItems.push({ name: '金舆', target: '女方', detail: '四柱见金舆，主富贵、车马、生活优渥' });
    goodPoints.push('女方金舆');
  }

  // 血刃（以日干查四柱地支）
  const maleXuerenZhi = XUEREN[maleDayGan];
  if (maleXuerenZhi && zhiInPillars('male', maleXuerenZhi)) {
    badItems.push({ name: '血刃', target: '男方', detail: '四柱见血刃，主血光、手术、意外' });
    badPoints.push('男方血刃');
  }
  const femaleXuerenZhi = XUEREN[femaleDayGan];
  if (femaleXuerenZhi && zhiInPillars('female', femaleXuerenZhi)) {
    badItems.push({ name: '血刃', target: '女方', detail: '四柱见血刃，主血光、产厄' });
    badPoints.push('女方血刃');
  }

  // 灾煞（以年支查四柱地支）
  const maleZaiShaZhi = ZAISHA[maleYearZhi];
  if (maleZaiShaZhi && zhiInPillars('male', maleZaiShaZhi)) {
    badItems.push({ name: '灾煞', target: '男方', detail: '四柱见灾煞，主灾祸、官非、血光' });
    badPoints.push('男方灾煞');
  }
  const femaleZaiShaZhi = ZAISHA[femaleYearZhi];
  if (femaleZaiShaZhi && zhiInPillars('female', femaleZaiShaZhi)) {
    badItems.push({ name: '灾煞', target: '女方', detail: '四柱见灾煞，主灾祸、官非、血光' });
    badPoints.push('女方灾煞');
  }

  // 大耗（以年支查四柱地支）
  const maleDaHaoZhi = DAHUAO[maleYearZhi];
  if (maleDaHaoZhi && zhiInPillars('male', maleDaHaoZhi)) {
    badItems.push({ name: '大耗', target: '男方', detail: '四柱见大耗，主破耗、损失、事多反复' });
    badPoints.push('男方大耗');
  }
  const femaleDaHaoZhi = DAHUAO[femaleYearZhi];
  if (femaleDaHaoZhi && zhiInPillars('female', femaleDaHaoZhi)) {
    badItems.push({ name: '大耗', target: '女方', detail: '四柱见大耗，主破耗、损失、事多反复' });
    badPoints.push('女方大耗');
  }

  // 天医（以月支查四柱地支）
  const maleTianyiZhi = TIANYI_DOCTOR[maleMonthZhi];
  if (maleTianyiZhi && zhiInPillars('male', maleTianyiZhi)) {
    goodItems.push({ name: '天医', target: '男方', detail: '月令见天医，主医药、健康、逢病得医' });
    goodPoints.push('男方天医');
  }
  const femaleTianyiZhi = TIANYI_DOCTOR[femaleMonthZhi];
  if (femaleTianyiZhi && zhiInPillars('female', femaleTianyiZhi)) {
    goodItems.push({ name: '天医', target: '女方', detail: '月令见天医，主医药、健康、逢病得医' });
    goodPoints.push('女方天医');
  }

  // 天赦（按出生月令季节查日柱）
  const seasonMap: Record<string, string> = {
    寅: '春', 卯: '春', 辰: '春',
    巳: '夏', 午: '夏', 未: '夏',
    申: '秋', 酉: '秋', 戌: '秋',
    亥: '冬', 子: '冬', 丑: '冬',
  };
  const maleSeason = seasonMap[maleMonthZhi];
  if (maleSeason && TIANSH_BY_SEASON[maleSeason].has(maleChart.pillars.day.ganZhi)) {
    goodItems.push({ name: '天赦', target: '男方', detail: `日柱${maleChart.pillars.day.ganZhi}为${maleSeason}季天赦日，主逢凶化吉、灾消难满` });
    goodPoints.push('男方天赦');
  }
  const femaleSeason = seasonMap[femaleMonthZhi];
  if (femaleSeason && TIANSH_BY_SEASON[femaleSeason].has(femaleChart.pillars.day.ganZhi)) {
    goodItems.push({ name: '天赦', target: '女方', detail: `日柱${femaleChart.pillars.day.ganZhi}为${femaleSeason}季天赦日，主逢凶化吉、灾消难满` });
    goodPoints.push('女方天赦');
  }

  // 孤鸾煞（日柱见之，婚姻不利）
  if (GULUAN.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '孤鸾煞', target: '男方', detail: '日柱为孤鸾煞，婚姻不利，须注意沟通' });
    badPoints.push('男方孤鸾煞');
  }
  if (GULUAN.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '孤鸾煞', target: '女方', detail: '日柱为孤鸾煞，婚姻不利，须注意沟通' });
    badPoints.push('女方孤鸾煞');
  }

  // 红艳煞（以日干查四柱地支）
  const maleHongyanZhi = HONGYAN[maleDayGan];
  if (maleHongyanZhi && zhiInPillars('male', maleHongyanZhi)) {
    badItems.push({ name: '红艳煞', target: '男方', detail: '四柱见红艳煞，主风流多情，须防感情不专' });
    badPoints.push('男方红艳煞');
  }
  const femaleHongyanZhi = HONGYAN[femaleDayGan];
  if (femaleHongyanZhi && zhiInPillars('female', femaleHongyanZhi)) {
    badItems.push({ name: '红艳煞', target: '女方', detail: '四柱见红艳煞，主风流多情，须防感情不专' });
    badPoints.push('女方红艳煞');
  }

  // 流霞煞（以日干查四柱地支）
  const maleLiuxiaZhi = LIUXIA[maleDayGan];
  if (maleLiuxiaZhi && zhiInPillars('male', maleLiuxiaZhi)) {
    badItems.push({ name: '流霞煞', target: '男方', detail: '四柱见流霞煞，主血光之灾，须注意安全' });
    badPoints.push('男方流霞煞');
  }
  const femaleLiuxiaZhi = LIUXIA[femaleDayGan];
  if (femaleLiuxiaZhi && zhiInPillars('female', femaleLiuxiaZhi)) {
    badItems.push({ name: '流霞煞', target: '女方', detail: '四柱见流霞煞，主产厄血光，须注意安全' });
    badPoints.push('女方流霞煞');
  }

  // 八专日
  if (BAZHUAN.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '八专日', target: '男方', detail: '日柱为八专日，主淫欲妨妻，须修身养性' });
    badPoints.push('男方八专日');
  }
  if (BAZHUAN.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '八专日', target: '女方', detail: '日柱为八专日，主淫欲妨夫，须修身养性' });
    badPoints.push('女方八专日');
  }

  // 九丑日
  if (JIUCHOU.has(maleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '九丑日', target: '男方', detail: '日柱为九丑日，婚姻多波折，须慎重' });
    badPoints.push('男方九丑日');
  }
  if (JIUCHOU.has(femaleChart.pillars.day.ganZhi)) {
    badItems.push({ name: '九丑日', target: '女方', detail: '日柱为九丑日，婚姻多波折，须慎重' });
    badPoints.push('女方九丑日');
  }

  const narrative = `吉神${goodItems.length}项，凶煞${badItems.length}项。`;

  return {
    section: { goodItems, badItems, narrative },
    goodPoints, badPoints,
  };
}

// ===== 综合断语 =====
// 古法判级：构建 matcher 上下文 → 匹配经典条目 → 按 severity 归纳三档断语

/** 取配偶星十神名称（正财/偏财 或 正官/七杀） */
export function getSpouseStarType(chart: BaziChart, gender: 'male' | 'female'): string {
  const gan = findSpouseStarGan(chart, gender);
  if (!gan) return gender === 'male' ? '正财' : '正官';
  return calcShiShen(chart.dayMaster, gan);
}

/** 判断天干是否有指定十神类型 */
export function hasShiShenTypes(chart: BaziChart, types: string[]): boolean {
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  return positions.some((pos) => types.includes(calcShiShen(chart.dayMaster, chart.pillars[pos].gan)));
}

export function countShiShenGan(chart: BaziChart, type: string): number {
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  return positions.filter((pos) => calcShiShen(chart.dayMaster, chart.pillars[pos].gan) === type).length;
}

/** 按男女拆分凶神煞名称 */
export function extractBadShenShaByTarget(observations: string[]): { male: string[]; female: string[] } {
  const badSet = new Set([
    '桃花', '红艳', '孤鸾煞', '流霞煞', '八专日', '九丑日', '阴差阳错',
    '魁罡', '羊刃', '孤辰', '寡宿', '大耗', '血刃', '灾煞',
  ]);
  const result = { male: [] as string[], female: [] as string[] };
  for (const obs of observations) {
    if (obs.startsWith('男方')) {
      result.male.push(...obs.replace(/^男方/, '').split('、').map((s) => s.trim()).filter((s) => badSet.has(s)));
    } else if (obs.startsWith('女方')) {
      result.female.push(...obs.replace(/^女方/, '').split('、').map((s) => s.trim()).filter((s) => badSet.has(s)));
    }
  }
  return result;
}

/** 把单性别凶神煞组合成风险句 */
export function buildTargetShenShaRisk(names: string[], target: '男方' | '女方'): string | null {
  const parts: string[] = [];
  if (names.includes('九丑日')) {
    parts.push('九丑日生人，主情欲重、自控力弱，易因异性、色欲惹是非、感情风波，容易主动招惹烂桃花');
  }
  if (names.includes('桃花') || names.includes('红艳')) {
    parts.push(`${names.includes('红艳') ? '红艳' : '桃花'}叠加，异性缘过旺，社交边界感容易模糊，容易引发伴侣猜忌`);
  }
  if (names.includes('八专日')) {
    parts.push(target === '男方' ? '八专日生人，主淫欲妨妻、夫妻不和' : '八专日生人，主淫欲妨夫、夫妻不和');
  }
  if (names.includes('阴差阳错')) {
    parts.push('阴差阳错日，婚姻易生误解、波折');
  }
  if (names.includes('孤鸾煞')) {
    parts.push('孤鸾煞，婚姻不利');
  }
  if (names.some((n) => n === '大耗' || n === '血刃' || n === '灾煞' || n === '流霞煞')) {
    parts.push('搭配大耗/血刃/灾煞/流霞，易有破耗、血光、灾厄');
  }
  if (names.includes('魁罡') || names.includes('羊刃')) {
    parts.push('命带魁罡/羊刃，性格刚强，吵架不肯退让');
  }
  if (names.includes('孤辰') || names.includes('寡宿')) {
    parts.push('孤辰/寡宿，性格孤僻，不利夫妻沟通');
  }
  return parts.length > 0 ? `${target}：${parts.join('；')}。` : null;
}
