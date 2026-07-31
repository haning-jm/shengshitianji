import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { ZiweiChart } from '@/core/ziwei/types';
import { birthInfoKey } from '@/core/ziwei/share';

export interface FavoriteItem {
  id: number;
  name: string | null;
  birthInfo: string;
  chart: string;
  note: string | null;
  created_at: string;
}

interface FavoriteState {
  favorites: FavoriteItem[];
  loading: boolean;
  error: string | null;
  loadFavorites: () => Promise<void>;
  addFavorite: (chart: ZiweiChart) => Promise<void>;
  removeFavorite: (id: number) => Promise<void>;
  clear: () => void;
}

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
  favorites: [],
  loading: false,
  error: null,

  loadFavorites: async () => {
    set({ loading: true, error: null });
    try {
      const list = await invoke<FavoriteItem[]>('list_favorites');
      set({ favorites: list, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : String(err),
        loading: false,
      });
    }
  },

  addFavorite: async (chart) => {
    set({ loading: true, error: null });
    try {
      const birthInfo = birthInfoKey(chart.birthInfo);
      const chartJson = JSON.stringify(chart);
      await invoke('add_favorite', {
        name: chart.birthInfo.name || null,
        birthInfo,
        chart: chartJson,
        note: null,
      });
      await get().loadFavorites();
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : String(err),
        loading: false,
      });
      throw err;
    }
  },

  removeFavorite: async (id) => {
    try {
      await invoke('remove_favorite', { id });
      set((state) => ({
        favorites: state.favorites.filter((f) => f.id !== id),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
      throw err;
    }
  },

  clear: () => set({ favorites: [], error: null, loading: false }),
}));
