/**
 * 紫微斗数 AI 解读组件（对齐网页端）
 *
 * 封装 AIChat，传入紫微命盘数据和解读方式。
 */
import { useCallback } from 'react';
import { AIChat, type InterpretPayload } from '@/shared/components/AIChat';
import { generateZiweiInterpretation } from '@/core/ziwei/ziwei-interpretation';
import type { ZiweiChart } from '@/core/ziwei/types';

interface ZiweiAIChatProps {
  chart?: ZiweiChart | null;
  onQuotaChanged?: () => void;
}

export function ZiweiAIChat({ chart, onQuotaChanged }: ZiweiAIChatProps) {
  const buildPayload = useCallback(
    (question: string): InterpretPayload | null => {
      if (!chart) return null;
      const text = generateZiweiInterpretation(chart, question);
      return { payload: { text }, question };
    },
    [chart],
  );

  return (
    <AIChat
      dataReady={!!chart}
      emptyTitle="紫微待排盘"
      emptyDescription="输入生辰后，将依据命盘结构铁口直断。"
      buildPayload={buildPayload}
      interpretType="ziwei"
      onQuotaChanged={onQuotaChanged}
      refreshKey={chart}
      placeholder={
        <div className="text-center py-4">
          <div className="text-3xl mb-2 text-zw-gold/30">✦</div>
          <p className="text-xs font-medium text-zw-text-secondary mb-2">紫微斗数 · 倪海厦体系</p>
          <div className="space-y-1.5 text-xs text-zw-text-tertiary max-w-sm mx-auto text-left px-2">
            <p>紫微斗数以命宫为君，身宫为臣，十二宫为天下。紫微在命宫者，为人稳重有威仪，性格独立，志气高远。</p>
            <p className="text-zw-text-tertiary/60 mt-2">排盘方式：生辰八字 + 安命宫/身宫/十二宫 + 安紫微十四主星 + 辅曜杂曜 + 大限流年</p>
            <p className="text-zw-text-tertiary/60">断卦体系：命身宫为先 → 三方四正 → 主星庙旺陷落 → 四化引动 → 大限流年叠加</p>
            <p className="text-zw-text-tertiary/60 mt-1">输入具体问题或留空，将依据命盘结构铁口直断。</p>
          </div>
        </div>
      }
    />
  );
}
