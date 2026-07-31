/**
 * 紫微斗数格局识别 — 统一入口（barrel）
 *
 * 实现拆分至：
 *  - patterns-query.ts：类型、常量、辅助函数、会照查询、命宫摘要
 *  - patterns-detector.ts：60+ 格局检测函数与 detectPatterns 主入口
 *
 * 此文件保持向后兼容，原有 import 路径 '@/core/ziwei/patterns' 无需修改。
 */

export * from './patterns-query';
export { detectPatterns } from './patterns-detector';
