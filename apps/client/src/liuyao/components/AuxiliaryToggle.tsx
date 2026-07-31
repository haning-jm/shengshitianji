import { useHexagramStore } from '@/shared/store/hexagramStore';
import type { AuxiliaryConfig } from '@/shared/hexagram/types';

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

export function AuxiliaryToggle({ open }: AuxiliaryToggleProps) {
  const { auxiliary, setAuxiliary } = useHexagramStore();

  if (!open) return null;

  return (
    <div className="absolute right-0 top-full mt-1 bg-zw-bg-secondary border border-zw-border rounded-lg p-2 shadow-lg z-10 whitespace-nowrap">
      <div className="text-[0.625rem] font-semibold text-zw-gold mb-1">辅助显示</div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {TOGGLE_ITEMS.map(item => (
          <label key={item.key} className="flex items-center gap-1 text-[0.625rem] cursor-pointer">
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
