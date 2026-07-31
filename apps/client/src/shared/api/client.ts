export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || '';

import { isTauri } from '@/shared/platform/platform';

export interface ApiError extends Error {
  status: number;
  detail?: string;
}

export interface RequestOptions extends RequestInit {
  /** 请求超时毫秒，默认 15000。流式接口请使用 streamInterpret 自行管理。 */
  timeoutMs?: number;
}

let onUnauthorized: (() => void) | null = null;

export function setOnUnauthorized(cb: () => void): void {
  onUnauthorized = cb;
}

export function getOnUnauthorized(): (() => void) | null {
  return onUnauthorized;
}

// 默认超时 15s：覆盖 /auth/guest、/quota、/redeem、/version、/payment 等非流式接口。
// 网络慢但不断开时，fetch 会一直 pending，UI 卡死；超时后用户能收到明确错误并可重试。
const DEFAULT_TIMEOUT_MS = 15_000;

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal: externalSignal, ...rest } = options;

  // 引用 auth.ts 中的 TOKEN_KEY 常量（'zw_access_token'），此处保留直接读取以避免循环依赖
  const token = localStorage.getItem('zw_access_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(rest.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // 内部超时控制器，与外部传入的 signal 合并
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
  const onExternalAbort = () => timeoutController.abort();
  let externalAborted = false;
  if (externalSignal) {
    if (externalSignal.aborted) {
      externalAborted = true;
      timeoutController.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const url = `${API_BASE_URL}${path}`;
  let response: Response;
  try {
    if (isTauri()) {
      // 桌面端：WebView2 fetch 可能受网络限制，改走 Rust reqwest 代理
      const { tauriFetch } = await import('@/shared/platform/tauri');
      const res = await tauriFetch(url, {
        method: (rest.method as string) || 'GET',
        headers,
        body: typeof rest.body === 'string' ? rest.body : undefined,
        timeoutMs,
      });
      response = new Response(new Blob([res.body]), {
        status: res.status,
        statusText: '',
        headers: new Headers(res.headers),
      });
    } else {
      response = await fetch(url, {
        ...rest,
        headers,
        signal: timeoutController.signal,
      });
    }
  } catch (e) {
    // 外部 signal 主动取消时抛 AbortError，让调用方识别
    if (externalAborted || (externalSignal?.aborted)) {
      throw new DOMException('The user aborted a request.', 'AbortError');
    }
    console.error(`[API] Fetch failed for ${url}:`, e);
    let message = '网络请求失败，请检查网络连接';
    if (timeoutController.signal.aborted) {
      message = `请求超时（${timeoutMs / 1000}s），请检查网络或代理设置`;
    } else if (e instanceof TypeError) {
      message = '网络连接失败，请检查网络或代理设置';
    } else if (e instanceof Error && e.message.toLowerCase().includes('abort')) {
      message = `请求超时（${timeoutMs / 1000}s），请检查网络或代理设置`;
    } else if (e instanceof Error) {
      message = `网络请求失败: ${e.message}`;
    }
    const error = new Error(message) as ApiError;
    error.status = 0;
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (response.status === 401) {
    localStorage.removeItem('zw_access_token');
    localStorage.removeItem('zw_user_id');
    localStorage.removeItem('zw_username');
    onUnauthorized?.();
    const error = new Error('未登录或登录已过期') as ApiError;
    error.status = 401;
    throw error;
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    // 5xx/404/429 错误给出更友好的提示，避免用户看到"Request failed: 500"不知所措
    let detail = data.detail || '';
    if (!detail) {
      if (response.status >= 500) {
        detail = `服务器暂时不可用（${response.status}），请稍后重试`;
      } else if (response.status === 404) {
        detail = '请求的资源不存在';
      } else if (response.status === 429) {
        detail = '请求过于频繁，请稍后再试';
      } else {
        detail = `请求失败（${response.status}）`;
      }
    }
    const error = new Error(detail) as ApiError;
    error.status = response.status;
    error.detail = data.detail;
    throw error;
  }

  if (response.status === 204) {
    return undefined as unknown as T;  // 调用方需自行处理 204 情况
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await response.text().catch(() => '');
    if (import.meta.env.DEV) {
      console.error(`[API] Non-JSON response from ${url} (${response.status}):`, text.slice(0, 200));
    }
    const error = new Error(
      `服务器返回了非JSON响应(${response.status})，请检查API地址是否正确`
    ) as ApiError;
    error.status = response.status;
    throw error;
  }

  try {
    return await response.json() as T;
  } catch (e) {
    console.error(`[API] JSON parse failed for ${url}:`, e);
    const error = new Error(
      `服务器响应格式错误，请检查网络或API地址`
    ) as ApiError;
    error.status = response.status;
    throw error;
  }
}
