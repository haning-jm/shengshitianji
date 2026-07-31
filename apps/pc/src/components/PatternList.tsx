import { useMemo, useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from './layout/icons';
import type { ZiweiChart } from '../core/ziwei/types';
import { detectPatterns, type Pattern } from '../core/ziwei/patterns';
import { useChartStore } from '../store/chartStore';

interface PatternListProps {
  chart?: ZiweiChart;
}

const LEVEL_LABELS: Record<Pattern['level'], string> = {
  excellent: '大吉',
  good: '吉',
  neutral: '平',
  caution: '慎',
};

const LEVEL_STYLE: Record<Pattern['level'], string> = {
  excellent: 'text-zw-gold border-zw-gold/30 bg-zw-gold/10',
  good: 'text-zw-success border-zw-success/30 bg-zw-success/10',
  neutral: 'text-zw-text-secondary border-zw-border bg-zw-bg-tertiary',
  caution: 'text-zw-danger border-zw-danger/30 bg-zw-danger/10',
};

export function PatternList({ chart }: PatternListProps) {
  const storeChart = useChartStore((s) => s.chart);
  const activeChart = chart ?? storeChart;
  const patterns = useMemo(() => (activeChart ? detectPatterns(activeChart) : []), [activeChart]);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  if (!activeChart) {
    return <p className="text-sm text-zw-text-tertiary">请先起盘。</p>;
  }

  if (patterns.length === 0) {
    return <p className="text-sm text-zw-text-tertiary">未识别到明显格局。</p>;
  }

  return (
    <div className="space-y-2">
      {patterns.map((pattern) => {
        const isOpen = open[pattern.name] ?? false;
        return (
          <div
            key={pattern.name}
            className="rounded-lg border border-zw-border bg-zw-bg-primary overflow-hidden"
          >
            <button
              onClick={() => setOpen((prev) => ({ ...prev, [pattern.name]: !isOpen }))}
              className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-zw-bg-secondary transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className={`px-1.5 py-0.5 rounded text-[10px] border ${LEVEL_STYLE[pattern.level]}`}>
                  {LEVEL_LABELS[pattern.level]}
                </span>
                <span className="text-sm font-medium text-zw-text-primary">{pattern.name}</span>
              </div>
              {isOpen ? <ChevronUpIcon className="w-4 h-4 text-zw-text-tertiary" /> : <ChevronDownIcon className="w-4 h-4 text-zw-text-tertiary" />}
            </button>
            {isOpen && (
              <div className="px-3 pb-3 text-xs text-zw-text-secondary space-y-2">
                <p>{pattern.description}</p>
                {pattern.conditions && (
                  <div className="space-y-1">
                    {pattern.conditions.required.length > 0 && (
                      <p><span className="text-zw-gold">必须：</span>{pattern.conditions.required.join('；')}</p>
                    )}
                    {pattern.conditions.bonus && pattern.conditions.bonus.length > 0 && (
                      <p><span className="text-zw-success">加分：</span>{pattern.conditions.bonus.join('；')}</p>
                    )}
                    {pattern.conditions.breaking && pattern.conditions.breaking.length > 0 && (
                      <p><span className="text-zw-danger">破格：</span>{pattern.conditions.breaking.join('；')}</p>
                    )}
                  </div>
                )}
                {pattern.source && (
                  <p className="text-zw-text-tertiary">出处：{pattern.source}</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
