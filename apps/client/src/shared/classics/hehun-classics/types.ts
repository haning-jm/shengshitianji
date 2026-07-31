/**
 * 合婚典籍结构化类型定义
 *
 * 仿 bazi-classics 设计，针对合婚（双人八字比对）特性调整：
 *  - 触发规则基于双方关系（年柱/日柱的刑冲合害、纳音相生克、配偶星得位等）
 *  - severity 分级：fatal=大凶不宜、serious=多瑕须慎、good=吉、info=中性陈述
 *  - isPrimary：渊海子平=true（判级主干），三命通会=false（补充引用）
 */
import type { BaziChart } from '@/shared/bazi/types';

// ===== 触发规则 =====

/**
 * 合婚触发规则：所有列出字段均为 AND 关系（同时满足才命中）
 * 数组字段内部为 OR（任一命中即满足该字段）
 * 缺省字段=不约束该维度
 */
export interface HehunTriggerRule {
  /** 年柱地支关系（任一命中） */
  yearZhiRelation?: PillarRelation[];
  /** 年柱特殊（天克地冲/天地鸳鸯合） */
  yearSpecial?: YearSpecial[];
  /** 月柱地支关系 */
  monthZhiRelation?: PillarRelation[];
  /** 日柱地支关系 */
  dayZhiRelation?: PillarRelation[];
  /** 时柱地支关系 */
  hourZhiRelation?: PillarRelation[];
  /** 年柱纳音关系 */
  yearNayinRelation?: NayinRelation[];
  /** 日柱天干关系 */
  dayGanRelation?: GanRelation[];
  /** 男方配偶星类型（正财/偏财） */
  maleSpouseStarType?: string[];
  /** 男方配偶星位置（day/year/month/time/日支藏） */
  maleSpouseStarPos?: string[];
  /** 女方配偶星类型（正官/七杀） */
  femaleSpouseStarType?: string[];
  /** 女方配偶星位置 */
  femaleSpouseStarPos?: string[];
  /** 男方特殊日（阴差阳错/十恶大败/八专/九丑/魁罡/四废） */
  maleSpecialDay?: string[];
  /** 女方特殊日 */
  femaleSpecialDay?: string[];
  /** 男命比劫重重（≥3） */
  maleBiJieHeavy?: boolean;
  /** 女命伤官重重（≥3） */
  femaleShangGuanHeavy?: boolean;
  /** 男命孤辰入命（年支查四柱） */
  maleGucheng?: boolean;
  /** 女命寡宿入命（年支查四柱） */
  femaleGuasu?: boolean;
  /** 男命命带桃花（日支查四柱） */
  maleTaoHua?: boolean;
  /** 女命命带桃花（日支查四柱） */
  femaleTaoHua?: boolean;
  /** 四柱层面存在天克地冲 */
  hasTianKeDiChong?: boolean;
  /** 四柱层面存在天地鸳鸯合 */
  hasTianHeDiHe?: boolean;
}

export type PillarRelation = '六合' | '三合' | '六冲' | '相刑' | '相害' | '无';
export type YearSpecial = '天克地冲' | '天地鸳鸯合' | '无';
export type NayinRelation = '比和' | '相生' | '相克' | '无';
export type GanRelation = '五合' | '相克' | '比和' | '无';

// ===== 句子与文本 =====

export type HehunSeverity = 'fatal' | 'serious' | 'good' | 'info';

export interface HehunClassicSentence {
  /** 断语原文（铁口直断式） */
  text: string;
  /** 触发规则数组（任一规则命中即触发） */
  triggers?: HehunTriggerRule[];
  /** 退化关键词（无 triggers 或未命中时使用） */
  fallbackKeywords?: string[];
  /** 凶性分级 */
  severity: HehunSeverity;
}

export interface HehunClassicText {
  /** 唯一 id */
  id: string;
  /** 篇章标题 */
  title: string;
  type: 'lun' | 'jue';
  /** 出处（渊海子平/三命通会） */
  source: '《渊海子平》' | '《三命通会》';
  /** 出处全称（如《渊海子平·论妻宫》） */
  sourceDetail: string;
  /** 原文段落 */
  original: string;
  sentences: HehunClassicSentence[];
  tags: string[];
  /** 是否为主干判级依据（渊海=true，三命=false） */
  isPrimary: boolean;
}

// ===== 匹配上下文 =====

export interface HehunMatchContext {
  maleChart: BaziChart;
  femaleChart: BaziChart;
  /** 双方关系特征（matcher 内部计算） */
  relations: {
    yearZhi: PillarRelation;
    yearSpecial: YearSpecial;
    monthZhi: PillarRelation;
    dayZhi: PillarRelation;
    hourZhi: PillarRelation;
    yearNayin: NayinRelation;
    dayGan: GanRelation;
    hasTianKeDiChong: boolean;
    hasTianHeDiHe: boolean;
  };
  maleSpouseStar: { gan: string; type: string; pos: string } | null;
  femaleSpouseStar: { gan: string; type: string; pos: string } | null;
  maleSpecialDays: string[];
  femaleSpecialDays: string[];
  maleBiJieCount: number;
  femaleShangGuanCount: number;
  maleGucheng: boolean;
  femaleGuasu: boolean;
  maleTaoHua: boolean;
  femaleTaoHua: boolean;
}

// ===== 匹配结果 =====

export interface HehunMatchedSentence {
  text: string;
  sourceTitle: string;
  source: string;
  sourceDetail: string;
  severity: HehunSeverity;
  isPrimary: boolean;
  trigger?: HehunTriggerRule;
  matchedBy: 'rule' | 'keyword';
}
