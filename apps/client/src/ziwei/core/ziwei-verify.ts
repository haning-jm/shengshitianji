/**
 * AI 解读输出与命盘数据的确定性校验。
 *
 * 背景：客户端排盘数据（payload.text）由确定性算法算出、必然正确；但服务端 LLM
 * 在长文本多层盘解读中可能脱离数据编造——如把本命盘写成本就不存在的「丁丑宫」、
 * 「文曲化忌」（本命庚干四化为太阳禄/武曲权/太阴科/天同忌）、「贪狼化权」等。
 * 本模块在解读完成后，扫描 AI 输出中的「宫位干支」与「星曜四化」引用，
 * 与 payload.text 数据逐一比对，返回编造项清单，供调用方提示用户不可采信。
 *
 * 只做确定性命理要素校验（宫干支、星曜四化），不做吉凶/文采等主观判定。
 */

// 宫位干支引用：如「己丑宫」「丁亥宫」
const GANZHI_PALACE_RE = /([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])宫/g;
// AI 输出中「星曜四化」的三种写法（星名用惰性匹配，避免吞入相邻的「且」「利」等字）：
//   A. 直接式：天同化忌
//   B. 自化式：贪狼自化忌
//   C. 括号标注式：贪狼利【四化·化权】 / 天同【四化:化忌】
const STAR_SIHUA_DIRECT_RE = /([\u4e00-\u9fa5]{1,4}?)化(禄|权|科|忌)/g;
const STAR_SIHUA_SELF_RE = /([\u4e00-\u9fa5]{1,4}?)自化(禄|权|科|忌)/g;
const STAR_SIHUA_BRACKET_RE = /([\u4e00-\u9fa5]{1,4}?)(?:[庙旺利平陷得失不]?)(?:【|\[)[^】\]]*(?:四化|自化)[·:：]?(?:化)?(禄|权|科|忌)[^】\]]*[】\]]/g;

/** 紫微斗数常用星名全集（十四主星 + 辅星/吉星/煞星/杂曜），用于排除「四化」「自化」等非星名误匹配 */
const STAR_NAMES = new Set([
  '紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军',
  '左辅', '右弼', '文昌', '文曲', '天魁', '天钺', '禄存', '天马',
  '擎羊', '陀罗', '火星', '铃星', '地空', '地劫',
  '天姚', '红鸾', '天喜', '咸池', '天刑', '天月', '天虚', '天哭', '天官', '天福', '天贵', '天德', '天伤', '天使',
  '台辅', '封诰', '八座', '恩光', '天才', '天厨', '天巫', '天寿', '三台', '华盖', '解神', '龙池', '凤阁',
  '蜚廉', '破碎', '寡宿', '孤辰', '空亡', '截路', '旬空', '年解', '月德', '龙德', '天赦',
]);

/**
 * 从正则捕获的原始文本中解析命理星名：
 * 惰性星名组仍可能吞入相邻汉字（如「且贪狼」「贪狼利」），取其中最长的命理星名后缀。
 */
function resolveStar(raw: string): string | null {
  if (STAR_NAMES.has(raw)) return raw;
  for (let len = Math.min(4, raw.length); len >= 1; len--) {
    const suffix = raw.slice(-len);
    if (STAR_NAMES.has(suffix)) return suffix;
  }
  return null;
}

/**
 * 校验 AI 解读输出，返回与命盘数据不符的表述列表（空数组 = 全部相符）。
 *
 * @param aiText      AI 实际输出的解读全文
 * @param payloadText 客户端发给 AI 的命盘数据文本（payload.text）
 */
export function verifyZiweiInterpretation(aiText: string, payloadText: string): string[] {
  if (!aiText || !payloadText) return [];
  const violations = new Set<string>();

  // 1. 数据中合法的宫位干支：各宫段落「（己丑宫）」标注，共 12 组
  const validGanzhi = new Set<string>();
  for (const m of payloadText.matchAll(GANZHI_PALACE_RE)) {
    validGanzhi.add(m[1] + m[2]);
  }
  // AI 输出引用的宫位干支必须全部出自数据，否则即编造（如「丁丑宫」）
  for (const m of aiText.matchAll(GANZHI_PALACE_RE)) {
    const gz = m[1] + m[2];
    if (!validGanzhi.has(gz)) violations.add(`${gz}宫`);
  }

  // 2. 数据中合法的「星曜+四化」组合：四化表 + 各宫自化 + 盘内四化标注，跨全部运限层合并
  const validPairs = new Set<string>();
  //   四化表：化禄=太阳（落卯宫·交友宫）或 化禄=无
  for (const m of payloadText.matchAll(/化(禄|权|科|忌)=([^（·\s]+)/g)) {
    if (m[2] !== '无') validPairs.add(`${m[2]}化${m[1]}`);
  }
  //   自化：自化：贪狼化禄
  for (const m of payloadText.matchAll(/自化[:：]([\u4e00-\u9fa5]{1,4})化(禄|权|科|忌)/g)) {
    validPairs.add(`${m[1]}化${m[2]}`);
  }
  //   盘内四化标注：天同（不）[四化:化忌]、贪狼（旺）[运限化禄]
  for (const m of payloadText.matchAll(/([\u4e00-\u9fa5]{1,4})（[^）]*）\[(?:四化[:：]?化|运限化)(禄|权|科|忌)\]/g)) {
    validPairs.add(`${m[1]}化${m[2]}`);
  }

  // AI 输出中的「星曜化四化」必须能在数据中找到对应组合，否则即编造（如「文曲化忌」「贪狼化权」）
  const scanStarSiHua = (re: RegExp) => {
    for (const m of aiText.matchAll(re)) {
      const star = resolveStar(m[1]);
      const sihua = m[2];
      if (!star) continue; // 「自化忌」「四化」等非星名表述，跳过
      if (!validPairs.has(`${star}化${sihua}`)) {
        violations.add(`${star}化${sihua}`);
      }
    }
  };
  scanStarSiHua(STAR_SIHUA_DIRECT_RE); // 直接式：天同化忌
  scanStarSiHua(STAR_SIHUA_SELF_RE); // 自化式：贪狼自化忌
  scanStarSiHua(STAR_SIHUA_BRACKET_RE); // 括号标注式：贪狼利【四化·化权】

  return [...violations];
}
