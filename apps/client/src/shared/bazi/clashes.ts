/**
 * 子平八字模块 - 刑冲克害结构化检测
 *
 * 严格依据《渊海子平·论地支相冲》《三命通会·论三刑》《滴天髓·论地支》通法：
 *   - 六冲：子午、丑未、寅申、卯酉、辰戌、巳亥（相冲主动荡、离散）
 *   - 三刑：寅巳申无恩之刑、丑戌未恃势之刑、子卯无礼之刑（三支全现方论三刑）
 *   - 自刑：辰辰、午午、酉酉、亥亥（同支重复）
 *   - 六害：子未、丑午、寅巳、卯辰、申亥、酉戌（主阻隔、暗伤）
 *
 * 运岁冲合（基于当前大运流年）：
 *   - 大运冲柱 / 太岁逢冲 / 岁运并临 / 羊刃逢冲 / 日支为忌
 *
 * 输出 ClashSummary：结构化事件 + 典籍匹配关键词。
 * 关键词与 bazi-classics triggers.clashes 字段对齐。
 */
import type { BaziChart, ClashEvent, ClashSummary, PillarPosition } from './types';

// ===== 起例表 =====

/** 六冲对：子午冲、丑未冲、寅申冲、卯酉冲、辰戌冲、巳亥冲 */
const CHONG_MAP: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
};

/** 六害对：子未害、丑午害、寅巳害、卯辰害、申亥害、酉戌害 */
const HAI_MAP: Record<string, string> = {
  子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅',
  卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉',
};

/** 三刑组（寅巳申无恩之刑 / 丑戌未恃势之刑，需三支全现） */
const SAN_XING_GROUPS: ReadonlyArray<readonly [string, string, string, string]> = [
  ['寅', '巳', '申', '寅巳申'],   // 无恩之刑
  ['丑', '戌', '未', '丑戌未'],   // 恃势之刑
];

/** 自刑支：辰辰、午午、酉酉、亥亥 */
const ZI_XING = ['辰', '午', '酉', '亥'] as const;

/** 六冲对标签（排序后稳定） */
function chongLabel(a: string, b: string): string {
  const pair = [a, b].sort().join('');
  const labelMap: Record<string, string> = {
    卯酉: '卯酉冲', 酉卯: '卯酉冲',
    辰戌: '辰戌冲', 戌辰: '辰戌冲',
    巳亥: '巳亥冲', 亥巳: '巳亥冲',
    子午: '子午冲', 午子: '子午冲',
    丑未: '丑未冲', 未丑: '丑未冲',
    寅申: '寅申冲', 申寅: '寅申冲',
  };
  return labelMap[pair] || `${a}${b}冲`;
}

/** 六害对标签 */
function haiLabel(a: string, b: string): string {
  return `${a}${b}害`;
}

// ===== 主函数 =====

const PILLAR_LABEL: Record<PillarPosition, string> = {
  year: '年', month: '月', day: '日', time: '时',
};

/**
 * 检测命局四柱地支间的刑冲克害 + 运岁冲合
 *
 * @param chart 已完成格局/用神/大运/流年计算的八字盘
 */
export function detectClashes(chart: BaziChart): ClashSummary {
  const events: ClashEvent[] = [];
  const keywords = new Set<string>();
  const { year, month, day, time } = chart.pillars;
  const pillarsArr: Array<{ position: PillarPosition; zhi: string }> = [
    { position: 'year', zhi: year.zhi },
    { position: 'month', zhi: month.zhi },
    { position: 'day', zhi: day.zhi },
    { position: 'time', zhi: time.zhi },
  ];
  const zhis = pillarsArr.map((p) => p.zhi);

  let dayPillarClashed = false;
  let dayPillarHarmed = false;

  // ===== 六冲检测（四柱两两比较）=====
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const a = pillarsArr[i];
      const b = pillarsArr[j];
      if (CHONG_MAP[a.zhi] === b.zhi) {
        const involvesDay = a.position === 'day' || b.position === 'day';
        if (involvesDay) dayPillarClashed = true;
        const label = `六冲·${chongLabel(a.zhi, b.zhi)}`;
        events.push({
          type: 'liuChong',
          label,
          branches: [a.zhi, b.zhi],
          pillars: [a.position, b.position],
          description: `${PILLAR_LABEL[a.position]}${a.zhi}与${PILLAR_LABEL[b.position]}${b.zhi}相冲，主流散、动荡${involvesDay ? '，日支逢冲主婚姻刑克' : ''}`,
          severity: involvesDay ? 'serious' : 'moderate',
          involvesDayPillar: involvesDay,
        });
        keywords.add('六冲');
        keywords.add(chongLabel(a.zhi, b.zhi));
        if (involvesDay) {
          keywords.add('日支被冲');
          keywords.add('日支逢冲');
        }
        if (a.position === 'year' || b.position === 'year') keywords.add('年支被冲');
        if (a.position === 'month' || b.position === 'month') keywords.add('月支被冲');
        if (a.position === 'time' || b.position === 'time') keywords.add('时支被冲');
      }
    }
  }

  // ===== 三刑检测（寅巳申 / 丑戌未 三支全现）=====
  for (const [z1, z2, z3, name] of SAN_XING_GROUPS) {
    if (zhis.includes(z1) && zhis.includes(z2) && zhis.includes(z3)) {
      const involvedPillars = pillarsArr.filter((p) => [z1, z2, z3].includes(p.zhi));
      const involvesDay = involvedPillars.some((p) => p.position === 'day');
      if (involvesDay) dayPillarClashed = true;
      const xingName = name === '寅巳申' ? '无恩之刑' : '恃势之刑';
      events.push({
        type: 'sanXing',
        label: `三刑·${name}（${xingName}）`,
        branches: [z1, z2, z3],
        pillars: involvedPillars.map((p) => p.position),
        description: `${name}三支全现，犯${xingName}，主官非、刑伤、血光${involvesDay ? '，日支入刑主婚灾' : ''}`,
        severity: 'serious',
        involvesDayPillar: involvesDay,
      });
      keywords.add('三刑');
      keywords.add(name);
      if (involvesDay) {
        keywords.add('日支三刑');
        keywords.add('日支逢刑');
      }
    }
  }

  // ===== 子卯相刑（无礼之刑，子卯同现即可）=====
  if (zhis.includes('子') && zhis.includes('卯')) {
    const ziP = pillarsArr.find((p) => p.zhi === '子');
    const maoP = pillarsArr.find((p) => p.zhi === '卯');
    const pillars: PillarPosition[] = [];
    if (ziP) pillars.push(ziP.position);
    if (maoP) pillars.push(maoP.position);
    const involvesDay = pillars.includes('day');
    if (involvesDay) dayPillarClashed = true;
    events.push({
      type: 'ziMaoXing',
      label: '三刑·子卯刑（无礼之刑）',
      branches: ['子', '卯'],
      pillars,
      description: `子卯同现犯无礼之刑，主无礼、悖逆、家道不和水火不容${involvesDay ? '，日支入刑主婚灾' : ''}`,
      severity: involvesDay ? 'serious' : 'moderate',
      involvesDayPillar: involvesDay,
    });
    keywords.add('三刑');
    keywords.add('子卯刑');
    if (involvesDay) keywords.add('日支逢刑');
  }

  // ===== 自刑（同支重复出现）=====
  for (const z of ZI_XING) {
    const dup = pillarsArr.filter((p) => p.zhi === z);
    if (dup.length >= 2) {
      events.push({
        type: 'ziXing',
        label: `自刑·${z}${z}`,
        branches: dup.map((p) => p.zhi),
        pillars: dup.map((p) => p.position),
        description: `${z}支重复犯自刑，主自寻烦恼、内郁、自残倾向`,
        severity: 'mild',
        involvesDayPillar: dup.some((p) => p.position === 'day'),
      });
      keywords.add('自刑');
      keywords.add(`${z}${z}自刑`);
    }
  }

  // ===== 六害检测 =====
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const a = pillarsArr[i];
      const b = pillarsArr[j];
      if (HAI_MAP[a.zhi] === b.zhi) {
        const involvesDay = a.position === 'day' || b.position === 'day';
        if (involvesDay) dayPillarHarmed = true;
        events.push({
          type: 'liuHai',
          label: `六害·${haiLabel(a.zhi, b.zhi)}`,
          branches: [a.zhi, b.zhi],
          pillars: [a.position, b.position],
          description: `${PILLAR_LABEL[a.position]}${a.zhi}与${PILLAR_LABEL[b.position]}${b.zhi}相害，主阻隔、暗伤、骨肉无情${involvesDay ? '，日支逢害主夫妻反目' : ''}`,
          severity: involvesDay ? 'moderate' : 'mild',
          involvesDayPillar: involvesDay,
        });
        keywords.add('六害');
        keywords.add('相害');
      }
    }
  }

  // ===== 日支为忌神（依据用神喜忌）=====
  const ys = chart.yongShen;
  if (ys) {
    const dayZhiWx = chart.pillars.day.zhiWuXing;
    if (dayZhiWx === ys.jiShen || dayZhiWx === ys.chouShen) {
      events.push({
        type: 'riZhiWeiJi',
        label: `日支为忌（${dayZhiWx}）`,
        branches: [day.zhi],
        pillars: ['day'],
        description: `日支${day.zhi}（${dayZhiWx}）为${dayZhiWx === ys.jiShen ? '忌神' : '仇神'}坐夫妻宫，主配偶多病灾或婚姻刑克`,
        severity: 'serious',
        involvesDayPillar: true,
      });
      keywords.add('日支为忌');
      keywords.add('日支逢忌神');
    }
  }

  // ===== 羊刃逢冲（命局带羊刃且羊刃支被其他柱冲）=====
  const yangRen = chart.shenShas.find((s) => s.name.includes('羊刃'));
  if (yangRen?.branch) {
    for (const p of pillarsArr) {
      if (p.zhi !== yangRen.branch && CHONG_MAP[p.zhi] === yangRen.branch) {
        events.push({
          type: 'yangRenChong',
          label: `羊刃逢冲（${yangRen.branch}）`,
          branches: [p.zhi, yangRen.branch],
          pillars: [p.position],
          description: `羊刃${yangRen.branch}被${p.zhi}冲，主血光、横祸、伤灾突发`,
          severity: 'serious',
          involvesDayPillar: p.position === 'day',
        });
        keywords.add('羊刃逢冲');
        keywords.add('羊刃被冲');
        break;
      }
    }
  }

  // ===== 大运冲柱（当前大运地支冲命柱地支）=====
  const currentDaYun = chart.daYuns[chart.currentDaYunIndex];
  if (currentDaYun?.zhi) {
    const dyZhi = currentDaYun.zhi;
    const targets: Array<{ pillar: PillarPosition; zhi: string }> = [
      { pillar: 'year', zhi: year.zhi },
      { pillar: 'month', zhi: month.zhi },
      { pillar: 'day', zhi: day.zhi },
      { pillar: 'time', zhi: time.zhi },
    ];
    for (const t of targets) {
      if (CHONG_MAP[dyZhi] === t.zhi) {
        const involvesDay = t.pillar === 'day';
        if (involvesDay) dayPillarClashed = true;
        events.push({
          type: 'daYunChong',
          label: `大运${dyZhi}冲${PILLAR_LABEL[t.pillar]}柱${t.zhi}`,
          branches: [dyZhi, t.zhi],
          pillars: [t.pillar],
          description: `当前大运${dyZhi}冲${PILLAR_LABEL[t.pillar]}柱${t.zhi}，此运十年主${t.pillar === 'day' ? '婚变' : t.pillar === 'year' ? '长辈灾' : t.pillar === 'month' ? '父母兄弟灾' : '子息灾'}动荡`,
          severity: involvesDay ? 'serious' : 'moderate',
          involvesDayPillar: involvesDay,
        });
        keywords.add('大运冲柱');
        keywords.add(`大运冲${PILLAR_LABEL[t.pillar]}柱`);
      }
    }
  }

  // ===== 太岁逢冲 / 岁运并临 =====
  const currentLN = chart.currentLiuNian;
  if (currentLN?.zhi) {
    if (CHONG_MAP[currentLN.zhi] === year.zhi) {
      events.push({
        type: 'taiSuiChong',
        label: `太岁逢冲（流年${currentLN.zhi}冲年柱${year.zhi}）`,
        branches: [currentLN.zhi, year.zhi],
        pillars: ['year'],
        description: `流年${currentLN.zhi}冲年柱（太岁逢冲），本年主长辈灾、自身灾晦`,
        severity: 'serious',
        involvesDayPillar: false,
      });
      keywords.add('太岁逢冲');
    }
    if (currentDaYun && currentLN.ganZhi === currentDaYun.ganZhi) {
      events.push({
        type: 'suiYunBingLin',
        label: `岁运并临（${currentLN.ganZhi}）`,
        branches: [currentLN.zhi],
        pillars: ['year'],
        description: `流年${currentLN.ganZhi}与大运同干支，岁运并临主大灾，需防灾晦`,
        severity: 'serious',
        involvesDayPillar: false,
      });
      keywords.add('岁运并临');
    }
  }

  const hasClash = events.some(
    (e) => e.type === 'liuChong' || e.type === 'sanXing' || e.type === 'ziMaoXing' || e.type === 'ziXing' || e.type === 'liuHai',
  );

  return {
    events,
    keywords: Array.from(keywords),
    hasClash,
    dayPillarClashed,
    dayPillarHarmed,
  };
}
