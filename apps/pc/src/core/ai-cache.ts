/**
 * AI 缓存封装（localStorage 版本）
 * 对齐网页端架构，不再依赖 Tauri SQLite
 */
const CACHE_PREFIX = 'zw_ai_cache_';

/** 生成缓存键（基于所有参数，同步版本） */
export function buildCacheKey(...parts: unknown[]): string {
  const raw = parts.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))).join('::');
  // 简单哈希
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const chr = raw.charCodeAt(i);
    hash = ((hash << 5) - hash) + chr;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export async function getAICache(key: string): Promise<string | null> {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (Date.now() - entry.t > 7 * 24 * 3600 * 1000) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return entry.v;
  } catch {
    return null;
  }
}

export async function setAICache(key: string, _question: string, answer: string): Promise<void> {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ v: answer, t: Date.now() }));
  } catch { /* storage full, ignore */ }
}

export async function clearAICache(): Promise<void> {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
}
