/**
 * Tauri 桌面端能力封装（动态 import，仅桌面端运行时加载）
 *
 * - http_fetch / http_fetch_stream：Rust reqwest 代理，绕过 WebView2 fetch 网络限制
 * - save_chart_file / save_image_file：原生保存对话框导出 JSON / 分享图
 *
 * Web / Android 端不应调用本模块（调用前需先通过 platform.isTauri() 判断）。
 */
let _corePromise: Promise<typeof import('@tauri-apps/api/core')> | null = null;

function loadCore(): Promise<typeof import('@tauri-apps/api/core')> {
  if (!_corePromise) {
    _corePromise = import('@tauri-apps/api/core');
  }
  return _corePromise;
}

/** 调用任意 Tauri Rust 命令 */
export async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const core = await loadCore();
  return core.invoke<T>(cmd, args);
}

interface HttpFetchResult {
  status: number;
  headers: Record<string, string>;
  body: string;
}

/**
 * 通过 Rust reqwest 发送 HTTP 请求（非流式）。
 * 返回与浏览器 Response 结构相近的轻量结果。
 */
export async function tauriFetch(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  } = {},
): Promise<{ status: number; headers: Record<string, string>; body: string }> {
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

  return tauriInvoke<HttpFetchResult>('http_fetch', { args });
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

/** 通过 Rust reqwest 流式接收 SSE 响应（桌面端专用） */
export async function tauriFetchStream(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  },
  callbacks: TauriStreamCallbacks,
): Promise<void> {
  const core = await loadCore();

  const args = {
    url,
    method: (options.method || 'POST').toUpperCase(),
    headers: options.headers || {},
    body: options.body || null,
  };

  const channel = new core.Channel<SseEvent>();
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

  await core.invoke('http_fetch_stream', { args, onEvent: channel });
}
