/**
 * Tauri HTTP 代理层
 *
 * 桌面端 WebView2 的 fetch API 可能因网络限制失败，
 * 改用 Rust 后端的 reqwest 发 HTTP 请求彻底绕过。
 */
import { invoke, Channel } from '@tauri-apps/api/core';

interface HttpFetchResult {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export async function tauriFetch(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  } = {},
): Promise<{ status: number; headers: Record<string, string>; body: string; json: <T>() => T; text: () => string }> {
  const { method = 'GET', headers = {}, body, timeoutMs = 15_000 } = options;

  const args: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
    timeoutMs: number;
  } = {
    url,
    method: method.toUpperCase(),
    headers: Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
    ),
    timeoutMs,
  };

  if (body !== undefined && body !== null) {
    args.body = body;
  }

  const result: HttpFetchResult = await invoke('http_fetch', { args });

  return {
    status: result.status,
    headers: result.headers ?? {},
    body: result.body,
    text: () => result.body,
    json: <T>() => {
      try {
        return JSON.parse(result.body) as T;
      } catch (e) {
        throw new Error('服务器响应格式错误，请检查网络或API地址');
      }
    },
  };
}

/** 判断当前是否在 Tauri 环境中 */
export function isInTauri(): boolean {
  try {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  } catch {
    return false;
  }
}

// ─── SSE 流式代理 ─────────────────────────────────────

export interface SseEvent {
  event: string;
  data: string;
}

export interface TauriStreamCallbacks {
  onStart?: () => void;
  onChunk: (rawData: string) => void;
  onDone: () => void;
  onError: (status: number, detail: string) => void;
}

/**
 * 通过 Rust reqwest 发送 HTTP 请求并流式接收 SSE 响应。
 * 在 Tauri 环境下使用，绕过 WebView2 的 fetch 限制。
 */
export async function tauriFetchStream(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  },
  callbacks: TauriStreamCallbacks,
): Promise<void> {
  const args = {
    url,
    method: (options.method || 'POST').toUpperCase(),
    headers: options.headers || {},
    body: options.body || null,
  };

  const channel = new Channel<SseEvent>();
  channel.onmessage = (event: SseEvent) => {
    switch (event.event) {
      case 'start':
        callbacks.onStart?.();
        break;
      case 'chunk':
        callbacks.onChunk(event.data);
        break;
      case 'done':
        callbacks.onDone();
        break;
      case 'error':
        try {
          const parsed = JSON.parse(event.data);
          callbacks.onError(parsed.status || 0, parsed.detail || '未知错误');
        } catch {
          callbacks.onError(0, event.data || '未知错误');
        }
        break;
    }
  };

  await invoke('http_fetch_stream', { args, onEvent: channel });
}
