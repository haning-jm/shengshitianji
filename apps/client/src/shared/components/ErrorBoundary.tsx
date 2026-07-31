import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info.componentStack);
    }
  }

  handleReset = () => {
    // 真正重载页面以清除错误状态
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-zw-bg p-4 text-center">
        <div className="text-zw-gold text-lg font-bold mb-2">程序出现异常</div>
        <div className="text-zw-text-secondary text-xs mb-4 max-w-xs">
          程序出现异常，请重新加载后重试
        </div>
        <button
          onClick={this.handleReset}
          className="px-4 py-1.5 bg-zw-accent text-white rounded text-xs"
        >
          重新加载
        </button>
      </div>
    );
  }
}
