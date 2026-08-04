import { useState, useEffect, useRef } from 'react';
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

  const maleBoardRef = useRef<HTMLDivElement>(null);
  const femaleBoardRef = useRef<HTMLDivElement>(null);
  // 两盘命局摘要内容高度（取最大值）：两盘摘要卡等高 → 四柱方阵/五行力量/大运逐段对齐，且无固定过大值造成的卡内空白
  const [summaryH, setSummaryH] = useState(0);

  useEffect(() => {
    const measure = () => {
      const male = maleBoardRef.current?.querySelector('[data-summary-card]') as HTMLElement | null;
      const female = femaleBoardRef.current?.querySelector('[data-summary-card]') as HTMLElement | null;
      let maxH = 0;
      if (male) maxH = Math.max(maxH, male.scrollHeight);
      if (female) maxH = Math.max(maxH, female.scrollHeight);
      if (maxH > 0) setSummaryH(maxH);
    };
    // 等渲染与布局完成后再测量
    const id = requestAnimationFrame(() => requestAnimationFrame(measure));
    return () => cancelAnimationFrame(id);
  }, [report]);

  return (
    <div className="space-y-2">
      {/* 两盘等高：items-stretch + fillHeight 使乾造/坤造卡片底部对齐（内容不同时中间区块弹性填充） */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 items-stretch">
        <div ref={maleBoardRef} className="flex flex-col">
          <div className=" text-[0.6875rem] font-medium text-zw-text-primary mb-1 text-center">乾造（男命）</div>
          <BaziChartBoard chart={report.maleChart} fillHeight summaryHeight={summaryH} />
        </div>
        <div ref={femaleBoardRef} className="flex flex-col">
          <div className=" text-[0.6875rem] font-medium text-zw-text-primary mb-1 text-center">坤造（女命）</div>
          <BaziChartBoard chart={report.femaleChart} fillHeight summaryHeight={summaryH} />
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
