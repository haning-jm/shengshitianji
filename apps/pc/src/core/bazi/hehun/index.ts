/**
 * 男女合婚模块 - 对外接口
 */
export type {
  HehunVerdict,
  HehunMatchedItem,
  HehunJudgment,
  ProfessionalHehunInput,
  ProfessionalHehunReport,
  YearPillarSection,
  MonthPillarSection,
  DayPillarSection,
  HourPillarSection,
  XiyongSection,
  PillarClashSection,
  DaYunSection,
  ExtraPalaceSection,
  ShenShaSection,
} from './types';

export { computeProfessionalHehun, normalizeLegacyJudgment } from './professional';
export { computeXiyong, judgeStrength } from './xiyong';
export { buildCondensedResult } from './process';
export type { CondensedLayer } from './process';
export { buildHehunCacheKey } from './ai-prompt';