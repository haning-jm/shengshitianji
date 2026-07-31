/**
 * 合婚 AI 工具函数
 *
 * 注意：合婚判级提示词属于核心 AI 资产，已迁移至服务端私有模块，
 * 客户端仅保留与提示词无关的纯工具函数（缓存键构建）。
 */
import type { ProfessionalHehunReport } from './types';

/** 从四柱提取缓存/展示用的核心标识 */
function chartIdentity(chart: ProfessionalHehunReport['maleChart']): string {
  const p = chart.pillars;
  return `${p.year.ganZhi}-${p.month.ganZhi}-${p.day.ganZhi}-${p.time.ganZhi}`;
}

/** 构造合婚缓存键 */
export function buildHehunCacheKey(report: ProfessionalHehunReport, modelId: string): string {
  const male = chartIdentity(report.maleChart);
  const female = chartIdentity(report.femaleChart);
  return `hehun-ai::v1::${male}::${female}::${modelId}`;
}
