import { useState, useCallback, useRef, useEffect } from 'react';
import { streamInterpret } from '@/shared/api/interpret';

/** interpret 调用的可选参数，用于指定 LLM 服务商和模型 */
export interface InterpretOptions {
  providerId?: string;
  modelId?: string;
}

/**
 * 解读完成后的内容校验回调（可选）：
 * 传入 AI 完整输出与发送的 payload，返回警告文本（无问题返回 null）。
 * 用于数据确定性校验——如紫微解读校验 AI 引用的宫干支/四化是否出自命盘数据。
 */
export type InterpretVerify = (
  fullText: string,
  payload: Record<string, unknown>,
) => string | null;

export function useAIQuota(onQuotaChanged?: () => void) {
  const [interpretation, setInterpretation] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const hasChunkRef = useRef(false);

  // 防止组件卸载后 setState + 支持取消进行中的流
  // 注意：初始值必须为 false，并在 effect 挂载时显式置 true。
  // 否则 React StrictMode（开发模式）会 double-invoke effect（mount→cleanup→mount），
  // useRef 的初始值只在首次渲染生效，cleanup 里置 false 后第二次 mount 不会重置，
  // 导致 mountedRef 永久为 false，流式内容不显示、loading 无法复位。
  const mountedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const onQuotaChangedRef = useRef(onQuotaChanged);
  onQuotaChangedRef.current = onQuotaChanged;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const interpret = useCallback(
    async (
      feature: string,
      payload: Record<string, unknown>,
      question: string,
      options?: InterpretOptions,
      verify?: InterpretVerify,
    ) => {
      if (loading) return;
      // 取消上一个流（若有）
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setInterpretation('');
      hasChunkRef.current = false;

      // 本地累计完整输出，供 onDone 时做内容校验（streamInterpret 本身只回传增量 chunk）
      let fullText = '';

      try {
        await streamInterpret(
          feature,
          payload,
          question,
          {
            signal: controller.signal,
            onChunk: (chunk) => {
              hasChunkRef.current = true;
              fullText += chunk;
              if (mountedRef.current) {
                setInterpretation((prev) => prev + chunk);
              }
            },
            onDone: () => {
              if (!mountedRef.current) return;
              // 服务端正常结束但从未收到任何内容块（空 SSE 流）：
              // 必须明确提示，否则用户看到的是"正在解读中→静默回初始"
              if (!hasChunkRef.current) {
                setInterpretation('[解读失败] AI 未返回内容，请重试');
              } else if (verify) {
                // 内容确定性校验：发现与数据不符（如编造宫干支/四化）时在解读末尾明确提示
                try {
                  const warning = verify(fullText, payload);
                  if (warning) {
                    setInterpretation((prev) => prev + '\n\n**【数据校验提示】**\n' + warning);
                  }
                } catch {
                  // 校验自身异常不阻塞解读展示
                }
              }
              setLoading(false);
              onQuotaChangedRef.current?.();
            },
            // 服务端中途异常但已有部分输出：保留已生成内容，末尾追加不完整提示
            onWarning: (warning: string) => {
              if (!mountedRef.current) return;
              setInterpretation((prev) => (prev ? prev + '\n\n' : '') + '**【提示】**\n' + warning);
            },
          },
          options?.providerId,
          options?.modelId,
        );
      } catch (error) {
        // 外部 signal 主动取消：静默忽略，不更新状态（loading 由 reset 或新 interpret 处理）
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        const message = error instanceof Error ? error.message : String(error);
        // 配额耗尽：即使组件已卸载也必须复位 loading，避免"正在解读中"永久卡死；
        // 组件仍挂载时弹出充值提示，让用户明确知道原因而不是静默无反应。
        // 判断依据为 streamInterpret 附带的 HTTP 状态码（402），不依赖后端错误文案，
        // 避免后端改措辞（如 Quota exhausted → 配额不足）导致充值弹窗失效。
        const errStatus = (error as Error & { status?: number })?.status;
        if (errStatus === 402) {
          if (mountedRef.current) {
            setShowPay(true);
          }
          setLoading(false);
          return;
        }
        if (!mountedRef.current) return;
        setInterpretation((prev) => (prev ? prev + '\n' : '') + '[解读失败] ' + message);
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
