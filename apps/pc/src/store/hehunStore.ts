import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { ProfessionalHehunReport } from '@/core/bazi/hehun';

export interface HehunRecordItem {
  id: number;
  name: string | null;
  input: string;
  result: string;
  note: string | null;
  created_at: string;
}

interface HehunState {
  records: HehunRecordItem[];
  loading: boolean;
  error: string | null;
  loadRecords: () => Promise<void>;
  addRecord: (name: string | null, input: unknown, result: ProfessionalHehunReport, note?: string | null) => Promise<number>;
  removeRecord: (id: number) => Promise<void>;
  clear: () => void;
}

export const useHehunStore = create<HehunState>((set, get) => ({
  records: [],
  loading: false,
  error: null,

  loadRecords: async () => {
    set({ loading: true, error: null });
    try {
      const list = await invoke<HehunRecordItem[]>('list_hehun_records');
      set({ records: list, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err), loading: false });
    }
  },

  addRecord: async (name, input, result, note) => {
    try {
      const id = await invoke<number>('add_hehun_record', {
        name,
        type: 'professional',
        input: JSON.stringify(input),
        result: JSON.stringify(result),
        note: note ?? null,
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
      await invoke('remove_hehun_record', { id });
      set((state) => ({ records: state.records.filter((r) => r.id !== id) }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : String(err) });
      throw err;
    }
  },

  clear: () => set({ records: [], error: null, loading: false }),
}));