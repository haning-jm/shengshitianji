import { isInTauri, tauriFetch } from './tauri-proxy';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || '';

export interface ApiError extends Error {
  status: number;
  detail?: string;
}

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

let onUnauthorized: (() => void) | null = null;

export function setOnUnauthorized(cb: () => void): void {
  onUnauthorized = cb;
}

export function getOnUnauthorized(): (() => void) | null {
  return onUnauthorized;
}

const DEFAULT_TIMEOUT_MS = 15_000;

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...rest } = options;

  const token = localStorage.getItem('zw_access_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(rest.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL}${path}`;
  const method = rest.method || 'GET';
  const _body = rest.body as string | undefined;

  // Tauri 桌面端：用 Rust reqwest 代理，绕过 WebView2 网络限制
  if (isInTauri()) {
    try {
      const resp = await tauriFetch(url, {
        method,
        headers,
        body: _body,
        timeoutMs,
      });

      if (resp.status === 401) {
        localStorage.removeItem('zw_access_token');
        localStorage.removeItem('zw_user_id');
        localStorage.removeItem('zw_username');
        onUnauthorized?.();
        const error = new Error('未登录或登录已过期') as ApiError;
        error.status = 401;
        throw error;
      }

      if (!(resp.status >= 200 && resp.status < 300)) {
        let data: Record<string, unknown> = {};
        try { data = resp.json<Record<string, unknown>>(); } catch { /* ignore */ }
        let detail = (data.detail as string) || '';
        if (!detail) {
          if (resp.status >= 500) {
            detail = `服务器暂时不可用（${resp.status}），请稍后重试`;
          } else if (resp.status === 404) {
            detail = '请求的资源不存在';
          } else if (resp.status === 429) {
            detail = '请求过于频繁，请稍后再试';
          } else {
            detail = `请求失败（${resp.status}）`;
          }
        }
        const error = new Error(detail) as ApiError;
        error.status = resp.status;
        error.detail = data.detail as string;
        throw error;
      }

      if (resp.status === 204) {
        return undefined as unknown as T;
      }

      const contentType = resp.headers['content-type'] || '';
      if (contentType && !contentType.includes('application/json')) {
        const text = resp.text();
        if (import.meta.env.DEV) {
          console.error(`[API] Non-JSON response from ${url} (${resp.status}):`, text.slice(0, 200));
        }
        const error = new Error(
          `服务器返回了非JSON响应(${resp.status})，请检查API地址是否正确`
        ) as ApiError;
        error.status = resp.status;
        throw error;
      }

      return resp.json<T>();
    } catch (e) {
      if (e instanceof Error && (e as ApiError).status !== undefined) {
        throw e;
      }
      console.error(`[API] Tauri fetch failed for ${url}:`, e);
      const message = e instanceof Error ? e.message : '网络连接失败，请检查网络或代理设置';
      const error = new Error(message) as ApiError;
      error.status = 0;
      throw error;
    }
  }

  // Web 端：使用标准 fetch API
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      signal: timeoutController.signal,
    });
  } catch (e) {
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
    return undefined as unknown as T;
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
