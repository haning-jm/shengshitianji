// P0-4 修复：React 级 ErrorBoundary
// 原项目仅有 window.addEventListener('error') 全局兜底，组件渲染错误会导致整树卸载白屏。
// 此 ErrorBoundary 在渲染异常时显示友好降级 UI，并保留全局 error 事件向上抛出便于日志上报。

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** 自定义降级 UI，未提供时使用默认兜底 */
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // 仍向 window 派发 error 事件，保留现有日志上报链路
    try {
      window.dispatchEvent(new ErrorEvent('error', { error, message: `${error.message}\n${info.componentStack ?? ''}` }));
    } catch {
      // 某些环境（如 jsdom）不支持 ErrorEvent 构造，忽略
    }
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary] 组件渲染异常', error, info);
  }

  reset = (): void => this.setState({ error: null });

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(error, this.reset);
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-zw-bg-primary text-zw-text-primary">
        <div className="text-4xl mb-4 text-zw-danger">⚠</div>
        <h2 className="text-base font-semibold mb-2">页面渲染异常</h2>
        <p className="text-xs text-zw-text-secondary mb-4 max-w-md break-all">
          {error.message || '未知错误'}
        </p>
        <div className="flex gap-2">
          <button
            onClick={this.reset}
            className="px-4 py-2 rounded-lg bg-zw-accent text-zw-accent-text text-sm hover:bg-zw-accent-hover transition-colors"
          >
            重试渲染
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg border border-zw-border text-zw-text-secondary text-sm hover:border-zw-border-focus transition-colors"
          >
            刷新页面
          </button>
        </div>
      </div>
    );
  }
}
