import { motion } from 'framer-motion';
import type { FamousPerson } from '@/core/ziwei/famous';

const CATEGORY_COLORS: Record<string, string> = {
  '商业': 'var(--zw-success)',
  '文艺': '#c084fc',
  '科技': 'var(--zw-info)',
  '体育': '#fb923c',
  '历史': 'var(--zw-warning)',
};

interface FamousPersonCardProps {
  person: FamousPerson;
  onClick?: () => void;
}

export function FamousPersonCard({ person, onClick }: FamousPersonCardProps) {
  const catColor = CATEGORY_COLORS[person.category] ?? 'var(--zw-gold)';
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      onClick={onClick}
      className={`card-glass rounded-xl p-4 mb-4 ${onClick ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
      style={{
        border: `1px solid ${catColor}40`,
        background: `linear-gradient(135deg, ${catColor}06, transparent 60%)`,
      }}
    >
      <div className="text-[10px] tracking-widest mb-3 flex items-center gap-2 text-zw-text-tertiary">
        <span style={{ color: catColor, opacity: 0.9, fontSize: '12px' }}>★</span>
        名人命盘
        <span
          className="text-[9px] px-2 py-0.5 rounded-full ml-auto"
          style={{ color: catColor, background: catColor + '18', border: `1px solid ${catColor}40` }}
        >
          {person.category}
        </span>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-base font-semibold text-zw-text-primary" style={{ letterSpacing: '0.02em' }}>
            {person.name}
          </span>
          <span className="text-[11px] text-zw-text-tertiary">
            {person.year}年 · {person.gender === 'male' ? '男命' : '女命'}
          </span>
        </div>

        <div className="text-[11px] text-zw-text-secondary" style={{ opacity: 0.85 }}>
          {person.description}
        </div>

        <div
          className="text-[11px] leading-relaxed px-3 py-2.5 rounded-md"
          style={{
            color: 'var(--zw-text-secondary)',
            background: catColor + '0c',
            border: `1px solid ${catColor}25`,
          }}
        >
          <span style={{ color: catColor, fontWeight: 600, marginRight: '4px' }}>命盘亮点：</span>
          {person.notable}
        </div>

        <div className="text-[10px] mt-2 text-zw-text-tertiary" style={{ opacity: 0.6, lineHeight: 1.5 }}>
          ⚠️ 出生时辰为公开文献估算值，仅供研究参考。下方解读基于此命盘自动生成，与本人无关。
        </div>
      </div>
    </motion.div>
  );
}
