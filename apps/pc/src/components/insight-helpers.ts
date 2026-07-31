import { buildChartData } from '@/core/ziwei/prompt-builder';
import type { ZiweiChart } from '@/core/ziwei/types';
import type { ValidationIssue } from '@/core/ziwei/interpretation-validator';
import type { TimeView } from './TimeNav';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  hidden?: boolean;
  validation?: ValidationIssue[];
}

export interface SelectedSiHua {
  starName: string;
  siHua: string;
  view: TimeView;
}

export interface StreamEvent {
  event: 'start' | 'delta' | 'done' | 'error';
  data: string;
}

export interface ChatMessagePayload {
  role: string;
  content: string;
}

export const VIEW_LABELS: Record<TimeView, string> = {
  mingpan: '本命',
  daxian: '大限',
  liunian: '流年',
  liuyue: '流月',
  liuri: '流日',
  liushi: '流时',
};

/**
 * 主题识别映射表：用户问题关键词 → 对应宫位
 * 用于问答模式下根据用户问题动态识别主题宫位，避免依赖用户点击的宫位
 */
const TOPIC_KEYWORD_MAP: Array<{ keywords: string[]; palace: string; topicLabel: string }> = [
  { keywords: ['子女', '孩子', '几个孩子', '生子', '怀孕', '胎', '儿女', '小孩', '子孙', '后代'], palace: '子女宫', topicLabel: '子女缘分' },
  { keywords: ['父母', '双亲', '父亲', '母亲', '爸妈', '父母健在', '长辈'], palace: '父母宫', topicLabel: '父母缘分' },
  { keywords: ['婚姻', '配偶', '夫妻', '感情', '结婚', '离婚', '另一半', '对象', '姻缘', '桃花'], palace: '夫妻宫', topicLabel: '感情婚姻' },
  { keywords: ['兄弟', '姐妹', '兄妹', '手足', '同胞'], palace: '兄弟宫', topicLabel: '兄弟姐妹' },
  { keywords: ['财运', '财富', '金钱', '收入', '赚钱', '破财', '投资', '事业收入', '财源'], palace: '财帛宫', topicLabel: '财运财富' },
  { keywords: ['事业', '工作', '职业', '仕途', '创业', '升职', '求职', '就业', '官运'], palace: '官禄宫', topicLabel: '事业官运' },
  { keywords: ['健康', '疾病', '身体', '疾厄', '生病', '体质', '寿命', '医疗'], palace: '疾厄宫', topicLabel: '健康疾厄' },
  { keywords: ['外出', '迁移', '出行', '旅游', '出国', '搬家', '迁徙', '远行'], palace: '迁移宫', topicLabel: '外出迁移' },
  { keywords: ['朋友', '交友', '人际', '合伙人', '同事', '部属', '下属', '贵人'], palace: '交友宫', topicLabel: '交友人际' },
  { keywords: ['房子', '房产', '田宅', '住宅', '家居', '置产', '不动产', '家庭环境'], palace: '田宅宫', topicLabel: '田宅房产' },
  { keywords: ['福德', '福分', '精神', '心境', '享受', '兴趣', '潜意识', '晚年福'], palace: '福德宫', topicLabel: '福德精神' },
  { keywords: ['命格', '性格', '命运', '一生', '总体', '整体', '命局', '天生'], palace: '命宫', topicLabel: '命格性格' },
];

/**
 * 根据用户问题文本识别主题宫位
 * 返回 { palace, topicLabel } 或 undefined（未识别到主题）
 */
export function detectTopicFromQuestion(text: string): { palace: string; topicLabel: string } | undefined {
  if (!text) return undefined;
  for (const item of TOPIC_KEYWORD_MAP) {
    if (item.keywords.some(kw => text.includes(kw))) {
      return { palace: item.palace, topicLabel: item.topicLabel };
    }
  }
  return undefined;
}

/**
 * 时间维度问题关键词：检测用户是否在问"什么时候"类时间问题
 * 触发后 AI 会收到多层运限盘数据，用于推演具体时间
 */
const TIME_KEYWORDS = [
  '什么时候', '哪年', '哪一年', '何时', '几年', '哪年能', '哪年会',
  '什么时候能', '什么时候会', '哪一年能', '几岁', '哪段时间', '哪个阶段',
  '哪年合适', '哪年比较',
];

export function isTimeRelatedQuestion(text: string): boolean {
  if (!text) return false;
  return TIME_KEYWORDS.some(kw => text.includes(kw));
}

/**
 * 构造紫微解读请求的 payload 元数据（纯数据，不含任何提示词规则）。
 * 系统提示词由服务端私有模块根据这些元数据动态组装。
 */
export interface ZiweiPayloadMeta {
  /** 命盘纯数据文本 */
  text: string;
  /** 当前查看层级：mingpan/daxian/liunian/liuyue/liuri/liushi */
  view: string;
  /** 聚焦宫位（如"夫妻宫"） */
  focusPalace?: string;
  /** 主题名称（如"感情婚姻"） */
  theme?: string;
  /** 是否注入多层运限栈数据（时间问题时为 true） */
  hasYunxianStack: boolean;
}

export function buildPayload(
  chart: ZiweiChart,
  focusPalaceName?: string,
  themeLabel?: string,
  baseChart?: ZiweiChart,
  yunxianStack?: Array<{ chart: ZiweiChart; label: string }>,
): ZiweiPayloadMeta {
  return {
    text: buildChartData(chart, {
      includePatterns: true,
      includeStarDb: true,
      includeSiHua: true,
      focusPalaceName,
      baseChart,
      yunxianStack,
    }),
    view: chart.scopeInfo?.view ?? 'mingpan',
    focusPalace: focusPalaceName,
    theme: themeLabel,
    hasYunxianStack: !!(yunxianStack && yunxianStack.length > 0),
  };
}
