import { API_BASE_URL, getOnUnauthorized } from './client';
import { isTauri } from '@/shared/platform/platform';
import { ENDPOINTS } from './endpoints';

/** 服务端流式响应中的单条 SSE data 项（不含 [DONE] 结束标记） */
interface InterpretStreamItem {
  /** 正常输出文本片段 */
  chunk?: string;
  /** 输出被中断时的降级提示（内容不完整，随 [DONE] 统一交付） */
  warning?: string;
  /** 服务端错误信息 */
  error?: string;
}

export interface InterpretCallbacks {
  onChunk: (chunk: string) => void;
  onDone?: () => void;
  /** 服务端中途异常但已有部分输出时下发：内容可能不完整，保留内容仅提示 */
  onWarning?: (warning: string) => void;
  signal?: AbortSignal;
}

export async function streamInterpret(
  feature: string,
  payload: Record<string, unknown>,
  question: string,
  callbacks: InterpretCallbacks,
  providerId?: string,
  modelId?: string,
): Promise<void> {
  // 引用 auth.ts 中的 TOKEN_KEY 常量（'zw_access_token'），此处保留直接读取以避免循环依赖
  const token = localStorage.getItem('zw_access_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'text/event-stream',
    // Cache-Control 不是 CORS 简单请求头，会触发预检并被后端 allow_headers 拒绝。
    // 对于 POST 请求，浏览器默认不会缓存，无需显式设置。
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const body = JSON.stringify({
    feature,
    payload,
    question,
    provider_id: providerId,
    model_id: modelId,
  });

  // 桌面端（Tauri）：WebView2 fetch 可能受系统代理限制导致 SSE 超时，
  // 改走 Rust reqwest 流式代理（http_fetch_stream，已带 .no_proxy()）
  if (isTauri()) {
    return streamInterpretViaTauri(`${API_BASE_URL}${ENDPOINTS.interpret}`, headers, body, callbacks);
  }

  // 请求阶段超时：仅覆盖 fetch 建立连接 + 服务端返回响应头（正常 <2s）。
  // 流式读取阶段另有独立总超时(320s)与 stall 计时，见下方读流逻辑。
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 180_000);
  // 若外部传入 signal，则其触发 abort 时同步取消内部 controller
  const externalSignal = callbacks.signal;
  if (externalSignal) {
    if (externalSignal.aborted) {
      timeoutController.abort();
    } else {
      externalSignal.addEventListener('abort', () => timeoutController.abort(), { once: true });
    }
  }
  const controller = timeoutController;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${ENDPOINTS.interpret}`, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timeoutId);
    if (e instanceof DOMException && e.name === 'AbortError') {
      // 外部 signal 主动取消时静默抛出 AbortError，调用方可识别并忽略
      if (externalSignal?.aborted) {
        throw new DOMException('The user aborted a request.', 'AbortError');
      }
      throw new Error('请求超时，请检查网络或代理设置');
    }
    // 调试：打印原始错误类型和消息，方便排查 WebView 兼容性问题
    const errType = e instanceof Error ? e.constructor.name : typeof e;
    const errMsg = e instanceof Error ? e.message : String(e);
    console.error('[streamInterpret] fetch error:', errType, errMsg, e);
    let message = `[${errType}] 网络请求失败: ${errMsg}`;
    throw new Error(message);
  }
  clearTimeout(timeoutId);

  if (!response.ok) {
    // 401 时同步清理登录态并触发重新登录，避免残留 username 导致注册弹窗不弹出
    if (response.status === 401) {
      localStorage.removeItem('zw_access_token');
      localStorage.removeItem('zw_user_id');
      localStorage.removeItem('zw_username');
      getOnUnauthorized()?.();
    }
    const contentType = response.headers.get('content-type') || '';
    let detail = '';
    if (contentType.includes('application/json')) {
      const data = await response.json().catch(() => ({}));
      detail = data.detail || '';
    }
    // 附上 HTTP 状态码，供调用方（如 useAIQuota 判断 402 配额耗尽）不依赖错误文案判断
    const err = new Error(detail || `AI服务请求失败(${response.status})，请稍后重试`) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  if (!response.body) {
    throw new Error('No response body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let receivedDone = false;
  let warning = '';

  // 315 秒无数据视为卡住：须大于服务端 LLM 读超时(300s)——上游一停顿，服务端会在
  // 300s 时补发 error/[DONE] 触发本端收到数据重置计时，故只要服务端存活 stall 不触发；
  // stall 仅在服务端彻底挂死时才生效，避免"AI 响应超时"误伤正常长生成。
  const STALL_TIMEOUT_MS = 315_000;
  let stallTimer: ReturnType<typeof setTimeout> | null = null;
  const resetStallTimer = () => {
    if (stallTimer) clearTimeout(stallTimer);
    stallTimer = setTimeout(() => controller.abort(), STALL_TIMEOUT_MS);
  };
  resetStallTimer(); // 开始计时

  // 读流阶段总超时：浏览器分支此前在响应头到达后清除了 180s 请求超时，读流阶段
  // 仅剩 stall（无数据才触发），生成超长时（持续有数据）无任何上限。320s 兜底防
  // 悬挂，且 > 服务端 300s（保证服务端优雅终止先到）、< nginx 330s。
  const TOTAL_READ_TIMEOUT_MS = 320_000;
  let totalReadTimer: ReturnType<typeof setTimeout> | null = null;
  totalReadTimer = setTimeout(() => controller.abort(), TOTAL_READ_TIMEOUT_MS);

  try {
    while (true) {
      const { done, value } = await reader.read();
      resetStallTimer(); // 每次读到数据重置
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6).trim();
        if (data === '[DONE]') {
          receivedDone = true;
          if (warning) callbacks.onWarning?.(warning);
          callbacks.onDone?.();
          return;
        }
        let parsed: InterpretStreamItem;
        try {
          parsed = JSON.parse(data);
        } catch {
          continue; // 仅忽略 JSON 解析错误
        }
        if (parsed.chunk) {
          callbacks.onChunk(parsed.chunk);
        } else if (parsed.warning) {
          warning = parsed.warning; // 内容不完整提示，随 [DONE] 统一在末尾交付
        } else if (parsed.error) {
          throw new Error(parsed.error); // 此 throw 会传播到外层 catch
        }
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      // 外部 signal 主动取消时静默抛出 AbortError，调用方可识别并忽略
      if (externalSignal?.aborted) {
        throw new DOMException('The user aborted a request.', 'AbortError');
      }
      throw new Error('AI 响应超时，服务端长时间无数据返回');
    }
    // 不再调用 onError，仅 throw 让调用方统一处理
    throw error instanceof Error ? error : new Error(String(error));
  } finally {
    if (stallTimer) clearTimeout(stallTimer);
    if (totalReadTimer) clearTimeout(totalReadTimer);
    reader.releaseLock();
    controller.abort();
  }

  // 流式传输结束但从未收到服务端的 [DONE]（上游断流/中间层截断）：
  // 抛错而不是静默当作成功，避免 loading 消失却无任何内容
  if (!receivedDone) {
    throw new Error('流式响应中断，AI 未完整返回内容，请重试');
  }
}

/**
 * 桌面端（Tauri）流式解读：经 Rust http_fetch_stream 命令走 reqwest（绕过 WebView2
 * fetch 网络限制，配合 .no_proxy() 避免系统代理导致 SSE 流式超时）。
 *
 * 事件语义（与浏览器分支对齐）：
 *  - chunk 事件透传单条 SSE data（服务端为 {"chunk":"..."} / {"warning":"..."} / {"error":"..."} 或 [DONE]）
 *  - warning 事件 → 内容不完整提示，随 done 在末尾统一交付
 *  - done 事件 → onDone 后 resolve
 *  - error 事件（HTTP 非 2xx / 流读取失败，含 {status,detail}）→ 401 清登录态，其余抛错
 *  - invoke 抛错（连接失败/代理问题/Rust 侧超时）→ 透传错误文本
 */
async function streamInterpretViaTauri(
  url: string,
  headers: Record<string, string>,
  body: string,
  callbacks: InterpretCallbacks,
): Promise<void> {
  const { tauriFetchStream } = await import('@/shared/platform/tauri');
  const externalSignal = callbacks.signal;
  if (externalSignal?.aborted) {
    throw new DOMException('The user aborted a request.', 'AbortError');
  }

  let settled = false;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let stallTimer: ReturnType<typeof setTimeout> | null = null;
  // 是否收到服务端 [DONE] 结束标记：Rust 在 EOF 时兜底发 done 事件，
  // 若从未收到 [DONE] 说明上游断流/中间层截断，不能静默当作成功
  let receivedDone = false;
  // 服务端中途异常降级提示：内容可能不完整，随 done 统一在末尾交付
  let warning = '';

  return new Promise<void>((resolve, reject) => {
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      if (timeoutId) clearTimeout(timeoutId);
      if (stallTimer) clearTimeout(stallTimer);
      // 监听器随外层 Promise 结束而移除，保证整个请求生命周期内 abort 均可被响应
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
      fn();
    };
    const onExternalAbort = () => {
      settle(() => reject(new DOMException('The user aborted a request.', 'AbortError')));
    };
    if (externalSignal) {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    // 总超时 320s：需 > 服务端 LLM 超时(300s) 让服务端优雅终止先到，< nginx(330s)/Rust(360s) 兜底
    timeoutId = setTimeout(() => {
      settle(() => reject(new Error('请求超时，请检查网络或代理设置')));
    }, 320_000);

    // 315 秒无数据视为卡住：服务端 LLM 读超时 300s 会先补发 error/[DONE] 触发数据重置计时，
    // stall 仅在服务端彻底挂死时才生效，避免误伤正常长生成
    const resetStallTimer = () => {
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = setTimeout(() => {
        settle(() => reject(new Error('AI 响应超时，服务端长时间无数据返回')));
      }, 315_000);
    };
    resetStallTimer();

    tauriFetchStream(
      url,
      { method: 'POST', headers, body },
      {
        onStart: () => { },
        onChunk: (rawData) => {
          if (settled) return;
          resetStallTimer();
          if (rawData === '[DONE]') {
            receivedDone = true;
            return; // Rust 已将其转为 done 事件，此处仅记录结束标记
          }
          let parsed: InterpretStreamItem;
          try {
            parsed = JSON.parse(rawData);
          } catch {
            return; // 忽略非 JSON 数据
          }
          if (parsed.chunk) {
            callbacks.onChunk(parsed.chunk);
          } else if (parsed.warning) {
            warning = parsed.warning; // 内容不完整提示，随 done 统一在末尾交付
          } else if (parsed.error) {
            settle(() => reject(new Error(parsed.error)));
          }
        },
        onDone: () => {
          if (!receivedDone) {
            // 从未收到 [DONE] 即结束：上游断流，视为失败而非静默成功
            settle(() => reject(new Error('流式响应中断，AI 未完整返回内容，请重试')));
            return;
          }
          settle(() => {
            if (warning) callbacks.onWarning?.(warning);
            callbacks.onDone?.();
            resolve();
          });
        },
        onError: (status, detail) => {
          // 先 reject 再清理登录态：清理逻辑自身抛错也不能让 Promise 悬挂
          const err = new Error(
            detail || `AI服务请求失败(${status})，请稍后重试`,
          ) as Error & { status?: number };
          err.status = status;
          settle(() => reject(err));
          if (status === 401) {
            try {
              localStorage.removeItem('zw_access_token');
              localStorage.removeItem('zw_user_id');
              localStorage.removeItem('zw_username');
              getOnUnauthorized?.();
            } catch (e) {
              console.error('[streamInterpret] 清理登录态失败', e);
            }
          }
        },
      },
    ).catch((e: unknown) => {
      // Rust 命令 invoke 失败（连接失败/代理问题/超时）
      const msg = e instanceof Error ? e.message : String(e);
      settle(() => {
        if (externalSignal?.aborted) {
          reject(new DOMException('The user aborted a request.', 'AbortError'));
        } else {
          reject(new Error(msg || '网络请求失败，请检查网络或代理设置'));
        }
      });
    });
  });
}
