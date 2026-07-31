import { clsx } from 'clsx';
import type { SixMemberInfo } from '@/shared/hexagram/core';
import type { GodEvilResult } from '@/shared/hexagram/types';

interface DiagramRowProps {
  position: number;          // 0-5（0为初爻）
  symbol: number;            // 6/7/8/9
  sixMember?: SixMemberInfo;
  sixGod?: string;
  isWorld: boolean;
  isResponse: boolean;
  decoration?: string;       // CSS class 字符串（来自 core.ts getDecoration）
  godEvils?: GodEvilResult[];
  nayin?: string;
  showSixGod: boolean;
  showSixMember: boolean;
  showGodEvil: boolean;
  showNayin: boolean;
  editable: boolean;
  onSymbolChange?: (value: number) => void;
  isYongShen?: boolean;
}

const SYMBOL_MAP: Record<number, { label: string; yang: boolean; name: string }> = {
  6: { label: '×', yang: false, name: '老阴' },
  7: { label: '', yang: true, name: '少阳' },
  8: { label: '', yang: false, name: '少阴' },
  9: { label: '○', yang: true, name: '老阳' },
};

export function DiagramRow({
  position: _position,
  symbol,
  sixMember,
  sixGod,
  isWorld,
  isResponse,
  decoration,
  godEvils,
  nayin,
  showSixGod,
  showSixMember,
  showGodEvil,
  showNayin,
  editable,
  onSymbolChange,
  isYongShen = false,
}: DiagramRowProps) {
  const sym = SYMBOL_MAP[symbol] || { label: '', yang: false };
  const isMoving = symbol === 6 || symbol === 9;
  const decoClasses = decoration || '';

  const handleClick = () => {
    if (!editable || !onSymbolChange) return;
    const next = symbol === 6 ? 7 : symbol === 7 ? 8 : symbol === 8 ? 9 : 6;
    onSymbolChange(next);
  };

  return (
    <div
      className={clsx(
        'flex flex-col text-[0.5625rem] border-b border-zw-border/50 flex-1 min-h-0',
        isMoving && 'bg-zw-accent/10',
        isYongShen && 'bg-zw-gold/10 border-l-2 border-l-zw-gold',
        decoClasses.includes('dead') && 'border-dashed border-zw-text-tertiary',
        decoClasses.includes('monthBreak') && 'line-through',
        decoClasses.includes('dayBreak') && 'line-through text-zw-danger',
        decoClasses.includes('active') && 'animate-pulse',
        editable && 'cursor-pointer hover:bg-zw-bg-primary'
      )}
      onClick={handleClick}
    >
      <div className={clsx(
        'grid gap-1 px-1 py-0.5 h-full items-center',
        showNayin ? 'grid-cols-6' : 'grid-cols-5'
      )}>
        {/* 六神 */}
        <div className="text-zw-text-tertiary truncate">
          {showSixGod && sixGod}
        </div>

        {/* 六亲 */}
        <div className={clsx('truncate', isYongShen && 'font-bold')} style={{ color: getRelationColor(sixMember?.sixMember.name) }}>
          {showSixMember && (
            <>
              {sixMember?.sixMember.name}
              {isYongShen && <span className="ml-0.5 text-zw-gold text-[0.5rem]">用</span>}
            </>
          )}
        </div>

        {/* 干支 */}
        <div className="text-center truncate">
          {sixMember && `${sixMember.heavenStem.name}${sixMember.earthBranch.name}`}
        </div>

        {/* 纳音 - 仅勾选时显示 */}
        {showNayin && (
          <div className="text-center text-[0.5rem] text-zw-text-tertiary truncate">
            {nayin || ''}
          </div>
        )}

        {/* 爻符号 + 世应 */}
        <div className="text-center font-bold truncate">
          {isWorld && <span className="text-zw-gold mr-0.5">世</span>}
          {isResponse && <span className="text-zw-gold mr-0.5">应</span>}
          <span className={sym.yang ? 'text-zw-text-primary' : 'text-zw-text-secondary'}>
            {sym.yang ? '——' : '--'}
          </span>
          {sym.label && <span className="text-zw-accent ml-0.5">{sym.label}</span>}
        </div>

        {/* 神煞 */}
        <div className="text-right text-[0.5rem] text-zw-text-tertiary leading-tight break-all">
          {showGodEvil && godEvils && godEvils.length > 0 && godEvils.map(g => g.name).join('·')}
        </div>
      </div>

    </div>
  );
}

function getRelationColor(relation?: string): string {
  const colorMap: Record<string, string> = {
    '兄弟': 'var(--zw-info)',
    '子孙': 'var(--zw-info)',
    '妻财': 'var(--zw-warning)',
    '官鬼': 'var(--zw-accent)',
    '父母': 'var(--zw-success)',
  };
  return relation ? colorMap[relation] || 'var(--zw-text-secondary)' : 'var(--zw-text-secondary)';
}
