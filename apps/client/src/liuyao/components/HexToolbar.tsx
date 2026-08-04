import { useState, useEffect, useRef, type ReactNode } from 'react';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import { AuxiliaryToggle } from '@/liuyao/components/AuxiliaryToggle';
import { toast } from '@/shared/components/toast';
import { LockIcon, UnlockIcon, SettingsIcon } from '@/shared/components/icons';
import { useIsMobileLayout } from '@/shared/hooks/useIsMobileLayout';
import { clsx } from 'clsx';

export interface HexToolbarRenderProps {
  showRecords: boolean;
  locked: boolean;
  /** 关闭卦例管理界面，返回起卦界面 */
  closeRecords: () => void;
}

interface HexToolbarProps {
  title: string;
  /** 页面类型：用于快照保存/恢复，区分六爻和梅花 */
  pageType: 'liuyao' | 'meihua';
  /** 主内容区；接收 showRecords / locked / closeRecords 状态以决定渲染卦例管理或起卦界面 */
  children: (props: HexToolbarRenderProps) => ReactNode;
}

export function HexToolbar({ title, pageType, children }: HexToolbarProps) {
  const [showRecords, setShowRecords] = useState(false);
  const [auxOpen, setAuxOpen] = useState(false);
  const isMobile = useIsMobileLayout();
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

  // 用 ref 跟踪最新的 locked 值，确保卸载时能读到
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  // 页面挂载时：锁定则恢复快照，否则重置
  // 从卦例加载跳转过来时（skipNextReset=true）保留数据
  useEffect(() => {
    if (skipNextReset) {
      clearSkipNextReset();
    } else if (lockedRef.current) {
      restoreSnapshot(pageType);
    } else {
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 页面卸载时：锁定则保存快照，否则清除
  useEffect(() => {
    return () => {
      if (lockedRef.current) {
        saveSnapshot(pageType);
      }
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

  // 桌面端（PC + 网页）：舒展样式，带图标，无背景框；无内边距，与紫微命盘页间距一致（内容贴近导航栏）
  if (!isMobile) {
    const btnClass = 'px-3 py-1 bg-zw-bg-secondary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border transition-colors disabled:opacity-50 flex items-center gap-1.5';
    return (
      <div className="h-full flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-zw-gold">{title}</h1>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowRecords(!showRecords)} className={btnClass}>
              {showRecords ? '返回起卦' : '卦例管理'}
            </button>
            <button onClick={handleSave} disabled={!hasResult} className={btnClass}>
              保存
            </button>
            <button onClick={reset} className={btnClass}>
              重新起卦
            </button>
            <button
              onClick={() => setLocked(!locked)}
              aria-label={locked ? '解锁卦象' : '锁定卦象'}
              className={clsx(btnClass, locked ? 'border-zw-gold/60 text-zw-gold bg-zw-gold/10' : '')}
            >
              {locked ? <LockIcon className="w-3.5 h-3.5" /> : <UnlockIcon className="w-3.5 h-3.5" />}
            </button>
            <div className="relative">
              <button onClick={() => setAuxOpen(!auxOpen)} aria-label="辅助设置" className={btnClass}>
                <SettingsIcon className="w-3.5 h-3.5" />
              </button>
              <AuxiliaryToggle open={auxOpen} onClose={() => setAuxOpen(false)} />
            </div>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto">
          {children({ showRecords, locked, closeRecords: () => setShowRecords(false) })}
        </div>
      </div>
    );
  }

  // 移动端（Android）：紧凑样式，卡片化背景框
  return (
    <div className="h-full flex flex-col p-1.5 gap-1.5">
      {/* 顶部栏 */}
      <div className="flex items-center justify-between shrink-0 bg-zw-bg-secondary rounded-lg border border-zw-border px-2 py-1">
        <h1 className="text-base font-bold text-zw-gold">{title}</h1>
        <div className="flex gap-1 relative">
          <button
            onClick={() => setShowRecords(!showRecords)}
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.625rem] text-zw-text-secondary hover:bg-zw-border"
          >
            {showRecords ? '返回' : '卦例'}
          </button>
          <button
            onClick={handleSave}
            disabled={!hasResult}
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.625rem] text-zw-text-secondary hover:bg-zw-border disabled:opacity-50"
          >
            保存
          </button>
          <button
            onClick={reset}
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.625rem] text-zw-text-secondary hover:bg-zw-border"
          >
            重起
          </button>
          <button
            onClick={() => setLocked(!locked)}
            aria-label={locked ? '解锁卦象' : '锁定卦象'}
            className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.625rem] text-zw-text-secondary hover:bg-zw-border"
          >
            {locked ? <LockIcon className="w-3 h-3" /> : <UnlockIcon className="w-3 h-3" />}
          </button>
          <div className="relative">
            <button
              onClick={() => setAuxOpen(!auxOpen)}
              aria-label="辅助设置"
              className="px-2 py-1 bg-zw-bg-primary border border-zw-border rounded text-[0.625rem] text-zw-text-secondary hover:bg-zw-border"
            >
              <SettingsIcon className="w-3 h-3" />
            </button>
            <AuxiliaryToggle open={auxOpen} onClose={() => setAuxOpen(false)} />
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {children({ showRecords, locked, closeRecords: () => setShowRecords(false) })}
      </div>
    </div>
  );
}
