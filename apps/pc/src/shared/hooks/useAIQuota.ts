import { useState, useCallback, useRef, useEffect } from 'react';
import { streamInterpret } from '@/shared/api/interpret';

export interface InterpretOptions {
  providerId?: string;
  modelId?: string;
}

export function useAIQuota(onQuotaChanged?: () => void) {
  const [interpretation, setInterpretation] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const hasChunkRef = useRef(false);

  const mountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const onQuotaChangedRef = useRef(onQuotaChanged);
  onQuotaChangedRef.current = onQuotaChanged;

  useEffect(() => () => {
    mountedRef.current = false;
    abortRef.current?.abort();
  }, []);

  const interpret = useCallback(
    async (feature: string, payload: Record<string, unknown>, question: string, options?: InterpretOptions) => {
      if (loading) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setInterpretation('');
      hasChunkRef.current = false;

      try {
        await streamInterpret(
          feature,
          payload,
          question,
          {
            signal: controller.signal,
            onChunk: (chunk) => {
              hasChunkRef.current = true;
              if (mountedRef.current) {
                setInterpretation((prev) => prev + chunk);
              }
            },
            onDone: () => {
              if (mountedRef.current) {
                setLoading(false);
                onQuotaChangedRef.current?.();
              }
            },
          },
          options?.providerId,
          options?.modelId,
        );
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (!mountedRef.current) return;
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes('Quota exhausted') || message.includes('402')) {
          setShowPay(true);
        } else {
          setInterpretation((prev) => (prev ? prev + '\n' : '') + '[解读失败] ' + message);
        }
        setLoading(false);
      }
    },
    [loading],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    if (mountedRef.current) {
      setInterpretation('');
      setLoading(false);
    }
  }, []);

  return { interpretation, loading, hasChunkRef, showPay, setShowPay, interpret, reset };
}
