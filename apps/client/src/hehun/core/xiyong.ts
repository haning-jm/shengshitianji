/**
 * 子平扶抑 + 调候取用神
 *
 * 取用步骤：
 *   1. 判断日主旺衰（月令权重 + 通根 + 藏干通根 + 三合三会 + 刑冲克害 + 生扶占比）
 *   2. 扶抑：身强取克泄耗、身弱取生扶
 *   3. 调候修正：月令气候特殊时对用神加权
 *
 * 参考：《渊海子平》《子平真诠》《滴天髓》
 */
import type { BaziChart, WuXing } from '@/shared/bazi/types';
import {
  GAN_WUXING, ZHI_WUXING, WUXING_SHENG, WUXING_KE, ZHI_HIDE_GAN,
} from '@/shared/bazi/constants';
import { isChong, isXing, SAN_HE } from '@/shared/bazi/relations';

const ALL_WUXING: WuXing[] = ['金', '木', '水', '火', '土'];

/**
 * 三合局合化五行映射
 * 申子辰合化水、寅午戌合化火、亥卯未合化木、巳酉丑合化金
 * 半合（两支）的合化五行同其所属三合局，故半合也查此表。
 */
const SAN_HE_WUXING: Record<string, WuXing> = {
  '申子辰': '水',
  '寅午戌': '火',
  '亥卯未': '木',
  '巳酉丑': '金',
};

/** 月令权重表（地支→五行旺度） */
const MONTH_STRENGTH: Record<string, number> = {
  寅: 3, 卯: 3,
  巳: 3, 午: 3,
  申: 3, 酉: 3,
  亥: 3, 子: 3,
  辰: 2, 未: 2, 戌: 2, 丑: 2,
};

/** 藏干通根权重（本气=1.0，中气=0.5，余气=0.3） */
const HIDE_GAN_WEIGHT = [1.0, 0.5, 0.3];

/** 调候参考表（月支→日主天干→需要的调候天干） */
const TIAOHOU: Record<string, Record<string, string[]>> = {
  子: { 庚: ['丁'], 辛: ['丙'], 壬: ['戊'], 癸: ['丙'], 甲: ['丁'], 乙: ['丙'], 丙: ['壬'], 丁: ['甲'], 戊: ['丙'], 己: ['丙'] },
  午: { 庚: ['壬'], 辛: ['壬'], 壬: ['癸'], 癸: ['庚'], 甲: ['癸'], 乙: ['癸'], 丙: ['壬'], 丁: ['壬'], 戊: ['壬'], 己: ['癸'] },
  寅: { 庚: ['丙'], 辛: ['丙'], 壬: ['庚'], 癸: ['辛'], 甲: ['丙'], 乙: ['丙'], 丙: ['壬'], 丁: ['甲'], 戊: ['丙'], 己: ['丙'] },
  巳: { 庚: ['壬'], 辛: ['壬'], 壬: ['壬'], 癸: ['辛'], 甲: ['癸'], 乙: ['癸'], 丙: ['壬'], 丁: ['壬'], 戊: ['壬'], 己: ['癸'] },
  卯: { 庚: ['丁'], 辛: ['壬'], 壬: ['戊'], 癸: ['庚'], 甲: ['庚'], 乙: ['丙'], 丙: ['壬'], 丁: ['庚'], 戊: ['丙'], 己: ['甲'] },
  酉: { 庚: ['丁'], 辛: ['壬'], 壬: ['甲'], 癸: ['辛'], 甲: ['庚'], 乙: ['癸'], 丙: ['壬'], 丁: ['甲'], 戊: ['丙'], 己: ['丙'] },
  辰: { 庚: ['甲'], 辛: ['壬'], 壬: ['甲'], 癸: ['辛'], 甲: ['庚'], 乙: ['癸'], 丙: ['壬'], 丁: ['甲'], 戊: ['甲'], 己: ['丙'] },
  戌: { 庚: ['甲'], 辛: ['壬'], 壬: ['甲'], 癸: ['辛'], 甲: ['庚'], 乙: ['癸'], 丙: ['壬'], 丁: ['甲'], 戊: ['甲'], 己: ['丙'] },
  丑: { 庚: ['丙'], 辛: ['丙'], 壬: ['丙'], 癸: ['丙'], 甲: ['丁'], 乙: ['丙'], 丙: ['壬'], 丁: ['甲'], 戊: ['丙'], 己: ['丙'] },
  未: { 庚: ['壬'], 辛: ['壬'], 壬: ['辛'], 癸: ['庚'], 甲: ['癸'], 乙: ['癸'], 丙: ['壬'], 丁: ['甲'], 戊: ['壬'], 己: ['癸'] },
  亥: { 庚: ['丁'], 辛: ['丙'], 壬: ['戊'], 癸: ['庚'], 甲: ['庚'], 乙: ['丙'], 丙: ['戊'], 丁: ['甲'], 戊: ['丙'], 己: ['丙'] },
  申: { 庚: ['丁'], 辛: ['壬'], 壬: ['戊'], 癸: ['丁'], 甲: ['庚'], 乙: ['癸'], 丙: ['壬'], 丁: ['甲'], 戊: ['丙'], 己: ['癸'] },
};

/**
 * 判断日主旺衰
 *
 * 综合考虑六个维度（依《子平真诠》《滴天髓》之法）：
 *   1. 月令得令：月支五行与日主关系（同我/生我 = 得令，克我 = 失令）
 *   2. 月令藏干通根：月支藏干中见比劫或印星为通根（本气1.0、中气0.5、余气0.3）
 *   3. 四支藏干通根：年/日/时支藏干中见比劫或印星
 *   4. 三合三会局：三合局成化或半合助力日主
 *   5. 刑冲克害：冲日主之根气减力，合日主之根气加力
 *   6. 天干帮扶：年/月/时干见比劫或印星帮扶
 *
 * 注：本算法为书房派通法，对极端复杂八字（如从格、化气）仍可能误判，
 *     但对常见八字已能给出合理旺衰判断。
 */
export function judgeStrength(chart: BaziChart): string {
  const dayWx = chart.dayMasterWuXing;
  const monthZhi = chart.pillars.month.zhi;
  const monthWx = ZHI_WUXING[monthZhi];

  let score = MONTH_STRENGTH[monthZhi] ?? 2;

  // 1. 月令得令/失令
  if (monthWx === dayWx || WUXING_SHENG[monthWx] === dayWx) {
    score += 2;  // 得令
  } else if (WUXING_KE[monthWx] === dayWx) {
    score -= 2;  // 失令
  }

  // 2. 月支藏干通根（本气权重最高）
  score += hideGanRootScore(monthZhi, dayWx);

  // 3. 年/日/时支藏干通根
  const otherZhis: Array<'year' | 'day' | 'time'> = ['year', 'day', 'time'];
  for (const pos of otherZhis) {
    const zhi = chart.pillars[pos].zhi;
    // 日支为夫妻宫，通根权重略高
    const weightMul = pos === 'day' ? 1.2 : 1.0;
    score += hideGanRootScore(zhi, dayWx) * weightMul;
  }

  // 4. 三合三会局助力
  // 若日主参与三合局且合化五行同我或生我，加力
  const allZhis = ['year', 'month', 'day', 'time'].map((p) => chart.pillars[p as keyof typeof chart.pillars].zhi);
  for (const group of SAN_HE) {
    const inGroup = allZhis.filter((z) => group.includes(z));
    // 三合局合化五行（半合同此五行）
    const groupWx = SAN_HE_WUXING[group.join('')] ?? ZHI_WUXING[group[0]];
    // 三支全见成局
    if (inGroup.length >= 3) {
      if (groupWx === dayWx || WUXING_SHENG[groupWx] === dayWx) {
        score += 2.0;  // 三合局同党或生我
      } else if (WUXING_KE[groupWx] === dayWx) {
        score -= 1.5;  // 三合局克我
      }
    } else if (inGroup.length === 2) {
      // 半合：合化五行同该三合局，与日主关系决定加力
      if (groupWx === dayWx || WUXING_SHENG[groupWx] === dayWx) {
        score += 0.5;
      }
    }
  }

  // 5. 刑冲克害对根气的影响
  //    日支被月支冲 → 夫妻宫根气受损
  //    日支被时支冲 → 时柱冲日，根气亦损
  const dayZhi = chart.pillars.day.zhi;
  const yearZhi = chart.pillars.year.zhi;
  const timeZhi = chart.pillars.time.zhi;
  // 月冲日
  if (isChong(monthZhi, dayZhi)) {
    score -= 1.0;
  }
  // 年冲日
  if (isChong(yearZhi, dayZhi)) {
    score -= 0.5;
  }
  // 时冲日
  if (isChong(timeZhi, dayZhi)) {
    score -= 0.5;
  }
  // 日支被刑 → 根气受损
  if (isXing(monthZhi, dayZhi) || isXing(yearZhi, dayZhi) || isXing(timeZhi, dayZhi)) {
    score -= 0.5;
  }
  // 日支被刑（自刑）— 已在 isXing 内处理

  // 6. 其他三柱天干帮扶（年/月/时干）
  const ganPositions: Array<'year' | 'month' | 'time'> = ['year', 'month', 'time'];
  for (const pos of ganPositions) {
    const ganWx = chart.pillars[pos].ganWuXing;
    if (ganWx === dayWx) {
      score += 0.8;  // 比劫帮身（同我）
    } else if (WUXING_SHENG[ganWx] === dayWx) {
      score += 0.5;  // 印星生身（生我）
    } else if (WUXING_KE[ganWx] === dayWx) {
      score -= 0.5;  // 官杀克身（克我）
    } else if (WUXING_KE[dayWx] === ganWx) {
      score += 0.2;  // 我克者为财，泄气略减
    }
    // 我生者为食伤，泄气略减（已在月令藏干通根中通过"非比劫非印"间接体现）
  }

  if (score >= 5) return '身强';
  if (score >= 3) return '偏强';
  if (score >= 2) return '中和';
  if (score >= 1) return '偏弱';
  return '身弱';
}

/**
 * 藏干通根评分：在某地支藏干中，比劫（同我）或印星（生我）的通根分值
 * 本气权重1.0，中气0.5，余气0.3
 */
function hideGanRootScore(zhi: string, dayWx: WuXing): number {
  const hideGans = ZHI_HIDE_GAN[zhi] ?? [];
  let s = 0;
  for (let i = 0; i < hideGans.length; i++) {
    const gan = hideGans[i];
    const ganWx = GAN_WUXING[gan];
    if (!ganWx) continue;
    const weight = HIDE_GAN_WEIGHT[i] ?? 0.3;
    if (ganWx === dayWx) {
      s += weight * 1.5;  // 本气为比劫通根最强
    } else if (WUXING_SHENG[ganWx] === dayWx) {
      s += weight * 0.8;  // 印星通根次之
    } else if (WUXING_KE[ganWx] === dayWx) {
      s -= weight * 0.5;  // 官杀暗藏克我，减力
    }
  }
  return s;
}

/**
 * 取用神（扶抑为主，调候辅助）
 */
export function computeXiyong(chart: BaziChart): {
  yongShen: WuXing[];
  xiShen: WuXing[];
  jiShen: WuXing[];
  strength: string;
} {
  const dayWx = chart.dayMasterWuXing;
  const strength = judgeStrength(chart);
  const monthZhi = chart.pillars.month.zhi;

  // 扶抑取用
  // 身强：取克泄耗（官杀、食伤、财星），忌印星比劫
  // 身弱：取生扶（印星、比劫），忌克泄耗
  let yongShen: WuXing[] = [];
  if (strength === '身强' || strength === '偏强') {
    yongShen = ALL_WUXING.filter((wx) =>
      wx !== dayWx && WUXING_SHENG[wx] !== dayWx,
    );
  } else {
    yongShen = ALL_WUXING.filter((wx) =>
      wx === dayWx || WUXING_SHENG[wx] === dayWx,
    );
  }

  // 调候修正（须不违背扶抑原则）
  const tiao = TIAOHOU[monthZhi]?.[chart.dayMaster];
  if (tiao && tiao.length > 0) {
    const tiaoWx = new Set(tiao.map((g) => GAN_WUXING[g]));
    for (const wx of tiaoWx) {
      const isYinXing = WUXING_SHENG[wx] === dayWx; // 生我者为印
      const isBiJie = wx === dayWx; // 同我者为比劫
      const isKeXieHao = !isYinXing && !isBiJie; // 克我/我生/我克者为克泄耗
      const conflicts =
        strength === '身强' || strength === '偏强'
          ? isYinXing || isBiJie // 身强忌印比
          : strength === '身弱' || strength === '偏弱'
            ? isKeXieHao // 身弱忌克泄耗
            : false;
      if (!conflicts && !yongShen.includes(wx)) {
        yongShen.push(wx);
      }
    }
  }

  // 喜神 = 生用神者
  const xiShenSet = new Set<WuXing>();
  for (const ys of yongShen) {
    for (const wx of ALL_WUXING) {
      if (WUXING_SHENG[wx] === ys && wx !== dayWx) {
        xiShenSet.add(wx);
      }
    }
  }

  // 忌神 = 克用神者
  const jiShenSet = new Set<WuXing>();
  for (const ys of yongShen) {
    for (const wx of ALL_WUXING) {
      if (WUXING_KE[wx] === ys) {
        jiShenSet.add(wx);
      }
    }
  }

  return {
    yongShen,
    xiShen: [...xiShenSet],
    jiShen: [...jiShenSet],
    strength,
  };
}