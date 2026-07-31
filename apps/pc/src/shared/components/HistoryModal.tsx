import { useEffect, useRef } from 'react';
import { CloseIcon, TrashIcon } from '@/components/layout/icons';

export interface HistoryItem {
  id: string;
  title: string;
  subtitle: string;
  date: string;
}

export interface HistoryModalProps {
  title: string;
  items: HistoryItem[];
  onLoad: (id: string) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
  emptyText?: string;
}

export function HistoryModal({
  title,
  items,
  onLoad,
  onDelete,
  onClose,
  emptyText = '暂无记录',
}: HistoryModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
    >
      <div className="bg-zw-bg-secondary border border-zw-border rounded-xl w-full max-w-md max-h-[80vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-zw-border">
          <h3 className="text-sm font-semibold text-zw-text-primary">{title}</h3>
          <button
            onClick={onClose}
            className="text-zw-text-tertiary hover:text-zw-text-primary transition-colors"
            aria-label="关闭"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 min-h-0">
          {items.length === 0 ? (
            <div className="text-xs text-zw-text-tertiary py-8 text-center">{emptyText}</div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zw-bg-primary hover:bg-zw-bg-tertiary group transition-colors"
              >
                <button
                  onClick={() => onLoad(item.id)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="text-xs font-medium text-zw-text-primary truncate">{item.title}</div>
                  <div className="text-[0.6875rem] text-zw-text-tertiary mt-0.5">{item.subtitle}</div>
                  <div className="text-[0.625rem] text-zw-text-tertiary mt-0.5">{item.date}</div>
                </button>
                {onDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(item.id);
                    }}
                    className="text-zw-text-tertiary hover:text-zw-danger opacity-0 group-hover:opacity-100 transition-all p-1"
                    title="删除"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
