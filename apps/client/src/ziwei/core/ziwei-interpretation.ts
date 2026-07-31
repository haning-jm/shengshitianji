/**
 * 紫微斗数解读生成器
 *
 * 将 ZiweiChart 结构化数据格式化为 AiContent 兼容的命理文本。
 * 依据命身宫、主星、三方四正、大限，铁口直断。
 */
import type { ZiweiChart, Palace, Star } from '@/ziwei/core/types';

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRIGHTNESS_LABEL: Record<string, string> = {
  miao: '庙', wang: '旺', li: '利', ping: '平', buli: '不利', xian: '陷',
};

function starText(star: Star): string {
  let s = star.name;
  if (star.brightnessLabel) s += `（${star.brightnessLabel}）`;
  else if (star.brightness && BRIGHTNESS_LABEL[star.brightness]) s += `（${BRIGHTNESS_LABEL[star.brightness]}）`;
  if (star.siHua) s += `[${star.siHua}]`;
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

export function generateZiweiInterpretation(chart: ZiweiChart, question?: string): string {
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
  const targetNames = ['财帛宫', '官禄宫', '迁移宫'];
  targetNames.forEach((name) => {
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
