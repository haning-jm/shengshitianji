import { useCallback, useEffect, useRef, useState } from 'react';
import { useAIQuota } from '@/shared/hooks/useAIQuota';
import { AiContent } from '@/shared/components/AiContent';
import { PayModal } from '@/shared/components/PayModal';
import { RegisterModal } from '@/shared/components/RegisterModal';
import { UserQuestionInput } from '@/shared/components/UserQuestionInput';
import { isRegistered } from '@/shared/api/auth';

/** 客户端发送给服务端的结构化数据（不含任何提示词内容） */
export interface InterpretPayload {
  /** 各功能模块的结构化数据（命盘/卦象/合婚报告等） */
  payload: Record<string, unknown>;
  /** 用户问题（可空，数据文本中可能已包含所问之事） */
  question: string;
}

export interface AIChatProps {
  dataReady: boolean;
  emptyTitle: string;
  emptyDescription: string;
  buildPayload: (question: string) => InterpretPayload | null;
  interpretType: string;
  onQuotaChanged?: () => void;
  disabled?: boolean;
  /**
   * 可选：指定 LLM 服务商 ID 和模型 ID，留空则使用后端默认配置。
   * 用于支持用户在设置面板中选择模型。
   */
  providerId?: string;
  modelId?: string;
  /**
   * 命盘/卦象变更标识：父组件传入当数据引用变化时，
   * 会触发 reset effect 清空旧解读，避免 A→B 直接切换时旧解读残留。
   */
  refreshKey?: unknown;
  /** 起卦后、提问前的占位介绍内容，提问后自动消失 */
  placeholder?: React.ReactNode;
}

export function AIChat({
  dataReady,
  emptyTitle,
  emptyDescription,
  buildPayload,
  interpretType,
  onQuotaChanged,
  disabled = false,
  providerId,
  modelId,
  refreshKey,
  placeholder,
}: AIChatProps) {
  const { interpretation, loading, hasChunkRef, showPay, setShowPay, interpret, reset } = useAIQuota(onQuotaChanged);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');
  const [showRegister, setShowRegister] = useState(false);
  const prevLoadingRef = useRef(false);

  useEffect(() => {
    reset();
    setError('');
    setQuestion('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataReady, reset, refreshKey]);

  useEffect(() => {
    if (prevLoadingRef.current && !loading) {
      setQuestion('');
    }
    prevLoadingRef.current = loading;
  }, [loading]);

  const handleSubmit = useCallback(() => {
    if (!dataReady) return;
    setError('');

    // 检查是否已注册
    if (!isRegistered()) {
      setShowRegister(true);
      return;
    }

    try {
      const data = buildPayload(question);
      if (!data) {
        setError('数据未就绪，请先生成命盘');
        return;
      }
      setQuestion('');
      interpret(interpretType, data.payload, data.question, { providerId, modelId });
    } catch (e) {
      setError(e instanceof Error ? e.message : '发送失败');
    }
  }, [dataReady, question, buildPayload, interpret, interpretType, providerId, modelId]);

  const showWaiting = loading && !hasChunkRef.current;

  return (
    <div className={`h-full flex flex-col bg-zw-bg-secondary rounded-lg p-3 overflow-hidden`}>
      {!dataReady ? (
        <div className="flex flex-col items-center justify-center text-center py-2">
          <p className="text-xs text-zw-text-secondary mb-0.5">{emptyTitle}</p>
          <p className=" text-[0.6875rem] text-zw-text-tertiary leading-relaxed">
            {emptyDescription}
          </p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-1">
            {showWaiting && (
              <div className="flex items-center gap-2 text-xs text-zw-text-tertiary py-2">
                <span className="inline-block w-2 h-2 rounded-full bg-zw-accent animate-pulse" />
                正在综合分析您的问题...
              </div>
            )}
            {interpretation ? (
              <AiContent text={interpretation} />
            ) : (
              !showWaiting && placeholder
            )}
          </div>

          {error && (
            <p className="text-xs text-zw-danger px-1 shrink-0">{error}</p>
          )}

          <UserQuestionInput
            value={question}
            onChange={setQuestion}
            onSubmit={handleSubmit}
            disabled={loading || disabled}
          />
        </div>
      )}

      {showPay && (
        <PayModal onClose={() => setShowPay(false)} />
      )}

      {showRegister && (
        <RegisterModal
          onClose={() => setShowRegister(false)}
          onSuccess={() => {
            setShowRegister(false);
            // 注册成功后自动提交问题
            setTimeout(() => {
              if (!dataReady) return;
              try {
                const data = buildPayload(question);
                if (data) {
                  setQuestion('');
                  interpret(interpretType, data.payload, data.question, { providerId, modelId });
                }
              } catch { /* ignore */ }
            }, 100);
          }}
        />
      )}
    </div>
  );
}