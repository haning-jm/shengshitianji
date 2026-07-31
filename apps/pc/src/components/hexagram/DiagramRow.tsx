import { clsx } from 'clsx';
import type { SixMemberInfo } from '@/core/hexagram/core';
import type { GodEvilResult } from '@/core/hexagram/types';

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
        'flex items-center justify-between px-3 py-1.5 text-xs border-b border-zw-border/50',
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
      {/* 左侧：六神 */}
      <div className="w-12 text-zw-text-tertiary">
        {showSixGod && sixGod}
      </div>

      {/* 六亲 */}
      <div className={clsx('w-12', isYongShen && 'font-bold')} style={{ color: getRelationColor(sixMember?.sixMember.name) }}>
        {showSixMember && (
          <>
            {sixMember?.sixMember.name}
            {isYongShen && <span className="ml-0.5 text-zw-gold text-[10px]">用</span>}
          </>
        )}
      </div>

      {/* 干支 */}
      <div className="flex-1 text-center">
        {sixMember && `${sixMember.heavenStem.name}${sixMember.earthBranch.name}`}
      </div>

      {/* 纳音 */}
      {showNayin && nayin && (
        <div className="w-12 text-center text-[10px] text-zw-text-tertiary">
          {nayin}
        </div>
      )}

      {/* 世应 */}
      <div className="w-8 text-center text-zw-gold">
        {isWorld && '世'}
        {isResponse && '应'}
      </div>

      {/* 爻符号 */}
      <div className="w-14 text-center font-bold">
        <span className={clsx(
          'text-[10px] mr-1',
          isMoving ? 'text-zw-accent' : 'text-zw-text-tertiary'
        )}>
          {sym.name}
        </span>
        <span className={sym.yang ? 'text-zw-text-primary' : 'text-zw-text-secondary'}>
          {sym.yang ? '——' : '--'}
        </span>
        {sym.label && <span className="text-zw-accent text-[10px] ml-0.5">{sym.label}</span>}
      </div>

      {/* 神煞 */}
      <div className="w-20 text-right text-[10px] text-zw-text-tertiary">
        {showGodEvil && godEvils?.map(g => g.name).join(' ')}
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
    '父母': '#34d399',
  };
  return relation ? colorMap[relation] || '#e2e8f0' : '#e2e8f0';
}
