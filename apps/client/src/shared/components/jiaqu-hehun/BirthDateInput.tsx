/**
 * 嫁娶择日 - 出生日期输入组件
 *
 * 支持公历/农历切换，可选岁数输入自动推算出生年。
 */
import { useState } from 'react';
import { Picker } from '@/shared/components/Picker';
import { formatDate } from '@/shared/utils/date';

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
      onChange({ ...value, year: currentYear - age + 1 });
    }
  };

  const ageInput = showAge ? (
    <div className="flex items-center gap-0.5">
      <input
        type="number"
        min={1}
        max={150}
        value={ageStr}
        onChange={(e) => handleAgeChange(e.target.value)}
        placeholder="虚岁"
        className={`w-12 px-1 py-1 text-[0.6875rem] bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold text-center${centerClass}`}
      />
      <span className=" text-[0.6875rem] text-zw-text-tertiary">岁</span>
    </div>
  ) : null;

  if (calendarType === 'solar') {
    const str = formatDate(value.year, value.month, value.day);
    return (
      <div className="flex items-center gap-0.5">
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
          className={`flex-1 px-1.5 py-1 text-[0.6875rem] bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold${centerClass}`}
        />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-0.5">
      {ageInput}
      <Picker
        value={String(value.year)}
        onChange={(v) => { onChange({ ...value, year: Number(v) }); setAgeStr(''); }}
        options={LUNAR_YEARS.map((y) => ({ value: String(y), label: String(y) }))}
        placeholder="年"
        className="flex-1"
      />
      <span className=" text-[0.6875rem] text-zw-text-tertiary shrink-0">年</span>
      <Picker
        value={String(value.month)}
        onChange={(v) => onChange({ ...value, month: Number(v) })}
        options={LUNAR_MONTHS.map((m) => ({ value: String(m), label: String(m) }))}
        placeholder="月"
        className="w-12"
      />
      <span className=" text-[0.6875rem] text-zw-text-tertiary shrink-0">月</span>
      <Picker
        value={String(value.day)}
        onChange={(v) => onChange({ ...value, day: Number(v) })}
        options={LUNAR_DAYS.map((d) => ({ value: String(d), label: String(d) }))}
        placeholder="日"
        className="w-12"
      />
      <span className=" text-[0.6875rem] text-zw-text-tertiary shrink-0">日</span>
    </div>
  );
}
