import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';
import { useChartStore, type HistoryItem } from '@/ziwei/store/chartStore';
import { BRANCHES } from '@/ziwei/core/constants';
import { formatTraditionalLunarDate } from '@/shared/utils/ziwei-share';
import { toast } from '@/shared/components/toast';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { LockIcon, UnlockIcon, SettingsIcon, ClockIcon, RefreshIcon } from '@/shared/components/icons';
import type { School } from '@/ziwei/core/school-config';
import { clsx } from 'clsx';

const SCHOOL_OPTIONS: { value: School; label: string }[] = [
  { value: 'nihaixia', label: '倪海厦（北派）' },
  { value: 'zhongzhou', label: '中州派' },
  { value: 'feixing', label: '飞星派' },
];

const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

export interface MingPanHeaderProps {
  locked?: boolean;
  onLockToggle?: () => void;
}

export function MingPanHeader({ locked = false, onLockToggle }: MingPanHeaderProps) {
  const navigate = useNavigate();
  const {
    chart,
    history,
    school,
    setSchool,
    loadChart,
    removeHistory,
    clearCurrentChart,
  } = useChartStore();

  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  if (!chart) return null;

  const info = chart.birthInfo;
  const genderText = info.gender === 'male' ? '男' : '女';
  const hourBranch = BRANCHES[info.hour] ?? '';

  const btnClass =
    'flex items-center gap-1 px-2 py-1 rounded-md text-[0.6875rem] font-medium border border-zw-border bg-zw-bg-primary text-zw-text-secondary hover:text-zw-accent hover:border-zw-accent/40 transition-colors disabled:opacity-50';

  const handleReset = () => {
    clearCurrentChart();
    navigate(ROUTES.ziwei);
  };

  const handleSave = () => {
    if (!chart) return;
    const item: HistoryItem = {
      id: crypto.randomUUID(),
      birthInfo: chart.birthInfo,
      chart,
      createdAt: Date.now(),
    };
    useChartStore.setState((state) => {
      const next = [item, ...state.history].slice(0, 50);
      return { history: next };
    });
    toast('保存成功', 'success');
  };

  const dateText = info.calendarType === 'lunar' && info.lunarDate
    ? `农历 ${info.lunarDate.year}年 ${formatTraditionalLunarDate(info.lunarDate.month, info.lunarDate.day)}（公历 ${info.year}-${info.month}-${info.day}）`
    : `农历 ${chart.displayLunarInfo.lunarYear}年 ${formatTraditionalLunarDate(chart.displayLunarInfo.lunarMonth, chart.displayLunarInfo.lunarDay)}（公历 ${info.year}-${info.month}-${info.day}）`;

  const displayLunar = chart.displayLunarInfo;
  const virtualAge = new Date().getFullYear() - displayLunar.lunarYear + 1;
  const zodiac = ZODIAC[displayLunar.yearBranch] ?? '';

  const historyItems = history.map((h) => ({
    id: h.id,
    title: h.birthInfo.name || '未命名命盘',
    subtitle: `${h.birthInfo.gender === 'male' ? '男' : '女'} · ${h.birthInfo.year}-${String(h.birthInfo.month).padStart(2, '0')}-${String(h.birthInfo.day).padStart(2, '0')} ${BRANCHES[h.birthInfo.hour] ?? ''}时`,
    date: new Date(h.createdAt).toLocaleString(),
  }));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border border-zw-border rounded-lg bg-zw-bg-secondary/50">
        <div className="flex items-center flex-wrap gap-2 md:gap-3">
          <h1 className="text-base font-bold text-zw-text-primary">
            {info.name || '未命名命盘'}
          </h1>
          <span className="text-xs text-zw-text-secondary">
            {dateText} {hourBranch}时 · {genderText}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs border border-zw-gold/40 bg-zw-gold/10 text-zw-gold">
            {chart.wuxingJuName}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs border border-zw-border bg-zw-bg-tertiary text-zw-text-secondary">
            虚岁 {virtualAge}岁 · 属{zodiac}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowHistory(true)} disabled={locked} className={btnClass}>
            <ClockIcon className="w-3 h-3" />
            历史
          </button>
          <button onClick={handleSave} disabled={locked} className={btnClass}>
            保存
          </button>
          <button onClick={handleReset} disabled={locked} className={btnClass}>
            <RefreshIcon className="w-3 h-3" />
            重起
          </button>
          <button
            onClick={onLockToggle}
            aria-label={locked ? '解锁命盘' : '锁定命盘'}
            className={clsx(btnClass, locked ? 'border-zw-gold/60 text-zw-gold bg-zw-gold/10' : '')}
          >
            {locked ? <LockIcon className="w-3 h-3" /> : <UnlockIcon className="w-3 h-3" />}
          </button>
          <button
            onClick={() => setShowSettings(true)}
            aria-label="命盘设置"
            className={clsx(btnClass, showSettings ? 'border-zw-accent/60 text-zw-accent bg-zw-accent/10' : '')}
          >
            <SettingsIcon className="w-3 h-3" />
          </button>
        </div>
      </div>

      {showHistory && (
        <HistoryModal
          title="历史命盘"
          items={historyItems}
          onLoad={(id) => {
            const item = history.find((h) => h.id === id);
            if (item) {
              loadChart(item);
              setShowHistory(false);
            }
          }}
          onDelete={removeHistory}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showSettings && (
        <SettingsModal title="命盘设置" onClose={() => setShowSettings(false)}>
          <div className="space-y-2">
            <label className="text-xs text-zw-text-secondary block">排盘流派</label>
            <div className="grid grid-cols-1 gap-1">
              {SCHOOL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setSchool(opt.value);
                    toast(`已切换为${opt.label}`, 'success');
                    setShowSettings(false);
                  }}
                  className={`text-left px-3 py-2 rounded text-xs border ${school === opt.value
                    ? 'bg-zw-accent text-white border-zw-accent'
                    : 'bg-zw-bg-primary text-zw-text-primary border-zw-border hover:bg-zw-bg-tertiary'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </SettingsModal>
      )}
    </>
  );
}
