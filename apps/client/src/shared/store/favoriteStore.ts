import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ZiweiChart } from '@/ziwei/core/types';
import { birthInfoKey } from '@/shared/utils/ziwei-share';

/**
 * 命盘收藏（跨端统一 localStorage 实现）
 * 原 PC 端基于 SQLite，现统一使用 zustand persist 存储于 localStorage，
 * 实现 Web / Android / 桌面三端数据一致、一处改动三端同步。
 */
export interface FavoriteItem {
  id: string;
  name: string | null;
  birthInfo: string;
  chart: string;
  createdAt: number;
}

interface FavoriteState {
  favorites: FavoriteItem[];
  /** 兼容旧接口：persist 模式下数据实时在内存，无需异步加载 */
  loadFavorites: () => void;
  addFavorite: (chart: ZiweiChart) => void;
  removeFavorite: (id: string) => void;
  clear: () => void;
}

export const useFavoriteStore = create<FavoriteState>()(
  persist(
    (set, get) => ({
      favorites: [],

      loadFavorites: () => {
        // persist 已自动恢复，无需额外加载
      },

      addFavorite: (chart) => {
        const birthInfo = birthInfoKey(chart.birthInfo);
        // 去重：同一出生信息只保留一条收藏
        const exists = get().favorites.some((f) => f.birthInfo === birthInfo);
        if (exists) return;
        const item: FavoriteItem = {
          id: crypto.randomUUID(),
          name: chart.birthInfo.name || null,
          birthInfo,
          chart: JSON.stringify(chart),
          createdAt: Date.now(),
        };
        set((state) => ({ favorites: [item, ...state.favorites] }));
      },

      removeFavorite: (id) => {
        set((state) => ({
          favorites: state.favorites.filter((f) => f.id !== id),
        }));
      },

      clear: () => set({ favorites: [] }),
    }),
    {
      name: 'ziwei-favorites',
      version: 1,
      partialize: (state) => ({ favorites: state.favorites }) as Partial<FavoriteState>,
    },
  ),
);
