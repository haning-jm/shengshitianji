// src/core/hexagram/db.ts
import { customAlphabet } from 'nanoid';
import type { HexagramRecord } from './types';
import { logger } from '@/shared/utils/logger';

export type { HexagramRecord };

export class HexagramDb {
  private db: IDBDatabase | null = null;
  private databaseName = 'hexagram';
  private nanoid = customAlphabet(
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    6,
  );
  ready: Promise<void>;
  private readyResolve!: () => void;

  hexagrams: HexagramRecord[] = [];
  plumagrams: HexagramRecord[] = [];

  constructor() {
    this.ready = new Promise((resolve) => {
      this.readyResolve = resolve;
    });
    this.init();
  }

  private init(): void {
    // P2-12修复：版本升至 5，触发旧库创建 by_createdAt 索引以支持分页查询
    const request = indexedDB.open(this.databaseName, 5);

    request.onsuccess = (event) => {
      this.db = (event.target as IDBRequest).result;
      this.query('hexagrams');
      this.query('plumagrams');
      this.readyResolve();
    };

    request.onerror = () => {
      logger.warn('数据库加载失败，保存功能将无法使用');
      this.readyResolve();
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBRequest).result;
      const tx = (event.target as IDBRequest).transaction;
      // hexagrams store
      if (!db.objectStoreNames.contains('hexagrams')) {
        db.createObjectStore('hexagrams', { keyPath: 'id' }).createIndex('by_createdAt', 'createdAt');
      } else if (tx) {
        const store = tx.objectStore('hexagrams');
        if (!store.indexNames.contains('by_createdAt')) {
          store.createIndex('by_createdAt', 'createdAt');
        }
      }
      // plumagrams store
      if (!db.objectStoreNames.contains('plumagrams')) {
        db.createObjectStore('plumagrams', { keyPath: 'id' }).createIndex('by_createdAt', 'createdAt');
      } else if (tx) {
        const store = tx.objectStore('plumagrams');
        if (!store.indexNames.contains('by_createdAt')) {
          store.createIndex('by_createdAt', 'createdAt');
        }
      }
    };
  }

  save(
    tableName: string,
    data: HexagramRecord,
    refresh = true,
    successFn?: (success: boolean) => void,
    errorFn?: (error: Event) => void,
  ): void {
    if (!this.db) {
      successFn?.(false);
      errorFn?.(new Event('error'));
      return;
    }

    this.get(tableName, data.id, (existing) => {
      const objectStore = this.db!
        .transaction([tableName], 'readwrite')
        .objectStore(tableName);

      const request = existing
        ? objectStore.put(data)
        : objectStore.add(data);

      request.onsuccess = () => {
        if (refresh) this.query(tableName);
        successFn?.(true);
      };
      request.onerror = (event) => {
        errorFn?.(event as Event);
      };
    });
  }

  get(
    tableName: string,
    id: string,
    success: (result: HexagramRecord | undefined) => void,
  ): void {
    if (!this.db) {
      success(undefined);
      return;
    }

    const objectStore = this.db
      .transaction([tableName])
      .objectStore(tableName);
    const request = objectStore.get(id);
    request.onsuccess = (event) => {
      success((event.target as IDBRequest).result);
    };
  }

  delete(
    tableName: string,
    id: string,
    success?: () => void,
  ): void {
    if (!this.db) return;

    const request = this.db
      .transaction([tableName], 'readwrite')
      .objectStore(tableName)
      .delete(id);

    request.onsuccess = () => {
      if (success) success();
      const store = this[tableName as keyof HexagramDb] as HexagramRecord[];
      if (Array.isArray(store)) {
        const index = store.findIndex((x) => x.id === id);
        if (index !== -1) store.splice(index, 1);
      }
    };
  }

  query(tableName: string): void {
    // P2-12修复：初始加载限制为最近 100 条，避免大量历史数据导致首屏卡顿
    // 全量分页查询通过 queryPaged 按需加载
    this.queryPaged(tableName, 100, 0);
  }

  /**
   * 分页查询：按 createdAt 倒序返回指定页的数据
   * P2-12修复：用 index + cursor.advance 跳过 offset，避免全表扫描
   * @param tableName 表名（hexagrams / plumagrams）
   * @param limit 每页条数
   * @param offset 跳过条数
   * @param callback 可选回调，返回当前页数据
   */
  queryPaged(
    tableName: string,
    limit: number = 50,
    offset: number = 0,
    callback?: (records: HexagramRecord[], total: number) => void,
  ): void {
    if (!this.db) {
      (this as Record<string, unknown>)[tableName] = [];
      callback?.([], 0);
      return;
    }

    const objectStore = this.db
      .transaction([tableName], 'readonly')
      .objectStore(tableName);

    // 优先使用 by_createdAt 索引（按 createdAt 倒序）
    const idx = objectStore.indexNames.contains('by_createdAt')
      ? objectStore.index('by_createdAt')
      : objectStore;

    (this as Record<string, unknown>)[tableName] = [];
    const arr = (this as Record<string, unknown>)[tableName] as HexagramRecord[];

    // 先统计总数
    const countReq = objectStore.count();
    let total = 0;
    countReq.onsuccess = () => {
      total = countReq.result;
    };

    let skipped = false;
    let collected = 0;

    idx.openCursor(null, 'prev').onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
      if (!cursor) {
        callback?.(arr, total);
        return;
      }
      // 首次：用 advance 一次性跳过 offset 条，减少回调次数
      if (!skipped) {
        if (offset > 0) {
          skipped = true;
          cursor.advance(offset);
          return;
        }
        skipped = true;
      }
      if (collected < limit) {
        arr.push(cursor.value);
        collected += 1;
        cursor.continue();
      } else {
        callback?.(arr, total);
      }
    };
  }

  importData(tableName: string, data: HexagramRecord[]): void {
    if (data && data.length && data instanceof Array) {
      for (let i = 0; i < data.length; i++) {
        if (data[i].id) this.save(tableName, data[i], i === data.length - 1);
      }
    }
  }

  generateId(): string {
    return new Date().getTime() + this.nanoid();
  }
}

// 单例导出
export const hexagramDb = new HexagramDb();
