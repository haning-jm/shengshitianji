import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { ZiweiChart } from '@/core/ziwei/types';
import { detectPatterns } from '@/core/ziwei/patterns';

const LevelStyle = {
  excellent: { dot: 'bg-zw-gold', label: 'text-zw-gold', badge: 'text-zw-gold bg-zw-gold/10 border-zw-gold/25' },
  good: { dot: 'bg-zw-info', label: 'text-zw-info', badge: 'text-zw-info bg-zw-info/10 border-zw-info/25' },
  neutral: { dot: 'bg-zw-text-tertiary', label: 'text-zw-text-tertiary', badge: 'text-zw-text-tertiary bg-zw-text-tertiary/10 border-zw-text-tertiary/20' },
  caution: { dot: 'bg-zw-danger', label: 'text-zw-danger', badge: 'text-zw-danger bg-zw-danger/10 border-zw-danger/25' },
};

export function PatternsCard({ chart }: { chart: ZiweiChart }) {
  const patterns = useMemo(() => detectPatterns(chart), [chart]);
  if (patterns.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-xl p-4 border border-zw-border bg-zw-bg-secondary"
    >
      <div className="text-[10px] tracking-widest mb-3 flex items-center gap-2 text-zw-text-tertiary">
        <span className="text-zw-gold/60">◉</span>
        格局识别（严格古书条件）
        <span className="text-[9px] ml-auto text-zw-text-tertiary/75">{patterns.length}个</span>
      </div>
      <div className="space-y-2">
        {patterns.map((p, i) => {
          const st = LevelStyle[p.level];
          return (
            <motion.div
              key={`${p.name}-${i}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-lg p-3 bg-zw-bg-primary border border-zw-border"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${st.dot}`} />
                <span className={`text-[11px] font-medium ${st.label}`}>{p.name}</span>
                <div className="flex gap-1 ml-auto">
                  {p.palaces.slice(0, 2).map((pa) => (
                    <span key={pa} className={`text-[8px] px-1.5 py-px rounded-full border ${st.badge}`}>
                      {pa.replace('宫', '')}
                    </span>
                  ))}
                </div>
              </div>

              <p className="text-[10px] leading-relaxed pl-3.5 text-zw-text-secondary">{p.description}</p>

              {p.conditions && (
                <div className="mt-2 pl-3.5 space-y-0.5">
                  {p.conditions.required.length > 0 && (
                    <div className="text-[9px] leading-relaxed text-zw-text-secondary/85">
                      <span className="font-medium text-zw-gold">必须</span>
                      <span className="opacity-60"> · </span>
                      {p.conditions.required.join('、')}
                    </div>
                  )}
                  {p.conditions.bonus && p.conditions.bonus.length > 0 && (
                    <div className="text-[9px] leading-relaxed text-zw-text-secondary/85">
                      <span className="font-medium text-zw-success">加分</span>
                      <span className="opacity-60"> · </span>
                      {p.conditions.bonus.join('、')}
                    </div>
                  )}
                  {p.conditions.breaking && p.conditions.breaking.length > 0 && (
                    <div className="text-[9px] leading-relaxed text-zw-text-secondary/85">
                      <span className="font-medium text-zw-danger">破格</span>
                      <span className="opacity-60"> · </span>
                      {p.conditions.breaking.join('、')}
                    </div>
                  )}
                </div>
              )}

              {p.source && (
                <div className="text-[9px] mt-1.5 pl-3.5 text-zw-text-tertiary/50">
                  出处 · {p.source}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
