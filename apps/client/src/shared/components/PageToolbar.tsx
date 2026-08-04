import type { ReactNode } from 'react';
import { LockIcon, UnlockIcon, SettingsIcon, HistoryIcon, SaveIcon, RefreshIcon } from '@/shared/components/icons';
import { useIsMobileLayout } from '@/shared/hooks/useIsMobileLayout';
import { clsx } from 'clsx';

export interface PageToolbarProps {
  title: string;
  historyLabel?: string;
  locked: boolean;
  onToggleHistory: () => void;
  onSave: () => void;
  onReset: () => void;
  onToggleLock: () => void;
  onOpenSettings: () => void;
  canSave?: boolean;
  hideSave?: boolean;
  children: ReactNode;
}

export function PageToolbar({
  title,
  historyLabel = '历史',
  locked,
  onToggleHistory,
  onSave,
  onReset,
  onToggleLock,
  onOpenSettings,
  canSave = true,
  hideSave,
  children,
}: PageToolbarProps) {
  const isMobile = useIsMobileLayout();

  // 桌面端（PC + 网页）：舒展样式，带图标，无背景框；无内边距，与紫微命盘页间距一致（内容贴近导航栏）
  if (!isMobile) {
    const btnClass = 'px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border transition-colors disabled:opacity-50 flex items-center gap-1.5';
    return (
      <div className="h-full flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-zw-gold">{title}</h1>
          <div className="flex items-center gap-2">
            <button onClick={onToggleHistory} className={btnClass}>
              <HistoryIcon className="w-3.5 h-3.5" />
              {historyLabel}
            </button>
            {!hideSave && (
              <button onClick={onSave} disabled={!canSave} className={btnClass}>
                <SaveIcon className="w-3.5 h-3.5" />
                保存
              </button>
            )}
            <button onClick={onReset} className={btnClass}>
              <RefreshIcon className="w-3.5 h-3.5" />
              重起
            </button>
            <button
              onClick={onToggleLock}
              aria-label={locked ? '解锁' : '锁定'}
              className={clsx(btnClass, locked ? 'border-zw-gold/60 text-zw-gold bg-zw-gold/10' : '')}
            >
              {locked ? <LockIcon className="w-3.5 h-3.5" /> : <UnlockIcon className="w-3.5 h-3.5" />}
            </button>
            <button onClick={onOpenSettings} aria-label="设置" className={btnClass}>
              <SettingsIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto">
          {children}
        </div>
      </div>
    );
  }

  // 移动端（Android）：紧凑样式，卡片化背景框，无图标
  return (
    <div className="h-full flex flex-col p-2 gap-2">
      <div className="flex items-center justify-between shrink-0 bg-zw-bg-secondary rounded-lg border border-zw-border px-2 py-1">
        <h1 className="text-lg font-bold text-zw-gold">{title}</h1>
        <div className="flex gap-1 relative">
          <button
            onClick={onToggleHistory}
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.6875rem] text-zw-text-secondary hover:bg-zw-border"
          >
            {historyLabel}
          </button>
          {!hideSave && (
            <button
              onClick={onSave}
              disabled={!canSave}
              className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.6875rem] text-zw-text-secondary hover:bg-zw-border disabled:opacity-50"
            >
              保存
            </button>
          )}
          <button
            onClick={onReset}
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.6875rem] text-zw-text-secondary hover:bg-zw-border"
          >
            重起
          </button>
          <button
            onClick={() => onToggleLock()}
            aria-label={locked ? '解锁' : '锁定'}
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.6875rem] text-zw-text-secondary hover:bg-zw-border"
          >
            {locked ? <LockIcon className="w-3 h-3" /> : <UnlockIcon className="w-3 h-3" />}
          </button>
          <button
            onClick={onOpenSettings}
            aria-label="设置"
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.6875rem] text-zw-text-secondary hover:bg-zw-border"
          >
            <SettingsIcon className="w-3 h-3" />
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
