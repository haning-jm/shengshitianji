import type { ZiweiChart } from './types';
import { formatTraditionalLunarDate } from '@/shared/utils/ziwei-share';

const BRANCH_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/**
 * 截图当前分享卡片（#share-card）
 * html2canvas 会被祖先的 transform: scale 影响导致渲染坐标错位，
 * 截图前临时移除所有祖先的 transform，截完后恢复。
 */
export async function captureShareCard(): Promise<string | null> {
  try {
    const html2canvas = (await import('html2canvas')).default;
    const node = document.getElementById('share-card');
    if (!node) return null;

    const ancestors: Array<{ el: HTMLElement; transform: string }> = [];
    let parent = node.parentElement;
    while (parent && parent !== document.body) {
      const style = window.getComputedStyle(parent);
      if (style.transform && style.transform !== 'none') {
        ancestors.push({ el: parent, transform: parent.style.transform });
        parent.style.transform = 'none';
      }
      parent = parent.parentElement;
    }

    try {
      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      });
      return canvas.toDataURL('image/png');
    } finally {
      ancestors.forEach(({ el, transform }) => {
        el.style.transform = transform;
      });
    }
  } catch (e) {
    console.error('captureShareCard failed', e);
    return null;
  }
}

/** 生成分享文案 */
export function buildShareText(chart: ZiweiChart): string {
  const birth = chart.birthInfo;
  const mingPalace = chart.palaces.find((p) => p.branch === chart.mingGongBranch);
  const mingMajorStars = mingPalace?.stars.filter((s) => s.type === 'major').map((s) => s.name) ?? [];
  const mingStarStr = mingMajorStars.length > 0 ? mingMajorStars.join('·') : '空宫';
  const dateText = birth.calendarType === 'lunar' && birth.lunarDate
    ? `农历 ${birth.lunarDate.year}年 ${formatTraditionalLunarDate(birth.lunarDate.month, birth.lunarDate.day)}（公历 ${birth.year}-${birth.month}-${birth.day}）`
    : `公历 ${birth.year}-${birth.month}-${birth.day}`;
  const dx = chart.daXians?.[chart.currentDaXianIndex];
  const lines = [
    `✦ 紫微命盘分享`,
    `${birth.name || '未命名命盘'} · ${birth.gender === 'male' ? '男命' : '女命'}`,
    `出生：${dateText} ${BRANCH_NAMES[birth.hour]}时`,
    `命宫：${BRANCH_NAMES[chart.mingGongBranch]}宫 · ${mingStarStr}`,
    `五行局：${chart.wuxingJuName}`,
    dx ? `当前大限：${dx.startAge}–${dx.endAge} 岁 · ${dx.palaceName}` : '',
    `—— 盛世天机 · 倪海夏正宗 ——`,
  ];
  return lines.filter(Boolean).join('\n');
}
