import { useEffect, type ReactNode } from 'react';

interface SettingsModalProps {
  title?: string;
  children: ReactNode;
  onClose: () => void;
}

export function SettingsModal({ title = '设置', children, onClose }: SettingsModalProps) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="bg-zw-bg-secondary rounded-lg border border-zw-border w-full max-w-sm max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zw-border">
          <h3 id="settings-modal-title" className="text-sm font-bold text-zw-gold">{title}</h3>
          <button onClick={onClose} className="text-zw-text-tertiary text-xl leading-none" aria-label="关闭">
            &times;
          </button>
        </div>
        <div className="overflow-y-auto p-4 space-y-3">{children}</div>
      </div>
    </div>
  );
}
