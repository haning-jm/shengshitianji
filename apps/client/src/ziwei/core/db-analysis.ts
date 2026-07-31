/**
 * db-analysis —— 论断内容库入口
 *
 * - STAR_DB：主星基础资料（星曜级通用描述，用于 prompt-builder 注入 AI 知识框架）
 * - TopicKey / TOPIC_LABEL / TOPIC_PALACE_NAME：13 主题元数据（用于知识页、SEO）
 *
 * 详细 13 主题命盘论断由 51.84 万同盘样本 RAG 提供（见 InsightPanel），
 * 不在此模块维护。排盘内核（安星算法、四化、格局识别、古籍原文）完全开放，
 * 见 algorithm.ts / patterns.ts / sihua.ts 等。
 */

export type { TopicKey } from './topic-meta';
export { TOPIC_PALACE_NAME, TOPIC_LABEL } from './topic-meta';

/** 主星基础资料库（星曜级参考，非命盘级论断）。详细解读由样本 RAG 提供。 */
export { STAR_DB } from './star-db-data';
