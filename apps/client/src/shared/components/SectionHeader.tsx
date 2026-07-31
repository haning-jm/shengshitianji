import type { ReactNode } from 'react';

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <div className="w-1 h-4 bg-zw-gold rounded-full" />
      <span className="text-xs font-bold text-zw-gold">{title}</span>
      <div className="flex-1 border-t border-zw-border/50" />
      {action}
    </div>
  );
}
