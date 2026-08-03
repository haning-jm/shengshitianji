import { motion } from 'framer-motion';
import { memo } from 'react';
import type { Palace, Star } from '@/ziwei/core/types';
import { STEMS, BRANCHES } from '@/ziwei/core/constants';
import clsx from 'clsx';

interface PalaceCellProps {
  palace: Palace;
  onClick?: () => void;
  onStarClick?: (star: Star) => void;
  isSelected?: boolean;
  isSanFang?: boolean;
  delay?: number;
  overlayStarSiHua?: Record<string, string>;
  overlayLabel?: string;
  onSiHuaClick?: (starName: string, siHua: string) => void;
}

const SIHUA_STYLES: Record<string, string> = {
  '禄': 'text-zw-success bg-zw-success/10 border-zw-success/30',
  '权': 'text-zw-info bg-zw-info/10 border-zw-info/30',
  '科': 'text-zw-warning bg-zw-warning/10 border-zw-warning/30',
  '忌': 'text-zw-danger bg-zw-danger/10 border-zw-danger/30',
};

const SiHuaBadge = ({
  siHua, overlay, label, onClick,
}: {
  siHua: string;
  overlay?: boolean;
  label?: string;
  onClick?: (e: React.MouseEvent) => void;
}) => {
  return (
    <span
      className={clsx(
        'inline-flex items-center text-[0.6875rem] px-1 rounded-full border leading-none py-0 font-bold ml-1 flex-shrink-0',
        SIHUA_STYLES[siHua],
        overlay && 'border-dashed opacity-80',
        onClick && 'cursor-pointer hover:opacity-100',
      )}
      onClick={onClick}
    >
      {overlay && label && <span className="mr-px opacity-70">{label}</span>}
      {siHua}
    </span>
  );
};

const PalaceCell = memo(function PalaceCell({
  palace, onClick, onStarClick, isSelected, isSanFang, delay = 0,
  overlayStarSiHua, overlayLabel, onSiHuaClick,
}: PalaceCellProps) {
  const { branch, stem, name, stars, daXianAge, isCurrentDaXian, isMingGong, isShenGong, isEmpty, borrowedFromBranch, borrowedStars } = palace;
  const ganzhi = `${STEMS[stem]}${BRANCHES[branch]}`;

  const majorStars = stars.filter(s => s.type === 'major');
  const minorStars = stars.filter(s => s.type === 'minor' || s.type === 'misc');
  const luckyStars = stars.filter(s => s.type === 'lucky');
  const shaStars = stars.filter(s => s.type === 'sha');

  const ariaLabel = `${name} ${ganzhi}：${majorStars.length > 0 ? majorStars.map(s => s.name).join('、') : '空宫'}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      data-palace-cell="true"
      className="relative flex flex-col p-0.5 cursor-pointer h-full overflow-hidden"
      style={{
        minHeight: '0',
        background: isCurrentDaXian
          ? 'color-mix(in srgb, var(--zw-accent) 5%, transparent)'
          : isSelected
          ? 'color-mix(in srgb, var(--zw-accent) 10%, transparent)'
          : isSanFang
          ? 'color-mix(in srgb, var(--zw-accent) 5%, transparent)'
          : isMingGong
          ? 'color-mix(in srgb, var(--zw-gold) 5%, transparent)'
          : 'var(--zw-bg-primary)',
        boxShadow: isCurrentDaXian
          ? 'inset 3px 0 0 var(--zw-accent)'
          : isSelected
          ? 'inset 0 0 0 1.5px var(--zw-accent)'
          : isSanFang
          ? 'inset 0 0 0 1px color-mix(in srgb, var(--zw-accent) 30%, transparent)'
          : 'none',
        transition: 'background 120ms ease, box-shadow 120ms ease',
      }}
    >
      {daXianAge && (
        <div className={clsx(
          'absolute top-1 right-1 text-[0.75rem] font-mono tabular-nums',
          isCurrentDaXian ? 'text-zw-accent' : ''
        )}
          style={!isCurrentDaXian ? { color: 'var(--zw-text-tertiary)' } : undefined}
        >
          {daXianAge[0]}–{daXianAge[1]}
        </div>
      )}

      <div className="flex items-center gap-0.5 mb-0 pr-1">
        <span className={clsx('text-[0.625rem] font-medium tracking-wide',
          isMingGong ? 'text-zw-gold' : isShenGong ? 'text-zw-info' : ''
        )}
          style={!isMingGong && !isShenGong ? { color: 'var(--zw-red-trad)' } : undefined}
        >
          {name}
        </span>
        {isMingGong && (
          <span className="text-[0.5625rem] text-zw-gold border border-zw-gold/40 px-0.5 rounded leading-tight">命</span>
        )}
        {isShenGong && (
          <span className="text-[0.5625rem] text-zw-info border border-zw-info/40 px-0.5 rounded leading-tight">身</span>
        )}
      </div>

      <div className="text-[0.5625rem] font-mono mb-0" style={{ color: 'var(--zw-text-secondary)' }}>{ganzhi}</div>

      <div className="min-h-0">
        <div className="flex flex-col gap-px">
          {majorStars.length === 0 && (
            <span className="text-[0.75rem] italic" style={{ color: 'var(--zw-text-tertiary)' }}>
              空宫
              {isEmpty && borrowedFromBranch !== undefined && (
                <span className="ml-0.5 text-[0.625rem] opacity-70">
                  借{BRANCHES[borrowedFromBranch]}{borrowedStars?.length ? `(${borrowedStars.join('·')})` : ''}
                </span>
              )}
            </span>
          )}
          {majorStars.map((star) => {
            const overlaySiHua = overlayStarSiHua?.[star.name];
            return (
              <div
                key={star.name}
                className="flex items-center"
                onClick={e => { e.stopPropagation(); onStarClick?.(star); }}
              >
                <span className={clsx(
                  'text-[0.6875rem] leading-tight font-bold tracking-tight cursor-pointer hover:brightness-125 transition-all',
                  (star.brightness === 'miao' || star.brightness === 'wang') ? 'text-zw-gold' : (star.brightness === 'buli' || star.brightness === 'xian') ? 'text-zw-gold/70' : 'text-zw-gold/90',
                )}>
                  {star.name}
                  {star.brightnessLabel && (
                    <span className="text-[0.5625rem] font-normal ml-0.5 opacity-60">{star.brightnessLabel}</span>
                  )}
                </span>
                {star.siHua && <SiHuaBadge siHua={star.siHua} />}
                {overlaySiHua && (
                  <SiHuaBadge
                    siHua={overlaySiHua}
                    overlay
                    label={overlayLabel}
                    onClick={e => {
                      e.stopPropagation();
                      onSiHuaClick?.(star.name, overlaySiHua);
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {luckyStars.length > 0 && (
          <div className="flex flex-wrap gap-x-0.5 mt-px">
            {luckyStars.map(s => {
              const overlaySiHua = overlayStarSiHua?.[s.name];
              return (
                <span
                  key={s.name}
                  className="inline-flex items-center text-[0.5625rem] text-zw-info leading-tight cursor-pointer hover:brightness-125 transition-all"
                  onClick={e => { e.stopPropagation(); onStarClick?.(s); }}
                >
                  {s.name}
                  {s.siHua && <SiHuaBadge siHua={s.siHua} />}
                  {overlaySiHua && (
                    <SiHuaBadge
                      siHua={overlaySiHua}
                      overlay
                      label={overlayLabel}
                      onClick={e => {
                        e.stopPropagation();
                        onSiHuaClick?.(s.name, overlaySiHua);
                      }}
                    />
                  )}
                </span>
              );
            })}
          </div>
        )}

        {minorStars.length > 0 && (
          <div className="flex flex-wrap gap-x-0.5 mt-px">
            {minorStars.map(s => {
              const overlaySiHua = overlayStarSiHua?.[s.name];
              return (
                <span
                  key={s.name}
                  className="inline-flex items-center text-[0.5625rem] leading-tight cursor-pointer hover:brightness-125 transition-all"
                  style={{ color: 'var(--zw-text-tertiary)' }}
                  onClick={e => { e.stopPropagation(); onStarClick?.(s); }}
                >
                  {s.name}
                  {s.siHua && <SiHuaBadge siHua={s.siHua} />}
                  {overlaySiHua && (
                    <SiHuaBadge
                      siHua={overlaySiHua}
                      overlay
                      label={overlayLabel}
                      onClick={e => {
                        e.stopPropagation();
                        onSiHuaClick?.(s.name, overlaySiHua);
                      }}
                    />
                  )}
                </span>
              );
            })}
          </div>
        )}

        {shaStars.length > 0 && (
          <div className="flex flex-wrap gap-x-0.5 mt-px">
            {shaStars.map(s => {
              const overlaySiHua = overlayStarSiHua?.[s.name];
              return (
                <span
                  key={s.name}
                  className="inline-flex items-center text-[0.5625rem] text-zw-danger leading-tight cursor-pointer hover:brightness-125 transition-all"
                  onClick={e => { e.stopPropagation(); onStarClick?.(s); }}
                >
                  {s.name}
                  {s.siHua && <SiHuaBadge siHua={s.siHua} />}
                  {overlaySiHua && (
                    <SiHuaBadge
                      siHua={overlaySiHua}
                      overlay
                      label={overlayLabel}
                      onClick={e => {
                        e.stopPropagation();
                        onSiHuaClick?.(s.name, overlaySiHua);
                      }}
                    />
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>

    </motion.div>
  );
});

export default PalaceCell;
