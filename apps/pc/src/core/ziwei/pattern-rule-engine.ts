/**
 * 格局识别数据驱动规则引擎（P3-19架构框架）
 *
 * 目标：将 patterns-detector.ts 中 40+ 个硬编码函数改为数据配置驱动，
 * 使新增格局无需修改源码，只需添加规则配置。
 *
 * 参照 classics/structured 的 TriggerRule 设计哲学：
 *  - 条件以结构化数据描述，匹配逻辑由引擎统一执行
 *  - 规则与执行解耦，新增格局仅需追加 PatternRule 配置
 *
 * 当前阶段：定义接口、规则集与匹配引擎框架，不替换 patterns-detector.ts。
 * 未来可将 PATTERN_RULES 扩充至覆盖全部 60+ 格局后切换主入口。
 */

import type { ZiweiChart, Palace } from './types';
import type { Pattern } from './patterns-query';
import {
  findStarPalace,
  findStar,
  hasStar,
  getStarSiHua,
  getJiaPalaces,
  getDuiGong,
  getPalaceByBranch,
  getMajorStarNames,
  BRANCH_NAMES,
} from './patterns-query';

// ────────────────── 规则定义 ──────────────────

/** 格局规则定义：一条规则描述一个格局的触发条件与元信息 */
export interface PatternRule {
  name: string;                    // 格局名称，如"紫府同宫"
  level: 'excellent' | 'good' | 'neutral' | 'caution';
  description: string;            // 格局说明
  source?: string;                 // 典籍出处

  // 触发条件（AND关系：全部满足才成立）
  conditions: PatternCondition[];

  // 加分条件（非必须，满足则增强描述）——当前阶段为描述性文本，
  // 匹配成功时原样写入 Pattern.conditions.bonus 供 UI 展示
  bonus?: string[];

  // 破格条件（满足则降级）——当前阶段为描述性文本，
  // 匹配成功时原样写入 Pattern.conditions.breaking 供 UI 展示。
  // 注：因文本无法自动求值，引擎不自动降级 level，由规则作者在 level 中预设。
  // 未来可将其升级为结构化条件对象，由引擎自动判定并降级。
  breaking?: string[];
}

/** 单个触发条件（条件之间为 AND 关系） */
export interface PatternCondition {
  type:
    | 'star_in_palace'      // 星曜在某宫（同宫）
    | 'star_brightness'     // 星曜亮度
    | 'star_sihua'          // 星曜四化
    | 'palace_branch'      // 某宫位于某地支
    | 'stars_jia_ming'      // 多星分居命宫前后两宫（夹命）
    | 'stars_opposite'      // 多星对宫拱照
    | 'time_range'          // 出生时辰范围
    | 'palace_empty';       // 某宫为空宫（无主星）

  // 星曜条件
  star?: string;                   // 单星曜名称
  stars?: string[];                // 多星曜名称

  // 宫位条件
  palace?: string;                 // 宫位名称
  branch?: number;                 // 地支索引 (0=子 ... 11=亥)

  // 亮度条件
  brightness?: ('miao' | 'wang' | 'li' | 'ping' | 'buli' | 'xian')[];

  // 四化条件
  siHua?: ('禄' | '权' | '科' | '忌')[];

  // 时间条件
  hourRange?: [number, number];    // [起始时辰, 结束时辰]（含两端）
}

// ────────────────── 匹配器接口 ──────────────────

/** 规则匹配器接口 */
export interface PatternRuleMatcher {
  /** 注册单条格局规则 */
  register(rule: PatternRule): void;
  /** 批量注册 */
  registerAll(rules: PatternRule[]): void;
  /** 对命盘执行所有规则匹配，返回成立的格局列表 */
  match(chart: ZiweiChart): Pattern[];
  /** 按名称查找规则 */
  find(name: string): PatternRule | undefined;
  /** 获取所有已注册规则 */
  list(): PatternRule[];
}

// ────────────────── 内部辅助：定位目标宫位 ──────────────────

/** 根据条件中的 palace/branch 定位目标宫位；二者皆无则返回 undefined */
function getTargetPalace(chart: ZiweiChart, cond: PatternCondition): Palace | undefined {
  if (cond.palace) {
    return chart.palaces.find(p => p.name === cond.palace);
  }
  if (cond.branch != null) {
    return getPalaceByBranch(chart, cond.branch);
  }
  return undefined;
}

// ────────────────── 内部辅助：单条件匹配 ──────────────────

/** 判断单个条件是否成立 */
function matchCondition(chart: ZiweiChart, cond: PatternCondition): boolean {
  switch (cond.type) {
    case 'star_in_palace': {
      const stars = cond.stars ?? (cond.star ? [cond.star] : []);
      if (stars.length === 0) return false;
      const target = getTargetPalace(chart, cond);
      if (target) {
        // 指定宫位：所有星须同在该宫
        return stars.every(n => hasStar(target, n));
      }
      // 未指定宫位：所有星须同在某一宫
      return chart.palaces.some(p => stars.every(n => hasStar(p, n)));
    }
    case 'star_brightness': {
      if (!cond.star || !cond.brightness || cond.brightness.length === 0) return false;
      const palace = getTargetPalace(chart, cond) ?? findStarPalace(chart, cond.star);
      if (!palace) return false;
      const s = findStar(palace, cond.star);
      if (!s || !s.brightness) return false;
      return cond.brightness.includes(s.brightness);
    }
    case 'star_sihua': {
      if (!cond.star || !cond.siHua || cond.siHua.length === 0) return false;
      const palace = getTargetPalace(chart, cond) ?? findStarPalace(chart, cond.star);
      if (!palace) return false;
      const sh = getStarSiHua(palace, cond.star);
      return sh ? cond.siHua.includes(sh) : false;
    }
    case 'palace_branch': {
      if (cond.branch == null) return false;
      const p = getPalaceByBranch(chart, cond.branch);
      if (!p) return false;
      return cond.palace ? p.name === cond.palace : true;
    }
    case 'stars_jia_ming': {
      const stars = cond.stars ?? [];
      if (stars.length === 0) return false;
      const { prev, next } = getJiaPalaces(chart, chart.mingGongBranch);
      if (!prev || !next) return false;
      const inPrev = stars.filter(n => hasStar(prev, n)).length;
      const inNext = stars.filter(n => hasStar(next, n)).length;
      // 所有星都需落入前后两宫之一，且前后各有至少一星（构成"夹"）
      if (inPrev + inNext !== stars.length) return false;
      return inPrev > 0 && inNext > 0;
    }
    case 'stars_opposite': {
      const stars = cond.stars ?? [];
      if (stars.length < 2) return false;
      const p0 = findStarPalace(chart, stars[0]);
      if (!p0) return false;
      const opp = getDuiGong(chart, p0.branch);
      if (!opp) return false;
      // 第一星在 p0，其余星须在对宫
      return stars.slice(1).every(n => hasStar(opp, n));
    }
    case 'time_range': {
      if (!cond.hourRange) return false;
      const [start, end] = cond.hourRange;
      // 晚子时（hour=12）归为子时（0）参与比较
      const h = chart.birthInfo.hour === 12 ? 0 : chart.birthInfo.hour;
      return h >= start && h <= end;
    }
    case 'palace_empty': {
      const target = getTargetPalace(chart, cond)
        ?? chart.palaces.find(p => p.branch === chart.mingGongBranch);
      if (!target) return false;
      return getMajorStarNames(target).length === 0;
    }
    default: {
      // 穷尽性兜底：未来新增条件类型时在此显式处理
      return false;
    }
  }
}

// ────────────────── 内部辅助：条件描述 ──────────────────

/** 生成单条条件的中文描述，用于填充 Pattern.conditions.required */
function describeCondition(cond: PatternCondition): string {
  switch (cond.type) {
    case 'star_in_palace': {
      const stars = cond.stars ?? (cond.star ? [cond.star] : []);
      const starText = stars.length ? stars.join('、') : '星曜';
      const place = cond.palace ?? (cond.branch != null ? `${BRANCH_NAMES[cond.branch]}宫` : '同宫');
      return `${starText}入${place}`;
    }
    case 'star_brightness':
      return `${cond.star ?? '星曜'}亮度为${cond.brightness?.join('/') ?? '?'}`;
    case 'star_sihua':
      return `${cond.star ?? '星曜'}${cond.siHua?.join('/') ?? '四化'}`;
    case 'palace_branch':
      return `${cond.palace ?? '宫'}在${cond.branch != null ? BRANCH_NAMES[cond.branch] : '?'}`;
    case 'stars_jia_ming':
      return `${cond.stars?.join('、') ?? ''}夹命`;
    case 'stars_opposite':
      return `${cond.stars?.join('、') ?? ''}对宫拱照`;
    case 'time_range':
      return `生时为${cond.hourRange?.[0] ?? '?'}-${cond.hourRange?.[1] ?? '?'}时`;
    case 'palace_empty':
      return `${cond.palace ?? '命宫'}为空宫`;
    default:
      return '未知条件';
  }
}

// ────────────────── 内部辅助：收集涉及宫位 ──────────────────

/** 从规则条件中收集涉及的宫位名称，用于填充 Pattern.palaces */
function collectPalaces(chart: ZiweiChart, rule: PatternRule): string[] {
  const names = new Set<string>();
  for (const c of rule.conditions) {
    if (c.palace) names.add(c.palace);
    const refStars = c.stars ?? (c.star ? [c.star] : []);
    for (const s of refStars) {
      const p = findStarPalace(chart, s);
      if (p) names.add(p.name);
    }
  }
  return [...names];
}

// ────────────────── 匹配器工厂 ──────────────────

/** 创建默认匹配器实例 */
export function createPatternRuleMatcher(): PatternRuleMatcher {
  const rules: PatternRule[] = [];
  return {
    register(rule) {
      rules.push(rule);
    },
    registerAll(rs) {
      rules.push(...rs);
    },
    match(chart) {
      const results: Pattern[] = [];
      for (const rule of rules) {
        // conditions 为 AND 关系：全部满足才成立
        if (rule.conditions.length === 0) continue;
        if (!rule.conditions.every(c => matchCondition(chart, c))) continue;

        const required = rule.conditions.map(describeCondition);
        results.push({
          name: rule.name,
          level: rule.level,
          description: rule.description,
          palaces: collectPalaces(chart, rule),
          conditions: {
            required,
            bonus: rule.bonus,
            breaking: rule.breaking,
          },
          source: rule.source,
        });
      }
      return results;
    },
    find(name) {
      return rules.find(r => r.name === name);
    },
    list() {
      return [...rules];
    },
  };
}

// ────────────────── 预定义规则集（示例） ──────────────────
// 以下为迁移部分常用格局为数据配置的示例，演示各类条件类型的用法。
// 完整迁移后可由 PATTERN_RULES 覆盖 patterns-detector.ts 的全部 60+ 格局。

export const PATTERN_RULES: PatternRule[] = [
  // 紫府同宫：紫微、天府同入一宫
  {
    name: '紫府同宫',
    level: 'excellent',
    description: '紫微天府同宫，帝相并临，尊贵之命。主品行端正、衣食无忧、有领导才能，宜担任要职。',
    source: '《紫微斗数全书·紫府同宫格》',
    conditions: [
      { type: 'star_in_palace', stars: ['紫微', '天府'] },
    ],
    bonus: ['紫微庙旺', '无煞星会照', '左辅右弼同会'],
    breaking: ['羊陀夹忌', '空劫会照'],
  },
  // 日月夹命：太阳、太阴分居命宫前后两宫
  {
    name: '日月夹命',
    level: 'excellent',
    description: '太阳太阴分居命宫前后两宫夹照，光明磊落，一生贵人相助，事业蓬勃。日月须不落陷方为真夹。',
    source: '《紫微斗数全书·日月夹命》',
    conditions: [
      { type: 'stars_jia_ming', stars: ['太阳', '太阴'] },
    ],
    bonus: ['太阳庙旺', '太阴庙旺'],
    breaking: ['日月落陷（夹命无光）'],
  },
  // 马头带箭：擎羊于午宫坐命
  {
    name: '马头带箭',
    level: 'caution',
    description: '擎羊于午宫坐命，号"马头带箭"。主刚毅果决、有冲杀之力，宜军警武职、运动员、外科医师。',
    source: '《紫微斗数骨髓赋·马头带箭》',
    conditions: [
      { type: 'palace_branch', palace: '命宫', branch: 6 },
      { type: 'star_in_palace', star: '擎羊', palace: '命宫' },
    ],
    bonus: ['再会七杀或破军（武职大贵）', '魁钺加照'],
  },
  // 日照雷门：太阳在卯宫，且为白天生人
  {
    name: '日照雷门',
    level: 'excellent',
    description: '太阳在卯宫（卯为雷门/震卦），且为白天生人，主大贵、早发。卯宫为日出扶桑之地，太阳居此得正位。',
    source: '《紫微斗数全书·日照雷门》',
    conditions: [
      { type: 'star_in_palace', star: '太阳', branch: 3 },
      { type: 'time_range', hourRange: [3, 8] },
    ],
    bonus: ['太阳庙旺入辉'],
    breaking: ['羊陀会照（破格）'],
  },
  // 空宫借星：命宫为空宫（无主星）
  {
    name: '空宫借星',
    level: 'neutral',
    description: '命宫无主星，借对宫主星，主性格多变、环境适应力强，但需防主见不足。',
    source: '《紫微斗数全书》',
    conditions: [
      { type: 'palace_empty', palace: '命宫' },
    ],
    breaking: ['借星无力，主见不足'],
  },
];
