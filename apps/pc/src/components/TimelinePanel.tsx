import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { ZiweiChart } from '@/core/ziwei/types';
import { BRANCHES, STEMS } from '@/core/ziwei/constants';

export type TimelineView = 'mingpan' | 'daxian' | 'liunian' | 'liuyue' | 'liuri' | 'liushi';

interface TimelinePanelProps {
  chart: ZiweiChart;
  view: TimelineView;
  liunianYear: number;
  liuyueMonth: number;
  liuriDay: number;
  liushiBranch: number;
  onViewChange: (view: TimelineView) => void;
  onLiunianYearChange: (year: number) => void;
  onLiuyueMonthChange: (month: number) => void;
  onLiuriDayChange: (day: number) => void;
  onLiushiBranchChange: (branch: number) => void;
}

const SHICHEN_LABELS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const LIUYUE_LABELS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const LIURI_LABELS = Array.from({ length: 30 }, (_, i) => `初${i + 1}`);

export default function TimelinePanel({
  chart,
  view,
  liunianYear,
  liuyueMonth,
  liuriDay,
  liushiBranch,
  onViewChange,
  onLiunianYearChange,
  onLiuyueMonthChange,
  onLiuriDayChange,
  onLiushiBranchChange,
}: TimelinePanelProps) {
  const currentYear = new Date().getFullYear();

  const tabs: { key: TimelineView; label: string }[] = [
    { key: 'mingpan', label: '本命' },
    { key: 'daxian', label: '大限' },
    { key: 'liunian', label: '流年' },
    { key: 'liuyue', label: '流月' },
    { key: 'liuri', label: '流日' },
    { key: 'liushi', label: '流时' },
  ];

  const daxianItems = useMemo(
    () =>
      chart.daXians.map((dx, i) => ({
        index: i,
        startAge: dx.startAge,
        endAge: dx.endAge,
        palaceName: dx.palaceName,
        branch: dx.palaceBranch,
        stemIndex: chart.palaces.find((p) => p.branch === dx.palaceBranch)?.stem ?? 0,
        isCurrent: i === chart.currentDaXianIndex,
      })),
    [chart.daXians, chart.currentDaXianIndex]
  );

  const liunianItems = useMemo(() => {
    const start = currentYear - 3;
    return Array.from({ length: 7 }, (_, i) => {
      const year = start + i;
      const stemIndex = ((year - 4) % 10 + 10) % 10;
      const branchIndex = ((year - 4) % 12 + 12) % 12;
      const age = year - chart.birthInfo.year;
      return { year, stemIndex, branchIndex, age, isCurrent: year === currentYear };
    });
  }, [chart.birthInfo.year, currentYear]);

  return (
    <div className="h-full flex flex-col rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden">
      {/* 顶部 tab */}
      <div className="flex-shrink-0 grid grid-cols-6 border-b border-zw-border">
        {tabs.map((t) => {
          const active = view === t.key;
          return (
            <button
              key={t.key}
              onClick={() => onViewChange(t.key)}
              className={`py-2.5 text-[11px] font-medium transition-all ${
                active
                  ? 'bg-zw-gold/10 text-zw-gold border-b-2 border-zw-gold'
                  : 'text-zw-text-tertiary hover:text-zw-text-primary'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* 本命：只显示提示 */}
        {view === 'mingpan' && (
          <div className="text-center py-8 text-zw-text-tertiary text-xs">
            <div className="text-2xl mb-2 opacity-20">☯</div>
            当前显示本命盘
          </div>
        )}

        {/* 大限 */}
        {view === 'daxian' && (
          <TimelineSection title="大限" subtitle="金色为当前大限，点击切换">
            <div className="grid grid-cols-2 gap-2">
              {daxianItems.map((item) => (
                <button
                  key={item.index}
                  onClick={() => onViewChange('daxian')}
                  className={`rounded-lg border p-2 text-left transition-all ${
                    item.isCurrent
                      ? 'border-zw-gold bg-zw-gold/10'
                      : 'border-zw-border hover:border-zw-gold/40'
                  }`}
                >
                  <div className={`text-[10px] ${item.isCurrent ? 'text-zw-gold' : 'text-zw-text-tertiary'}`}>
                    {item.startAge}–{item.endAge}岁
                  </div>
                  <div className="text-[11px] font-medium text-zw-text-primary mt-0.5">
                    {STEMS[item.stemIndex]}{BRANCHES[item.branch]} {item.palaceName.replace('宫', '')}
                  </div>
                </button>
              ))}
            </div>
          </TimelineSection>
        )}

        {/* 流年 */}
        {view === 'liunian' && (
          <TimelineSection title="流年" subtitle="紫色为当前流年，点击任一年切换">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {liunianItems.map((item) => (
                <button
                  key={item.year}
                  onClick={() => onLiunianYearChange(item.year)}
                  className={`flex-shrink-0 w-16 rounded-lg border p-2 text-center transition-all ${
                    item.isCurrent
                      ? 'border-zw-accent bg-zw-accent/10'
                      : 'border-zw-border hover:border-zw-accent/40'
                  }`}
                >
                  <div className={`text-[10px] ${item.isCurrent ? 'text-zw-accent' : 'text-zw-text-tertiary'}`}>
                    {item.year}
                  </div>
                  <div className="text-[9px] text-zw-text-secondary mt-0.5">{item.age}岁</div>
                  <div className="text-[11px] font-medium text-zw-text-primary mt-0.5">
                    {STEMS[item.stemIndex]}{BRANCHES[item.branchIndex]}
                  </div>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-center gap-2 mt-2">
              <button
                onClick={() => onLiunianYearChange(liunianYear - 1)}
                className="px-2 py-1 rounded text-[10px] border border-zw-border text-zw-text-secondary hover:border-zw-gold/40"
              >
                上一年
              </button>
              <span className="text-xs text-zw-text-primary font-mono min-w-[48px] text-center">{liunianYear}</span>
              <button
                onClick={() => onLiunianYearChange(liunianYear + 1)}
                className="px-2 py-1 rounded text-[10px] border border-zw-border text-zw-text-secondary hover:border-zw-gold/40"
              >
                下一年
              </button>
            </div>
          </TimelineSection>
        )}

        {/* 流月 */}
        {view === 'liuyue' && (
          <TimelineSection title="流月" subtitle="点击切换月份">
            <div className="grid grid-cols-4 gap-2">
              {LIUYUE_LABELS.map((label, i) => {
                const month = i + 1;
                const active = liuyueMonth === month;
                return (
                  <button
                    key={month}
                    onClick={() => onLiuyueMonthChange(month)}
                    className={`py-1.5 rounded-lg border text-[11px] transition-all ${
                      active
                        ? 'border-zw-gold bg-zw-gold/10 text-zw-gold'
                        : 'border-zw-border text-zw-text-secondary hover:border-zw-gold/40'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </TimelineSection>
        )}

        {/* 流日 */}
        {view === 'liuri' && (
          <TimelineSection title="流日" subtitle="点击切换日期">
            <div className="grid grid-cols-5 gap-1.5">
              {LIURI_LABELS.map((label, i) => {
                const day = i + 1;
                const active = liuriDay === day;
                return (
                  <button
                    key={day}
                    onClick={() => onLiuriDayChange(day)}
                    className={`py-1.5 rounded-lg border text-[10px] transition-all ${
                      active
                        ? 'border-zw-gold bg-zw-gold/10 text-zw-gold'
                        : 'border-zw-border text-zw-text-secondary hover:border-zw-gold/40'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </TimelineSection>
        )}

        {/* 流时 */}
        {view === 'liushi' && (
          <TimelineSection title="流时" subtitle="点击切换时辰">
            <div className="grid grid-cols-4 gap-2">
              {SHICHEN_LABELS.map((label, i) => {
                const active = liushiBranch === i;
                return (
                  <button
                    key={i}
                    onClick={() => onLiushiBranchChange(i)}
                    className={`py-1.5 rounded-lg border text-[11px] transition-all ${
                      active
                        ? 'border-zw-gold bg-zw-gold/10 text-zw-gold'
                        : 'border-zw-border text-zw-text-secondary hover:border-zw-gold/40'
                    }`}
                  >
                    {label}时
                  </button>
                );
              })}
            </div>
          </TimelineSection>
        )}
      </div>
    </div>
  );
}

function TimelineSection({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
      <div className="text-[10px] tracking-widest mb-2 flex items-center gap-2 text-zw-text-tertiary">
        <span className="text-zw-gold/60">◉</span>
        {title}
        {subtitle && <span className="text-[9px] opacity-60 ml-auto">{subtitle}</span>}
      </div>
      {children}
    </motion.div>
  );
}
