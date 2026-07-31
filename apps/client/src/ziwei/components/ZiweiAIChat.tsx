import { useCallback } from 'react';
import type { ZiweiChart } from '@/ziwei/core/types';
import { generateZiweiInterpretation } from '@/ziwei/core/ziwei-interpretation';
import { AIChat, type InterpretPayload } from '@/shared/components/AIChat';

interface ZiweiAIChatProps {
  chart?: ZiweiChart | null;
  onQuotaChanged?: () => void;
}

export function ZiweiAIChat({ chart, onQuotaChanged }: ZiweiAIChatProps) {
  const buildPayload = useCallback(
    (question: string): InterpretPayload | null => {
      if (!chart) return null;
      return {
        payload: { text: generateZiweiInterpretation(chart, question) },
        question,
      };
    },
    [chart],
  );

  const placeholder = (
    <div className="space-y-3 py-2">
      {/* 流派介绍 */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-1 h-3.5 bg-zw-gold rounded-full" />
          <span className="text-xs font-bold text-zw-gold">紫微斗数 · 倪海厦体系（三合派）</span>
        </div>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>以陈希夷一脉紫微斗数为根本，依据出生时间排定命盘；</p>
          <p>十二宫位定人生格局，星曜庙旺落陷辨吉凶；</p>
          <p>三方四正会照为核心，大限流年推运，四化飞星引动。</p>
        </div>
      </div>

      {/* 排盘方式 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">排盘方式</p>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>输入出生年月日时，自动排定命盘：</p>
          <p><span className="text-zw-text-primary font-medium">十二宫位：</span>命宫、兄弟、夫妻、子女、财帛、疾厄、迁移、奴仆、官禄、田宅、福德、父母</p>
          <p><span className="text-zw-text-primary font-medium">十四主星：</span>紫微、天机、太阳、武曲、天同、廉贞、天府、太阴、贪狼、巨门、天相、天梁、七杀、破军</p>
        </div>
      </div>

      {/* 断卦体系 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">断卦体系</p>
        <div className="space-y-0.5 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p><span className="text-zw-text-primary font-medium">星曜庙旺：</span>主星入庙为旺，落陷为衰</p>
          <p><span className="text-zw-text-primary font-medium">三方四正：</span>本宫、对宫、三合宫会照定格局</p>
          <p><span className="text-zw-text-primary font-medium">大限流年：</span>十年大运与流年走势</p>
          <p><span className="text-zw-text-primary font-medium">四化飞星：</span>化禄、化权、化科、化忌引动</p>
        </div>
      </div>
    </div>
  );

  return (
    <AIChat
      dataReady={!!chart}
      emptyTitle="紫微待排盘"
      emptyDescription="输入生辰后  将依据命盘结构铁口直断。"
      buildPayload={buildPayload}
      interpretType="ziwei"
      onQuotaChanged={onQuotaChanged}
      refreshKey={chart}
      placeholder={placeholder}
    />
  );
}
