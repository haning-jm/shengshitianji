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

// 流年选项区间：年份区间在组件内每次渲染基于当前系统时间生成，
// 避免模块加载时固化 currentYear 导致跨年后新一年不在可选区间内。
// 121 项区间（当年 ±60）与紫微 120 年大限范围对应。
const YEAR_RANGE = 60;
const YEAR_COUNT = 121;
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

  // 每次渲染基于当前系统时间生成，跨年后自动包含新一年（如 2027-01-01 打开时区间为 1967~2087）
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: YEAR_COUNT }, (_, i) => currentYear - YEAR_RANGE + i);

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

        {/* 大限 */}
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
          label="流年"
          value={`${liunianYear}年`}
          open={pickerOpen === 'liunian'}
          pickerRef={pickerRef}
        >
          {yearOptions.map(y => (
            <DropdownItem
              key={y}
              active={y === liunianYear}
              onClick={() => { onYearChange(y); onViewChange('liunian'); setPickerOpen(null); }}
            >
              {y}年
            </DropdownItem>
          ))}
        </PickerButton>

        {/* 流月 */}
        <PickerButton
          onToggle={() => setPickerOpen(pickerOpen === 'liuyue' ? null : 'liuyue')}
          active={view === 'liuyue'}
          onActivate={() => handleViewClick('liuyue')}
          label="流月"
          value={`${liuyueMonth ?? 1}月`}
          open={pickerOpen === 'liuyue'}
          pickerRef={pickerRef}
        >
          {MONTH_OPTIONS.map(m => (
            <DropdownItem
              key={m}
              active={m === liuyueMonth}
              onClick={() => { onLiuyueMonthChange?.(m); onViewChange('liuyue'); setPickerOpen(null); }}
            >
              {m}月
            </DropdownItem>
          ))}
        </PickerButton>

        {/* 流日 */}
        <PickerButton
          onToggle={() => setPickerOpen(pickerOpen === 'liuri' ? null : 'liuri')}
          active={view === 'liuri'}
          onActivate={() => handleViewClick('liuri')}
          label="流日"
          value={`${liuriDay ?? 1}日`}
          open={pickerOpen === 'liuri'}
          pickerRef={pickerRef}
        >
          {DAY_OPTIONS.map(d => (
            <DropdownItem
              key={d}
              active={d === liuriDay}
              onClick={() => { onLiuriDayChange?.(d); onViewChange('liuri'); setPickerOpen(null); }}
            >
              {d}日
            </DropdownItem>
          ))}
        </PickerButton>

        {/* 流时 */}
        <PickerButton
          onToggle={() => setPickerOpen(pickerOpen === 'liushi' ? null : 'liushi')}
          active={view === 'liushi'}
          onActivate={() => handleViewClick('liushi')}
          label="流时"
          value={`${BRANCHES[liushiBranch] ?? ''}时`}
          open={pickerOpen === 'liushi'}
          pickerRef={pickerRef}
        >
          {BRANCHES.map((b, i) => (
            <DropdownItem
              key={i}
              active={i === liushiBranch}
              onClick={() => { onLiushiBranchChange?.(i); onViewChange('liushi'); setPickerOpen(null); }}
            >
              {b}时
            </DropdownItem>
          ))}
        </PickerButton>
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
    </div>
  );
}

function PickerButton({
  onToggle, active, onActivate, label, value, open, pickerRef, children,
}: {
  onToggle: () => void;
  active: boolean;
  onActivate: () => void;
  label: string;
  value?: string;
  open: boolean;
  pickerRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}) {
  const btnBase = 'text-[0.625rem] py-1 px-1.5 rounded transition-all duration-150 font-medium shrink-0 flex items-center gap-0.5';
  const btnActive = 'bg-zw-gold/10 text-zw-gold border border-zw-gold/25';
  const btnInactive = 'text-zw-text-tertiary border border-transparent hover:text-zw-text-secondary';

  return (
    <div ref={open ? pickerRef : undefined} className="relative">
      <button
        onClick={onActivate}
        className={`${btnBase} ${active ? btnActive : btnInactive}`}
        title="点击切换视图，再次点击选择值"
      >
        {label}
        {value && <span className={active ? 'text-zw-gold' : 'text-zw-text-secondary'}>{value}</span>}
        <span
          className="text-[0.4375rem] leading-none cursor-pointer p-0.5 hover:text-zw-gold"
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          style={{ color: active ? 'var(--zw-gold)' : 'var(--zw-text-tertiary)' }}
        >
          ▾
        </span>
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-40 bg-zw-bg-secondary border border-zw-border rounded-lg shadow-lg max-h-40 overflow-y-auto"
          style={{ minWidth: 80 }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function DropdownItem({
  active, onClick, children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const itemRef = useRef<HTMLButtonElement | null>(null);
  // 下拉打开（条件渲染挂载）时，自动滚动到当前选中项，避免长列表（如 121 个年份）看不到选中值
  useEffect(() => {
    if (active && itemRef.current) {
      itemRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [active]);

  return (
    <button
      ref={itemRef}
      onClick={onClick}
      className="block w-full text-left px-3 py-1.5 text-[0.625rem] hover:bg-zw-gold/10 transition-colors"
      style={{ color: active ? 'var(--zw-gold)' : 'var(--zw-text-secondary)' }}
    >
      {children}
    </button>
  );
}
