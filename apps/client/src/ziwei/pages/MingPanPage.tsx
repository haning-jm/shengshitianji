import { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useChartStore } from '@/ziwei/store/chartStore';
import { generateHoroscopeChart } from '@/ziwei/core/horoscope';
import type { Palace, Star } from '@/ziwei/core/types';
import TimeNav from '@/ziwei/components/TimeNav';
import ChartBoard from '@/ziwei/components/ChartBoard';
import { MingPanHeader } from '@/ziwei/components/MingPanHeader';
import { MingPanTabs } from '@/ziwei/components/MingPanTabs';
import { ShareModal } from '@/ziwei/components/ShareModal';

const MINGPAN_LOCK_KEY = 'ziwei-mingpan-locked';
const MINGPAN_STATE_KEY = 'ziwei-mingpan-state-locked';

export function MingPanPage() {
  const {
    chart,
    error,
    timeView,
    daXianIndex,
    liunianYear,
    liuyueMonth,
    liuriDay,
    liushiBranch,
    setTimeView,
    setDaXianIndex,
    setLiunianYear,
    setLiuyueMonth,
    setLiuriDay,
    setLiushiBranch,
    clearError,
  } = useChartStore();

  const [selectedPalace, setSelectedPalace] = useState<Palace | null>(null);
  const [selectedStar, setSelectedStar] = useState<{ star: Star; palace: Palace } | null>(null);
  const [showShare, setShowShare] = useState(false);
  const [locked, setLocked] = useState(() => {
    try { return localStorage.getItem(MINGPAN_LOCK_KEY) === 'true'; } catch { return false; }
  });

  // locked 状态持久化
  useEffect(() => {
    try { localStorage.setItem(MINGPAN_LOCK_KEY, String(locked)); } catch { /* ignore */ }
  }, [locked]);

  // 用 ref 跟踪最新值
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  // 挂载时：locked 则从 localStorage 恢复 chartStore 状态
  useEffect(() => {
    if (lockedRef.current) {
      try {
        const raw = localStorage.getItem(MINGPAN_STATE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.chart) {
            useChartStore.setState({
              chart: saved.chart,
              timeView: saved.timeView || 'mingpan',
              daXianIndex: saved.daXianIndex || 0,
              liunianYear: saved.liunianYear || 0,
              liuyueMonth: saved.liuyueMonth || 0,
              liuriDay: saved.liuriDay || 0,
              liushiBranch: saved.liushiBranch || 0,
            });
          }
        }
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 卸载时：locked 则保存 chartStore 状态，否则清除
  useEffect(() => {
    return () => {
      try {
        if (lockedRef.current) {
          const s = useChartStore.getState();
          localStorage.setItem(MINGPAN_STATE_KEY, JSON.stringify({
            chart: s.chart,
            timeView: s.timeView,
            daXianIndex: s.daXianIndex,
            liunianYear: s.liunianYear,
            liuyueMonth: s.liuyueMonth,
            liuriDay: s.liuriDay,
            liushiBranch: s.liushiBranch,
          }));
        } else {
          localStorage.removeItem(MINGPAN_STATE_KEY);
        }
      } catch { /* ignore */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setSelectedPalace(null);
    setSelectedStar(null);
  }, [timeView, daXianIndex, liunianYear, liuyueMonth, liuriDay, liushiBranch]);

  useEffect(() => {
    if (chart) {
      setDaXianIndex(chart.currentDaXianIndex);
    }
  }, [chart?.currentDaXianIndex]);

  useEffect(() => {
    if (chart && !error) {
      clearError();
    }
  }, [chart, error, clearError]);

  const displayChart = useMemo(() => {
    if (!chart || timeView === 'mingpan') return chart;
    return generateHoroscopeChart(chart, timeView, {
      daXianIndex,
      liunianYear,
      liuyueMonth,
      liuriDay,
      liushiBranch,
    });
  }, [chart, timeView, daXianIndex, liunianYear, liuyueMonth, liuriDay, liushiBranch]);

  if (error) {
    return (
      <div className="p-6 rounded-xl border border-zw-border bg-zw-bg-secondary">
        <h2 className="text-lg font-semibold text-zw-danger mb-2">排盘失败</h2>
        <p className="text-zw-text-secondary mb-4">{error}</p>
        <Link
          to="/ziwei"
          className="inline-block px-4 py-2 rounded-lg text-sm font-medium bg-zw-accent text-white hover:opacity-90 transition-opacity"
        >
          返回起盘
        </Link>
      </div>
    );
  }

  if (!chart || !displayChart) {
    return (
      <div className="p-6 rounded-xl border border-zw-border bg-zw-bg-secondary text-center">
        <h2 className="text-lg font-semibold mb-2">暂无命盘</h2>
        <p className="text-zw-text-secondary mb-4">请先在起盘页输入出生信息。</p>
        <Link
          to="/ziwei"
          className="inline-block px-4 py-2 rounded-lg bg-zw-accent text-white text-sm hover:opacity-90 transition-opacity"
        >
          去起盘
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-2">
      <MingPanHeader locked={locked} onLockToggle={() => setLocked((v) => !v)} onShare={() => setShowShare(true)} />

      <div className="flex-1 flex flex-col lg:flex-row gap-3 min-h-0 overflow-y-auto lg:overflow-hidden">
        <div className="w-full lg:w-1/2 min-w-0 lg:overflow-y-auto space-y-2 lg:pr-1 shrink-0">
          <TimeNav
            chart={displayChart}
            view={timeView}
            currentDaXianIndex={timeView === 'daxian' ? daXianIndex : displayChart.currentDaXianIndex}
            liunianYear={liunianYear}
            liuyueMonth={liuyueMonth}
            liuriDay={liuriDay}
            liushiBranch={liushiBranch}
            onViewChange={setTimeView}
            onYearChange={setLiunianYear}
            onLiuyueMonthChange={setLiuyueMonth}
            onLiuriDayChange={setLiuriDay}
            onLiushiBranchChange={setLiushiBranch}
          />
          <ChartBoard
            chart={displayChart}
            timeView={timeView}
            daXianIndex={daXianIndex}
            liunianYear={liunianYear}
            liuyueMonth={liuyueMonth}
            liuriDay={liuriDay}
            liushiBranch={liushiBranch}
            onPalaceSelect={setSelectedPalace}
            onStarSelect={(star, palace) => setSelectedStar({ star, palace })}
            highlightedPalace={selectedPalace}
          />
          {/* 四化图例卡片 */}
          <div className="bg-zw-bg-secondary rounded-lg border border-zw-border p-2 flex items-center justify-center gap-2 text-[0.5625rem] flex-wrap shrink-0">
            {[
              { h: '化禄', c: 'text-zw-success border-zw-success/30' },
              { h: '化权', c: 'text-zw-info border-zw-info/30' },
              { h: '化科', c: 'text-zw-warning border-zw-warning/30' },
              { h: '化忌', c: 'text-zw-danger border-zw-danger/30' },
            ].map(({ h, c }) => (
              <span key={h} className={`border px-1.5 py-0.5 rounded-full font-medium ${c}`}>{h}</span>
            ))}
            <span className="px-1.5 py-0.5 rounded-full text-zw-text-tertiary border border-zw-border">
              点击宫位看三方四正
            </span>
          </div>
        </div>
        <div className="w-full lg:w-1/2 min-w-0 shrink-0">
          <MingPanTabs
            chart={displayChart}
            selectedPalace={selectedPalace}
            selectedStar={selectedStar}
          />
        </div>
      </div>

      <ShareModal open={showShare} onClose={() => setShowShare(false)} chart={chart} />
    </div>
  );
}
