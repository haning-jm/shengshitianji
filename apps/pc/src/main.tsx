import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './styles/themes.css';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { invoke } from '@tauri-apps/api/core';

// 启动性能监控：记录 JS 入口开始时间
if (typeof performance !== 'undefined') {
  performance.mark('ziwei:boot:start');
}

// 错误兜底 UI：主题化的居中错误卡片
function showErrorFallback(title: string, message: string): void {
  if (!document.body) return;

  // 移除已有的错误兜底，避免叠加
  const existing = document.getElementById('zw-error-fallback');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'zw-error-fallback';
  overlay.className =
    'fixed inset-0 z-[99999] flex items-center justify-center bg-zw-bg-overlay p-6';
  overlay.innerHTML = `
    <div class="w-full max-w-md rounded-lg border border-zw-danger/30 bg-zw-bg-secondary p-6 shadow-zw-lg">
      <div class="flex items-start gap-4">
        <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-zw-danger/10 text-zw-danger" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <div class="min-w-0 flex-1">
          <h2 class="text-base font-semibold text-zw-danger">${title}</h2>
          <pre class="mt-2 max-h-48 overflow-auto break-words whitespace-pre-wrap rounded bg-zw-bg-tertiary p-2 font-mono text-xs text-zw-text-secondary"></pre>
        </div>
      </div>
      <button type="button" class="mt-5 w-full rounded-md bg-zw-accent px-4 py-2 text-sm font-medium text-zw-accent-text transition-colors hover:bg-zw-accent-hover">
        重新加载
      </button>
    </div>
  `;

  // 安全地写入错误信息（避免注入）
  const messageEl = overlay.querySelector('pre');
  if (messageEl) messageEl.textContent = message;

  document.body.appendChild(overlay);

  overlay.querySelector('button')?.addEventListener('click', () => {
    window.location.reload();
  });
}

// 全局错误捕获
window.addEventListener('error', (event) => {
  console.error('[全局错误]', event.error);
  showErrorFallback('发生错误', event.error?.message || event.message || '未知错误');
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[未处理的 Promise 拒绝]', event.reason);
  showErrorFallback('Promise 错误', event.reason?.message || String(event.reason) || '未知错误');
});

const root = document.getElementById('root')!;

// 生产环境关闭 React.StrictMode，避免双渲染增加启动耗时
try {
  ReactDOM.createRoot(root).render(
    <ThemeProvider>
      <App />
    </ThemeProvider>,
  );
} catch (err) {
  console.error('[启动] React 渲染失败:', err);
  showErrorFallback('React 渲染失败', err instanceof Error ? err.message : String(err));
}

// React 接管后移除 HTML 启动占位
const splash = document.getElementById('boot-splash');
if (splash && splash.parentElement === root) {
  splash.remove();
}

// 启动优化：前端首屏渲染完成后显示 Tauri 窗口，避免提前显示白屏窗口
// 注意：使用 setTimeout 而非 requestAnimationFrame，因为 WebView2 在窗口不可见时会暂停 rAF
if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
  // 获取版本号并更新窗口标题
  invoke<string>('get_app_version')
    .then((version) => {
      getCurrentWebviewWindow()
        .setTitle(`盛世天机 v${version}`)
        .catch((err) => console.error('[启动] 设置窗口标题失败:', err));
    })
    .catch((err) => console.error('[启动] 获取版本号失败:', err));

  setTimeout(() => {
    getCurrentWebviewWindow().show().catch((err) => {
      console.error('[启动] 窗口显示失败:', err);
    });
  }, 100);
}
