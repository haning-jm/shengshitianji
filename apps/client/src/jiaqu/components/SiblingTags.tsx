/**
 * 嫁娶择日 - 兄弟姊妹标签式属相选择器
 *
 * 可重复选择同一属相。
 */
import { useState } from 'react';

type TagColorTheme = 'tan' | 'red-trad';

const TAG_STYLES: Record<TagColorTheme, { bg: string; border: string; text: string }> = {
  'tan': {
    bg: 'var(--zw-tan-soft)',
    border: 'var(--zw-tan-border)',
    text: 'var(--zw-tan)',
  },
  'red-trad': {
    bg: 'var(--zw-red-trad-soft)',
    border: 'var(--zw-red-trad-border)',
    text: 'var(--zw-red-trad)',
  },
};

export function SiblingTags({
  zhis, onChange, color,
}: {
  zhis: string[] | undefined;
  onChange: (zhis: string[]) => void;
  color: TagColorTheme;
}) {
  const [open, setOpen] = useState(false);
  const list = zhis ?? [];
  const xiaoKey: Record<string, string> = {
    鼠: '子', 牛: '丑', 虎: '寅', 兔: '卯', 龙: '辰', 蛇: '巳',
    马: '午', 羊: '未', 猴: '申', 鸡: '酉', 狗: '戌', 猪: '亥',
  };
  const zhiToXiao: Record<string, string> = {
    子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇',
    午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪',
  };

  const s = TAG_STYLES[color];

  return (
    <div className="mt-2 pt-2 border-t border-zw-border">
      <div className="flex items-center gap-1.5 text-[0.6875rem] flex-wrap">
        <span className="text-zw-text-tertiary">兄弟姊妹</span>
        {list.map((zhi, i) => (
          <span
            key={`${zhi}-${i}`}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[0.6875rem] cursor-default"
            style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}
          >
            {zhiToXiao[zhi] ?? zhi}
            <span
              onClick={() => onChange(list.filter((_, j) => j !== i))}
              className="cursor-pointer opacity-60 hover:opacity-100 ml-0.5"
            >×</span>
          </span>
        ))}
        <span
          onClick={() => setOpen(!open)}
          className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[0.6875rem] cursor-pointer border border-dashed border-zw-border text-zw-text-tertiary hover:text-zw-text-primary"
        >
          + 添加
        </span>
      </div>
      {open && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {Object.entries(xiaoKey).map(([xiao, zhi]) => (
            <span
              key={xiao}
              onClick={() => {
                onChange([...list, zhi]);
                setOpen(false);
              }}
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[0.6875rem] cursor-pointer hover:opacity-80"
              style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}
            >
              {xiao}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
