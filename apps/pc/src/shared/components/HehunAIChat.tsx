/**
 * 合婚 AI 解读组件（对齐网页端）
 *
 * 封装 AIChat，传入合婚报告数据和解读方式。
 */
import { useMemo } from 'react';
import { AIChat, type InterpretPayload } from '@/shared/components/AIChat';
import type { ProfessionalHehunReport } from '@/core/bazi/hehun';

export interface HehunAIChatProps {
  report?: ProfessionalHehunReport | null;
}

export function HehunAIChat({ report }: HehunAIChatProps) {
  const buildPayload = useMemo(() => {
    if (!report) return () => null;
    return (_question: string): InterpretPayload => {
      // 合婚直接发送原始报告 JSON，判级规则提示词由服务端私有模块构建
      return { payload: { report }, question: '' };
    };
  }, [report]);

  const refreshKey = useMemo(() => {
    if (!report) return 0;
    return report.maleChart?.birthInfo?.year && report.femaleChart?.birthInfo?.year
      ? `hehun-${report.maleChart.birthInfo.year}-${report.femaleChart.birthInfo.year}`
      : JSON.stringify(report).slice(0, 50);
  }, [report]);

  return (
    <AIChat
      dataReady={!!report}
      emptyTitle="合婚待排盘"
      emptyDescription="输入男女双方生辰后，将依据四柱配合、喜用神与大运同步铁口直断。"
      buildPayload={buildPayload}
      interpretType="hehun"
      refreshKey={refreshKey}
      placeholder={
        <div className="text-center py-6">
          <div className="text-3xl mb-2 text-zw-gold/30">♥</div>
          <p className="text-xs text-zw-text-secondary mb-1">合婚断姻缘</p>
          <p className="text-xs leading-relaxed text-zw-text-tertiary max-w-sm mx-auto">
            依据《渊海子平》《三命通会》《滴天髓》合婚古法。
            <br />
            涵盖：年命纳音 · 日柱五行 · 十神配置 · 命宫身宫 · 神煞宜忌。
          </p>
        </div>
      }
    />
  );
}
