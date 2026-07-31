import { useCallback, useEffect, useRef, useState } from 'react';
import { useAIQuota } from '@/shared/hooks/useAIQuota';
import { AiContent } from '@/components/ui/AiContent';
import { PayModal } from '@/shared/components/PayModal';
import { RegisterModal } from '@/shared/components/RegisterModal';
import { UserQuestionInput } from '@/shared/components/UserQuestionInput';
import { isRegistered } from '@/shared/api/auth';
import { useAuthStore } from '@/shared/store/authStore';

export interface InterpretPayload {
  /** 发送给服务端的结构化数据（系统提示词由服务端私有模块构建） */
  payload: Record<string, unknown>;
  /** 用户问题文本 */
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
  providerId?: string;
  modelId?: string;
  refreshKey?: unknown;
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
  const authReady = useAuthStore((s) => s.authReady);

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

    // authReady 为 false 时（登录未完成）禁止任何解读操作
    if (!authReady) {
      setError('正在连接服务器...');
      return;
    }

    if (!isRegistered()) {
      setShowRegister(true);
      return;
    }

    try {
      const data = buildPayload(question);
      if (!data || !Object.keys(data.payload).length) {
        setError('数据未就绪，请先生成命盘');
        return;
      }
      setQuestion('');
      interpret(interpretType, data.payload, data.question, { providerId, modelId });
    } catch (e) {
      setError(e instanceof Error ? e.message : '发送失败');
    }
  }, [dataReady, question, buildPayload, interpret, interpretType, providerId, modelId, authReady]);

  const showWaiting = loading && !hasChunkRef.current;

  return (
    <div className="h-full flex flex-col bg-zw-bg-secondary rounded-lg p-3 overflow-hidden">
      {!dataReady ? (
        <div className="flex flex-col items-center justify-center text-center py-2">
          <p className="text-xs text-zw-text-secondary mb-0.5">{emptyTitle}</p>
          <p className="text-[0.6875rem] text-zw-text-tertiary leading-relaxed">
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
            setTimeout(() => {
              if (!dataReady) return;
              try {
                const data = buildPayload(question);
                if (data && Object.keys(data.payload).length) {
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
