import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { BirthForm } from '@/shared/components/BirthForm';
import { BaziChartBoard } from '@/bazi/components/BaziChartBoard';
import { BaziAIChat } from '@/bazi/components/BaziAIChat';
import { PageToolbar } from '@/shared/components/PageToolbar';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { buildBaziChart } from '@/shared/bazi/algorithm';
import type { BaziChart, Pillar } from '@/shared/bazi/types';
import type { BirthInfo } from '@/shared/types/birth-info';
import { toast } from '@/shared/components/toast';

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

// 校验从 localStorage 恢复的 chart 结构是否完整。
// 旧版本或损坏数据缺字段会让 BaziChartBoard 渲染时访问 undefined（如 hideGan.map）而崩溃，
// 此处先校验，不合格的直接清除（用户下次起盘即可重新生成）。
function isValidChart(c: unknown): c is BaziChart {
  if (!c || typeof c !== 'object') return false;
  const chart = c as BaziChart;
  const p = chart.pillars;
  if (!p || !chart.birthInfo || !chart.dayMaster || !Array.isArray(chart.daYuns)) return false;
  const okPillar = (pill: Pillar | undefined) =>
    !!pill &&
    typeof pill.ganZhi === 'string' &&
    Array.isArray(pill.hideGan) &&
    Array.isArray(pill.hideGanShiShen);
  return okPillar(p.year) && okPillar(p.month) && okPillar(p.day) && okPillar(p.time);
}

export function BaZiPage() {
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
  const location = useLocation();

  // locked 状态持久化
  useEffect(() => {
    try { localStorage.setItem(BAZI_LOCK_KEY, String(locked)); } catch { /* ignore */ }
  }, [locked]);

  // 用 ref 跟踪最新值，供卸载时读取
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const chartDataRef = useRef(chart);
  chartDataRef.current = chart;

  // 挂载时：locked 则从 localStorage 恢复 chart（校验结构，避免旧数据渲染崩溃）
  useEffect(() => {
    if (lockedRef.current) {
      try {
        const raw = localStorage.getItem(BAZI_CHART_KEY);
        if (raw) {
          const c: unknown = JSON.parse(raw);
          if (isValidChart(c)) {
            setChart(c);
          } else {
            localStorage.removeItem(BAZI_CHART_KEY);
          }
        }
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 支持从"我的"页跳转加载指定历史
  useEffect(() => {
    const st = location.state as { historyId?: string } | null;
    if (st?.historyId) {
      const item = history.find((h) => h.id === st.historyId);
      if (item) {
        setChart(item.chart);
        setError('');
        window.history.replaceState({}, '');
      }
    }
    // 依赖 location.state：KeepAlive 下页面常驻，需在每次带 state 跳转时重新加载
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      // 让 loading 先渲染（React 18 batching 会合并同步 setState，需让出一帧）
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
    <PageToolbar
      title="子平八字"
      locked={locked}
      onToggleHistory={() => setShowHistory(true)}
      onSave={handleSave}
      onReset={handleReset}
      onToggleLock={() => setLocked((v) => !v)}
      onOpenSettings={() => setShowSettings(true)}
      canSave={!!chart}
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

        {/* 右栏：AI 聊天 */}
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
    </PageToolbar>
  );
}
