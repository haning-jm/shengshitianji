import { useCallback } from 'react';
import type { ProfessionalHehunReport } from '@/hehun/core';
import { AIChat, type InterpretPayload } from '@/shared/components/AIChat';

interface HehunAIChatProps {
  report?: ProfessionalHehunReport | null;
  onQuotaChanged?: () => void;
}

export function HehunAIChat({ report, onQuotaChanged }: HehunAIChatProps) {
  const buildPayload = useCallback(
    (question: string): InterpretPayload | null => {
      if (!report) return null;
      return { payload: { report }, question };
    },
    [report],
  );

  const placeholder = (
    <div className="space-y-3 py-2">
      {/* 流派介绍 */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-1 h-3.5 bg-zw-gold rounded-full" />
          <span className="text-xs font-bold text-zw-gold">男女合婚 · 依托《渊海子平》《三命通会》</span>
        </div>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>以徐子平四柱合婚法为根本，男女八字并排对照；</p>
          <p>讲究「喜用互补、大运同步、生肖冲合、日主关系」四者并重；</p>
          <p>重视日干五行使神参断，神煞辅断吉凶应期。</p>
        </div>
      </div>

      {/* 排盘方式 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">排盘方式</p>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>输入男女双方出生年月日时，自动排定双方四柱并合参：</p>
          <p><span className="text-zw-text-primary font-medium">四柱配合：</span>年柱根基、日柱夫妻宫、时柱子嗣宫</p>
          <p><span className="text-zw-text-primary font-medium">喜用互补：</span>一方忌神恰为另一方用神，大吉之配</p>
          <p><span className="text-zw-text-primary font-medium">大运同步：</span>双方大运吉凶走势是否同步呼应</p>
        </div>
      </div>

      {/* 断卦体系 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">断卦体系</p>
        <div className="space-y-0.5 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p><span className="text-zw-text-primary font-medium">生肖冲合：</span>年支六合、三合、六冲、相害、相刑</p>
          <p><span className="text-zw-text-primary font-medium">日主关系：</span>日干相生相克、天干五合</p>
          <p><span className="text-zw-text-primary font-medium">喜用神参断：</span>双方用神是否互补互利</p>
          <p><span className="text-zw-text-primary font-medium">大运流年：</span>双方运程吉凶是否同步</p>
          <p><span className="text-zw-text-primary font-medium">神煞辅断：</span>桃花、红艳、孤辰、寡宿</p>
        </div>
      </div>
    </div>
  );

  return (
    <AIChat
      dataReady={!!report}
      emptyTitle="合婚待排盘"
      emptyDescription="输入男女双方生辰后， 将依据四柱配合、喜用神与大运同步铁口直断。"
      buildPayload={buildPayload}
      interpretType="hehun"
      onQuotaChanged={onQuotaChanged}
      refreshKey={report}
      placeholder={placeholder}
    />
  );
}