// 梅花易数专用卦象展示组件
// 以八卦（三爻卦）为基本展示单位，区分于六爻纳甲排盘
// 不含：纳甲干支、六亲、六神、世应、神煞、爻线
// 展示：卦名、SVG八卦符号、上下卦标签、卦名+五行、体用标注、动爻位置、体用生克关系

import { clsx } from 'clsx';
import type { SixtyFourDiagram } from '@/shared/hexagram/consts';

interface MeiHuaDiagramViewProps {
  title: string;
  symbols: number[];
  diagram?: SixtyFourDiagram | null;
  tiYong?: { tiName?: string; yongName?: string; relation: string } | null;
  highlight?: boolean;
}

// SVG 八卦符号（从上到下：上爻→下爻）
// 阳爻：一条实线；阴爻：两条断线
// 响应式尺寸：移动端较小，桌面端正常
const DIAGRAM_SVG: Record<string, React.ReactNode> = {
  '乾': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '兑': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
      <line x1="4" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '离': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="20" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '震': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
      <line x1="4" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="20" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '巽': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="20" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '坎': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
      <line x1="4" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="20" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '艮': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
      <line x1="4" y1="10" x2="44" y2="10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="28" x2="20" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="4" y1="46" x2="20" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="46" x2="44" y2="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),
  '坤': (
    <svg viewBox="0 0 48 56" className="w-12 h-[3.5rem] sm:w-14 sm:h-[4rem] md:w-16 md:h-[4.5rem]">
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
      'flex-1 flex flex-col rounded border p-1.5 min-w-0',
      highlight ? 'border-zw-gold bg-zw-bg-secondary' : 'border-zw-border bg-zw-bg-secondary'
    )}>
      {/* 卦名 */}
      <div className="text-center text-[0.6875rem] font-bold text-zw-gold mb-1 pb-1 border-b border-zw-border/50">
        {title}
      </div>

      {/* 动爻位置（固定高度，本卦显示内容，互卦/变卦透明占位） */}
      <div className=" mb-1 flex items-center justify-center">
        {highlight && movingPos >= 0 && (
          <div className="text-center text-[0.6875rem] text-zw-accent px-1.5 py-0.5 rounded bg-zw-accent/10">
            第{movingPos + 1}爻动 · {movingInUpper ? '上卦' : '下卦'}
          </div>
        )}
      </div>

      {/* 上卦 */}
      {diagram && (
        <div className={clsx(
          'flex flex-col items-center rounded p-1 transition-colors',
          upperIsMoving && 'bg-zw-accent/10'
        )}>
          {/* 上卦标签 + 体用标注 */}
          <div className="flex items-center gap-1 mb-0.5 ">
            <span className=" text-[0.6875rem] text-zw-text-tertiary">上卦</span>
            {tiYong?.tiName === diagram.top.name && (
              <span className=" text-[0.6875rem] text-zw-gold font-bold px-1 rounded bg-zw-gold/15 border border-zw-gold/30">体</span>
            )}
            {tiYong?.yongName === diagram.top.name && (
              <span className=" text-[0.6875rem] text-zw-accent font-bold px-1 rounded bg-zw-accent/15 border border-zw-accent/30">用</span>
            )}
          </div>
          {/* SVG 八卦符号 */}
          <div className="text-zw-text-primary mb-0.5">
            {DIAGRAM_SVG[diagram.top.name]}
          </div>
          {/* 卦名 + 五行 */}
          <div className="flex items-center gap-0.5">
            <span className=" text-[0.6875rem] text-zw-text-primary font-medium">{diagram.top.name}</span>
            <span className=" text-[0.6875rem] text-zw-text-tertiary">·</span>
            <span className=" text-[0.6875rem] text-zw-text-tertiary">{diagram.top.element.name}</span>
          </div>
        </div>
      )}

      {/* 上下卦分隔线 */}
      <div className="border-t border-dashed border-zw-gold/30 my-1" />

      {/* 下卦 */}
      {diagram && (
        <div className={clsx(
          'flex flex-col items-center rounded p-1 transition-colors',
          lowerIsMoving && 'bg-zw-accent/10'
        )}>
          {/* 下卦标签 + 体用标注 */}
          <div className="flex items-center gap-1 mb-0.5 ">
            <span className=" text-[0.6875rem] text-zw-text-tertiary">下卦</span>
            {tiYong?.tiName === diagram.bottom.name && (
              <span className=" text-[0.6875rem] text-zw-gold font-bold px-1 rounded bg-zw-gold/15 border border-zw-gold/30">体</span>
            )}
            {tiYong?.yongName === diagram.bottom.name && (
              <span className=" text-[0.6875rem] text-zw-accent font-bold px-1 rounded bg-zw-accent/15 border border-zw-accent/30">用</span>
            )}
          </div>
          {/* SVG 八卦符号 */}
          <div className="text-zw-text-primary mb-0.5">
            {DIAGRAM_SVG[diagram.bottom.name]}
          </div>
          {/* 卦名 + 五行 */}
          <div className="flex items-center gap-0.5">
            <span className=" text-[0.6875rem] text-zw-text-primary font-medium">{diagram.bottom.name}</span>
            <span className=" text-[0.6875rem] text-zw-text-tertiary">·</span>
            <span className=" text-[0.6875rem] text-zw-text-tertiary">{diagram.bottom.element.name}</span>
          </div>
        </div>
      )}

      {/* 体用生克关系（固定高度，本卦显示内容，互卦/变卦透明占位） */}
      <div className=" mt-1 flex items-center justify-center">
        {tiYong && (
          <div className={clsx(
            'text-center text-[0.6875rem] py-0.5 px-1 rounded font-semibold w-full',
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
