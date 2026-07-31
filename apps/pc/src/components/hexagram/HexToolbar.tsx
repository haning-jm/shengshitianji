import { useState, useEffect, type ReactNode } from 'react';
import { useHexagramStore } from '@/store/hexagramStore';
import { AuxiliaryToggle } from '@/components/hexagram/AuxiliaryToggle';
import { toast } from '@/components/ui/toast';
import { LockIcon, UnlockIcon, SettingsIcon } from '@/components/layout/icons';

export interface HexToolbarRenderProps {
  showRecords: boolean;
  locked: boolean;
  closeRecords: () => void;
}

interface HexToolbarProps {
  title: string;
  /** 页面类型：用于快照保存/恢复，区分六爻和梅花 */
  pageType: 'liuyao' | 'meihua';
  /** 主内容区；接收 showRecords / locked 状态以决定渲染卦例管理或起卦界面 */
  children: (props: HexToolbarRenderProps) => ReactNode;
}

export function HexToolbar({ title, pageType, children }: HexToolbarProps) {
  const [showRecords, setShowRecords] = useState(false);
  const [auxOpen, setAuxOpen] = useState(false);
  const {
    symbols,
    mainDiagram,
    saveCurrentHexagram,
    reset,
    locked,
    setLocked,
    skipNextReset,
    clearSkipNextReset,
    saveSnapshot,
    restoreSnapshot,
  } = useHexagramStore();

  // 页面挂载时：恢复快照（如果有）或重置 store
  // 从卦例加载跳转过来时（skipNextReset=true）保留数据
  useEffect(() => {
    if (skipNextReset) {
      clearSkipNextReset();
    } else if (!restoreSnapshot(pageType)) {
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 页面卸载时：保存当前状态快照
  useEffect(() => {
    return () => {
      saveSnapshot(pageType);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasResult = symbols.length === 6 && !!mainDiagram;

  const handleSave = async () => {
    const id = await saveCurrentHexagram();
    if (id) {
      toast('保存成功', 'success');
    } else {
      toast('保存失败：请先起卦', 'error');
    }
  };

  return (
    <div className="h-full flex flex-col p-4 gap-3">
      {/* 顶部栏 */}
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-zw-gold">{title}</h1>
        <div className="flex gap-2 relative">
          <button
            onClick={() => setShowRecords(!showRecords)}
            className="px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border"
          >
            {showRecords ? '返回起卦' : '卦例管理'}
          </button>
          <button
            onClick={handleSave}
            disabled={!hasResult}
            className="px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border disabled:opacity-50"
          >
            保存
          </button>
          <button
            onClick={reset}
            className="px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border"
          >
            重新起卦
          </button>
          <button
            onClick={() => setLocked(!locked)}
            aria-label={locked ? '解锁卦象' : '锁定卦象'}
            className="px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border"
          >
            {locked ? <LockIcon className="w-3.5 h-3.5" /> : <UnlockIcon className="w-3.5 h-3.5" />}
          </button>
          <div className="relative">
            <button
              onClick={() => setAuxOpen(!auxOpen)}
              aria-label="辅助设置"
              className="px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border"
            >
              <SettingsIcon className="w-3.5 h-3.5" />
            </button>
            <AuxiliaryToggle open={auxOpen} onClose={() => setAuxOpen(false)} />
          </div>
        </div>
      </div>

      {children({ showRecords, locked, closeRecords: () => setShowRecords(false) })}
    </div>
  );
}
