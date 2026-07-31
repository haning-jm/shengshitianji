import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ZiweiChart, BirthInfo, TimeView } from '@/core/ziwei/types';
import type { School } from '@/core/ziwei/school-config';
import { setCurrentSchool } from '@/core/ziwei/school-config';

// 动态导入 normalizeChart，避免静态导入 iztro 抵消懒加载优化
let _normalizeChart: ((chart: ZiweiChart) => ZiweiChart) | null = null;
async function getNormalizeChart() {
  if (!_normalizeChart) {
    const mod = await import('@/core/ziwei/algorithm');
    _normalizeChart = mod.normalizeChart;
  }
  return _normalizeChart;
}

export interface HistoryItem {
  id: string;
  birthInfo: BirthInfo;
  chart: ZiweiChart;
  createdAt: number;
}

interface ChartState {
  chart: ZiweiChart | null;
  loading: boolean;
  error: string | null;
  history: HistoryItem[];
  generate: (info: BirthInfo) => Promise<void>;
  loadChart: (item: HistoryItem) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;
  clearCurrentChart: () => void;
  importChartFromJson: (json: string) => Promise<HistoryItem | null>;
  exportChartToJson: (item?: HistoryItem) => string | null;
  // 流派（P3-20）：当前默认倪海厦体系，排盘逻辑见 algorithm.ts
  school: School;
  setSchool: (s: School) => void;
  // 时间维度状态
  timeView: TimeView;
  daXianIndex: number;
  liunianYear: number;
  liuyueMonth: number;
  liuriDay: number;
  liushiBranch: number;
  setTimeView: (view: TimeView) => void;
  setDaXianIndex: (index: number) => void;
  setLiunianYear: (year: number) => void;
  setLiuyueMonth: (month: number) => void;
  setLiuriDay: (day: number) => void;
  setLiushiBranch: (branch: number) => void;
  resetTimeState: () => void;
  clearError: () => void;
  _generateToken: number;
}

const HISTORY_LIMIT = 50;

export const useChartStore = create<ChartState>()(
  persist(
    (set, get) => ({
  chart: null,
  loading: false,
  error: null,
  history: [],
  // 流派初始状态（P3-20）：默认倪海厦体系
  school: 'nihaixia' as School,
  setSchool: (s) => {
    // P0-3修复：同步通知算法层流派切换（原仅更新zustand状态，算法层恒返回nihaixia）
    setCurrentSchool(s);
    set({ school: s });
  },
  // 时间维度初始状态
  timeView: 'mingpan' as TimeView,
  daXianIndex: 0,
  liunianYear: new Date().getFullYear(),
  liuyueMonth: new Date().getMonth() + 1,
  liuriDay: 1,
  liushiBranch: 0,
  setTimeView: (view) => set({ timeView: view }),
  setDaXianIndex: (index) => set({ daXianIndex: index }),
  setLiunianYear: (year) => set({ liunianYear: year }),
  setLiuyueMonth: (month) => set({ liuyueMonth: month }),
  setLiuriDay: (day) => set({ liuriDay: day }),
  setLiushiBranch: (branch) => set({ liushiBranch: branch }),
  resetTimeState: () => set({
    timeView: 'mingpan',
    daXianIndex: 0,
    liunianYear: new Date().getFullYear(),
    liuyueMonth: new Date().getMonth() + 1,
    liuriDay: 1,
    liushiBranch: 0,
  }),
  clearError: () => set({ error: null }),
  // 防竞态：用 token 确保只有最新的 generate 调用能写入状态
  _generateToken: 0,
  generate: async (info) => {
    const token = ++get()._generateToken;
    // 先设置 loading，用 setTimeout 让 React 有机会渲染 loading 状态
    set({ loading: true, error: null });
    // 启动优化：动态导入排盘算法，避免首页同步加载 iztro 大依赖
    setTimeout(async () => {
      try {
        const { generateChart } = await import('@/core/ziwei/algorithm');
        // 防竞态：若期间发起了新的 generate，放弃本次结果
        if (token !== get()._generateToken) return;
        const chart = generateChart(info);
        const item: HistoryItem = {
          id: crypto.randomUUID(),
          birthInfo: info,
          chart,
          createdAt: Date.now(),
        };
        set((state) => {
          const nextHistory = [item, ...state.history.filter((h) => h.id !== item.id)];
          return {
            chart,
            loading: false,
            history: nextHistory.slice(0, HISTORY_LIMIT),
          };
        });
      } catch (err) {
        if (token !== get()._generateToken) return;
        set({
          error: err instanceof Error ? err.message : '排盘失败',
          loading: false,
          // 清除旧 chart，避免 BirthForm 误跳转到旧命盘
          chart: null,
        });
      }
    }, 0);
  },
  loadChart: (item) => {
    // 异步规范化 chart，避免静态导入 iztro
    getNormalizeChart().then(nc => set({ chart: nc(item.chart), error: null }));
  },
  removeHistory: (id) => {
    const state = get();
    // P2-9修复：仅从历史列表移除，不清除当前正在查看的命盘
    set({
      history: state.history.filter((h) => h.id !== id),
    });
  },
  clearHistory: () => {
    // P2-9修复：清空历史列表但保留当前命盘，避免命盘页内容突然消失
    // P2-4修复：sampleStore 清理由组件层处理，避免跨 store 耦合
    set({ history: [] });
  },
  clearCurrentChart: () => {
    // 清除当前命盘与错误状态以回到起盘页重新输入（保留历史记录不动）
    set({ chart: null, error: null });
  },
  importChartFromJson: async (json) => {
    try {
      const parsed = JSON.parse(json) as Partial<HistoryItem> & {
        chart?: ZiweiChart;
        birthInfo?: BirthInfo;
      };
      // 兼容两种格式：完整 HistoryItem 或裸 chart
      let chart = (parsed.chart ?? (parsed as unknown as ZiweiChart)) as ZiweiChart;
      if (!chart || !chart.birthInfo || !chart.palaces) {
        throw new Error('文件格式无效：缺少命盘数据');
      }
      // 异步规范化，避免静态导入 iztro
      if (!chart.displayLunarInfo) {
        const nc = await getNormalizeChart();
        chart = nc(chart);
      }
      const item: HistoryItem = {
        id: parsed.id || crypto.randomUUID(),
        birthInfo: parsed.birthInfo || chart.birthInfo,
        chart,
        createdAt: parsed.createdAt || Date.now(),
      };
      set((state) => {
        const nextHistory = [item, ...state.history.filter((h) => h.id !== item.id)];
        return {
          chart,
          history: nextHistory.slice(0, HISTORY_LIMIT),
          error: null,
        };
      });
      return item;
    } catch (err) {
      // 记录日志并向调用方抛出，便于 UI 展示具体失败原因
      console.error('importChartFromJson 解析失败', err);
      throw err;
    }
  },
  exportChartToJson: (item) => {
    try {
      const target = item || (get().chart ? {
        id: crypto.randomUUID(),
        birthInfo: get().chart!.birthInfo,
        chart: get().chart!,
        createdAt: Date.now(),
      } : null);
      if (!target) return null;
      const exportData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        app: 'ziwei-desktop',
        id: target.id,
        birthInfo: target.birthInfo,
        chart: target.chart,
        createdAt: target.createdAt,
      };
      return JSON.stringify(exportData, null, 2);
    } catch {
      return null;
    }
  },
    }),
    {
      name: 'chart-store',
      // P2-18 修复：persist schema 版本升级到 2，并补全 migrate
      // v1→v2：旧 history 中的 chart 可能缺 version/displayLunarInfo，
      // 由 normalizeChart 在 loadChart 时统一补全（migrate 不支持 async）。
      version: 2,
      migrate: (persistedState: unknown) => {
        const state = persistedState as Partial<ChartState>;
        // 旧版本迁移：标记 history 中无 version 的 chart 待 normalize
        if (state.history) {
          state.history = state.history.map((h) => {
            // 仅做版本标记，缺失 displayLunarInfo 的 chart 在 loadChart 时通过 normalizeChart 异步补全
            if (h.chart && !h.chart.version) {
              h.chart = { ...h.chart, version: '1.0' };
            }
            return h;
          });
        }
        return state as ChartState;
      },
      partialize: (state) => ({ history: state.history }) as Partial<ChartState>,
    },
  ),
);
