import { invoke, Channel } from '@tauri-apps/api/core';
import { create } from 'zustand';

export interface ImportProgress {
  stage: 'idle' | 'scanning' | 'indexing' | 'done' | 'error';
  current: number;
  total: number;
  message: string;
}

export interface ImportStats {
  files_scanned: number;
  files_copied: number;
  samples_indexed: number;
  samples_skipped: number;
  errors: string[];
}

interface SampleState {
  count: number;
  isImporting: boolean;
  progress: ImportProgress;
  lastError: string | null;
  lastStats: ImportStats | null;
  sampleSourceDir: string | null;
  sampleTopics: Record<string, string> | null;
  loadSampleByBirth: (info: { year: number; month: number; day: number; hour: number; gender: string }) => Promise<void>;
  clearSample: () => void;
  loadCount: () => Promise<void>;
  importSamples: (sourceDir: string) => Promise<ImportStats | null>;
  loadSampleDetail: (filePath: string, offset: number) => Promise<string>;
  loadSampleSourceDir: () => Promise<void>;
  setSampleSourceDir: (sourceDir: string) => Promise<boolean>;
}

const INITIAL_PROGRESS: ImportProgress = {
  stage: 'idle',
  current: 0,
  total: 0,
  message: '',
};

export const useSampleStore = create<SampleState>((set) => ({
  count: 0,
  isImporting: false,
  progress: INITIAL_PROGRESS,
  lastError: null,
  lastStats: null,
  sampleSourceDir: null,
  sampleTopics: null,

  loadSampleByBirth: async (info) => {
    try {
      const topics = await invoke<Record<string, string> | null>('get_sample_by_birth', {
        year: info.year,
        month: info.month,
        day: info.day,
        hour: info.hour,
        gender: info.gender,
      });
      set({ sampleTopics: topics });
    } catch (e) {
      console.error('加载样本主题失败', e);
      set({ sampleTopics: null });
    }
  },

  clearSample: () => set({ sampleTopics: null }),

  loadSampleSourceDir: async () => {
    try {
      const dir = await invoke<string | null>('get_sample_source_dir');
      set({ sampleSourceDir: dir });
    } catch (e) {
      console.error('加载样本源目录失败', e);
    }
  },

  setSampleSourceDir: async (sourceDir: string) => {
    try {
      await invoke('set_sample_source_dir', { sourceDir });
      set({ sampleSourceDir: sourceDir, lastError: null });
      return true;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      set({ lastError: message });
      return false;
    }
  },

  loadCount: async () => {
    try {
      const stats = await invoke<{ count: number; source_dir?: string }>('get_sample_index_stats');
      set({ count: stats.count, sampleSourceDir: stats.source_dir || null });
    } catch (e) {
      console.error('加载样本统计失败', e);
    }
  },

  importSamples: async (sourceDir: string) => {
    set({ isImporting: true, progress: INITIAL_PROGRESS, lastError: null, lastStats: null });
    try {
      const channel = new Channel<ImportProgress>();
      channel.onmessage = (msg) => {
        set({ progress: msg });
      };

      const stats = await invoke<ImportStats>('import_samples', {
        sourceDir,
        onProgress: channel,
      });

      const countStats = await invoke<{ count: number; source_dir?: string }>('get_sample_index_stats');
      set({
        isImporting: false,
        count: countStats.count,
        sampleSourceDir: countStats.source_dir || sourceDir,
        lastStats: stats,
        progress: { ...INITIAL_PROGRESS, stage: 'done', message: '索引完成' },
      });
      return stats;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      set({
        isImporting: false,
        lastError: message,
        progress: { ...INITIAL_PROGRESS, stage: 'error', message },
      });
      return null;
    }
  },

  loadSampleDetail: async (filePath: string, offset: number) => {
    return invoke<string>('get_sample_detail', { filePath, offset });
  },
}));
