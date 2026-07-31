import { useCallback } from 'react';
import type { BaziChart } from '@/shared/bazi/types';
import { generateBaziInterpretation } from '@/shared/bazi/interpretation-generator';
import { AIChat, type InterpretPayload } from '@/shared/components/AIChat';

interface BaziAIChatProps {
  chart?: BaziChart | null;
  onQuotaChanged?: () => void;
}

export function BaziAIChat({ chart, onQuotaChanged }: BaziAIChatProps) {
  const buildPayload = useCallback(
    (question: string): InterpretPayload | null => {
      if (!chart) return null;
      return {
        payload: { text: generateBaziInterpretation(chart, question) },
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
          <span className="text-xs font-bold text-zw-gold">子平八字 · 依托《渊海子平》《滴天髓》</span>
        </div>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>以徐子平一脉四柱预测为根本，依据出生时间排定八字；</p>
          <p>讲究「日主强弱、格局用神、大运流年」三者并重；</p>
          <p>重视月令提纲与十神配六亲，神煞辅断吉凶应期。</p>
        </div>
      </div>

      {/* 排盘方式 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">排盘方式</p>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>输入出生年月日时，自动排定四柱八字：</p>
          <p><span className="text-zw-text-primary font-medium">四柱：</span>年柱、月柱、日柱、时柱</p>
          <p><span className="text-zw-text-primary font-medium">大运：</span>以月柱起运，阳男阴女顺排，阴男阳女逆排</p>
          <p><span className="text-zw-text-primary font-medium">十神：</span>比肩、劫财、食神、伤官、偏财、正财、七杀、正官、偏印、正印</p>
        </div>
      </div>

      {/* 断卦体系 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">断卦体系</p>
        <div className="space-y-0.5 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p><span className="text-zw-text-primary font-medium">日主强弱：</span>以日干为身，月令为提纲定旺衰</p>
          <p><span className="text-zw-text-primary font-medium">格局用神：</span>正格、变格、从格、化格</p>
          <p><span className="text-zw-text-primary font-medium">大运流年：</span>十年一运，流年太岁引动</p>
          <p><span className="text-zw-text-primary font-medium">十神六亲：</span>财官印食比，定六亲缘分</p>
          <p><span className="text-zw-text-primary font-medium">神煞辅断：</span>天乙、文昌、驿马、桃花、华盖</p>
        </div>
      </div>
    </div>
  );

  return (
    <AIChat
      dataReady={!!chart}
      emptyTitle="子平八字待排盘"
      emptyDescription="输入生辰后，将依据四柱、格局、用神与大运流年铁口直断。"
      buildPayload={buildPayload}
      interpretType="bazi"
      onQuotaChanged={onQuotaChanged}
      refreshKey={chart}
      placeholder={placeholder}
    />
  );
}