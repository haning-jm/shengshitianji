/**
 * 子平八字 AI 解读组件（对齐网页端）
 *
 * 封装 AIChat，传入八字命盘数据和解读方式。
 */
import { useMemo } from 'react';
import { AIChat, type InterpretPayload } from '@/shared/components/AIChat';
import { generateBaziInterpretation } from '@/core/bazi/interpretation-text';
import type { BaziChart } from '@/core/bazi';

export interface BaziAIChatProps {
  chart: BaziChart | null;
}

export function BaziAIChat({ chart }: BaziAIChatProps) {
  const buildPayload = useMemo(() => {
    if (!chart) return () => null;
    return (question: string): InterpretPayload => {
      const text = generateBaziInterpretation(chart, question);
      return { payload: { text }, question };
    };
  }, [chart]);

  const refreshKey = useMemo(() => {
    if (!chart) return 0;
    return `${chart.birthInfo.year}-${chart.birthInfo.month}-${chart.birthInfo.day}-${chart.birthInfo.hour}`;
  }, [chart]);

  return (
    <AIChat
      dataReady={!!chart}
      emptyTitle="子平八字待排盘"
      emptyDescription="输入生辰后，将依据四柱、格局、用神与大运流年铁口直断。"
      buildPayload={buildPayload}
      interpretType="bazi"
      refreshKey={refreshKey}
      placeholder={
        <div className="text-center py-6">
          <div className="text-3xl mb-2 text-zw-gold/30">✦</div>
          <p className="text-xs text-zw-text-secondary mb-1">子平八字断命</p>
          <p className="text-xs leading-relaxed text-zw-text-tertiary max-w-sm mx-auto">
            子平八字以日主为核心，格局用神为枢要。
            <br />
            依《渊海子平》《滴天髓》《子平真诠》《穷通宝典》铁口直断。
            <br />
            涵盖：日主强弱 · 格局用神 · 大运流年 · 婚姻财运事业六亲健康。
          </p>
        </div>
      }
    />
  );
}
