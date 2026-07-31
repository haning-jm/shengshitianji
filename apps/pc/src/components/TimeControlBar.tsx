import TimeNav, { type TimeView } from './TimeNav';
import type { ZiweiChart } from '../core/ziwei/types';

interface TimeControlBarProps {
  chart: ZiweiChart;
  timeView: TimeView;
  daXianIndex?: number;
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

export function TimeControlBar(props: TimeControlBarProps) {
  return (
    <div className="rounded-lg border border-zw-border bg-zw-bg-secondary p-1.5 shrink-0">
      <TimeNav
        {...props}
        view={props.timeView}
        currentDaXianIndex={props.daXianIndex ?? props.chart.currentDaXianIndex}
      />
    </div>
  );
}
