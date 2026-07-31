import { useState } from 'react';
import type { ProfessionalHehunReport } from '@/hehun/core';
import { BaziChartBoard } from '@/bazi/components/BaziChartBoard';

function extractOverall(summary: string): string {
  const lines = summary.split('\n');
  const idx = lines.findIndex((l) => l.startsWith('三、综合整体判定'));
  return idx >= 0 && idx + 1 < lines.length ? lines[idx + 1].trim() : summary.split('\n')[0] ?? '';
}

export function ProfessionalReport({ report }: { report: ProfessionalHehunReport }) {
  const [expanded, setExpanded] = useState(false);
  const overall = extractOverall(report.judgment.summary);

  return (
    <div className="space-y-2">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', alignItems: 'start' }}>
        <div>
          <div className=" text-[0.6875rem] font-medium text-zw-text-primary mb-1 text-center">乾造（男命）</div>
          <BaziChartBoard chart={report.maleChart} />
        </div>
        <div>
          <div className=" text-[0.6875rem] font-medium text-zw-text-primary mb-1 text-center">坤造（女命）</div>
          <BaziChartBoard chart={report.femaleChart} />
        </div>
      </div>

      <div className="bg-zw-bg-primary rounded border border-zw-border p-2 space-y-1.5 text-[0.6875rem] ">
        <div className="flex items-center justify-between">
          <div className=" text-[0.6875rem] font-medium text-zw-text-primary">合婚断语</div>
          <button
            onClick={() => setExpanded((v) => !v)}
            className=" text-[0.6875rem] text-zw-accent hover:text-zw-accent/80"
          >
            {expanded ? '收起' : '展开'}
          </button>
        </div>
        <div className="text-zw-text-secondary">
          <span className="text-zw-gold font-medium">综合：</span>
          {overall}
        </div>
        {expanded && (
          <>
            <div className="text-zw-text-secondary whitespace-pre-line">
              {report.judgment.summary}
            </div>
            <div className="text-zw-text-secondary">
              <span className="text-zw-text-tertiary">年柱：</span>
              {report.yearPillar.narrative}
            </div>
            <div className="text-zw-text-secondary">
              <span className="text-zw-text-tertiary">月柱：</span>
              {report.monthPillar.narrative}
            </div>
            <div className="text-zw-text-secondary">
              <span className="text-zw-text-tertiary">日柱：</span>
              {report.dayPillar.narrative}
            </div>
            <div className="text-zw-text-secondary">
              <span className="text-zw-text-tertiary">时柱：</span>
              {report.hourPillar.narrative}
            </div>
            <div className="text-zw-text-secondary">
              <span className="text-zw-text-tertiary">喜用：</span>
              {report.xiyong.narrative}
            </div>
            <div className="text-zw-text-secondary">
              <span className="text-zw-text-tertiary">大运：</span>
              {report.daYun.narrative}
            </div>
            {report.advice.length > 0 && (
              <div className="pt-1.5 border-t border-zw-border">
                <div className="text-zw-text-tertiary mb-0.5">建议：</div>
                <ul className="space-y-0.5 list-disc pl-4 text-zw-text-secondary">
                  {report.advice.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
