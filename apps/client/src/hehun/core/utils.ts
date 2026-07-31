/** 合婚工具函数与常量 */
import type { BaziChart, WuXing } from '@/shared/bazi/types';
import {
  GAN_WUXING, WUXING_KE,
  TIANDE, YUEDE,
} from '@/shared/bazi/constants';
import { isChong, isSanHe, isLiuHe, isHai, isXing } from '@/shared/bazi/relations';

export const GAN_HE: Record<string, string> = {
  甲: '己', 己: '甲', 乙: '庚', 庚: '乙',
  丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '', 癸: '戊',
};
export const GAN_HE_HUA: Record<string, string> = {
  甲己: '土', 己甲: '土', 乙庚: '金', 庚乙: '金',
  丙辛: '水', 辛丙: '水', 丁壬: '木', 壬丁: '木', 戊癸: '火', 癸戊: '火',
};

export const BA_ZHUAN = new Set(['甲寅', '乙卯', '丁未', '己未', '庚申', '辛酉', '癸亥']);
export const JIU_CHOU = new Set(['壬子', '壬午', '戊子', '戊午', '乙酉', '辛卯', '己卯', '癸卯', '己酉']);

export function isGanKe(a: string, b: string): boolean {
  const awx = GAN_WUXING[a];
  const bwx = GAN_WUXING[b];
  return awx !== undefined && bwx !== undefined && WUXING_KE[awx] === bwx;
}

export function countWuxing(pillars: BaziChart['pillars']): Record<WuXing, number> {
  const counts: Record<WuXing, number> = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 };
  for (const pos of ['year', 'month', 'day', 'time'] as const) {
    counts[pillars[pos].ganWuXing] = (counts[pillars[pos].ganWuXing] || 0) + 1;
    counts[pillars[pos].zhiWuXing] = (counts[pillars[pos].zhiWuXing] || 0) + 1;
  }
  return counts;
}

export function zhiRel(a: string, b: string): string {
  if (isLiuHe(a, b)) return '六合';
  if (isSanHe(a, b)) return '三合';
  if (isChong(a, b)) return '六冲';
  if (isXing(a, b)) return '相刑';
  if (isHai(a, b)) return '相害';
  return '无';
}

export function checkTianDe(gan: string, monthZhi: string): boolean {
  return TIANDE[monthZhi] === gan;
}

export function checkYueDe(gan: string, monthZhi: string): boolean {
  return YUEDE[monthZhi] === gan;
}

export function checkHideGanHe(maleHideGan: string[], femaleHideGan: string[]): string {
  const parts: string[] = [];
  for (const mg of maleHideGan) {
    for (const fg of femaleHideGan) {
      if (GAN_HE[mg] === fg) {
        parts.push(`${mg}${fg}合化${GAN_HE_HUA[`${mg}${fg}`] ?? '?'}`);
      }
    }
  }
  return parts.length > 0 ? parts.join('；') : '无';
}

export function checkTianKeDiChong(maleGanZhi: string, femaleGanZhi: string): boolean {
  if (maleGanZhi.length < 2 || femaleGanZhi.length < 2) return false;
  const ganClash = isGanKe(maleGanZhi[0], femaleGanZhi[0]) || isGanKe(femaleGanZhi[0], maleGanZhi[0]);
  return ganClash && isChong(maleGanZhi[1], femaleGanZhi[1]);
}

export function checkTianHeDiHe(maleGanZhi: string, femaleGanZhi: string): boolean {
  if (maleGanZhi.length < 2 || femaleGanZhi.length < 2) return false;
  return GAN_HE[maleGanZhi[0]] === femaleGanZhi[0] && isLiuHe(maleGanZhi[1], femaleGanZhi[1]);
}

export function checkSiZhuHuHuan(maleChart: BaziChart, femaleChart: BaziChart): string[] {
  const result: string[] = [];
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  const posLabels: Record<string, string> = { year: '年柱', month: '月柱', day: '日柱', time: '时柱' };
  for (const mp of positions) {
    for (const fp of positions) {
      if (mp === fp) continue;
      if (maleChart.pillars[mp].ganZhi === femaleChart.pillars[fp].ganZhi) {
        result.push(`男${posLabels[mp]}${maleChart.pillars[mp].ganZhi}=女${posLabels[fp]}${femaleChart.pillars[fp].ganZhi}`);
      }
    }
  }
  return result;
}
