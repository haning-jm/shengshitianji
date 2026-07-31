import { useEffect } from 'react';

interface HistoryItem {
  id: string;
  title: string;
  subtitle?: string;
  date?: string;
}

interface HistoryModalProps {
  title: string;
  items: HistoryItem[];
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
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
      aria-labelledby="history-modal-title"
    >
      <div
        className="bg-zw-bg-secondary rounded-lg border border-zw-border w-full max-w-md max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zw-border">
          <h3 id="history-modal-title" className="text-sm font-bold text-zw-gold">{title}</h3>
          <button onClick={onClose} className="text-zw-text-tertiary text-xl leading-none" aria-label="关闭">
            &times;
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="text-center py-8 text-zw-text-tertiary text-xs">{emptyText}</div>
          ) : (
            <div className="space-y-1">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 p-2 bg-zw-bg-primary rounded border border-zw-border"
                >
                  <button
                    onClick={() => onLoad(item.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="text-xs text-zw-text-primary truncate">{item.title}</div>
                    {item.subtitle && (
                      <div className=" text-[0.6875rem] text-zw-text-tertiary truncate">{item.subtitle}</div>
                    )}
                    {item.date && (
                      <div className=" text-[0.6875rem] text-zw-text-tertiary">{item.date}</div>
                    )}
                  </button>
                  <button
                    onClick={() => onDelete(item.id)}
                    className=" text-[0.6875rem] text-zw-danger hover:text-zw-danger/80 px-2 py-1 rounded border border-zw-border"
                  >
                    删除
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
