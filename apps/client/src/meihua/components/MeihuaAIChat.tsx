import { forwardRef, useCallback } from 'react';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import type { LunarInfo } from '@/shared/hexagram/types';
import type { MeiHuaInterpretation, MeiHuaResult, MeiHuaMethodId } from '@/meihua/core';
import { AIChat, type AIChatHandle, type InterpretPayload } from '@/shared/components/AIChat';

interface MeihuaAIChatProps {
  onQuotaChanged?: () => void;
}

/** 各起卦方式的介绍文案 */
const METHOD_INTROS: Record<MeiHuaMethodId, { name: string; intro: string }> = {
  'year-month-time': {
    name: '年月日时起卦',
    intro: '以当前时间的农历年支数、月数、日数、时支数自动起卦，无需手动输入。点击"起卦"即成卦。',
  },
  'single-number': {
    name: '单数起卦',
    intro: '输入任意一个正整数，配合当前时辰数起卦。数字为上卦，时辰为下卦。',
  },
  'two-number': {
    name: '两数起卦',
    intro: '输入两个正整数，第一个数为上卦，第二个数为下卦，两数之和取动爻。',
  },
  'three-number': {
    name: '三数起卦',
    intro: '输入三个正整数，第一数为上卦，第二数为下卦，第三数取动爻。',
  },
  'external-object': {
    name: '外物取数',
    intro: '输入页码、车牌号、手机号等数字串，自动提取数字起卦。两个数字按两数法，三个及以上按三数法。',
  },
  'single-character': {
    name: '单字笔画起卦',
    intro: '输入一个汉字，按其笔画数起卦。左半笔画为上卦，右半笔画为下卦，总笔画取动爻。',
  },
  'multi-character': {
    name: '多字分段起卦',
    intro: '输入一段文字，按字数平分起卦。前半字数为上卦，后半字数为下卦，总字数取动爻。',
  },
  'static-object': {
    name: '静物起卦',
    intro: '选择所见的物体类型和所处方位，配合当前时辰起卦。物体为上卦，方位为下卦。',
  },
  'visitor-identity': {
    name: '来人身份起卦',
    intro: '选择来人的身份类型和来时方位，配合当前时辰起卦。身份为上卦，方位为下卦。',
  },
  'sound': {
    name: '声音起卦',
    intro: '输入听到声音的次数，配合当前时辰起卦。声音次数为上卦，时辰为下卦。',
  },
  'color-action': {
    name: '颜色动作起卦',
    intro: '选择所见的颜色和动作，配合当前时辰起卦。颜色为上卦，动作为下卦。',
  },
};

function formatMeihuaInterpretation(result: MeiHuaResult, interp: MeiHuaInterpretation, question?: string, lunarInfo?: LunarInfo | null): string {
  const lines: string[] = [];
  const { hexagramNames, tiGua, yongGua, movingLine, yueLing, wangShuaiInfo } = result;

  if (question?.trim()) {
    lines.push('## 所问之事');
    lines.push(question.trim());
    lines.push('');
  }

  lines.push('## 卦象概要');
  lines.push(`**本卦** ${hexagramNames.benGua} · **互卦** ${hexagramNames.huGua} · **变卦** ${hexagramNames.bianGua}`);
  lines.push(`**体卦** ${tiGua.name}（${tiGua.wuxing}） · **用卦** ${yongGua.name}（${yongGua.wuxing}） · **动爻** 第${movingLine}爻`);
  lines.push(`**月令** ${yueLing}（${wangShuaiInfo.season}）`);
  // 日辰：三要十应之"日应"，当日地支五行旺衰，供 AI 参断
  if (lunarInfo) {
    lines.push(`**日辰** ${lunarInfo.day}（${lunarInfo.dayBranch}日）`);
  }
  lines.push('');

  lines.push('## 体用生克');
  lines.push(`**【${interp.tiYongRelation.relation}】** ${interp.tiYongRelation.judgment}`);
  lines.push('');

  lines.push('## 旺衰修正');
  lines.push(`- 体卦：${interp.wangShuaiAdjustment.tiStatus}`);
  lines.push(`- 用卦：${interp.wangShuaiAdjustment.yongStatus}`);
  lines.push(`**修正结论** ${interp.wangShuaiAdjustment.adjustedJudgment}`);
  lines.push('');

  lines.push('## 互卦分析');
  lines.push(`- 体互：${interp.huGuaAnalysis.tiHuRelation}`);
  lines.push(`- 用互：${interp.huGuaAnalysis.yongHuRelation}`);
  lines.push(`**过程断语** ${interp.huGuaAnalysis.processJudgment}`);
  lines.push('');

  lines.push('## 变卦分析');
  lines.push(`**最终关系** ${interp.bianGuaAnalysis.finalRelation}`);
  lines.push(`**结局断语** ${interp.bianGuaAnalysis.outcomeJudgment}`);
  lines.push(`**应期** ${interp.bianGuaAnalysis.yingQi}`);
  lines.push('');

  lines.push('## 万物类象');
  if (interp.leiXiangReading.tiGuaXiang.length) {
    lines.push(`**体卦类象** ${interp.leiXiangReading.tiGuaXiang.join('、')}`);
  }
  if (interp.leiXiangReading.yongGuaXiang.length) {
    lines.push(`**用卦类象** ${interp.leiXiangReading.yongGuaXiang.join('、')}`);
  }
  if (interp.leiXiangReading.guaNameReading) lines.push(`**卦名直读** ${interp.leiXiangReading.guaNameReading}`);
  if (interp.leiXiangReading.yaoCiReading) lines.push(`**动爻爻辞** ${interp.leiXiangReading.yaoCiReading}`);
  if (interp.leiXiangReading.hexagramXiang) lines.push(`**合卦意象** ${interp.leiXiangReading.hexagramXiang}`);
  lines.push('');

  lines.push('## 综合断语');
  lines.push(interp.comprehensiveJudgment);

  return lines.join('\n');
}

export const MeihuaAIChat = forwardRef<AIChatHandle, MeihuaAIChatProps>(function MeihuaAIChat(
  { onQuotaChanged },
  ref,
) {
  const mainDiagram = useHexagramStore((s) => s.mainDiagram);
  const meiHuaResult = useHexagramStore((s) => s.meiHuaResult);
  const meiHuaInterpretation = useHexagramStore((s) => s.meiHuaInterpretation);
  const currentMeihuaMethod = useHexagramStore((s) => s.currentMeihuaMethod);

  const buildPayload = useCallback(
    (question: string): InterpretPayload | null => {
      const state = useHexagramStore.getState();
      const result = state.meiHuaResult;
      const interp = state.meiHuaInterpretation;
      if (!result || !interp) return null;
      return {
        payload: { text: formatMeihuaInterpretation(result, interp, question, state.lunarInfo) },
        question,
      };
    },
    [],
  );

  // 根据当前选中的起卦方式生成介绍内容
  const methodIntro = METHOD_INTROS[currentMeihuaMethod];
  const placeholder = methodIntro ? (
    <div className="space-y-3 py-2">
      {/* 流派介绍 */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-1 h-3.5 bg-zw-gold rounded-full" />
          <span className="text-xs font-bold text-zw-gold">古梅派 · 依托《梅花易数》原文体系</span>
        </div>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>以明代古本《梅花易数》准则为根本，贴近邵雍先天心易思路；</p>
          <p>严格遵循「心动、见异象、闻声、遇外应再起卦」；</p>
          <p>不提倡无事随便摇卦、随机数字娱乐占断；讲究机兆，也就是三要十应优先。</p>
        </div>
      </div>

      {/* 三要 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">三要</p>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p><span className="text-zw-text-primary font-medium">1. 目要（视觉）：</span>起心动念、起卦瞬间眼睛看见一切景象，人物、器物、颜色、动静、鸟兽。</p>
          <p><span className="text-zw-text-primary font-medium">2. 耳要（听觉）：</span>当下听到的声响，人声、异响、哀乐、破碎声、鸟鸣。</p>
          <p><span className="text-zw-text-primary font-medium">3. 心要（心念）：</span>起卦时第一念、情绪、杂念、突如其来的直觉；心为统领，耳目只是外缘。</p>
        </div>
      </div>

      {/* 十应 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">十应</p>
        <div className="space-y-0.5 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p><span className="text-zw-text-primary font-medium">正应：</span>本卦体、用生克（卦内基础）</p>
          <p><span className="text-zw-text-primary font-medium">互应：</span>互卦对体卦的作用（事情内在过程）</p>
          <p><span className="text-zw-text-primary font-medium">变应：</span>变卦与体卦生克（最终结局）</p>
          <p><span className="text-zw-text-primary font-medium">方应：</span>求测人所处方位、来人方位五行</p>
          <p><span className="text-zw-text-primary font-medium">日应：</span>当日地支五行旺衰</p>
          <p><span className="text-zw-text-primary font-medium">刻应：</span>当下时辰，同时融合三要捕捉的瞬时动静</p>
          <p><span className="text-zw-text-primary font-medium">天时应：</span>天气阴晴风雨雷电</p>
          <p><span className="text-zw-text-primary font-medium">地理应：</span>所处环境（山林、水边、闹市、废墟）</p>
          <p><span className="text-zw-text-primary font-medium">人事应：</span>身边往来之人、老少男女动作神态</p>
          <p><span className="text-zw-text-primary font-medium">外应：</span>三要捕捉到的万物物象（器物、动物、花草）</p>
        </div>
      </div>

      {/* 当前起卦方式 */}
      <div className="border-t border-zw-border pt-2">
        <div className="flex items-center gap-1.5 mb-1">
          <div className="w-1 h-3.5 bg-zw-accent rounded-full" />
          <span className="text-xs font-bold text-zw-accent">当前起卦方式</span>
        </div>
        <p className="text-[0.6875rem] text-zw-text-primary font-medium mb-1">{methodIntro.name}</p>
        <p className="text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          {methodIntro.intro}
        </p>
      </div>
    </div>
  ) : null;

  return (
    <AIChat
      ref={ref}
      dataReady={!!mainDiagram}
      emptyTitle="梅花待起卦"
      emptyDescription="起卦后将依据本卦、互卦、变卦与体用生克解析吉凶。"
      buildPayload={buildPayload}
      interpretType="meihua"
      onQuotaChanged={onQuotaChanged}
      disabled={!meiHuaResult || !meiHuaInterpretation}
      refreshKey={meiHuaResult}
      placeholder={placeholder}
      hideQuestionInput
    />
  );
});