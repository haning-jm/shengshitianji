import { useState, useRef, useEffect } from 'react';
import { BRANCHES } from '@/ziwei/core/constants';
import { buildSiHuaOverlay } from '@/shared/utils/ziwei-share';
import type { ZiweiChart, TimeView } from '@/ziwei/core/types';

export type { TimeView } from '@/ziwei/core/types';

interface TimeNavProps {
  chart: ZiweiChart;
  view: TimeView;
  currentDaXianIndex?: number;
  liunianYear: number;
  liuyueMonth?: number;
  liuriDay?: number;
  liushiBranch?: number;
  onViewChange: (view: TimeView) => void;
  onYearChange: (year: number) => void;
  onLiuyueMonthChange?: (month: number) => void;
  onLiuriDayChange?: (day: number) => void;
  onLiushiBranchChange?: (branch: number) => void;
}

const SIHUA_COLORS: Record<string, string> = {
  '禄': 'var(--zw-success)',
  '权': 'var(--zw-info)',
  '科': 'var(--zw-warning)',
  '忌': 'var(--zw-danger)',
};

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 121 }, (_, i) => currentYear - 60 + i);
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);
const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => i + 1);

export default function TimeNav({
  chart, view, currentDaXianIndex = chart.currentDaXianIndex,
  liunianYear, liuyueMonth = 1, liuriDay = 1, liushiBranch = 0,
  onViewChange, onYearChange,
  onLiuyueMonthChange, onLiuriDayChange, onLiushiBranchChange,
}: TimeNavProps) {
  const [pickerOpen, setPickerOpen] = useState<string | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const daXian = chart.daXians[currentDaXianIndex];
  const daXianLabel = daXian ? `${daXian.startAge}-${daXian.endAge}岁` : '';

  const overlayInfo = (() => {
    if (view === 'mingpan' || !chart.scopeInfo) return null;
    return {
      stemName: chart.scopeInfo.stemName,
      overlay: buildSiHuaOverlay(chart.scopeInfo.stemIndex),
      label: chart.scopeInfo.label,
    };
  })();

  const handleViewClick = (v: TimeView) => {
    if (v === 'daxian' && view === 'daxian') return;
    onViewChange(v);
  };

  const btnBase = 'text-[0.625rem] py-1 px-1.5 rounded transition-all duration-150 font-medium shrink-0';
  const btnActive = 'bg-zw-gold/10 text-zw-gold border border-zw-gold/25';
  const btnInactive = 'text-zw-text-tertiary border border-transparent hover:text-zw-text-secondary';

  return (
    <div className="relative">
      <div className="flex items-center gap-1 flex-wrap">
        {/* 本命 */}
        <button
          onClick={() => handleViewClick('mingpan')}
          className={`${btnBase} ${view === 'mingpan' ? btnActive : btnInactive}`}
        >
          本命
        </button>

        {/* 大限 - 显示当前大限，无下拉 */}
        <button
          onClick={() => handleViewClick('daxian')}
          className={`${btnBase} ${view === 'daxian' ? btnActive : btnInactive}`}
        >
          大限{daXianLabel ? ` ${daXianLabel}` : ''}
        </button>

        {/* 流年 */}
        <PickerButton
          onToggle={() => setPickerOpen(pickerOpen === 'liunian' ? null : 'liunian')}
          active={view === 'liunian'}
          onActivate={() => handleViewClick('liunian')}
          label={`${liunianYear}年`}
        />

        {/* 流月 */}
        <PickerButton
          onToggle={() => setPickerOpen(pickerOpen === 'liuyue' ? null : 'liuyue')}
          active={view === 'liuyue'}
          onActivate={() => handleViewClick('liuyue')}
          label={`${liuyueMonth}月`}
        />

        {/* 流日 */}
        <PickerButton
          onToggle={() => setPickerOpen(pickerOpen === 'liuri' ? null : 'liuri')}
          active={view === 'liuri'}
          onActivate={() => handleViewClick('liuri')}
          label={`${liuriDay}日`}
        />

        {/* 流时 */}
        <PickerButton
          onToggle={() => setPickerOpen(pickerOpen === 'liushi' ? null : 'liushi')}
          active={view === 'liushi'}
          onActivate={() => handleViewClick('liushi')}
          label={`${BRANCHES[liushiBranch]}时`}
        />
      </div>

      {/* 四化信息 */}
      {overlayInfo && (
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <span className="text-[0.5625rem] text-zw-text-tertiary">
            {overlayInfo.label} · {overlayInfo.stemName}干四化：
          </span>
          {(['禄', '权', '科', '忌'] as const).map(sh => {
            const starName = Object.keys(overlayInfo.overlay).find(k => overlayInfo.overlay[k] === sh);
            if (!starName) return null;
            return (
              <span key={sh} className="text-[0.5625rem] font-medium" style={{ color: SIHUA_COLORS[sh] }}>
                {starName}化{sh}
              </span>
            );
          })}
        </div>
      )}

      {/* 下拉选择器 */}
      {pickerOpen && (
        <div
          ref={pickerRef}
          className="absolute top-full left-0 mt-1 z-40 bg-zw-bg-secondary border border-zw-border rounded-lg shadow-lg max-h-40 overflow-y-auto"
          style={{ minWidth: 80 }}
        >
          {(() => {
            let options: { value: string | number; label: string }[] = [];
            let currentValue: string | number = 0;
            let onChange: (v: string | number) => void = () => { };

            switch (pickerOpen) {
              case 'liunian':
                options = YEAR_OPTIONS.map(y => ({ value: y, label: `${y}年` }));
                currentValue = liunianYear;
                onChange = (v) => { onYearChange(Number(v)); onViewChange('liunian'); setPickerOpen(null); };
                break;
              case 'liuyue':
                options = MONTH_OPTIONS.map(m => ({ value: m, label: `${m}月` }));
                currentValue = liuyueMonth;
                onChange = (v) => { onLiuyueMonthChange?.(Number(v)); onViewChange('liuyue'); setPickerOpen(null); };
                break;
              case 'liuri':
                options = DAY_OPTIONS.map(d => ({ value: d, label: `${d}日` }));
                currentValue = liuriDay;
                onChange = (v) => { onLiuriDayChange?.(Number(v)); onViewChange('liuri'); setPickerOpen(null); };
                break;
              case 'liushi':
                options = BRANCHES.map((b, i) => ({ value: i, label: `${b}时` }));
                currentValue = liushiBranch;
                onChange = (v) => { onLiushiBranchChange?.(Number(v)); onViewChange('liushi'); setPickerOpen(null); };
                break;
            }

            return options.map(opt => (
              <button
                key={opt.value}
                onClick={() => onChange(opt.value)}
                className="block w-full text-left px-3 py-1.5 text-[0.625rem] hover:bg-zw-gold/10 transition-colors"
                style={{ color: opt.value === currentValue ? 'var(--zw-gold)' : 'var(--zw-text-secondary)' }}
              >
                {opt.label}
              </button>
            ));
          })()}
        </div>
      )}
    </div>
  );
}

function PickerButton({
  onToggle, active, onActivate, label,
}: {
  onToggle: () => void;
  active: boolean;
  onActivate: () => void;
  label: string;
}) {
  const btnBase = 'text-[0.625rem] py-1 px-1.5 rounded transition-all duration-150 font-medium shrink-0 flex items-center gap-0.5';
  const btnActive = 'bg-zw-gold/10 text-zw-gold border border-zw-gold/25';
  const btnInactive = 'text-zw-text-tertiary border border-transparent hover:text-zw-text-secondary';

  return (
    <button
      onClick={onActivate}
      className={`${btnBase} ${active ? btnActive : btnInactive}`}
      title="点击切换视图，再次点击选择值"
    >
      {label}
      <span
        className="text-[0.4375rem] leading-none cursor-pointer p-0.5 hover:text-zw-gold"
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        style={{ color: active ? 'var(--zw-gold)' : 'var(--zw-text-tertiary)' }}
      >
        ▾
      </span>
    </button>
  );
}