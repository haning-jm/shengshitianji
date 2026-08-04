import { clsx } from 'clsx';
import { IS_NATIVE_PHONE } from '@/shared/utils/viewport';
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
      <div
        className={clsx('grid px-1 h-full items-center', IS_NATIVE_PHONE ? 'py-0.5' : 'py-1.5')}
        style={{
          // 手机端保持原布局；PC/网页端使用固定列模板：六神/六亲/干支/纳音/世应/爻符号固定宽度，
          // 神煞列占剩余空间（minmax），保证每行列宽一致、两卦竖直对齐，不再每行独立均分导致参差
          gap: IS_NATIVE_PHONE ? '20px' : '4px',
          gridTemplateColumns: IS_NATIVE_PHONE
            ? (showNayin ? 'auto auto auto auto auto auto 1fr' : 'auto auto auto auto auto 1fr')
            : (showNayin
              ? '1.25rem 1.375rem 1.25rem 1.75rem 0.875rem 2rem minmax(4rem, 1fr)'
              : '1.25rem 1.375rem 1.25rem 0.875rem 2rem minmax(4rem, 1fr)')
        }}
      >
        {/* 六神 */}
        <div className={clsx('text-zw-text-tertiary', IS_NATIVE_PHONE && 'truncate')}>
          {showSixGod && sixGod}
        </div>

        {/* 六亲 */}
        <div className={clsx(IS_NATIVE_PHONE && 'truncate', isYongShen && 'font-bold')} style={{ color: getRelationColor(sixMember?.sixMember.name) }}>
          {showSixMember && (
            <>
              {sixMember?.sixMember.name}
              {isYongShen && <span className="ml-0.5 text-zw-gold text-[0.5rem]">用</span>}
            </>
          )}
        </div>

        {/* 干支 */}
        <div className={clsx('text-center', IS_NATIVE_PHONE && 'truncate')}>
          {sixMember && `${sixMember.heavenStem.name}${sixMember.earthBranch.name}`}
        </div>

        {/* 纳音 - 仅勾选时显示 */}
        {showNayin && (
          <div className={clsx('text-center text-[0.5rem] text-zw-text-tertiary', IS_NATIVE_PHONE && 'truncate')}>
            {nayin || ''}
          </div>
        )}

        {/* 世应 */}
        <div className="text-center text-[0.5625rem] font-bold text-zw-gold shrink-0">
          {isWorld && '世'}
          {isResponse && '应'}
        </div>
        {/* 爻符号：PC/网页端用 CSS 画线避免字符 baseline 不齐；Android 保持原字符渲染 */}
        {IS_NATIVE_PHONE ? (
          <div className="flex items-center justify-center font-mono text-[0.625rem] leading-tight">
            <span className={clsx('inline-block w-10 text-center', sym.yang ? 'text-zw-text-primary' : 'text-zw-text-secondary')}>
              {sym.yang ? '━━' : '━ ━'}
              {sym.label && <span className="text-zw-accent ml-0.5">{sym.label}</span>}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <span className={clsx('inline-flex items-center gap-0.5', sym.yang ? 'text-zw-text-primary' : 'text-zw-text-secondary')}>
              {sym.yang ? (
                <span className="block w-8 h-[2px] rounded-full bg-current" />
              ) : (
                <span className="inline-flex gap-[3px]">
                  <span className="block w-3 h-[2px] rounded-full bg-current" />
                  <span className="block w-3 h-[2px] rounded-full bg-current" />
                </span>
              )}
              {sym.label && (
                <span className="text-zw-accent text-[0.5625rem] leading-none">{sym.label}</span>
              )}
            </span>
          </div>
        )}

        {/* 神煞：PC/网页端左对齐保持与全表对齐线一致；手机端右对齐不变 */}
        <div className={clsx('text-[0.5rem] leading-tight whitespace-nowrap', IS_NATIVE_PHONE ? 'text-right' : 'text-left')}>
          {showGodEvil && godEvils && godEvils.length > 0 && (
            <>
              {godEvils.map((g, i) => (
                <span
                  key={i}
                  className={clsx(
                    'inline-block',
                    g.nature === 'good' && 'text-zw-success',
                    g.nature === 'bad' && 'text-zw-danger',
                    g.nature === 'neutral' && 'text-zw-warning'
                  )}
                >
                  {g.name}{i < godEvils.length - 1 && <span className="text-zw-text-tertiary">·</span>}
                </span>
              ))}
            </>
          )}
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
