import type { ReactNode } from 'react';
import { LockIcon, UnlockIcon, SettingsIcon } from '@/shared/components/icons';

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
