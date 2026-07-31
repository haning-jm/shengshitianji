import { useState, useRef, useCallback } from 'react';
import { streamInterpret } from '@/shared/api/interpret';
import type { AIModel } from '@/store/aiStore';

export interface UseAIStreamOptions {
  /** AI feature name for the backend */
  feature?: string;
  /** delta 到达时回调，参数为累积的完整文本 */
  onDelta?: (fullText: string) => void;
  /** 流式完成时回调，参数为完整文本 */
  onDone?: (fullText: string) => void;
  /** 错误回调 */
  onError?: (err: string) => void;
  /** 速率限制重试回调 */
  onRetry?: (attempt: number, delay: number) => void;
  /** 超时毫秒数 */
  timeout?: number;
  /** 是否启用速率限制重试 */
  enableRetry?: boolean;
}

export interface UseAIStreamResult {
  loading: boolean;
  error: string | null;
  setError: (err: string | null) => void;
  send: (payload: Record<string, unknown>, question: string, model: AIModel, cacheKey?: string) => Promise<string | null>;
  cancel: () => void;
}

export function useAIStream(options: UseAIStreamOptions): UseAIStreamResult {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const send = useCallback(
    async (payload: Record<string, unknown>, question: string, model: AIModel, _cacheKey?: string): Promise<string | null> => {
      if (loadingRef.current) return null;

      const opts = optionsRef.current;
      setLoading(true);
      loadingRef.current = true;
      setError(null);

      let assistantText = '';

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamInterpret(
          opts.feature || 'ziwei',
          payload,
          question,
          {
            signal: controller.signal,
            onChunk: (chunk) => {
              assistantText += chunk;
              opts.onDelta?.(assistantText);
            },
            onDone: () => {
              setLoading(false);
              loadingRef.current = false;
              opts.onDone?.(assistantText);
            },
          },
          model.providerId,
          model.model,
        );
        return assistantText;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null;
        }
        setLoading(false);
        loadingRef.current = false;
        const msg = err instanceof Error ? err.message : 'AI 请求失败';
        setError(msg);
        opts.onError?.(msg);
        return null;
      }
    },
    [],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    loadingRef.current = false;
  }, []);

  const setExternalError = useCallback((err: string | null) => {
    setError(err);
  }, []);

  return { loading, error, setError: setExternalError, send, cancel };
}
