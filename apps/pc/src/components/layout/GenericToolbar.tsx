import type { ReactNode } from 'react';
import { LockIcon, UnlockIcon, SettingsIcon, HistoryIcon, SaveIcon, RefreshIcon } from './icons';

export interface GenericToolbarProps {
  title: string;
  children: ReactNode;
  /** 历史/案例按钮回调 */
  onHistory?: () => void;
  historyLabel?: string;
  /** 保存按钮回调 */
  onSave?: () => void;
  saveLabel?: string;
  saveDisabled?: boolean;
  /** 重置/重起按钮回调 */
  onReset?: () => void;
  resetLabel?: string;
  /** 锁定状态与切换回调 */
  locked?: boolean;
  onLockToggle?: () => void;
  /** 设置按钮回调 */
  onSettings?: () => void;
  settingsOpen?: boolean;
  /** 右侧额外内容（如分享、导出等） */
  extra?: ReactNode;
}

export function GenericToolbar({
  title,
  children,
  onHistory,
  historyLabel = '历史',
  onSave,
  saveLabel = '保存',
  saveDisabled = false,
  onReset,
  resetLabel = '重起',
  locked = false,
  onLockToggle,
  onSettings,
  settingsOpen = false,
  extra,
}: GenericToolbarProps) {
  const btnClass =
    'px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border transition-colors disabled:opacity-50 flex items-center gap-1.5';

  return (
    <div className="h-full flex flex-col p-4 gap-3">
      {/* 顶部栏 */}
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-zw-gold">{title}</h1>
        <div className="flex items-center gap-2">
          {onHistory && (
            <button onClick={onHistory} className={btnClass}>
              <HistoryIcon className="w-3.5 h-3.5" />
              {historyLabel}
            </button>
          )}
          {onSave && (
            <button onClick={onSave} disabled={saveDisabled} className={btnClass}>
              <SaveIcon className="w-3.5 h-3.5" />
              {saveLabel}
            </button>
          )}
          {onReset && (
            <button onClick={onReset} className={btnClass}>
              <RefreshIcon className="w-3.5 h-3.5" />
              {resetLabel}
            </button>
          )}
          {onLockToggle && (
            <button
              onClick={onLockToggle}
              aria-label={locked ? '解锁' : '锁定'}
              className={[
                btnClass,
                locked ? 'border-zw-gold/60 text-zw-gold bg-zw-gold/10' : '',
              ].join(' ')}
            >
              {locked ? <LockIcon className="w-3.5 h-3.5" /> : <UnlockIcon className="w-3.5 h-3.5" />}
            </button>
          )}
          {onSettings && (
            <button
              onClick={onSettings}
              aria-label="设置"
              className={[
                btnClass,
                settingsOpen ? 'border-zw-accent/60 text-zw-accent bg-zw-accent/10' : '',
              ].join(' ')}
            >
              <SettingsIcon className="w-3.5 h-3.5" />
            </button>
          )}
          {extra}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
