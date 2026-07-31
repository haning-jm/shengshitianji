import { useEffect, useRef } from 'react';
import { useHexagramStore } from '@/store/hexagramStore';
import type { AuxiliaryConfig } from '@/core/hexagram/types';

const TOGGLE_ITEMS: { key: keyof AuxiliaryConfig; label: string }[] = [
  { key: 'showSixGod', label: '六神' },
  { key: 'showSixMember', label: '六亲' },
  { key: 'showGodEvil', label: '神煞' },
  { key: 'showNayin', label: '纳音' },
  { key: 'showHighlight', label: '高亮' },
];

interface AuxiliaryToggleProps {
  open: boolean;
  onClose: () => void;
}

export function AuxiliaryToggle({ open, onClose }: AuxiliaryToggleProps) {
  const { auxiliary, setAuxiliary } = useHexagramStore();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    // 延迟绑定避免打开按钮的点击事件立即触发关闭
    setTimeout(() => {
      document.addEventListener('mousedown', handleClick);
      window.addEventListener('keydown', handleEsc);
    }, 0);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div ref={panelRef} className="absolute right-0 top-full mt-1 bg-zw-bg-secondary border border-zw-border rounded-lg p-3 shadow-lg z-10 min-w-[120px]">
      <div className="text-xs font-semibold text-zw-gold mb-2">辅助显示</div>
      <div className="space-y-1">
        {TOGGLE_ITEMS.map(item => (
          <label key={item.key} className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={auxiliary[item.key]}
              onChange={e => setAuxiliary({ [item.key]: e.target.checked })}
              className="rounded"
            />
            <span className="text-zw-text-secondary">{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
