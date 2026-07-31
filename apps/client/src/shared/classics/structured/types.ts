import type { SiHua } from '@/ziwei/core/types';

export type ClassicType = 'lun' | 'jue';

export type PalaceName =
  | '命宫'
  | '兄弟宫'
  | '夫妻宫'
  | '子女宫'
  | '财帛宫'
  | '疾厄宫'
  | '迁移宫'
  | '交友宫'
  | '官禄宫'
  | '田宅宫'
  | '福德宫'
  | '父母宫';

export interface TriggerRule {
  stars?: string[];
  palace?: PalaceName;
  /** 地支索引 (0=子 ... 11=亥)，用于命宫逐地支断语 */
  branch?: number;
  brightness?: ('miao' | 'wang' | 'li' | 'ping' | 'buli' | 'xian')[];
  siHua?: SiHua[];
  sha?: string[];
  pattern?: string[];
}

export interface ClassicSentence {
  text: string;
  triggers?: TriggerRule[];
  fallbackKeywords?: string[];
  risk?: boolean;
}

export interface ClassicText {
  id: string;
  title: string;
  type: ClassicType;
  palace?: PalaceName;
  original: string;
  sentences: ClassicSentence[];
  tags: string[];
}

export interface MatchedSentence {
  text: string;
  sourceTitle: string;
  sourceType: ClassicType;
  trigger?: TriggerRule;
  matchedBy: 'rule' | 'keyword';
  risk?: boolean;
}
