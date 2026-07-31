// 梅花易数专用卦象展示组件
// 以八卦（三爻卦）为基本展示单位，区分于六爻纳甲排盘
// 不含：纳甲干支、六亲、六神、世应、神煞、爻线
// 展示：卦名、SVG八卦符号、上下卦标签、卦名+五行、体用标注、动爻位置、体用生克关系

import { clsx } from 'clsx';
import type { SixtyFourDiagram } from '@/core/hexagram/consts';

interface MeiHuaDiagramViewProps {
  title: string;
  symbols: number[];
  diagram?: SixtyFourDiagram | null;
  tiYong?: { tiName?: string; yongName?: string; relation: string } | null;
  highlight?: boolean;
}

// SVG 八卦符号（从上到下：上爻→下爻）
// 阳爻：一条实线；阴爻：两条断线
const DIAGRAM_SVG: Record<string, React.ReactNode> = {
  '乾': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '兑': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '离': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="20" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '震': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="20" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '巽': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="20" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '坎': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="20" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '艮': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="20" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="20" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '坤': (
    <svg viewBox="0 0 48 56" className="w-16 h-[4.5rem]">
      <line x1="4" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="20" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="20" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
};

export function MeiHuaDiagramView({
  title,
  symbols,
  diagram,
  tiYong,
  highlight = false,
}: MeiHuaDiagramViewProps) {
  const isMoving = (s: number) => s === 6 || s === 9;

  // 体用关系颜色
  const relationColor = tiYong
    ? (tiYong.relation.includes('吉') || tiYong.relation === '比和（吉）'
        ? 'text-zw-success'
        : tiYong.relation.includes('凶')
        ? 'text-zw-danger'
        : 'text-zw-warning')
    : '';

  // 动爻所在位置
  const movingPos = symbols.findIndex(isMoving);
  const movingInUpper = movingPos >= 3;

  // 动爻所在卦的高亮
  const upperIsMoving = highlight && movingInUpper;
  const lowerIsMoving = highlight && !movingInUpper;

  return (
    <div className={clsx(
      'flex-1 flex flex-col rounded-lg border p-3 min-w-[150px]',
      highlight ? 'border-zw-gold bg-zw-bg-secondary' : 'border-zw-border bg-zw-bg-secondary'
    )}>
      {/* 卦名 */}
      <div className="text-center text-sm font-bold text-zw-gold mb-2 pb-2 border-b border-zw-border/50">
        {title}
      </div>

      {/* 动爻位置（固定高度，本卦显示内容，互卦/变卦透明占位） */}
      <div className="min-h-[24px] mb-2 flex items-center justify-center">
        {highlight && movingPos >= 0 && (
          <div className="text-center text-[10px] text-zw-accent px-2 py-0.5 rounded bg-zw-accent/10">
            第{movingPos + 1}爻动 · {movingInUpper ? '上卦' : '下卦'}
          </div>
        )}
      </div>

      {/* 上卦 */}
      {diagram && (
        <div className={clsx(
          'flex flex-col items-center rounded p-2 transition-colors',
          upperIsMoving && 'bg-zw-accent/10'
        )}>
          {/* 上卦标签 + 体用标注 */}
          <div className="flex items-center gap-1.5 mb-1 min-h-[18px]">
            <span className="text-[10px] text-zw-text-tertiary">上卦</span>
            {tiYong?.tiName === diagram.top.name && (
              <span className="text-[10px] text-zw-gold font-bold px-1.5 rounded bg-zw-gold/15 border border-zw-gold/30">体</span>
            )}
            {tiYong?.yongName === diagram.top.name && (
              <span className="text-[10px] text-zw-accent font-bold px-1.5 rounded bg-zw-accent/15 border border-zw-accent/30">用</span>
            )}
          </div>
          {/* SVG 八卦符号 */}
          <div className="text-zw-text-primary mb-1">
            {DIAGRAM_SVG[diagram.top.name]}
          </div>
          {/* 卦名 + 五行 */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-zw-text-primary font-medium">{diagram.top.name}</span>
            <span className="text-[10px] text-zw-text-tertiary">·</span>
            <span className="text-[10px] text-zw-text-tertiary">{diagram.top.element.name}</span>
          </div>
        </div>
      )}

      {/* 上下卦分隔线 */}
      <div className="border-t border-dashed border-zw-gold/30 my-2" />

      {/* 下卦 */}
      {diagram && (
        <div className={clsx(
          'flex flex-col items-center rounded p-2 transition-colors',
          lowerIsMoving && 'bg-zw-accent/10'
        )}>
          {/* 下卦标签 + 体用标注 */}
          <div className="flex items-center gap-1.5 mb-1 min-h-[18px]">
            <span className="text-[10px] text-zw-text-tertiary">下卦</span>
            {tiYong?.tiName === diagram.bottom.name && (
              <span className="text-[10px] text-zw-gold font-bold px-1.5 rounded bg-zw-gold/15 border border-zw-gold/30">体</span>
            )}
            {tiYong?.yongName === diagram.bottom.name && (
              <span className="text-[10px] text-zw-accent font-bold px-1.5 rounded bg-zw-accent/15 border border-zw-accent/30">用</span>
            )}
          </div>
          {/* SVG 八卦符号 */}
          <div className="text-zw-text-primary mb-1">
            {DIAGRAM_SVG[diagram.bottom.name]}
          </div>
          {/* 卦名 + 五行 */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-zw-text-primary font-medium">{diagram.bottom.name}</span>
            <span className="text-[10px] text-zw-text-tertiary">·</span>
            <span className="text-[10px] text-zw-text-tertiary">{diagram.bottom.element.name}</span>
          </div>
        </div>
      )}

      {/* 体用生克关系（固定高度，本卦显示内容，互卦/变卦透明占位） */}
      <div className="min-h-[28px] mt-2 flex items-center justify-center">
        {tiYong && (
          <div className={clsx(
            'text-center text-xs py-1 px-2 rounded font-semibold w-full',
            relationColor,
            'bg-zw-bg-primary/50'
          )}>
            {tiYong.relation}
          </div>
        )}
      </div>
    </div>
  );
}
