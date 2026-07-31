import { useEffect, useRef, useState } from 'react';
import type { ProfessionalHehunReport } from '@/core/bazi/hehun';
import { buildHehunCacheKey } from '@/core/bazi/hehun';
import { useAIStream } from '@/core/use-ai-stream';
import { useAIStore } from '@/store/aiStore';
import { AiContent } from '@/components/ui/AiContent';
import { BaziChartBoard } from '@/components/BaziChartBoard';

export function ProfessionalReport({ report }: { report: ProfessionalHehunReport }) {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const [aiSummary, setAiSummary] = useState('');
  const [aiStarted, setAiStarted] = useState(false);

  const { getActiveModel } = useAIStore();
  const activeModel = getActiveModel();

  const { loading: aiLoading, error: aiError, setError: setAiError, send: aiSend, cancel: aiCancel } = useAIStream({
    feature: 'hehun',
    onDelta: (fullText) => setAiSummary(fullText),
    onDone: (fullText) => setAiSummary(fullText),
    onError: (err) => setAiSummary((prev) => (prev ? prev : `解读失败：${err}`)),
  });

  useEffect(() => () => aiCancel(), [aiCancel]);

  const handleAIInterpret = async () => {
    if (!activeModel) {
      setAiError('请先配置 AI 模型');
      setAiStarted(true);
      return;
    }
    setAiStarted(true);
    setAiSummary('');
    setAiError(null);
    const cacheKey = buildHehunCacheKey(report, activeModel.id);
    // 合婚直接发送原始报告 JSON，判级规则提示词由服务端私有模块构建
    await aiSend({ report }, '', activeModel, cacheKey);
  };

  useEffect(() => {
    const left = leftRef.current;
    const right = rightRef.current;
    if (!left || !right) return;

    const syncHeights = () => {
      // 用 requestAnimationFrame 避免在 ResizeObserver 回调内同步修改尺寸，防止循环通知
      requestAnimationFrame(() => {
        left.style.minHeight = '0px';
        right.style.minHeight = '0px';
        const maxH = Math.max(left.scrollHeight, right.scrollHeight);
        // 两栏都 +1px，保证都有盈余，mt-auto 才能生效
        left.style.minHeight = `${maxH + 1}px`;
        right.style.minHeight = `${maxH + 1}px`;
      });
    };

    syncHeights();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncHeights) : null;
    let resizeHandler: (() => void) | null = null;
    if (ro) {
      ro.observe(left);
      ro.observe(right);
    } else {
      resizeHandler = syncHeights;
      window.addEventListener('resize', resizeHandler);
    }
    return () => {
      if (ro) {
        ro.disconnect();
      } else if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler);
      }
    };
  }, [report]);

  return (
    <div className="space-y-3">
      {/* 乾造坤造八字排盘 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div ref={leftRef} className="flex flex-col">
          <div className="text-xs font-medium text-zw-text-primary mb-2 text-center">乾造（男命）</div>
          <BaziChartBoard chart={report.maleChart} className="flex flex-col flex-1" />
        </div>
        <div ref={rightRef} className="flex flex-col">
          <div className="text-xs font-medium text-zw-text-primary mb-2 text-center">坤造（女命）</div>
          <BaziChartBoard chart={report.femaleChart} className="flex flex-col flex-1" />
        </div>
      </div>

      {/* AI 智能解读触发 */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleAIInterpret}
          disabled={aiLoading}
          className="px-6 py-1.5 text-xs rounded border border-zw-gold text-zw-gold hover:bg-zw-gold/10 transition-colors disabled:opacity-50 flex items-center gap-1.5"
        >
          {aiLoading && (
            <span className="inline-block w-3 h-3 border-2 border-zw-gold/40 border-t-zw-gold rounded-full animate-spin" />
          )}
          {aiLoading ? '解读中…' : '解读'}
        </button>
      </div>

      {/* AI 解读结果 */}
      {aiStarted && (
        <div className="py-4 border border-zw-border rounded bg-zw-bg-primary">
          {aiError && (
            <div className="px-4 mb-2 text-xs text-[var(--zw-red-trad)]">解读失败：{aiError}</div>
          )}
          <div className="px-4 text-left">
            {aiSummary ? (
              <AiContent text={aiSummary} streaming={aiLoading} />
            ) : aiLoading ? (
              <div className="text-xs text-zw-text-tertiary text-center">正在连接模型，请稍候…</div>
            ) : aiError ? null : (
              <div className="text-xs text-zw-text-tertiary text-center">点击上方按钮生成命理解读。</div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
