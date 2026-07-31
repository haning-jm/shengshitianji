/**
 * 梅花易数典籍结构化类型定义
 *
 * 匹配维度：
 *  - 流派：古法体用 / 读象派 / 旺衰理气
 *  - 体用关系：用生体 / 体生用 / 体克用 / 用克体 / 体用比和
 *  - 卦象：先天八卦类象
 *  - 四季旺衰：旺 / 相 / 休 / 囚 / 死
 */

export type MeihuaSchool = 'guti';

export type TiYongRelation = '用生体' | '体生用' | '体克用' | '用克体' | '体用比和';

export type WangShuai = '旺' | '相' | '休' | '囚' | '死';

export interface MeihuaTriggerRule {
  school?: MeihuaSchool[];
  relation?: TiYongRelation[];
  wangShuai?: WangShuai[];
  trigram?: string[];
  topic?: string[];
}

export interface MeihuaClassicSentence {
  text: string;
  triggers?: MeihuaTriggerRule[];
  fallbackKeywords?: string[];
  risk?: boolean;
}

export interface MeihuaClassicText {
  id: string;
  title: string;
  category: '体用论' | '三要十应' | '万物类象' | '占卜论' | '应期论' | '总论';
  original: string;
  sentences: MeihuaClassicSentence[];
  tags: string[];
}

export interface MeihuaMatchedSentence {
  text: string;
  sourceTitle: string;
  sourceCategory: MeihuaClassicText['category'];
  trigger?: MeihuaTriggerRule;
  matchedBy: 'rule' | 'keyword';
  risk?: boolean;
}
