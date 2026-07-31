import { useEffect } from 'react';
import type { AppVersionInfo } from '@/shared/api/update';
import type { DownloadProgress } from '@/shared/native/appUpdate';

interface UpdateModalProps {
  info: AppVersionInfo;
  onUpdate: () => void;
  onClose: () => void;
  installing?: boolean;
  progress?: DownloadProgress | null;
  error?: string;
}

export function UpdateModal({ info, onUpdate, onClose, installing, progress, error }: UpdateModalProps) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !info.forceUpdate) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose, info.forceUpdate]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="w-full max-w-sm rounded-lg border border-zw-border bg-zw-bg-secondary p-5 shadow-xl">
        <h3 id="update-modal-title" className="mb-2 text-base font-bold text-zw-text">发现新版本</h3>
        <p className="text-sm text-zw-text-secondary">
          当前版本过低，建议立即更新到 <span className="text-zw-accent font-semibold">v{info.version}</span>
        </p>
        {info.releaseNotes && (
          <div className="mt-3 max-h-24 overflow-y-auto rounded bg-zw-bg p-2 text-xs text-zw-text-secondary leading-relaxed">
            {info.releaseNotes}
          </div>
        )}
        {installing && progress && (
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-zw-bg">
              <div
                className="h-full rounded-full bg-zw-accent transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <p className="mt-1 text-right text-xs text-zw-text-secondary">
              {progress.percent}%
            </p>
          </div>
        )}
        {error && (
          <div className="mt-3 rounded bg-zw-danger/10 border border-zw-danger/30 p-2 text-xs text-zw-danger leading-relaxed">
            {error}
          </div>
        )}
        <div className="mt-4 flex gap-3">
          {!info.forceUpdate && (
            <button
              onClick={onClose}
              className="flex-1 rounded border border-zw-border bg-zw-bg py-2 text-sm text-zw-text-secondary active:bg-zw-bg-primary"
            >
              暂不更新
            </button>
          )}
          <button
            onClick={onUpdate}
            disabled={installing}
            className="flex-1 rounded bg-zw-accent py-2 text-sm font-medium text-white active:bg-zw-accent/80 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {installing
              ? progress
                ? `更新中... ${progress.percent}%`
                : '更新中...'
              : '立即更新'}
          </button>
        </div>
      </div>
    </div>
  );
}
