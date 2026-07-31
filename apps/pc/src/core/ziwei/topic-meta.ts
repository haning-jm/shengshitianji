/**
 * 知识库 topic 元数据
 *
 * 单独抽出来是为了避免 db-analysis.ts 与 star-db-data.ts 之间的循环依赖：
 * db-analysis 导出 STAR_DB（来自 star-db-data），而 star-db-data 需要 topic 元数据。
 */

export type TopicKey =
  | 'overview' | 'personality' | 'love' | 'career' | 'wealth' | 'health'
  | 'family' | 'children' | 'move' | 'friends' | 'home' | 'spirit' | 'parents';

// 宫位名（已归一化为带「宫」字的标准名，与 algorithm.ts 的 normalizePalaceName 一致）
export const TOPIC_PALACE_NAME: Record<TopicKey, string> = {
  overview:    '命宫',
  personality: '命宫',
  love:        '夫妻宫',
  career:      '官禄宫',
  wealth:      '财帛宫',
  health:      '疾厄宫',
  family:      '兄弟宫',
  children:    '子女宫',
  move:        '迁移宫',
  friends:     '交友宫',
  home:        '田宅宫',
  spirit:      '福德宫',
  parents:     '父母宫',
};

export const TOPIC_LABEL: Record<TopicKey, string> = {
  overview:    '命格总览',
  personality: '性格特质',
  love:        '感情婚姻',
  career:      '事业职业',
  wealth:      '财富运势',
  health:      '健康状况',
  family:      '兄弟合伙',
  children:    '子女缘分',
  move:        '迁移外出',
  friends:     '人际贵人',
  home:        '田宅不动产',
  spirit:      '精神福德',
  parents:     '父母长辈',
};
