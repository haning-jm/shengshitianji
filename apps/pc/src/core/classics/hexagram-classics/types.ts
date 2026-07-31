/**
 * 六爻纳甲典籍结构化类型定义
 *
 * 匹配维度：
 *  - 用神（六亲）：官鬼/妻财/父母/子孙/兄弟
 *  - 卦宫：世爻所在宫位
 *  - 动爻：1-6 爻位置
 *  - 旺衰：旺/相/休/囚/死
 *  - 空亡：用神是否落空亡
 */

export type HexagramClassicType = 'lun' | 'jue';

export type SixMember = '官鬼' | '妻财' | '父母' | '子孙' | '兄弟';

export type WangShuai = '旺' | '相' | '休' | '囚' | '死';

export interface HexagramTriggerRule {
  sixMember?: SixMember[];
  movingYao?: number[];
  wangShuai?: WangShuai[];
  kongWang?: boolean;
  topic?: string[];
}

export interface HexagramClassicSentence {
  text: string;
  triggers?: HexagramTriggerRule[];
  fallbackKeywords?: string[];
  risk?: boolean;
}

export interface HexagramClassicText {
  id: string;
  title: string;
  type: HexagramClassicType;
  original: string;
  sentences: HexagramClassicSentence[];
  tags: string[];
}

export interface HexagramMatchedSentence {
  text: string;
  sourceTitle: string;
  sourceType: HexagramClassicType;
  trigger?: HexagramTriggerRule;
  matchedBy: 'rule' | 'keyword';
  risk?: boolean;
}
