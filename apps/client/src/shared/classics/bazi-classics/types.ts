/**
 * 子平八字典籍结构化类型定义
 *
 * 仿照 hexagram-classics 设计，针对子平八字特性调整匹配维度：
 *  - theme：分析主题（婚姻/财运/事业/健康/六亲/大运流年）
 *  - dayMasterWx：日主五行（金木水火土）
 *  - geju：格局类别（八大正格 + 月刃建禄 + 杂气三格）
 *  - riZhuStrength：日主强弱（身强/身弱/中和/偏强/偏弱）
 *  - yongShen：用神五行
 *  - shenshas：命局所带神煞名（任一命中即触发）
 *  - clashes：刑冲克害关键词（如"日支被冲"、"寅巳申三刑"）
 *  - pillars：涉及的柱位（年/月/日/时）
 */
import type {
  WuXing, GejuCategory, RiZhuStrength, PillarPosition,
} from '@/shared/bazi/types';
import type { DuanYuTheme } from '@/shared/bazi/duanshi';

// ===== 类型枚举 =====

/** 典籍类型：lun=论说（如《渊海子平·论XX》），jue=口诀（如《五言独步》） */
export type BaziClassicType = 'lun' | 'jue';

// ===== 触发规则 =====

/**
 * 触发规则：所有列出字段均为 AND 关系（同时满足才命中）
 * 数组字段内部为 OR（任一命中即满足该字段）
 * 缺省字段=不约束该维度
 */
export interface BaziTriggerRule {
  /** 主题（任一命中即满足） */
  theme?: DuanYuTheme[];
  /** 日主五行（任一命中即满足） */
  dayMasterWx?: WuXing[];
  /** 格局（任一命中即满足） */
  geju?: GejuCategory[];
  /** 日主强弱（任一命中即满足） */
  riZhuStrength?: RiZhuStrength[];
  /** 用神五行（任一命中即满足） */
  yongShen?: WuXing[];
  /** 命局所带神煞（任一命中即满足） */
  shenshas?: string[];
  /** 刑冲克害关键词（任一命中即满足，关键词需在 ctx.clashes 中存在） */
  clashes?: string[];
  /** 涉及柱位（任一命中即满足） */
  pillars?: PillarPosition[];
}

// ===== 句子与文本 =====

export interface BaziClassicSentence {
  /** 断语原文（铁口直断式） */
  text: string;
  /** 触发规则数组（任一规则命中即触发） */
  triggers?: BaziTriggerRule[];
  /** 退化关键词（无 triggers 或 triggers 未命中时使用，关键词在 ctx 中拼出的关键词字符串中查找） */
  fallbackKeywords?: string[];
  /** 是否凶断（用于风险提示与排序） */
  risk?: boolean;
}

export interface BaziClassicText {
  /** 唯一 id（拼音/简码） */
  id: string;
  /** 篇章标题（如"论妻宫"） */
  title: string;
  /** 类型：lun 论说 / jue 口诀 */
  type: BaziClassicType;
  /** 出处全称（如"《渊海子平·论妻宫》"） */
  source: string;
  /** 原文（完整段落，便于全文检索与 AI 引用） */
  original: string;
  sentences: BaziClassicSentence[];
  tags: string[];
}

// ===== 匹配结果 =====

export interface BaziMatchedSentence {
  text: string;
  /** 篇章标题 */
  sourceTitle: string;
  /** 出处全称 */
  source: string;
  sourceType: BaziClassicType;
  /** 命中的触发规则（rule 匹配时有值） */
  trigger?: BaziTriggerRule;
  /** 匹配方式：rule 规则匹配 / keyword 关键词退化 */
  matchedBy: 'rule' | 'keyword';
  risk?: boolean;
}

// ===== 匹配上下文 =====

export interface BaziMatchContext {
  theme?: DuanYuTheme;
  /** 日主天干（如"丙"） */
  dayMaster?: string;
  dayMasterWx?: WuXing;
  geju?: GejuCategory;
  riZhuStrength?: RiZhuStrength;
  yongShen?: WuXing;
  /** 命局所带神煞名（与 BaziChart.shenShas[].name 对齐） */
  shenshas?: string[];
  /** 刑冲克害关键词（如["日支被冲","子午冲"]） */
  clashes?: string[];
  /** 涉及柱位（如用户问父母→年柱，问配偶→日柱） */
  pillars?: PillarPosition[];
  /** 用户问题文本（用于主题关键词兜底匹配） */
  topic?: string;
}
