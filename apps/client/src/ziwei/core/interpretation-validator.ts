/**
 * AI 解读结果自校验模块
 *
 * 在 AI 输出解读后，程序化检查文本中提到的星曜、宫位、四化是否与真实排盘数据一致。
 * 不一致则标注警告，帮助用户识别 AI 幻觉。
 */

import type { ZiweiChart, SiHua } from './types';
import { getSiHuaByStem } from './sihua';

export interface ValidationIssue {
  type: 'star_not_found' | 'palace_mismatch' | 'sihua_error' | 'sihua_warning' | 'star_type_error' | 'quantitative_data';
  message: string;
  severity: 'error' | 'warning';
  context: string;
}

/** 从命盘中收集所有真实存在的星曜名称 */
function collectAllStars(chart: ZiweiChart): Set<string> {
  const stars = new Set<string>();
  chart.palaces.forEach(p => {
    p.stars.forEach(s => stars.add(s.name));
  });
  return stars;
}

/** 从命盘中收集每个宫位的星曜名称 */
function collectPalaceStars(chart: ZiweiChart): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  chart.palaces.forEach(p => {
    const key = p.name;
    let set = map.get(key);
    if (!set) { set = new Set(); map.set(key, set); }
    p.stars.forEach(s => set.add(s.name));
  });
  return map;
}

/** 收集本命四化星名 */
function collectSiHuaStars(chart: ZiweiChart): Map<string, SiHua> {
  const map = new Map<string, SiHua>();
  chart.palaces.forEach(p => {
    p.stars.forEach(s => {
      if (s.siHua) map.set(s.name, s.siHua);
    });
  });
  return map;
}

/** 收集当前大限四化星名 */
function collectDaXianSiHua(chart: ZiweiChart): Map<string, SiHua> {
  const map = new Map<string, SiHua>();
  // 优先使用 scopeInfo.stemIndex（运限盘的实际宫干，对应大限宫干）
  if (chart.scopeInfo && chart.scopeInfo.view === 'daxian') {
    const transforms = getSiHuaByStem(chart.scopeInfo.stemIndex);
    Object.entries(transforms).forEach(([siHua, starName]) => {
      map.set(starName, siHua as SiHua);
    });
  } else {
    // 回退到 currentDaXianIndex（本命盘场景）
    const dx = chart.daXians[chart.currentDaXianIndex];
    if (dx?.siHua) {
      Object.entries(dx.siHua).forEach(([siHua, starName]) => {
        map.set(starName, siHua as SiHua);
      });
    }
  }
  return map;
}

/**
 * 收集运限栈中所有层级的四化（时间维度问题时注入）
 * 一颗星可能在不同层级有不同四化，用 Set 存储所有可能
 */
function collectYunxianStackSiHua(
  yunxianStack: Array<{ chart: ZiweiChart; label: string }>,
): Map<string, Set<SiHua>> {
  const map = new Map<string, Set<SiHua>>();
  for (const { chart: yxChart } of yunxianStack) {
    if (!yxChart.scopeInfo) continue;
    const transforms = getSiHuaByStem(yxChart.scopeInfo.stemIndex);
    Object.entries(transforms).forEach(([siHua, starName]) => {
      let set = map.get(starName);
      if (!set) { set = new Set(); map.set(starName, set); }
      set.add(siHua as SiHua);
    });
  }
  return map;
}

/** 从运限栈中提取大限盘的四化（用于校验"大限XX化X"前缀） */
function collectYunxianStackDaXianSiHua(
  yunxianStack: Array<{ chart: ZiweiChart; label: string }>,
): Map<string, SiHua> {
  const map = new Map<string, SiHua>();
  for (const { chart: yxChart } of yunxianStack) {
    if (yxChart.scopeInfo?.view === 'daxian') {
      const transforms = getSiHuaByStem(yxChart.scopeInfo.stemIndex);
      Object.entries(transforms).forEach(([siHua, starName]) => {
        map.set(starName, siHua as SiHua);
      });
      break;
    }
  }
  return map;
}

/**
 * 收集当前运限四化星名（流年/流月/流日/流时）
 * 问题2修复：校验器需纳入当前运限四化，避免 AI 正确引用流年四化时误报
 */
function collectCurrentScopeSiHua(chart: ZiweiChart): Map<string, SiHua> {
  const map = new Map<string, SiHua>();
  if (!chart.scopeInfo) return map;
  const view = chart.scopeInfo.view;
  // 大限已在 collectDaXianSiHua 处理，本命无需额外收集
  if (view === 'mingpan' || view === 'daxian') return map;

  // scopeInfo.stemIndex 已是当前运限的天干索引（由 generateHoroscopeChart 设置）
  const transforms = getSiHuaByStem(chart.scopeInfo.stemIndex);
  Object.entries(transforms).forEach(([siHua, starName]) => {
    if (starName) map.set(starName, siHua as SiHua);
  });
  return map;
}

/** 常见主星列表 */
const MAJOR_STARS = new Set([
  '紫微', '天机', '太阳', '武曲', '天同', '廉贞',
  '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军',
]);

/** 常见辅曜列表（不应被称为吉星） */
const MINOR_STARS = new Set([
  '天喜', '红鸾', '咸池', '三台', '八座', '台辅', '天虚', '天刑',
  '天姚', '解神', '天德', '月德', '截路', '空亡', '旬空', '天空',
  '华盖', '孤辰', '寡宿', '蜚廉', '破碎', '阴煞', '天哭', '天使',
  '天伤', '天厨', '天官', '天福', '天才', '天寿', '天贵', '恩光',
  '龙池', '凤阁', '封诰', '天巫', '天月', '年解',
]);

/** 常见煞星列表（六煞星 + 刑伤耗损之星） */
const SHA_STARS = new Set([
  '擎羊', '陀罗', '火星', '铃星', '地空', '地劫',
  '大耗', '天使', '天伤',
]);

/** 常见吉星列表 */
const LUCKY_STARS = new Set([
  '左辅', '右弼', '文昌', '文曲', '天魁', '天钺', '禄存', '天马',
]);

// ────────────────── 校验配置（可由外部扩展）──────────────────

/**
 * 校验配置：把原本硬编码的正则模式与前缀提取为可配置项。
 * 不传 config 时 validateInterpretation 使用 DEFAULT_VALIDATION_CONFIG，行为与历史完全一致。
 */
export interface ValidationConfig {
  /** 星曜类型分类模式（匹配 "XX（吉星/煞曜/辅曜/主星）" 等分类标注）*/
  starTypePatterns: RegExp[];
  /** 量化数据检测模式（命中即标注为禁止的量化数据）*/
  quantitativePatterns: RegExp[];
  /** 四化前缀（用于动态构造四化匹配正则：大限/流年/流月/流日/流时）*/
  siHuaPrefixes: string[];
  /** 运限前缀（用于识别运限盘宫位引用：大限/流年/流月/流日/流时）*/
  yunxianPrefixes: string[];
}

/**
 * 量化数据检测模式的默认标签（与 quantitativePatterns 一一对应）。
 * 默认配置下使用这些标签生成与历史一致的错误消息；
 * 若外部传入自定义 config，超出此数组的模式使用通用标签 "量化数据"。
 */
const DEFAULT_QUANT_LABELS: string[] = [
  '具体金额',
  '具体年龄',
  '具体年龄范围',
  '具体年龄',
  '具体子女数量',
  '具体次数',
  '具体次数',
  '具体时间',
  '具体时间周期',
  '具体天数',
];

/** 默认校验配置：包含当前所有硬编码模式，保证不传 config 时行为不变 */
export const DEFAULT_VALIDATION_CONFIG: ValidationConfig = {
  starTypePatterns: [
    /([^\s（）()，,。]+)[（(](吉星|煞星|煞曜|辅曜|主星)[)）]/g,
  ],
  quantitativePatterns: [
    /\d+元/,
    /\d+岁(?:[前后]|$)/,
    /\d+-\d+岁/,
    /年过\d+/,
    /\d+子/,
    /每周\d+次/,
    /每年\d+次/,
    /每日\d+分钟/,
    /每\d+年/,
    /冷静\d+天/,
  ],
  siHuaPrefixes: ['大限', '流年', '流月', '流日', '流时'],
  yunxianPrefixes: ['大限', '流年', '流月', '流日', '流时'],
};

/**
 * 校验 AI 输出文本
 * @param text AI 输出的解读文本
 * @param chart 真实排盘数据
 * @param yunxianStack 运限栈（可选）
 * @param config 校验配置（可选，默认使用 DEFAULT_VALIDATION_CONFIG）
 * @returns 发现的问题列表
 */
export function validateInterpretation(
  text: string,
  chart: ZiweiChart,
  yunxianStack?: Array<{ chart: ZiweiChart; label: string }>,
  config?: ValidationConfig,
): ValidationIssue[] {
  const cfg = config ?? DEFAULT_VALIDATION_CONFIG;
  const issues: ValidationIssue[] = [];
  const allStars = collectAllStars(chart);
  const palaceStars = collectPalaceStars(chart);
  const siHuaStars = collectSiHuaStars(chart);
  const daXianSiHuaStars = collectDaXianSiHua(chart);
  // 问题2修复：收集当前运限四化（流年/流月/流日/流时），避免误报
  const currentScopeSiHuaStars = collectCurrentScopeSiHua(chart);
  // 运限栈四化（时间维度问题时注入）：收集所有层级的四化，避免误报
  const yunxianStackSiHua = yunxianStack ? collectYunxianStackSiHua(yunxianStack) : new Map<string, Set<SiHua>>();
  const yunxianStackDaXianSiHua = yunxianStack ? collectYunxianStackDaXianSiHua(yunxianStack) : new Map<string, SiHua>();

  // 1. 检查文本中提到的星曜是否在命盘中存在
  // 用更精确的方式检查：遍历所有已知星曜名，看文本中是否提到
  // knownStars = 硬编码星曜全集 ∪ 命盘中实际存在的星曜（含运限流耀）
  const knownStars = new Set([...MAJOR_STARS, ...MINOR_STARS, ...SHA_STARS, ...LUCKY_STARS, ...allStars]);
  const mentionedStars = new Set<string>();

  knownStars.forEach(star => {
    if (text.includes(star)) {
      mentionedStars.add(star);
      // 检查该星是否在命盘中存在
      if (!allStars.has(star)) {
        issues.push({
          type: 'star_not_found',
          message: `AI 提到了"${star}"，但该星不在命盘中`,
          severity: 'error',
          context: extractContext(text, star),
        });
      }
    }
  });

  // 2. 检查星曜类型分类错误
  // 匹配"XX（吉星）"、"XX（煞曜）"等模式（模式来自 config.starTypePatterns）
  let match: RegExpExecArray | null;
  for (const typePattern of cfg.starTypePatterns) {
    typePattern.lastIndex = 0;   // 共享 RegExp，重置避免跨调用状态泄漏
    while ((match = typePattern.exec(text)) !== null) {
      const starName = match[1];
      const claimedType = match[2];
      const actualStar = chart.palaces.flatMap(p => p.stars).find(s => s.name === starName);

      if (actualStar) {
        const typeMap: Record<string, string[]> = {
          '吉星': ['lucky'],
          '煞星': ['sha'],
          '煞曜': ['sha'],
          '辅曜': ['minor', 'misc'],
          '主星': ['major'],
        };
        const expectedTypes = typeMap[claimedType];
        if (expectedTypes && !expectedTypes.includes(actualStar.type)) {
          const correctLabel = actualStar.type === 'major' ? '主星' :
            actualStar.type === 'lucky' ? '吉星' :
              actualStar.type === 'sha' ? '煞曜' : '辅曜';
          issues.push({
            type: 'star_type_error',
            message: `"${starName}"被AI分类为"${claimedType}"，但实际是"${correctLabel}"`,
            severity: 'warning',
            context: match[0],
          });
        }
      }
    }
  }

  // 3. 检查四化归属
  // 使用精确星名匹配，避免把整段文字误判为星名
  const sortedStars = Array.from(knownStars).sort((a, b) => b.length - a.length);
  const siHuaPrefixAlt = cfg.siHuaPrefixes.length > 0 ? `(?:${cfg.siHuaPrefixes.join('|')})?` : '';
  const siHuaPattern = new RegExp(`${siHuaPrefixAlt}(${sortedStars.join('|')})(自)?化([禄权科忌])`, 'g');
  while ((match = siHuaPattern.exec(text)) !== null) {
    const fullMatch = match[0];
    const starName = match[1];
    const isSelfSihua = match[2] === '自';
    const siHuaType = match[3] as SiHua;

    // 跳过自化（宫干自化由资料直接给出，此处不重复校验）
    if (isSelfSihua) continue;

    // 检查本命四化
    const benMingSiHua = siHuaStars.get(starName);
    // 检查大限四化
    const daXianSiHua = daXianSiHuaStars.get(starName);
    // 问题2修复：检查当前运限四化（流年/流月/流日/流时）
    const currentScopeSiHua = currentScopeSiHuaStars.get(starName);

    const hasDaXianPrefix = fullMatch.startsWith('大限');
    const hasLiuNianPrefix = fullMatch.startsWith('流年');
    // 当前运限视图标签（用于判断无前缀四化是否属于当前运限）
    const currentView = chart.scopeInfo?.view ?? 'mingpan';
    const isCurrentScopeView = currentView !== 'mingpan' && currentView !== 'daxian';

    if (hasDaXianPrefix) {
      // 明确大限前缀：检查大限四化（优先运限栈中的大限盘四化，避免本命盘 daXians 数据不一致误报）
      const stackDaXianSiHua = yunxianStackDaXianSiHua.get(starName);
      if (daXianSiHua === siHuaType) {
        // 本命盘 daXians 匹配，通过
      } else if (stackDaXianSiHua === siHuaType) {
        // 运限栈中的大限盘四化匹配，通过
      } else {
        issues.push({
          type: 'sihua_error',
          message: `"大限${starName}化${siHuaType}"错误，大限实际"${starName}化${daXianSiHua || stackDaXianSiHua || '无'}"`,
          severity: 'error',
          context: match[0],
        });
      }
    } else if (hasLiuNianPrefix) {
      // 流年四化暂不校验
      continue;
    } else {
      // 无前缀：本命优先，其次当前运限，再运限栈，最后大限
      const stackSiHuaSet = yunxianStackSiHua.get(starName);
      if (benMingSiHua === siHuaType) {
        // 本命匹配，通过
      } else if (isCurrentScopeView && currentScopeSiHua === siHuaType) {
        // 当前运限匹配（流年/流月/流日/流时），通过
      } else if (stackSiHuaSet && stackSiHuaSet.has(siHuaType)) {
        // 运限栈中某层匹配（大限/流年/流月/流日/流时），通过
      } else if (daXianSiHua === siHuaType) {
        // 大限匹配但无前缀，给 warning 建议明确
        issues.push({
          type: 'sihua_warning',
          message: `"${starName}化${siHuaType}"实际是大限四化，建议明确写成"大限${starName}化${siHuaType}"`,
          severity: 'warning',
          context: match[0],
        });
      } else if (benMingSiHua || daXianSiHua || currentScopeSiHua || stackSiHuaSet) {
        // 该星有四化但类型不匹配
        const parts: string[] = [];
        if (benMingSiHua) parts.push(`本命"化${benMingSiHua}"`);
        if (daXianSiHua) parts.push(`大限"化${daXianSiHua}"`);
        if (currentScopeSiHua) parts.push(`当前运限"化${currentScopeSiHua}"`);
        if (stackSiHuaSet && stackSiHuaSet.size > 0) {
          parts.push(`运限栈"${Array.from(stackSiHuaSet).map(s => '化' + s).join('/')}")`);
        }
        issues.push({
          type: 'sihua_error',
          message: `"${starName}"被AI说成"化${siHuaType}"，但该星实际为${parts.join('、')}`,
          severity: 'error',
          context: match[0],
        });
      } else {
        // 该星既不在本命四化也不在大限/运限四化
        const allSiHua: string[] = [];
        if (siHuaStars.size > 0) allSiHua.push(`本命四化：${formatSiHua(siHuaStars)}`);
        if (daXianSiHuaStars.size > 0) allSiHua.push(`大限四化：${formatSiHua(daXianSiHuaStars)}`);
        if (currentScopeSiHuaStars.size > 0) allSiHua.push(`当前运限四化：${formatSiHua(currentScopeSiHuaStars)}`);
        issues.push({
          type: 'sihua_error',
          message: `"${starName}"被AI说成"化${siHuaType}"，但该星在所有四化层都没有化${siHuaType}（${allSiHua.join('；')}）`,
          severity: 'error',
          context: match[0],
        });
      }
    }
  }

  // 4. 检查宫位与星曜的对应关系
  // 使用完整星名精确匹配，避免把"文书"的"文"误判为"文昌"
  const sortedStarNames = Array.from(knownStars).sort((a, b) => b.length - a.length);
  const palaceStarPattern = new RegExp(`(命宫|兄弟宫|夫妻宫|子女宫|财帛宫|疾厄宫|迁移宫|交友宫|官禄宫|田宅宫|福德宫|父母宫)([^。；\\n]*?)(${sortedStarNames.join('|')})`, 'g');
  // 运限层级前缀（来自 config.yunxianPrefixes）：AI 引用运限盘宫位时会带这些前缀（如"流年命宫""流日官禄宫"）
  while ((match = palaceStarPattern.exec(text)) !== null) {
    const palaceName = match[1];
    const middle = match[2];
    const starName = match[3];

    // 如果中间文本出现了另一个宫殿名，说明已经跨到别的宫位，跳过
    const otherPalacePattern = /(命宫|兄弟宫|夫妻宫|子女宫|财帛宫|疾厄宫|迁移宫|交友宫|官禄宫|田宅宫|福德宫|父母宫)/;
    if (otherPalacePattern.test(middle)) continue;

    // 如果中间文本出现"借"字，说明是在描述借宫关系，跳过
    if (middle.includes('借')) continue;

    // 提取宫名前的上下文，判断是本命原局还是运限盘引用
    const contextStart = Math.max(0, match.index! - 10);
    const beforeContext = text.slice(contextStart, match.index!);
    if (middle.includes('本命') || beforeContext.includes('本命')) continue;

    // 检测运限前缀（如"流年命宫""流日官禄宫"），需用对应运限盘数据校验，避免用本命盘误判
    const starsInPalace = palaceStars.get(palaceName);
    if (starsInPalace && !starsInPalace.has(starName)) {
      // 检查是否是三方四正联动（允许）
      const palace = chart.palaces.find(p => p.name === palaceName);
      if (palace) {
        // 计算三方四正
        const sanFang = [
          palace.branch,
          (palace.branch + 4) % 12,  // 财帛位
          (palace.branch + 8) % 12,  // 官禄位
          (palace.branch + 6) % 12,  // 对宫
        ];
        const inSanFang = sanFang.some(branch => {
          const p = chart.palaces.find(pp => pp.branch === branch);
          return p?.stars.some(s => s.name === starName);
        });
        if (!inSanFang) {
          // 运限盘引用：检查 yunxianStack 各层运限盘的同名宫位及三方四正，
          // 命中则说明 AI 正确引用了某层运限盘数据（即使省略"流年"等前缀），不应误报
          if (yunxianStack) {
            const inYunxian = yunxianStack.some(({ chart: yxChart }) => {
              const yxPalace = yxChart.palaces.find(p => p.name === palaceName);
              if (!yxPalace) return false;
              // 同宫
              if (yxPalace.stars.some(s => s.name === starName)) return true;
              // 三方四正
              const yxSanFang = [
                yxPalace.branch,
                (yxPalace.branch + 4) % 12,
                (yxPalace.branch + 8) % 12,
                (yxPalace.branch + 6) % 12,
              ];
              return yxSanFang.some(branch => {
                const p = yxChart.palaces.find(pp => pp.branch === branch);
                return p?.stars.some(s => s.name === starName);
              });
            });
            if (inYunxian) continue;
          }
          issues.push({
            type: 'palace_mismatch',
            message: `"${starName}"被AI放在"${palaceName}"，但该星不在该宫也不在其三方四正`,
            severity: 'warning',
            context: match[0],
          });
        }
      }
    }
  }

  // 5. 检查是否编造量化数据
  // P2-3修复：排除允许的会照力度百分比（100%/70%/50%）
  const ALLOWED_PERCENTAGES = new Set(['100%', '70%', '50%']);
  // 量化模式来自 config.quantitativePatterns；标签用 DEFAULT_QUANT_LABELS 对齐（默认配置下与历史一致）
  for (let qi = 0; qi < cfg.quantitativePatterns.length; qi++) {
    const p = cfg.quantitativePatterns[qi];
    p.lastIndex = 0;   // 共享 RegExp，重置避免跨调用状态泄漏
    const label = qi < DEFAULT_QUANT_LABELS.length ? DEFAULT_QUANT_LABELS[qi] : '量化数据';
    const m = p.exec(text);
    if (m) {
      issues.push({
        type: 'quantitative_data',
        message: `AI输出包含禁止的量化数据（${label}）：${m[0]}`,
        severity: 'error',
        context: m[0],
      });
    }
  }
  // 单独检查百分比：排除允许的会照力度
  const percentMatches = text.matchAll(/(\d+)%/g);
  for (const pm of percentMatches) {
    if (!ALLOWED_PERCENTAGES.has(pm[0])) {
      issues.push({
        type: 'quantitative_data',
        message: `AI输出包含禁止的量化数据（百分比）：${pm[0]}`,
        severity: 'error',
        context: pm[0],
      });
      break;
    }
  }

  return issues;
}

/** 提取匹配文本的上下文 */
function formatSiHua(map: Map<string, SiHua>): string {
  return Array.from(map.entries())
    .map(([star, siHua]) => `${star}化${siHua}`)
    .join('、');
}

function extractContext(text: string, keyword: string, width = 20): string {
  const idx = text.indexOf(keyword);
  if (idx < 0) return keyword;
  const start = Math.max(0, idx - width);
  const end = Math.min(text.length, idx + keyword.length + width);
  return '...' + text.substring(start, end) + '...';
}

/** 格式化校验结果为可读字符串 */
export function formatValidationResult(issues: ValidationIssue[]): string {
  if (issues.length === 0) {
    return '✓ 校验通过：未发现星曜/宫位/四化数据不一致';
  }

  const errors = issues.filter(i => i.severity === 'error');
  const warnings = issues.filter(i => i.severity === 'warning');

  const lines: string[] = [];
  if (errors.length > 0) {
    lines.push(`✗ 发现 ${errors.length} 处严重错误：`);
    errors.forEach((e, i) => {
      lines.push(`  ${i + 1}. ${e.message}`);
      lines.push(`     上下文：${e.context}`);
    });
  }
  if (warnings.length > 0) {
    lines.push(`⚠ 发现 ${warnings.length} 处警告：`);
    warnings.forEach((w, i) => {
      lines.push(`  ${i + 1}. ${w.message}`);
      lines.push(`     上下文：${w.context}`);
    });
  }

  return lines.join('\n');
}
