/**
 * 嫁娶择日 - 出生日期输入组件
 *
 * 支持公历/农历切换，可选岁数输入自动推算出生年。
 */
import { useState } from 'react';

export interface BirthDate {
  year: number;
  month: number;
  day: number;
}

export type CalendarType = 'solar' | 'lunar';

const LUNAR_YEAR_MIN = 1940;
const LUNAR_YEAR_MAX = 2030;
const LUNAR_YEARS = Array.from({ length: LUNAR_YEAR_MAX - LUNAR_YEAR_MIN + 1 }, (_, i) => LUNAR_YEAR_MIN + i);
const LUNAR_MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const LUNAR_DAYS = Array.from({ length: 30 }, (_, i) => i + 1);

export function BirthDateInput({
  value, onChange, calendarType, showAge, centered,
}: {
  value: BirthDate;
  onChange: (v: BirthDate) => void;
  calendarType: CalendarType;
  showAge?: boolean;
  centered?: boolean;
}) {
  const centerClass = centered ? ' text-center' : '';
  const currentYear = new Date().getFullYear();
  const [ageStr, setAgeStr] = useState('');

  const handleAgeChange = (raw: string) => {
    setAgeStr(raw);
    const age = parseInt(raw, 10);
    if (age > 0 && age < 150) {
      onChange({ ...value, year: currentYear - age });
    }
  };

  const ageInput = showAge ? (
    <div className="flex items-center gap-1">
      <input
        type="number"
        min={1}
        max={150}
        value={ageStr}
        onChange={(e) => handleAgeChange(e.target.value)}
        placeholder="岁"
        className={`w-12 px-1 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold text-center${centerClass}`}
      />
      <span className="text-xs text-zw-text-tertiary">岁</span>
    </div>
  ) : null;

  if (calendarType === 'solar') {
    const str = `${value.year}-${String(value.month).padStart(2, '0')}-${String(value.day).padStart(2, '0')}`;
    return (
      <div className="flex items-center gap-1">
        {ageInput}
        <input
          type="date"
          value={str}
          onChange={(e) => {
            const s = e.target.value;
            if (!s) return;
            const [y, m, d] = s.split('-').map(Number);
            if (y && m && d) { onChange({ year: y, month: m, day: d }); setAgeStr(''); }
          }}
          className={`flex-1 px-2 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold${centerClass}`}
        />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1">
      {ageInput}
      <select
        value={value.year}
        onChange={(e) => { onChange({ ...value, year: Number(e.target.value) }); setAgeStr(''); }}
        className={`flex-1 px-1.5 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold${centerClass}`}
      >
        {LUNAR_YEARS.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
      <span className="text-xs text-zw-text-tertiary">年</span>
      <select
        value={value.month}
        onChange={(e) => onChange({ ...value, month: Number(e.target.value) })}
        className="w-16 px-1.5 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold"
      >
        {LUNAR_MONTHS.map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
      </select>
      <span className="text-xs text-zw-text-tertiary">月</span>
      <select
        value={value.day}
        onChange={(e) => onChange({ ...value, day: Number(e.target.value) })}
        className={`w-16 px-1.5 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold${centerClass}`}
      >
        {LUNAR_DAYS.map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>
      <span className="text-xs text-zw-text-tertiary">日</span>
    </div>
  );
}