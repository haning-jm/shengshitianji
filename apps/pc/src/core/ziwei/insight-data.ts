/**
 * 命宫主星解读 —— 结构定义与默认回退
 *
 * 提供雷达图维度、解读数据类型等接口定义。
 * 详细 13 主题命盘论断由样本 RAG 提供（见 InsightPanel / AIChatPanel），
 * 此模块仅保留类型与默认回退，不再维护主星级占位内容。
 */

export interface StarRadar {
  overall: number;
  career: number;
  wealth: number;
  love: number;
  personality: number;
  health: number;
}

export interface StarInsight {
  /** 主星名称 */
  star: string;
  /** 展示标题 */
  title: string;
  /** 标签 */
  tags: string[];
  /** 六维雷达分数 0-100 */
  radar: StarRadar;
  /** 命格总览长文 */
  summary: string;
  /** 一句话定调 */
  oneLiner: string;
  /** 核心论断 */
  coreJudgement: string;
  /** 核心优势 */
  advantages: string;
  /** 关系模式 */
  relationship: string;
  /** 成长课题 */
  growth: string;
  /** 后天追求（身宫相关） */
  shenGong: string;
}

/** 雷达维度元信息 */
export const RADAR_DIMENSIONS: { key: keyof StarRadar; label: string }[] = [
  { key: 'overall', label: '综合' },
  { key: 'career', label: '事业' },
  { key: 'wealth', label: '财运' },
  { key: 'love', label: '感情' },
  { key: 'personality', label: '性格' },
  { key: 'health', label: '健康' },
];

/**
 * 获取主星解读（默认回退）。
 * 详细论断由 51.84 万同盘样本 RAG 注入 AI prompt 生成，
 * 此处仅返回基础结构化回退值供 ChartAnalysisView 展示框架。
 */
export function getStarInsight(star: string): StarInsight {
  return {
    star,
    title: `${star}坐命`,
    tags: ['命宫'],
    radar: {
      overall: 70,
      career: 70,
      wealth: 70,
      love: 70,
      personality: 70,
      health: 70,
    },
    summary: `${star}坐命之人，先天格局有其独特之处。详细命格分析请使用右侧「AI 解读」面板，系统将基于 51.84 万份同盘样本提供专业论断。`,
    oneLiner: `${star}之性，贵在自知；具体格局需结合全盘四化、三方四正综合判断。`,
    coreJudgement: `${star}为命宫主星，先天特质需结合亮度（庙旺利陷）、会照星曜、本命四化及大限动态方能完整评估。请通过 AI 解读获取基于典籍与大数据的综合分析。`,
    advantages: '详见 AI 解读面板 —— 同盘样本 RAG 论断',
    relationship: '详见 AI 解读面板 —— 同盘样本 RAG 论断',
    growth: '详见 AI 解读面板 —— 同盘样本 RAG 论断',
    shenGong: '详见 AI 解读面板 —— 同盘样本 RAG 论断',
  };
}
