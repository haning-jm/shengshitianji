import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { GenericToolbar } from '@/components/layout/GenericToolbar';
import { BirthForm } from '@/components/BirthForm';
import { BaziChartBoard } from '@/components/BaziChartBoard';
import { BaziAIChat } from '@/shared/components/BaziAIChat';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { buildBaziChart } from '@/core/bazi';
import type { BaziChart } from '@/core/bazi';
import type { BirthInfo } from '@/core/ziwei/types';
import { toast } from '@/components/ui/toast';

interface BaziHistoryItem {
  id: string;
  birthInfo: BirthInfo;
  chart: BaziChart;
  createdAt: number;
}

const BAZI_HISTORY_KEY = 'ziwei-bazi-history-v1';
const BAZI_LOCK_KEY = 'ziwei-bazi-locked';
const BAZI_CHART_KEY = 'ziwei-bazi-chart-locked';

function loadHistory(): BaziHistoryItem[] {
  try {
    const raw = localStorage.getItem(BAZI_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as BaziHistoryItem[]) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: BaziHistoryItem[]) {
  try {
    localStorage.setItem(BAZI_HISTORY_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // ignore
  }
}

export function BaziPage() {
  const [chart, setChart] = useState<BaziChart | null>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(() => {
    try { return localStorage.getItem(BAZI_LOCK_KEY) === 'true'; } catch { return false; }
  });
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [history, setHistory] = useState<BaziHistoryItem[]>(() => loadHistory());
  const chartRef = useRef<HTMLDivElement>(null);

  // locked 状态持久化
  useEffect(() => {
    try { localStorage.setItem(BAZI_LOCK_KEY, String(locked)); } catch { /* ignore */ }
  }, [locked]);

  // 用 ref 跟踪最新值，供卸载时读取
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const chartDataRef = useRef(chart);
  chartDataRef.current = chart;

  // 挂载时：locked 则从 localStorage 恢复 chart
  useEffect(() => {
    if (lockedRef.current) {
      try {
        const raw = localStorage.getItem(BAZI_CHART_KEY);
        if (raw) setChart(JSON.parse(raw));
      } catch { /* ignore */ }
    }
  }, []);

  // 卸载时：locked 则保存 chart，否则清除
  useEffect(() => {
    return () => {
      try {
        if (lockedRef.current && chartDataRef.current) {
          localStorage.setItem(BAZI_CHART_KEY, JSON.stringify(chartDataRef.current));
        } else {
          localStorage.removeItem(BAZI_CHART_KEY);
        }
      } catch { /* ignore */ }
    };
  }, []);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    if (chart && chartRef.current) {
      chartRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [chart]);

  const handleSubmit = async (birthInfo: BirthInfo) => {
    if (locked) return;
    setLoading(true);
    setError('');
    setChart(null);
    try {
      await new Promise(resolve => setTimeout(resolve, 0));
      const result = buildBaziChart(birthInfo, 8);
      setChart(result);
      const item: BaziHistoryItem = {
        id: crypto.randomUUID(),
        birthInfo,
        chart: result,
        createdAt: Date.now(),
      };
      setHistory((prev) => [item, ...prev].slice(0, 50));
    } catch (e) {
      setError(e instanceof Error ? e.message : '排盘失败');
      setChart(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = useCallback(() => {
    if (!chart) {
      toast('没有可保存的八字盘', 'error');
      return;
    }
    const item: BaziHistoryItem = {
      id: crypto.randomUUID(),
      birthInfo: chart.birthInfo,
      chart,
      createdAt: Date.now(),
    };
    setHistory((prev) => [item, ...prev].slice(0, 50));
    toast('保存成功', 'success');
  }, [chart]);

  const handleReset = useCallback(() => {
    setChart(null);
    setError('');
    toast('已重置', 'success');
  }, []);

  const handleLoadHistory = useCallback((id: string) => {
    const item = history.find((h) => h.id === id);
    if (item) {
      setChart(item.chart);
      setError('');
      setShowHistory(false);
      toast('已加载历史八字', 'success');
    }
  }, [history]);

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const historyItems = useMemo(() => history.map((h) => ({
    id: h.id,
    title: h.birthInfo.name || '未命名',
    subtitle: `${h.birthInfo.gender === 'male' ? '男' : '女'} · ${h.birthInfo.year}-${h.birthInfo.month}-${h.birthInfo.day}`,
    date: new Date(h.createdAt).toLocaleString(),
  })), [history]);

  return (
    <GenericToolbar
      title="子平八字"
      locked={locked}
      onHistory={() => setShowHistory(true)}
      onSave={handleSave}
      saveDisabled={!chart}
      onReset={handleReset}
      onLockToggle={() => setLocked((v) => !v)}
      onSettings={() => setShowSettings(true)}
    >
      <div className="h-full flex flex-col lg:flex-row gap-3 min-h-0">
        {/* 左栏：生辰输入 + 命盘 */}
        <div className="w-full lg:w-1/2 flex flex-col gap-2 min-w-0 overflow-y-auto pr-1">
          <div className="shrink-0">
            <BirthForm onSubmit={handleSubmit} loading={loading} error={error} disabled={locked} />
          </div>
          {chart && (
            <div ref={chartRef} className="flex-1 min-h-0">
              <BaziChartBoard chart={chart} />
            </div>
          )}
        </div>

        {/* 右栏：命理解读 */}
        <div className="w-full lg:w-1/2 h-full min-h-0">
          <BaziAIChat chart={chart} />
        </div>
      </div>

      {showHistory && (
        <HistoryModal
          title="八字历史"
          items={historyItems}
          onLoad={handleLoadHistory}
          onDelete={handleDeleteHistory}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showSettings && (
        <SettingsModal title="八字设置" onClose={() => setShowSettings(false)}>
          <p className="text-xs text-zw-text-secondary">暂无额外设置项</p>
        </SettingsModal>
      )}
    </GenericToolbar>
  );
}
