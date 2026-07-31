import type { ZiweiChart, Palace, Star, SiHua } from './types';
import { detectPatterns } from './patterns';
import { STAR_DB } from './db-analysis';
import { getSiHuaByStem } from './sihua';
import { STEMS, BRANCHES } from './constants';
import { formatTraditionalLunarDate } from './share';
import { MINOR_STARS_DB, getMinorStarPalaceInfluence } from './minor-star-db';
import { getLunByPalace, getJueByPalace, matchSentences, matchLunSentences } from '@/core/classics/structured';
import type { PalaceName } from '@/core/classics/structured';

const LUCKY_TO_MINOR = new Set([
  '天喜', '红鸾', '咸池', '三台', '八座', '台辅', '龙池', '凤阁',
  '恩光', '天贵', '天官', '天福', '天才', '天寿',
]);

function formatStar(s: Star): string {
  let label = s.name;
  if (s.type === 'major') {
    const brightnessLabel = s.brightnessLabel;
    if (brightnessLabel) {
      label += `[亮度:${brightnessLabel}]`;
    } else if (s.brightness) {
      const fallbackMap: Record<NonNullable<Star['brightness']>, string> = {
        miao: '庙', wang: '旺', li: '利', ping: '平', buli: '不', xian: '陷',
      };
      label += `[亮度:${fallbackMap[s.brightness] ?? '平'}]`;
    }
  }
  if (s.siHua) label += `[四化:化${s.siHua}]`;
  return label;
}

function listStars(p: Palace): string {
  const major = p.stars.filter((s) => s.type === 'major');
  const minor = p.stars.filter((s) => s.type === 'minor' || s.type === 'misc');
  const luckyRaw = p.stars.filter((s) => s.type === 'lucky');
  const lucky = luckyRaw.filter((s) => !LUCKY_TO_MINOR.has(s.name));
  const luckyReclassified = luckyRaw.filter((s) => LUCKY_TO_MINOR.has(s.name));
  const sha = p.stars.filter((s) => s.type === 'sha');
  const lines: string[] = [];
  lines.push(`主星：${major.length ? major.map(formatStar).join('、') : '无'}`);
  const allMinor = [...minor, ...luckyReclassified];
  lines.push(`辅曜：${allMinor.length ? allMinor.map(formatStar).join('、') : '无'}`);
  lines.push(`吉星：${lucky.length ? lucky.map(formatStar).join('、') : '无'}`);
  lines.push(`煞曜：${sha.length ? sha.map(formatStar).join('、') : '无'}`);
  if (p.isEmpty && p.borrowedAllStars && p.borrowedAllStars.length > 0) {
    const bMajor = p.borrowedAllStars.filter((s) => s.type === 'major');
    const bMinor = p.borrowedAllStars.filter((s) => s.type === 'minor' || s.type === 'misc');
    const bLuckyRaw = p.borrowedAllStars.filter((s) => s.type === 'lucky');
    const bLucky = bLuckyRaw.filter((s) => !LUCKY_TO_MINOR.has(s.name));
    const bLuckyReclassified = bLuckyRaw.filter((s) => LUCKY_TO_MINOR.has(s.name));
    const bSha = p.borrowedAllStars.filter((s) => s.type === 'sha');
    const bLines: string[] = [];
    if (bMajor.length) bLines.push(`主星：${bMajor.map(formatStar).join('、')}`);
    const allBMinor = [...bMinor, ...bLuckyReclassified];
    if (allBMinor.length) bLines.push(`辅曜：${allBMinor.map(formatStar).join('、')}`);
    if (bLucky.length) bLines.push(`吉星：${bLucky.map(formatStar).join('、')}`);
    if (bSha.length) bLines.push(`煞曜：${bSha.map(formatStar).join('、')}`);
    lines.push(`★空宫·借对宫${p.borrowedFromName ?? ''}为用（只借对宫·非借三合）：${bLines.join(' / ')}`);
  } else if (p.isEmpty) {
    lines.push(`★空宫·借对宫${p.borrowedFromName ?? ''}为用（只借对宫·非借三合）`);
  }
  return lines.join(' / ');
}

function getPatternSummary(chart: ZiweiChart): string {
  const patterns = detectPatterns(chart);
  if (!patterns.length) return '未识别出明显格局。';
  return patterns
    .map((p) => {
      const conds: string[] = [];
      if (p.conditions?.required?.length) conds.push(`必须：${p.conditions.required.join('；')}`);
      if (p.conditions?.bonus?.length) conds.push(`加分：${p.conditions.bonus.join('；')}`);
      if (p.conditions?.breaking?.length) conds.push(`破格：${p.conditions.breaking.join('；')}`);
      const levelLabel = { excellent: '上格', good: '吉格', neutral: '平格', caution: '注意' }[p.level];
      return `- ${p.name}（${levelLabel}）\n  描述：${p.description}${conds.length ? '\n  条件：' + conds.join(' / ') : ''}${p.source ? `\n  出处：${p.source}` : ''}`;
    })
    .join('\n');
}

function getStarDbSummary(chart: ZiweiChart): string {
  const ming = chart.palaces.find((p) => p.branch === chart.mingGongBranch);
  if (!ming) return '';
  let majorStars = ming.stars.filter((s) => s.type === 'major').map((s) => s.name);
  if (!majorStars.length && ming.borrowedStars?.length) {
    majorStars = [...majorStars, ...ming.borrowedStars];
  }
  const lines: string[] = [];
  for (const star of majorStars) {
    const db = STAR_DB[star] as Record<string, string> | undefined;
    if (!db) continue;
    lines.push(`【${star}】 ${db.niHaixia ?? ''}`);
  }
  return lines.join('\n');
}

function getMinorStarDbSummary(chart: ZiweiChart): string {
  const collectedStars = new Set<string>();
  chart.palaces.forEach((p) => {
    p.stars.forEach((s) => {
      if (MINOR_STARS_DB[s.name]) {
        collectedStars.add(s.name);
      }
      if (s.siHua) {
        collectedStars.add(`化${s.siHua}`);
      }
    });
  });
  if (collectedStars.size === 0) return '';
  const lines: string[] = [];
  for (const starName of collectedStars) {
    const db = MINOR_STARS_DB[starName];
    if (!db) continue;
    lines.push(`【${starName}】${db.category}（${db.element}/${db.yinYang}）：${db.traits}`);
    lines.push(`  倪师：${db.niHaixia}`);
    const palacesWithStar = chart.palaces.filter(
      (p) =>
        p.stars.some((s) => s.name === starName) ||
        (starName.startsWith('化') &&
          p.stars.some((s) => s.siHua === (starName.replace('化', '') as SiHua))),
    );
    if (palacesWithStar.length > 0) {
      const influenceLines = palacesWithStar.map((p) => {
        const influence = getMinorStarPalaceInfluence(starName, p.name);
        return `  ${p.name}：${influence ?? '影响待定'}`;
      });
      lines.push(...influenceLines);
    }
    if (db.combinations && db.combinations.length > 0) {
      const validCombos = db.combinations.filter((c) =>
        chart.palaces.some(
          (p) =>
            p.stars.some((s) => s.name === starName) &&
            p.stars.some((s) => s.name === c.with),
        ),
      );
      if (validCombos.length > 0) {
        lines.push(`  组合效应：`);
        validCombos.forEach((c) => lines.push(`    与${c.with}同宫：${c.effect}`));
      }
    }
  }
  return lines.join('\n');
}

function getDaXianSummary(chart: ZiweiChart): string {
  const dx = chart.daXians[chart.currentDaXianIndex];
  if (!dx) return '未知';
  return `${dx.startAge}-${dx.endAge}岁 · ${dx.palaceName}(${BRANCHES[dx.palaceBranch]})`;
}

function formatTriplexWithStrength(title: string, chart: ZiweiChart, centerBranch: number): string {
  const center = chart.palaces.find((p) => p.branch === centerBranch);
  const opposite = chart.palaces.find((p) => p.branch === (centerBranch + 6) % 12);
  const trine1 = chart.palaces.find((p) => p.branch === (centerBranch + 4) % 12);
  const trine2 = chart.palaces.find((p) => p.branch === (centerBranch + 8) % 12);
  const lines: string[] = [`${title}：`];
  if (center) {
    lines.push(`  - ${center.name}(${STEMS[center.stem]}${BRANCHES[center.branch]})【同宫·100%力度】：${listStars(center)}`);
    if (center.isEmpty && opposite) {
      lines.push(`  ★本空宫借对宫${opposite.name}(${STEMS[opposite.stem]}${BRANCHES[opposite.branch]})主星为用（100%借力），下方【对宫拱照·70%】行即借宫对象；三合拱照仅为辅（50%）。`);
    }
  }
  if (opposite) lines.push(`  - ${opposite.name}(${STEMS[opposite.stem]}${BRANCHES[opposite.branch]})【对宫拱照·70%力度】：${listStars(opposite)}`);
  if (trine1) lines.push(`  - ${trine1.name}(${STEMS[trine1.stem]}${BRANCHES[trine1.branch]})【三合拱照·50%力度】：${listStars(trine1)}`);
  if (trine2) lines.push(`  - ${trine2.name}(${STEMS[trine2.stem]}${BRANCHES[trine2.branch]})【三合拱照·50%力度】：${listStars(trine2)}`);
  return lines.join('\n');
}

function getKeyTriplexSummary(chart: ZiweiChart): string {
  const ming = chart.palaces.find((p) => p.branch === chart.mingGongBranch);
  const cai = chart.palaces.find((p) => p.name === '财帛宫');
  const guan = chart.palaces.find((p) => p.name === '官禄宫');
  const qianyi = chart.palaces.find((p) => p.name === '迁移宫');
  const lines: string[] = [];
  if (ming) lines.push(formatTriplexWithStrength('命宫三方四正', chart, ming.branch));
  if (cai) lines.push(formatTriplexWithStrength('财帛宫三方四正', chart, cai.branch));
  if (guan) lines.push(formatTriplexWithStrength('官禄宫三方四正', chart, guan.branch));
  if (qianyi) lines.push(formatTriplexWithStrength('迁移宫三方四正', chart, qianyi.branch));
  return lines.join('\n');
}

function getDaXianTriplexSummary(chart: ZiweiChart): string {
  const dx = chart.daXians[chart.currentDaXianIndex];
  if (!dx) return '';
  return formatTriplexWithStrength('当前大限三方四正', chart, dx.palaceBranch);
}

/**
 * 构造多层运限栈摘要：时间维度问题时注入，让 AI 逐层推演具体时间。
 * 每层只注入聚焦宫位三方四正 + 该层级四化，控制数据量。
 */
function buildYunxianStackSummary(
  yunxianStack: Array<{ chart: ZiweiChart; label: string }>,
  focusPalaceName?: string,
): string {
  const lines: string[] = [
    '=== 运限层级·多层叠加数据 ===',
    '以下为当前时间对应的多层运限盘数据，每层包含聚焦宫位三方四正 + 该层级四化。',
    '',
  ];

  for (const { chart: yxChart, label } of yunxianStack) {
    lines.push(`--- ${label} ---`);
    // 聚焦宫位三方四正
    const targetPalaceName = focusPalaceName ?? '命宫';
    const focusPalace = yxChart.palaces.find(p => p.name === targetPalaceName);
    if (focusPalace) {
      const summary = formatTriplexWithStrength(
        `${label}·${targetPalaceName}三方四正`,
        yxChart,
        focusPalace.branch,
      );
      lines.push(summary);
    } else {
      // 找不到同名宫位时退回命宫
      const mingPalace = yxChart.palaces.find(p => p.branch === yxChart.mingGongBranch);
      if (mingPalace) {
        const summary = formatTriplexWithStrength(
          `${label}·命宫三方四正`,
          yxChart,
          mingPalace.branch,
        );
        lines.push(summary);
      }
    }
    // 该层级四化
    if (yxChart.scopeInfo) {
      const transforms = getSiHuaByStem(yxChart.scopeInfo.stemIndex);
      const sihuaLines = formatSihuaLocations(transforms, yxChart, false);
      lines.push(`${label}四化：`);
      sihuaLines.forEach(l => lines.push(`  - ${l}`));
    }
    lines.push('');
  }

  return lines.join('\n');
}

export interface PromptOptions {
  includePatterns?: boolean;
  includeStarDb?: boolean;
  includeSiHua?: boolean;
  header?: string;
  /** 当前聚焦宫位（如"夫妻宫"），提供该宫三方四正精确数据 */
  focusPalaceName?: string;
  /** 当前主题名称（如"感情婚姻"），用于生成明确的任务声明 */
  themeLabel?: string;
  /** 本命盘原局数据（运限盘分析时注入，用于叠加本命星曜+三方四正+四化） */
  baseChart?: ZiweiChart;
  /** 多层运限盘（时间问题时注入，用于推演具体时间：大限/流年/流月/流日/流时） */
  yunxianStack?: Array<{ chart: ZiweiChart; label: string }>;
}

function buildScopeLock(chart: ZiweiChart): string {
  const birth = chart.birthInfo;
  const lunar = chart.lunarInfo;
  const ming = chart.palaces.find((p) => p.branch === chart.mingGongBranch);
  const viewLabels: Record<string, string> = {
    mingpan: '本命盘',
    daxian: '大限盘',
    liunian: '流年盘',
    liuyue: '流月盘',
    liuri: '流日盘',
    liushi: '流时盘',
  };
  const view = chart.scopeInfo?.view ?? 'mingpan';
  const scopeLine = chart.scopeInfo
    ? `当前查看层级：${viewLabels[view] ?? chart.scopeInfo.name}（${chart.scopeInfo.label}）`
    : '当前查看层级：本命盘';
  const lines: string[] = [
    `【命盘核心参数】`,
    `出生：${birth.name || '某人'}，${birth.gender === 'male' ? '男' : '女'}，公历 ${birth.year}年${birth.month}月${birth.day}日，${BRANCHES[birth.hour]}时`,
    `农历：${STEMS[lunar.yearStem]}${BRANCHES[lunar.yearBranch]}年 ${formatTraditionalLunarDate(lunar.isLeapMonth ? -lunar.lunarMonth : lunar.lunarMonth, lunar.lunarDay)}`,
    `五行局：${chart.wuxingJuName}`,
    `本命命宫：${BRANCHES[chart.mingGongBranch]}宫`,
    `身宫：${BRANCHES[chart.shenGongBranch]}宫`,
    `当前大限：${getDaXianSummary(chart)}`,
    `${scopeLine}`,
    `坐标原点（基准命宫）位于 ${ming ? `${STEMS[ming.stem]}${BRANCHES[ming.branch]}宫` : '未知'}${chart.scopeInfo && view !== 'mingpan' ? '，在当前盘中其宫位名称为 ' + (ming?.name ?? '命宫') : '，宫位名称为 ' + (ming?.name ?? '命宫')}。`,
  ];
  return lines.join('\n');
}

function formatSihuaLocations(transforms: Record<SiHua, string>, chart: ZiweiChart, isCurrentScope = true): string[] {
  return (Object.entries(transforms) as [SiHua, string][])
    .map(([si, starName]) => {
      // 按星名定位宫位：运限盘中若该星原本有本命四化，算法不会重复注入运限四化，
      // 此时若用 s.siHua === si 匹配会返回“未找到”。按星名查找可保证当前层级四化
      // 的落宫始终准确。
      const palace = chart.palaces.find((p) =>
        p.stars.some((s) => s.name === starName),
      );
      if (!palace) return `${starName}化${si}·未找到`;
      const star = palace.stars.find((s) => s.name === starName);
      const note = isCurrentScope && star?.siHua && star.siHua !== si
        ? `（当前盘面显示为${starName}化${star.siHua}，与本命/运限四化叠加）`
        : '';
      return `${starName}化${si}·${palace.name}(${STEMS[palace.stem]}${BRANCHES[palace.branch]})${note}`;
    });
}

function buildSihuaTable(chart: ZiweiChart): string {
  const view = chart.scopeInfo?.view ?? 'mingpan';
  let title = '';
  let stemLabel = '';
  let transforms: Record<SiHua, string> | null = null;
  if (view === 'mingpan') {
    transforms = getSiHuaByStem(chart.lunarInfo.yearStem);
    stemLabel = `年干${STEMS[chart.lunarInfo.yearStem]}`;
    title = '本命四化';
  } else if (chart.scopeInfo) {
    // 所有运限盘（大限/流年/流月/流日/流时）统一使用 scopeInfo.stemIndex
    // 注意：不能用 chart.currentDaXianIndex，那是本命盘当前大限，不是用户选中的大限
    transforms = getSiHuaByStem(chart.scopeInfo.stemIndex);
    stemLabel = `${chart.scopeInfo.label}干${chart.scopeInfo.stemName}`;
    const scopeTitleMap: Record<string, string> = {
      daxian: '大限四化',
      liunian: '流年四化',
      liuyue: '流月四化',
      liuri: '流日四化',
      liushi: '流时四化',
    };
    title = scopeTitleMap[view] ?? '运限四化';
  }
  if (!transforms) return '';

  const currentLocations = formatSihuaLocations(transforms, chart, true);
  if (!currentLocations.length) return '';

  const parts: string[] = [
    `【四化表·输出前必须逐条复述并分析】`,
    `${title}（${stemLabel}）：`,
    ...currentLocations.map((x) => `  - ${x}`),
  ];

  // 运限盘需注入所有层级四化，实现多层叠加分析
  if (view !== 'mingpan') {
    // 大限四化（流年及以下层级需要）
    const currentDaXian = chart.daXians[chart.currentDaXianIndex];
    if (currentDaXian?.stemIndex !== undefined && view !== 'daxian') {
      const daXianTransforms = getSiHuaByStem(currentDaXian.stemIndex);
      const daXianLocations = formatSihuaLocations(daXianTransforms, chart, false);
      if (daXianLocations.length) {
        parts.push('');
        parts.push(`大限四化（${currentDaXian.stemName ?? STEMS[currentDaXian.stemIndex]}干·${currentDaXian.startAge}-${currentDaXian.endAge}岁）：`);
        parts.push(...daXianLocations.map((x) => `  - ${x}`));
      }
    }

    // 本命四化（所有运限盘都需要）
    const benMingTransforms = getSiHuaByStem(chart.lunarInfo.yearStem);
    const benMingLocations = formatSihuaLocations(benMingTransforms, chart, false);
    if (benMingLocations.length) {
      parts.push('');
      parts.push(`本命四化（年干${STEMS[chart.lunarInfo.yearStem]}）：`);
      parts.push(...benMingLocations.map((x) => `  - ${x}`));
    }
  }

  return parts.join('\n');
}

/** 输出当前聚焦宫位的精确三方四正，防止 AI 把相邻宫位错认为对宫/三合宫。 */
function buildFocusPalaceSummary(chart: ZiweiChart, palaceName: string): string {
  const palace = chart.palaces.find((p) => p.name === palaceName);
  if (!palace) return '';

  const oppositeBranch = (palace.branch + 6) % 12;
  const trine1Branch = (palace.branch + 4) % 12;
  const trine2Branch = (palace.branch + 8) % 12;

  const opposite = chart.palaces.find((p) => p.branch === oppositeBranch);
  const trine1 = chart.palaces.find((p) => p.branch === trine1Branch);
  const trine2 = chart.palaces.find((p) => p.branch === trine2Branch);

  const viewLabelMap: Record<string, string> = {
    mingpan: '本命盘', daxian: '大限盘', liunian: '流年盘',
    liuyue: '流月盘', liuri: '流日盘', liushi: '流时盘',
  };
  const vLabel = viewLabelMap[chart.scopeInfo?.view ?? 'mingpan'] ?? '当前盘';
  const isYunxian = chart.scopeInfo && chart.scopeInfo.view !== 'mingpan';
  const lines: string[] = [
    `【聚焦宫位·${palaceName}三方四正（${vLabel}·当前层级事实来源）】`,
    `本宫：${palaceName}(${STEMS[palace.stem]}${BRANCHES[palace.branch]}宫) — ${listStars(palace)}`,
  ];
  if (isYunxian) {
    lines.push(`注意：以上为【${vLabel}】的${palaceName}星曜。回答时必须同时参考上方"=== 本命原局·十二宫星曜 ==="中本命原局${palaceName}的星曜（一生根基），与本宫叠加综合分析。`);
  }

  if (opposite) {
    lines.push(`对宫（${opposite.name}，${STEMS[opposite.stem]}${BRANCHES[opposite.branch]}宫，70%力度）— ${listStars(opposite)}`);
  }
  if (trine1) {
    lines.push(`三合宫（${trine1.name}，${STEMS[trine1.stem]}${BRANCHES[trine1.branch]}宫，50%力度）— ${listStars(trine1)}`);
  }
  if (trine2) {
    lines.push(`三合宫（${trine2.name}，${STEMS[trine2.stem]}${BRANCHES[trine2.branch]}宫，50%力度）— ${listStars(trine2)}`);
  }

  const sihuaLines = buildFocusSiHuaSummary(chart, palace);
  if (sihuaLines) {
    lines.push('');
    lines.push(sihuaLines);
  }

  return lines.join('\n');
}

/** 列出聚焦宫位及其三方四正中涉及的所有四化，防止 AI 遗漏或错配。 */
function buildFocusSiHuaSummary(chart: ZiweiChart, palace: Palace): string {
  const relatedBranches = new Set([
    palace.branch,
    (palace.branch + 6) % 12,
    (palace.branch + 4) % 12,
    (palace.branch + 8) % 12,
  ]);
  const relatedPalaces = chart.palaces.filter((p) => relatedBranches.has(p.branch));

  const entries: string[] = [];
  relatedPalaces.forEach((p) => {
    p.stars.forEach((s) => {
      if (s.siHua) {
        entries.push(`${p.name}(${STEMS[p.stem]}${BRANCHES[p.branch]}宫)·${s.name}化${s.siHua}`);
      }
    });
  });

  if (!entries.length) return '';

  return [
    `【${palace.name}三方四正涉及的四化】`,
    ...entries.map((x) => `  - ${x}`),
  ].join('\n');
}

/**
 * 构造《紫微斗数全书》论/诀上下文（纯净原典，不含技术标签和约束指令）。
 * - 只输出论+诀的原典文本和出处，技术元数据（规则匹配标签）不暴露给 AI。
 * - 使用约束统一在 buildOutputSpec 中管理，避免与原典混杂。
 * - 有聚焦宫位时，给出该宫的论、诀。
 * - 无聚焦宫位时，给出命宫论诀作为本命总纲，并列出十二宫各宫诀名索引。
 */
function buildClassicsContext(chart: ZiweiChart, focusPalaceName?: string): string {
  const targetPalaceName = focusPalaceName ?? '命宫';
  const palace = chart.palaces.find((p) => p.name === targetPalaceName);
  if (!palace) return '';

  // 实际出现的星曜（含借宫）
  const palaceStars = palace.borrowedAllStars && palace.borrowedAllStars.length > 0
    ? palace.borrowedAllStars
    : palace.stars;
  const presentStarNames = palaceStars.map((s) => s.name);
  const starsLabel = presentStarNames.length > 0 ? presentStarNames.join('、') : '（空宫借对宫）';

  // 论库：原理句（按出现星曜筛选）
  const lunMatches = matchLunSentences(chart, palace);
  // 诀库：断语结论（trigger 精准匹配）
  const jueMatches = matchSentences(chart, palace);

  const lines: string[] = [
    `【古籍原典·${targetPalaceName}】`,
    `本宫星曜：${starsLabel}`,
    '',
  ];

  // ── 论（原理推导层）──
  if (lunMatches.length > 0) {
    lines.push(`《论·${targetPalaceName}》星性原理：`);
    lunMatches.slice(0, 8).forEach((m, i) => {
      lines.push(`${i + 1}. ${m.text}`);
    });
    lines.push('');
  }

  // ── 诀（断语结论层）──
  if (jueMatches.length > 0) {
    lines.push(`《论${targetPalaceName}诀》断语：`);
    // 按主星分组取断语，避免单颗主星垄断所有 slot（命宫紫微+贪狼应各有断语）
    const majorStarNames = palaceStars.filter((s) => s.type === 'major').map((s) => s.name);
    const selected: typeof jueMatches = [];
    const PER_STAR = 4; // 每颗主星最多 4 条断语
    const MAX_TOTAL = 12;
    for (const starName of majorStarNames) {
      const forThisStar = jueMatches.filter(
        (m) => m.trigger?.stars?.includes(starName) && !selected.includes(m),
      );
      for (const m of forThisStar.slice(0, PER_STAR)) {
        selected.push(m);
        if (selected.length >= MAX_TOTAL) break;
      }
      if (selected.length >= MAX_TOTAL) break;
    }
    // 若主星断语不足 MAX_TOTAL，补充其他匹配项（关键词匹配/煞星匹配等）
    if (selected.length < MAX_TOTAL) {
      for (const m of jueMatches) {
        if (selected.includes(m)) continue;
        selected.push(m);
        if (selected.length >= MAX_TOTAL) break;
      }
    }
    selected.forEach((m, i) => {
      lines.push(`${i + 1}. ${m.text}`);
    });
    lines.push('');
  } else {
    lines.push(`《论${targetPalaceName}诀》断语：未匹配到专属断语。`);
    lines.push('');
  }

  // 非聚焦模式下，补充命宫总纲和十二宫论诀索引
  if (!focusPalaceName) {
    const mingPalace = chart.palaces.find((p) => p.branch === chart.mingGongBranch);
    if (mingPalace && mingPalace.name !== '命宫') {
      const mingLunMatches = matchLunSentences(chart, mingPalace);
      const mingJueMatches = matchSentences(chart, mingPalace);
      if (mingLunMatches.length > 0 || mingJueMatches.length > 0) {
        lines.push('【命宫总纲·原典】');
        if (mingLunMatches.length > 0) {
          lines.push('星性原理：');
          mingLunMatches.slice(0, 4).forEach((m, i) => lines.push(`${i + 1}. ${m.text}`));
        }
        if (mingJueMatches.length > 0) {
          lines.push('断语：');
          mingJueMatches.slice(0, 6).forEach((m, i) => lines.push(`${i + 1}. ${m.text}`));
        }
        lines.push('');
      }
    }
    lines.push('【十二宫论诀索引】');
    chart.palaces.forEach((p) => {
      const pl = getLunByPalace(p.name as PalaceName);
      const pj = getJueByPalace(p.name as PalaceName);
      if (pl || pj) {
        lines.push(`- ${p.name}：${pl ? `《${pl.title}》` : ''}${pj ? `《${pj.title}》` : ''}`);
      }
    });
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * 构造紫微命盘纯数据文本（不含任何提示词规则）。
 *
 * 命盘数据 + 古籍原典 + 格局 + 星曜数据库，供服务端私有提示词模块组装 system prompt。
 */
export function buildChartData(chart: ZiweiChart, options: PromptOptions = {}): string {
  const { includePatterns = true, includeStarDb = true, includeSiHua = true, focusPalaceName, baseChart } = options;
  const parts: string[] = [];
  parts.push(buildScopeLock(chart));
  parts.push('');
  if (includeSiHua) {
    const sihuaTable = buildSihuaTable(chart);
    if (sihuaTable) {
      parts.push(sihuaTable);
      parts.push('');
    }
  }
  // 运限盘下注入本命原局星曜+三方四正，供 AI 叠加分析
  if (baseChart && chart.scopeInfo && chart.scopeInfo.view !== 'mingpan') {
    const viewLabelMap: Record<string, string> = {
      daxian: '大限盘', liunian: '流年盘', liuyue: '流月盘',
      liuri: '流日盘', liushi: '流时盘',
    };
    const vLabel = viewLabelMap[chart.scopeInfo.view] ?? '运限盘';
    parts.push(`=== 本命原局·十二宫星曜（一生根基·需与当前${vLabel}叠加分析）===`);
    parts.push(`说明：以下为【本命原局】的宫位星曜，代表一生根基。地支与当前【${vLabel}】不同（宫名已旋转）。`);
    for (const p of baseChart.palaces) {
      const tags: string[] = [];
      if (p.isMingGong) tags.push('命');
      if (p.isShenGong) tags.push('身');
      if (p.isEmpty) tags.push('空');
      const tagStr = tags.length ? ` [${tags.join('/')}]` : '';
      parts.push(`[本命]${p.name}(${STEMS[p.stem]}${BRANCHES[p.branch]}宫)${tagStr}`);
      parts.push(`  ${listStars(p)}`);
    }
    parts.push('');
    parts.push('=== 本命原局·关键三方四正（[本命]前缀=本命原局宫位，非当前运限盘宫位）===');
    const baseTriplex = getKeyTriplexSummary(baseChart);
    parts.push(baseTriplex.split('\n').map(l => l ? `[本命]${l}` : l).join('\n'));
    parts.push('');
  }
  // 时间维度问题：注入多层运限栈（大限/流年/流月/流日/流时），供 AI 逐层推演具体时间
  if (options.yunxianStack && options.yunxianStack.length > 0) {
    parts.push(buildYunxianStackSummary(options.yunxianStack, focusPalaceName));
    parts.push('');
  }
  if (!focusPalaceName) {
    const viewLabelMap2: Record<string, string> = {
      mingpan: '本命盘', daxian: '大限盘', liunian: '流年盘',
      liuyue: '流月盘', liuri: '流日盘', liushi: '流时盘',
    };
    const vLabel2 = viewLabelMap2[chart.scopeInfo?.view ?? 'mingpan'] ?? '当前盘';
    parts.push(`=== ${vLabel2}·十二宫完整星曜（当前层级事实来源·分析主依据）===`);
    for (const p of chart.palaces) {
      const tags: string[] = [];
      if (p.isMingGong) tags.push('命');
      if (p.isShenGong) tags.push('身');
      if (p.isCurrentDaXian) tags.push('大限');
      if (p.isEmpty) tags.push('空');
      const tagStr = tags.length ? ` [${tags.join('/')}]` : '';
      parts.push(`${p.name}(${STEMS[p.stem]}${BRANCHES[p.branch]}宫)${tagStr}`);
      parts.push(`  ${listStars(p)}`);
    }
    parts.push('');
    parts.push('=== 关键宫位三方四正（唯一事实来源）===');
    parts.push(getKeyTriplexSummary(chart));
    parts.push(getDaXianTriplexSummary(chart));
    parts.push('');
  }
  if (focusPalaceName) {
    const focusSummary = buildFocusPalaceSummary(chart, focusPalaceName);
    if (focusSummary) {
      parts.push(focusSummary);
      parts.push('');
    }
  }
  const classicsContext = buildClassicsContext(chart, focusPalaceName);
  if (classicsContext) {
    parts.push(classicsContext);
    parts.push('');
  }
  const minorStarInfo = getMinorStarDbSummary(chart);
  if (minorStarInfo) {
    parts.push('=== 辅星数据库（解读参考）===');
    parts.push(minorStarInfo);
    parts.push('');
  }
  if (includePatterns) {
    parts.push('=== 识别格局 ===');
    parts.push(getPatternSummary(chart));
    parts.push('');
  }
  if (includeStarDb) {
    const starDb = getStarDbSummary(chart);
    if (starDb) {
      parts.push('=== 命宫主星参考（倪海厦体系）===');
      parts.push(starDb);
      parts.push('');
    }
  }
  return parts.join('\n');
}
