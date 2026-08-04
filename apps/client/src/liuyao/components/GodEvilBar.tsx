import type { GodEvilResult } from '@/shared/hexagram/types';
import type { SixMemberInfo } from '@/shared/hexagram/core';
import { clsx } from 'clsx';

interface GodEvilBarProps {
  godEvils: GodEvilResult[][];
  sixMembers: SixMemberInfo[];
}

export function GodEvilBar({ godEvils, sixMembers }: GodEvilBarProps) {
  if (godEvils.length === 0) return null;

  const yaoNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

  return (
    <div className="bg-zw-bg-secondary rounded p-1">
      <div className="text-[0.625rem] text-zw-text-tertiary mb-0.5">神煞:</div>
      {godEvils.map((yaoEvils, i) => {
        if (yaoEvils.length === 0) return null;
        const branch = sixMembers[i]?.earthBranch.name || '';
        return (
          <div key={i} className="flex items-center gap-0.5 text-[0.625rem] leading-normal py-0.5">
            <span className="text-zw-text-tertiary w-6 shrink-0">{yaoNames[i]}</span>
            <span className="text-zw-text-secondary shrink-0">{branch}</span>
            <div className="flex flex-wrap gap-0.5">
              {yaoEvils.map((g, j) => (
                <span
                  key={j}
                  className={clsx(
                    'px-0.5 rounded bg-zw-bg-primary',
                    g.nature === 'good' ? 'text-zw-success'
                      : g.nature === 'bad' ? 'text-zw-danger'
                      : 'text-zw-warning',
                  )}
                >
                  {g.name}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
