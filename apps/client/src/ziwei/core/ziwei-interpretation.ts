/**
 * 紫微斗数解读生成器
 *
 * 将 ZiweiChart 结构化数据格式化为 AiContent 兼容的命理文本。
 * 多层运限数据输出：每层独立标注来源（本命原局/大限盘/流年盘...），
 * 各层输出完整十二宫星曜 + 四化表，供服务端 AI 自行根据问题聚焦宫位。
 *
 * 设计原则：客户端只排盘、喂全量十二宫数据；"该看哪些宫"的命理判断交服务端 AI。
 */
import type { ZiweiChart, Palace, Star, SiHua, TimeView } from '@/ziwei/core/types';

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRIGHTNESS_LABEL: Record<string, string> = {
  miao: '庙', wang: '旺', li: '利', ping: '平', buli: '不利', xian: '陷',
};

/**
 * 各运限层四化天干来源标签。
 * 本命/流年用年柱天干，大限用大限宫干，流月用月柱天干，流日用日柱天干，流时用时柱天干。
 * 标错会让大模型混淆各层四化来源（如把流日四化误当成流年干或流日命宫宫干）。
 */
const SIHUA_STEM_LABEL: Record<TimeView, string> = {
  mingpan: '年干',
  daxian: '宫干',
  liunian: '年干',
  liuyue: '月干',
  liuri: '日干',
  liushi: '时干',
};

function starText(star: Star): string {
  let s = star.name;
  if (star.brightnessLabel) s += `（${star.brightnessLabel}）`;
  else if (star.brightness && BRIGHTNESS_LABEL[star.brightness]) s += `（${BRIGHTNESS_LABEL[star.brightness]}）`;
  if (star.siHua) s += `[四化:化${star.siHua}]`;
  else if (star.runtimeSiHua) s += `[运限化${star.runtimeSiHua}]`;
  return s;
}

function palaceHeader(p: Palace): string {
  const branch = BRANCHES[p.branch] ?? '';
  const stem = STEMS[p.stem] ?? '';
  return `${p.name}（${stem}${branch}宫）`;
}

function listStars(palace: Palace | undefined, type: Star['type']): Star[] {
  if (!palace) return [];
  return palace.stars.filter((s) => s.type === type);
}

function formatPalaceStars(palace: Palace | undefined): string {
  if (!palace) return '无';
  const major = listStars(palace, 'major');
  const minor = listStars(palace, 'minor');
  const lucky = listStars(palace, 'lucky');
  const sha = listStars(palace, 'sha');
  const misc = listStars(palace, 'misc');
  const parts: string[] = [];
  if (major.length) parts.push(`主星：${major.map(starText).join(' ')}`);
  if (minor.length) parts.push(`辅曜：${minor.map(starText).join(' ')}`);
  if (lucky.length) parts.push(`吉星：${lucky.map(starText).join(' ')}`);
  if (sha.length) parts.push(`煞星：${sha.map(starText).join(' ')}`);
  if (misc.length) parts.push(`杂曜：${misc.map(starText).join(' ')}`);
  return parts.length ? parts.join(' · ') : '空宫';
}

/** 单层运限数据：由调用方用 generateHoroscopeChart + getLiuXianSiHua 组装 */
export interface InterpretLayer {
  /** 层级类型 */
  view: TimeView;
  /** 该层标签，如 "本命原局" / "大限盘（6-15岁 命宫）" / "流年盘（2027年）" */
  label: string;
  /** 该层命盘（本命层为本命 chart，运限层为 generateHoroscopeChart 旋转后的 chart） */
  chart: ZiweiChart;
  /** 该层四化表（本命=年干四化，大限=大限宫干四化，流年=年干四化...）；null 表示无四化 */
  siHua?: {
    stemName: string;
    /** 完整干支（如"戊午"），让 AI 无需自己推算日柱/月柱地支，避免甲寅→甲午类错误 */
    stemBranch?: string;
    transforms: Record<SiHua, string>;
  } | null;
}

/** 三方四正标准宫名（命宫的对宫+三合两宫）——仅旧单盘逻辑使用 */
const SAN_FANG_NAMES = ['财帛宫', '官禄宫', '迁移宫'];

/**
 * 在 chart.palaces 中查找某颗星所在宫位（取第一个匹配，四化星一般唯一）。
 * 用于把"化禄=贪狼"扩展为"化禄=贪狼（落辰宫·本命财帛宫）"。
 * 运限四化不挪星——星曜物理位置在本命盘固定，运限盘只是把同一地支宫位换了个宫名。
 */
function findStarPalaceInfo(chart: ZiweiChart, starName: string): { branch: number; name: string } | null {
  for (const p of chart.palaces) {
    if (p.stars.some(s => s.name === starName)) {
      return { branch: p.branch, name: p.name };
    }
  }
  return null;
}

/**
 * 格式化单层运命数据：完整十二宫星曜 + 四化表（带完整干支+每颗星落宫）+ 每宫三方四正关系。
 *
 * 关键设计（综合 4 轮 AI 解读错误模式）：
 *   1. 四化表带完整干支（如"月干戊（戊午月）"），避免 AI 自己推算月柱/日柱地支时出错（甲寅→甲午类）。
 *   2. 每颗化星标注落宫（"化禄=贪狼（落辰宫·本命财帛宫·流月福德宫）"），
 *      四化星落点=该星在本命盘实际所在宫位，运限盘旋转只改宫名不改星曜位置。
 *   3. 每宫末尾附对宫+三合宫关系，让 AI 无需自己推算三方四正（避免对宫判断错、宫名混淆）。
 */
function formatLayer(layer: InterpretLayer, nativeChart: ZiweiChart): string[] {
  const lines: string[] = [];
  const { chart, siHua } = layer;

  lines.push(`## === ${layer.label} ===`);

  // 宫干支速查：本层 12 宫完整干支，供 AI 核对「X宫」引用——
  // 速查表不存在的干支组合（如「丁丑宫」「壬申宫」）即编造，禁写。
  const ganzhiLookup = chart.palaces
    .map((p) => `${STEMS[p.stem] ?? ''}${BRANCHES[p.branch] ?? ''}`)
    .join('、');
  lines.push(`**宫干支速查（本层12宫）**：${ganzhiLookup}`);

  // 四化表（带完整干支 + 每颗星落宫）
  if (siHua && siHua.transforms) {
    const t = siHua.transforms;
    const stemLabel = SIHUA_STEM_LABEL[layer.view] ?? '宫干';
    const labelPart = siHua.stemBranch
      ? `${stemLabel}${siHua.stemName}（${siHua.stemBranch}）`
      : `${stemLabel}${siHua.stemName}`;

    // 把"化禄=贪狼"扩展为"化禄=贪狼（落辰宫·本命财帛宫·流月福德宫）"
    const formatStar = (starName: string): string => {
      if (!starName || starName === '无') return '无';
      const nativePalace = findStarPalaceInfo(nativeChart, starName);
      if (!nativePalace) return starName; // 找不到宫位（罕见，保守返回星名）
      const branchName = BRANCHES[nativePalace.branch] ?? '';
      // 本命层：只显示本命宫名，不重复
      if (layer.view === 'mingpan') {
        return `${starName}（落${branchName}宫·${nativePalace.name}）`;
      }
      // 运限层：本命宫名 + 该层在同地支上的运限宫名（双宫名让 AI 同时看到本命落点与运限引动位置）
      const layerPalace = chart.palaces.find(p => p.branch === nativePalace.branch);
      const layerName = layerPalace?.name ?? nativePalace.name;
      if (layerName === nativePalace.name) {
        return `${starName}（落${branchName}宫·${nativePalace.name}）`;
      }
      return `${starName}（落${branchName}宫·本命${nativePalace.name}·${layerName}）`;
    };

    lines.push(`**四化表** ${labelPart}：化禄=${formatStar(t.禄 || '无')} · 化权=${formatStar(t.权 || '无')} · 化科=${formatStar(t.科 || '无')} · 化忌=${formatStar(t.忌 || '无')}`);
  }

  // 完整十二宫星曜 + 三方四正关系——大模型据此自行判断所问主题对应的核心宫位
  lines.push('**十二宫星曜**');
  for (const p of chart.palaces) {
    const marks: string[] = [];
    if (p.isMingGong) marks.push('★命宫');
    if (p.isShenGong) marks.push('◇身宫');
    const markStr = marks.length ? ` ${marks.join(' ')}` : '';
    // 运限层：在宫名后加本命宫名对照（双宫名），让 AI 一眼看到地支-本命宫名-运限宫名三层对应
    // 避免 AI 在多层盘旋转中混淆（如把流月福德宫说成流月父母宫、把流日田宅宫说成流月田宅宫）
    let headerText = palaceHeader(p);
    if (layer.view !== 'mingpan') {
      const nativeP = nativeChart.palaces.find(np => np.branch === p.branch);
      if (nativeP && nativeP.name !== p.name) {
        const stemChar = STEMS[p.stem] ?? '';
        const branchChar = BRANCHES[p.branch] ?? '';
        headerText = `${p.name}（${stemChar}${branchChar}宫·本命${nativeP.name}）`;
      }
    }
    lines.push(`· ${headerText}${markStr}`);
    lines.push(`  ${formatPalaceStars(p)}`);
    if (p.selfSihua && p.selfSihua.length) {
      lines.push(`  自化：${p.selfSihua.map((s) => `${s.starName}化${s.siHua}`).join('、')}`);
    }
    // 三方四正关系（让 AI 无需自己推算对宫/三合，避免宫位关系判断错）
    const oppBranch = (p.branch + 6) % 12;
    const san1Branch = (p.branch + 4) % 12;
    const san2Branch = (p.branch + 8) % 12;
    const oppP = chart.palaces.find(q => q.branch === oppBranch);
    const san1P = chart.palaces.find(q => q.branch === san1Branch);
    const san2P = chart.palaces.find(q => q.branch === san2Branch);
    const rel: string[] = [];
    if (oppP) rel.push(`对宫=${oppP.name}（${STEMS[oppP.stem] ?? ''}${BRANCHES[oppP.branch] ?? ''}）`);
    if (san1P) rel.push(`三合=${san1P.name}（${BRANCHES[san1P.branch] ?? ''}）`);
    if (san2P) rel.push(`三合=${san2P.name}（${BRANCHES[san2P.branch] ?? ''}）`);
    if (rel.length) lines.push(`  三方四正：${rel.join(' · ')}`);
  }

  lines.push('');
  return lines;
}

export function generateZiweiInterpretation(
  chart: ZiweiChart,
  question?: string,
  layers?: InterpretLayer[],
): string {
  // ── 多层模式 ──
  if (layers && layers.length > 0) {
    const lines: string[] = [];
    const { birthInfo, mingGongBranch, shenGongBranch, wuxingJuName } = chart;

    if (question?.trim()) {
      lines.push('## 所问之事');
      lines.push(question.trim());
      lines.push('');
    }

    lines.push('## 命盘概要');
    lines.push(`**命主** ${birthInfo.gender === 'male' ? '男命' : '女命'} · ${birthInfo.name || '佚名'}`);
    lines.push(`**命宫** ${BRANCHES[mingGongBranch] ?? ''}宫 · **身宫** ${BRANCHES[shenGongBranch] ?? ''}宫`);
    lines.push(`**五行局** ${wuxingJuName}`);
    lines.push('');

    // 各层运限数据（按 layers 顺序输出，每层标注来源，含完整十二宫）
    layers.forEach((layer) => {
      lines.push(...formatLayer(layer, chart));
    });

    lines.push('## 断盘总纲');
    lines.push('紫微斗数以命宫为主，身宫为辅。先观命宫主星庙旺陷落与四化，次察三方四正吉凶会照，再看大限流年引动。多层运限叠加：本命原局定根基，大限定十年趋势，流年定年度触发，流月/流日/流时逐层收敛应期。星曜格局之吉凶，须以庙旺为根基、陷弱为破败，吉象凶象逐项对冲以净效果定论，煞忌有制则凶中有解。所问主题对应的核心宫位由你依据命理判断：如财运看财帛宫、事业看官禄宫、婚姻看夫妻宫、性事看子田线（子女宫-田宅宫）与疾厄宫、健康看疾厄宫等。');

    return lines.join('\n');
  }

  // ── 旧逻辑（单盘，向后兼容） ──
  const lines: string[] = [];
  const { birthInfo, palaces, daXians, currentDaXianIndex, wuxingJuName, mingGongBranch, shenGongBranch } = chart;

  if (question?.trim()) {
    lines.push('## 所问之事');
    lines.push(question.trim());
    lines.push('');
  }

  lines.push('## 命盘概要');
  lines.push(`**命主** ${birthInfo.gender === 'male' ? '男命' : '女命'} · ${birthInfo.name || '佚名'}`);
  lines.push(`**命宫** ${BRANCHES[mingGongBranch] ?? ''}宫 · **身宫** ${BRANCHES[shenGongBranch] ?? ''}宫`);
  lines.push(`**五行局** ${wuxingJuName}`);
  lines.push('');

  const mingGong = palaces.find((p) => p.isMingGong);
  const shenGong = palaces.find((p) => p.isShenGong);

  lines.push('## 命宫');
  if (mingGong) {
    lines.push(`**${palaceHeader(mingGong)}**`);
    lines.push(formatPalaceStars(mingGong));
    if (mingGong.selfSihua && mingGong.selfSihua.length) {
      lines.push(`**自化** ${mingGong.selfSihua.map((s) => `${s.starName}${s.siHua}`).join('、')}`);
    }
  }
  lines.push('');

  if (shenGong && !shenGong.isMingGong) {
    lines.push('## 身宫');
    lines.push(`**${palaceHeader(shenGong)}**`);
    lines.push(formatPalaceStars(shenGong));
    lines.push('');
  }

  lines.push('## 三方四正');
  SAN_FANG_NAMES.forEach((name) => {
    const p = palaces.find((pp) => pp.name === name);
    if (p) {
      lines.push(`**${palaceHeader(p)}**`);
      lines.push(formatPalaceStars(p));
    }
  });
  lines.push('');

  const curDaXian = daXians[currentDaXianIndex];
  if (curDaXian) {
    lines.push('## 当前大限');
    lines.push(`**大限** ${curDaXian.startAge}-${curDaXian.endAge}岁 · ${curDaXian.palaceName}`);
    if (curDaXian.stemName) lines.push(`宫干 ${curDaXian.stemName}`);
    if (curDaXian.siHua) {
      lines.push(`**大限四化** 禄=${curDaXian.siHua.禄} · 权=${curDaXian.siHua.权} · 科=${curDaXian.siHua.科} · 忌=${curDaXian.siHua.忌}`);
    }
    const dxPalace = palaces.find((p) => p.branch === curDaXian.palaceBranch);
    if (dxPalace) lines.push(formatPalaceStars(dxPalace));
    lines.push('');
  }

  if (chart.scopeInfo && chart.scopeInfo.view !== 'mingpan') {
    lines.push('## 当前运限');
    lines.push(`**${chart.scopeInfo.label}** ${chart.scopeInfo.name} · 宫干 ${chart.scopeInfo.stemName}`);
    lines.push('');
  }

  lines.push('## 断盘总纲');
  lines.push('紫微斗数以命宫为主，身宫为辅。先观命宫主星庙旺陷落与四化，次察三方四正吉凶会照，再看大限流年引动。星曜格局之吉凶，须以庙旺为根基，陷地为破败。');

  return lines.join('\n');
}
