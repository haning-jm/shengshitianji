import { forwardRef, useCallback } from 'react';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import { generateLiuyaoSummary } from '@/liuyao/core/liuyao-summary';
import { AIChat, type AIChatHandle, type InterpretPayload } from '@/shared/components/AIChat';

interface LiuyaoAIChatProps {
  onQuotaChanged?: () => void;
}

export const LiuyaoAIChat = forwardRef<AIChatHandle, LiuyaoAIChatProps>(function LiuyaoAIChat(
  { onQuotaChanged },
  ref,
) {
  const mainDiagram = useHexagramStore((s) => s.mainDiagram);

  const buildPayload = useCallback(
    (question: string): InterpretPayload | null => {
      const state = useHexagramStore.getState();
      if (!state.mainDiagram) return null;
      return {
        payload: { text: generateLiuyaoSummary(state, question) },
        question,
      };
    },
    [],
  );

  const placeholder = (
    <div className="space-y-3 py-2">
      {/* 流派介绍 */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-1 h-3.5 bg-zw-gold rounded-full" />
          <span className="text-xs font-bold text-zw-gold">纳甲六爻 · 依托《增删卜易》《卜筮正宗》</span>
        </div>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>以京房纳甲法为根本，铜钱摇卦定爻象；</p>
          <p>讲究「无事不占、不动不占、无异象不占」；</p>
          <p>重视用神选取与日辰冲合，六亲生克断吉凶应期。</p>
        </div>
      </div>

      {/* 起卦方式 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">起卦方式 · 三枚铜钱摇卦</p>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>双手合扣三枚铜钱，心念专一，摇六次成卦。</p>
          <p><span className="text-zw-text-primary font-medium">三背：</span>老阳（动爻 ●）</p>
          <p><span className="text-zw-text-primary font-medium">两背一正：</span>少阴</p>
          <p><span className="text-zw-text-primary font-medium">一背两正：</span>少阳</p>
          <p><span className="text-zw-text-primary font-medium">三正：</span>老阴（动爻 ○）</p>
        </div>
      </div>

      {/* 断卦体系 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">断卦体系</p>
        <div className="space-y-0.5 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p><span className="text-zw-text-primary font-medium">世应定位：</span>确定卦身与应爻位置</p>
          <p><span className="text-zw-text-primary font-medium">用神选取：</span>按所测事项定六亲用神</p>
          <p><span className="text-zw-text-primary font-medium">六亲生克：</span>父母、兄弟、子孙、妻财、官鬼</p>
          <p><span className="text-zw-text-primary font-medium">六神佐断：</span>青龙、朱雀、勾陈、腾蛇、白虎、玄武</p>
          <p><span className="text-zw-text-primary font-medium">日辰冲合：</span>日建为六爻之主宰，定旺衰与应期</p>
        </div>
      </div>
    </div>
  );

  return (
    <AIChat
      ref={ref}
      dataReady={!!mainDiagram}
      emptyTitle="六爻待起卦"
      emptyDescription="起卦后  将依据卦象、用神与六亲生克，逐爻解析吉凶与应期。"
      buildPayload={buildPayload}
      interpretType="liuyao"
      onQuotaChanged={onQuotaChanged}
      refreshKey={mainDiagram}
      placeholder={placeholder}
      hideQuestionInput
    />
  );
});