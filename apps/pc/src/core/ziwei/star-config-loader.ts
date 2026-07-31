/**
 * 星曜定义外部配置加载器（P3-20架构框架）
 *
 * 目标：支持从 JSON 文件或数据库动态加载星曜定义，
 * 使新增星曜无需修改源码。
 *
 * 当前阶段：定义接口和加载框架，实际数据仍从 constants.ts 读取。
 * 未来可切换为从外部 JSON/DB 加载，调用方仅需 setSource 切换源。
 *
 * 设计要点：
 *  - StarConfigSource 抽象数据来源（内置 / JSON / 未来 DB）
 *  - StarConfigManager 管理当前源与缓存，提供同步读取接口
 *  - 调用方需先 await refresh() 加载缓存，再调用 getStar/getAllStars
 */

import { STAR_BRIGHTNESS } from './constants';
import type { Star } from './types';

// ────────────────── 星曜定义 ──────────────────

/** 单颗星曜的定义 */
export interface StarDefinition {
  name: string;
  type: 'major' | 'minor' | 'lucky' | 'sha' | 'misc';
  /** 12 宫位（地支索引 0=子 ... 11=亥）对应的亮度，如 'miao'/'wang'/'li'/'ping'/'buli'/'xian' */
  brightness?: Record<number, Star['brightness']>;
  /** 五行属性，如 '金'/'木'/'水'/'火'/'土' */
  element?: string;
  /** 性格特质关键词 */
  traits?: string[];
  /** 星曜说明 */
  description?: string;
}

// ────────────────── 数据源抽象 ──────────────────

/** 星曜配置数据源接口 */
export interface StarConfigSource {
  /** 源名称（用于调试与日志） */
  name: string;
  /** 加载全部星曜定义 */
  load(): Promise<Record<string, StarDefinition>>;
  /** 清空缓存并重新加载 */
  reload(): Promise<void>;
}

// ────────────────── 内置源：从 constants.ts 加载 ──────────────────

/**
 * 创建内置星曜源：从 constants.ts 的 STAR_BRIGHTNESS 读取主星亮度。
 * 当前仅填充主星（type='major'）的 name 与 brightness 字段；
 * 未来可扩展从 star-db-data.ts 补充 element/traits/description。
 */
export function createBuiltinStarSource(): StarConfigSource {
  let cache: Record<string, StarDefinition> | null = null;

  const load = async (): Promise<Record<string, StarDefinition>> => {
    if (cache) return cache;
    const defs: Record<string, StarDefinition> = {};
    for (const [name, brightness] of Object.entries(STAR_BRIGHTNESS)) {
      defs[name] = {
        name,
        type: 'major',
        brightness,
      };
    }
    cache = defs;
    return defs;
  };

  const reload = async (): Promise<void> => {
    cache = null;
    await load();
  };

  return { name: 'builtin', load, reload };
}

// ────────────────── JSON 文件源 ──────────────────

/**
 * 创建 JSON 星曜源：从指定路径加载 JSON 配置。
 *
 * path 可为：
 *  - URL（如 '/star-config.json'），通过 fetch 读取
 *  - Tauri 资源路径（需调用方自行转换为可 fetch 的 URL）
 *
 * JSON 结构应为 { "星曜名": StarDefinition } 对象。
 *
 * 注：本项目未安装 @types/node，故采用浏览器/ Tauri 通用的 fetch 读取；
 * 如需读取本地磁盘文件，建议通过 Tauri fs 插件封装为可 fetch 的资源。
 */
export function createJsonStarSource(path: string): StarConfigSource {
  let cache: Record<string, StarDefinition> | null = null;

  const load = async (): Promise<Record<string, StarDefinition>> => {
    if (cache) return cache;
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(`加载星曜配置失败: ${res.status} ${res.statusText} (${path})`);
    }
    const parsed = (await res.json()) as Record<string, StarDefinition>;
    cache = parsed;
    return parsed;
  };

  const reload = async (): Promise<void> => {
    cache = null;
    await load();
  };

  return { name: `json:${path}`, load, reload };
}

// ────────────────── 配置管理器 ──────────────────

/** 星曜配置管理器接口 */
export interface StarConfigManager {
  /** 获取当前数据源 */
  getSource(): StarConfigSource;
  /** 切换数据源（清空缓存，需重新 refresh） */
  setSource(source: StarConfigSource): void;
  /** 按名称查询单颗星曜（同步，需先 refresh 加载） */
  getStar(name: string): StarDefinition | undefined;
  /** 获取全部星曜（同步，需先 refresh 加载） */
  getAllStars(): Record<string, StarDefinition>;
  /** 重新加载当前源的星曜数据并刷新缓存 */
  refresh(): Promise<void>;
}

/**
 * 创建星曜配置管理器。
 * 默认使用内置源（constants.ts）。
 * 调用方需先 `await manager.refresh()` 加载缓存，再同步读取。
 */
export function createStarConfigManager(): StarConfigManager {
  let source: StarConfigSource = createBuiltinStarSource();
  let stars: Record<string, StarDefinition> = {};

  return {
    getSource() {
      return source;
    },
    setSource(s) {
      source = s;
      stars = {};
    },
    getStar(name) {
      return stars[name];
    },
    getAllStars() {
      return stars;
    },
    async refresh() {
      stars = await source.load();
    },
  };
}
