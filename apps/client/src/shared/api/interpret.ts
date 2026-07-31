import { API_BASE_URL, getOnUnauthorized } from './client';

export interface InterpretCallbacks {
  onChunk: (chunk: string) => void;
  onDone?: () => void;
  onError?: (error: Error) => void;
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

  // 内部超时控制器，与外部传入的 signal 合并。
  // 时长 120s 与后端 LLM_TIMEOUT_SECONDS 对齐，避免复杂命盘解读被前端提前中断。
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 120_000);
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
    response = await fetch(`${API_BASE_URL}/interpret`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        feature,
        payload,
        question,
        provider_id: providerId,
        model_id: modelId,
      }),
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
    throw new Error(detail || `AI服务请求失败(${response.status})，请稍后重试`);
  }

  if (!response.body) {
    throw new Error('No response body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const STALL_TIMEOUT_MS = 60_000; // 60 秒无数据视为卡住
  let stallTimer: ReturnType<typeof setTimeout> | null = null;
  const resetStallTimer = () => {
    if (stallTimer) clearTimeout(stallTimer);
    stallTimer = setTimeout(() => controller.abort(), STALL_TIMEOUT_MS);
  };
  resetStallTimer(); // 开始计时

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
          callbacks.onDone?.();
          return;
        }
        let parsed: any;
        try {
          parsed = JSON.parse(data);
        } catch {
          continue; // 仅忽略 JSON 解析错误
        }
        if (parsed.chunk) {
          callbacks.onChunk(parsed.chunk);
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
    reader.releaseLock();
    controller.abort();
  }

  callbacks.onDone?.();
}
