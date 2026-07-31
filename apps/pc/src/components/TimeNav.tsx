import { motion } from 'framer-motion';
import { SI_HUA_TABLE, BRANCHES } from '@/core/ziwei/constants';
import type { ZiweiChart, TimeView } from '@/core/ziwei/types';

// TimeView 已迁移至 @/core/ziwei/types，此处 re-export 以保持现有 import 兼容
export type { TimeView } from '@/core/ziwei/types';

interface TimeNavProps {
  chart: ZiweiChart;
  view: TimeView;
  currentDaXianIndex?: number;
  liunianYear: number;
  liuyueMonth?: number;
  liuriDay?: number;
  liushiBranch?: number;
  onViewChange: (view: TimeView) => void;
  onDaXianIndexChange?: (index: number) => void;
  onYearChange: (year: number) => void;
  onLiuyueMonthChange?: (month: number) => void;
  onLiuriDayChange?: (day: number) => void;
  onLiushiBranchChange?: (branch: number) => void;
}

/** 由年份计算天干索引 (0-9) */
export function getYearStemIndex(year: number): number {
  return ((year - 4) % 10 + 10) % 10;
}

/** 根据天干索引返回四化映射：starName → SiHua */
export function buildSiHuaOverlay(stemIndex: number): Record<string, string> {
  const stars = SI_HUA_TABLE[stemIndex];
  if (!stars) return {};
  return {
    [stars[0]]: '禄',
    [stars[1]]: '权',
    [stars[2]]: '科',
    [stars[3]]: '忌',
  };
}

const SIHUA_COLORS: Record<string, string> = {
  '禄': 'var(--zw-success)',
  '权': 'var(--zw-info)',
  '科': 'var(--zw-warning)',
  '忌': 'var(--zw-danger)',
};

export default function TimeNav({
  chart,
  view,
  currentDaXianIndex = chart.currentDaXianIndex,
  liunianYear,
  liuyueMonth = 1,
  liuriDay = 1,
  liushiBranch = 0,
  onViewChange,
  onDaXianIndexChange,
  onYearChange,
  onLiuyueMonthChange,
  onLiuriDayChange,
  onLiushiBranchChange,
}: TimeNavProps) {
  // 计算当前叠加四化信息
  const getOverlayInfo = (): { stemName: string; overlay: Record<string, string>; label: string } | null => {
    if (view === 'mingpan') return null;

    // 运限盘直接使用 iztro 返回的运限天干和标签
    // P3-6：view !== 'mingpan' 时 chart.scopeInfo 必然存在
    if (chart.scopeInfo) {
      return {
        stemName: chart.scopeInfo.stemName,
        overlay: buildSiHuaOverlay(chart.scopeInfo.stemIndex),
        label: chart.scopeInfo.label,
      };
    }

    return null;
  };

  const overlayInfo = getOverlayInfo();

  // 大限下拉选项
  const daXianOptions = chart.daXians.map((dx, i) => ({
    value: i,
    label: `${dx.startAge}–${dx.endAge}岁`,
  }));

  // 流年下拉选项：前后 60 年
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 121 }, (_, i) => currentYear - 60 + i);

  return (
    <div>
      {/* Tab 行：本命 / 大限 / 流年 / 流月 / 流日 / 流时 */}
      <div
        className="grid grid-cols-6 rounded-lg p-0.5 gap-0.5"
        style={{ background: 'var(--zw-bg-secondary)', border: '1px solid var(--zw-border)' }}
      >
        {/* 本命 */}
        <TabButton active={view === 'mingpan'} onClick={() => onViewChange('mingpan')}>
          本命
        </TabButton>

        {/* 大限 */}
        <SelectTab
          active={view === 'daxian'}
          label="大限"
          value={currentDaXianIndex}
          options={daXianOptions}
          onActivate={() => onViewChange('daxian')}
          onChange={(i) => { onDaXianIndexChange?.(Number(i)); onViewChange('daxian'); }}
        />

        {/* 流年 */}
        <SelectTab
          active={view === 'liunian'}
          label="流年"
          value={liunianYear}
          options={yearOptions.map(y => ({ value: y, label: `${y}年` }))}
          onActivate={() => onViewChange('liunian')}
          onChange={(y) => { onYearChange(Number(y)); onViewChange('liunian'); }}
        />

        {/* 流月 */}
        <SelectTab
          active={view === 'liuyue'}
          label="流月"
          value={liuyueMonth}
          options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `公历${i + 1}月` }))}
          onActivate={() => onViewChange('liuyue')}
          onChange={(m) => { onLiuyueMonthChange?.(Number(m)); onViewChange('liuyue'); }}
        />

        {/* 流日 */}
        <SelectTab
          active={view === 'liuri'}
          label="流日"
          value={liuriDay}
          options={Array.from({ length: 31 }, (_, i) => ({ value: i + 1, label: `${i + 1}日` }))}
          onActivate={() => onViewChange('liuri')}
          onChange={(d) => { onLiuriDayChange?.(Number(d)); onViewChange('liuri'); }}
        />

        {/* 流时 */}
        <SelectTab
          active={view === 'liushi'}
          label="流时"
          value={liushiBranch}
          options={BRANCHES.map((b, i) => ({ value: i, label: `${b}时` }))}
          onActivate={() => onViewChange('liushi')}
          onChange={(b) => { onLiushiBranchChange?.(Number(b)); onViewChange('liushi'); }}
        />
      </div>

      {/* 叠加四化说明行 */}
      {overlayInfo && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex items-center gap-2 mt-1.5 px-1 flex-wrap"
        >
          <span className="text-[9px]" style={{ color: 'var(--zw-text-tertiary)' }}>
            {overlayInfo.label} · {overlayInfo.stemName}干四化：
          </span>
          {(['禄', '权', '科', '忌'] as const).map(sh => {
            const starName = Object.keys(overlayInfo.overlay).find(k => overlayInfo.overlay[k] === sh);
            if (!starName) return null;
            return (
              <span key={sh} className="text-[9px] font-medium" style={{ color: SIHUA_COLORS[sh] }}>
                {starName}化{sh}
              </span>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="py-1 text-[10px] font-medium rounded-md transition-all duration-200"
      style={{
        background: active ? 'var(--zw-gold-soft)' : 'transparent',
        color: active ? 'var(--zw-gold)' : 'var(--zw-text-tertiary)',
        border: active ? '1px solid var(--zw-gold-border-soft)' : '1px solid transparent',
      }}
    >
      {children}
    </button>
  );
}

function SelectTab({
  active,
  label,
  value,
  options,
  onActivate,
  onChange,
}: {
  active: boolean;
  label: string;
  value: string | number;
  options: { value: string | number; label: string }[];
  onActivate: () => void;
  onChange: (value: string | number) => void;
}) {
  return (
    <button
      onClick={onActivate}
      className="relative flex flex-col items-center justify-center py-0.5 rounded-md transition-all duration-200"
      style={{
        background: active ? 'var(--zw-gold-soft)' : 'transparent',
        border: active ? '1px solid var(--zw-gold-border-soft)' : '1px solid transparent',
      }}
    >
      <span className="text-[9px] leading-tight" style={{ color: active ? 'var(--zw-gold)' : 'var(--zw-text-tertiary)' }}>
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => { e.stopPropagation(); onChange(e.target.value); }}
        onClick={(e) => { e.stopPropagation(); onActivate(); }}
        className="text-[10px] font-mono leading-tight bg-transparent outline-none cursor-pointer text-center"
        style={{ color: active ? 'var(--zw-gold)' : 'var(--zw-text-secondary)', maxWidth: '100%' }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </button>
  );
}
