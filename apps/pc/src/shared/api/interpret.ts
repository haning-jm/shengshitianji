import { API_BASE_URL, getOnUnauthorized } from './client';

export interface InterpretCallbacks {
  onChunk: (chunk: string) => void;
  onDone?: () => void;
  onError?: (error: Error) => void;
  signal?: AbortSignal;
}

/** 客户端只发送结构化 payload，系统提示词由服务端私有模块构建 */
export async function streamInterpret(
  feature: string,
  payload: Record<string, unknown>,
  question: string,
  callbacks: InterpretCallbacks,
  providerId?: string,
  modelId?: string,
): Promise<void> {
  const token = localStorage.getItem('zw_access_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'text/event-stream',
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

  const url = `${API_BASE_URL}/interpret`;

  // 使用标准 fetch + SSE 流式读取（与网页端一致，CORS 已放行 tauri.localhost）
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 120_000);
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
    response = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timeoutId);
    if (e instanceof DOMException && e.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw new DOMException('The user aborted a request.', 'AbortError');
      }
      throw new Error('请求超时，请检查网络或代理设置');
    }
    const errType = e instanceof Error ? e.constructor.name : typeof e;
    const errMsg = e instanceof Error ? e.message : String(e);
    console.error('[streamInterpret] fetch error:', errType, errMsg, e);
    let message = `[${errType}] 网络请求失败: ${errMsg}`;
    throw new Error(message);
  }
  clearTimeout(timeoutId);

  if (!response.ok) {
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
    throw new Error(detail || `命理服务请求失败(${response.status})，请稍后重试`);
  }

  if (!response.body) {
    throw new Error('No response body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const STALL_TIMEOUT_MS = 60_000;
  let stallTimer: ReturnType<typeof setTimeout> | null = null;
  const resetStallTimer = () => {
    if (stallTimer) clearTimeout(stallTimer);
    stallTimer = setTimeout(() => controller.abort(), STALL_TIMEOUT_MS);
  };
  resetStallTimer();

  try {
    while (true) {
      const { done, value } = await reader.read();
      resetStallTimer();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6).trim();
        if (data === '[DONE]') {
          callbacks.onDone?.();
          return;
        }
        let parsed: any;
        try {
          parsed = JSON.parse(data);
        } catch {
          continue;
        }
        if (parsed.chunk) {
          callbacks.onChunk(parsed.chunk);
        } else if (parsed.error) {
          throw new Error(parsed.error);
        }
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw new DOMException('The user aborted a request.', 'AbortError');
      }
      throw new Error('命理服务响应超时，服务端长时间无数据返回');
    }
    throw error instanceof Error ? error : new Error(String(error));
  } finally {
    if (stallTimer) clearTimeout(stallTimer);
    reader.releaseLock();
    controller.abort();
  }

  callbacks.onDone?.();
}
