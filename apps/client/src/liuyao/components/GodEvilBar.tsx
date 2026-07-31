import type { GodEvilResult } from '@/shared/hexagram/types';
import type { SixMemberInfo } from '@/shared/hexagram/core';

interface GodEvilBarProps {
  godEvils: GodEvilResult[][];
  sixMembers: SixMemberInfo[];
}

export function GodEvilBar({ godEvils, sixMembers }: GodEvilBarProps) {
  if (godEvils.length === 0) return null;

  const colorMap: Record<string, string> = {
    day: 'text-zw-gold',
    month: 'text-zw-warning',
    year: 'text-zw-accent',
    body: 'text-zw-info',
  };

  const yaoNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

  return (
    <div className="bg-zw-bg-secondary rounded p-1">
      <div className="text-[0.625rem] text-zw-text-tertiary mb-0.5">神煞:</div>
      {godEvils.map((yaoEvils, i) => {
        if (yaoEvils.length === 0) return null;
        const branch = sixMembers[i]?.earthBranch.name || '';
        return (
          <div key={i} className="flex items-center gap-0.5 text-[0.625rem] leading-tight">
            <span className="text-zw-text-tertiary w-6 shrink-0">{yaoNames[i]}</span>
            <span className="text-zw-text-secondary shrink-0">{branch}</span>
            <div className="flex flex-wrap gap-0.5">
              {yaoEvils.map((g, j) => (
                <span
                  key={j}
                  className={`px-0.5 rounded bg-zw-bg-primary ${colorMap[g.category] || 'text-zw-text-secondary'}`}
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
