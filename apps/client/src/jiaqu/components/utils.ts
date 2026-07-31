/**
 * 嫁娶择日 - 共享工具函数
 */
import { ZHI_XIAO } from '@/shared/bazi/relations';

/** 年→生肖中文（地支序=年-4 mod 12） */
export function yearToZodiac(year: number): string {
  const zhis = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const idx = ((year - 4) % 12 + 12) % 12;
  return ZHI_XIAO[zhis[idx]] ?? '—';
}
