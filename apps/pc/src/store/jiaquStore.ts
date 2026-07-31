import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { JiaquInput, JiaquResult } from '@/core/bazi/jiaqu';

/** 嫁娶择日存档记录（对应 Rust 端 JiaquRecord） */
export interface JiaquRecordItem {
  id: number;
  name: string | null;
  /** JSON 序列化的 JiaquInput */
  input: string;
  /** JSON 序列化的 JiaquResult */
  result: string;
  note: string | null;
  created_at: string;
}

interface JiaquState {
  records: JiaquRecordItem[];
  loading: boolean;
  error: string | null;
  /** 当前会话内最新的择日结果（未存档） */
  currentResult: JiaquResult | null;
  setCurrentResult: (r: JiaquResult | null) => void;
  loadRecords: () => Promise<void>;
  addRecord: (name: string | null, input: JiaquInput, result: JiaquResult, note?: string | null) => Promise<number>;
  removeRecord: (id: number) => Promise<void>;
  clearRecords: () => Promise<void>;
  clear: () => void;
}

export const useJiaquStore = create<JiaquState>((set, get) => ({
  records: [],
  loading: false,
  error: null,
  currentResult: null,

  setCurrentResult: (r) => set({ currentResult: r }),

  loadRecords: async () => {
    set({ loading: true, error: null });
    try {
      const list = await invoke<JiaquRecordItem[]>('list_jiaqu_records');
      set({ records: list, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : String(err),
        loading: false,
      });
    }
  },

  addRecord: async (name, input, result, note = null) => {
    try {
      const id = await invoke<number>('add_jiaqu_record', {
        name,
        input: JSON.stringify(input),
        result: JSON.stringify(result),
        note,
      });
      await get().loadRecords();
      return id;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
      throw err;
    }
  },

  removeRecord: async (id) => {
    try {
      await invoke('remove_jiaqu_record', { id });
      set((state) => ({
        records: state.records.filter((r) => r.id !== id),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
      throw err;
    }
  },

  clearRecords: async () => {
    try {
      await invoke('clear_jiaqu_records');
      set({ records: [] });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
      throw err;
    }
  },

  clear: () => set({ records: [], error: null, loading: false, currentResult: null }),
}));
