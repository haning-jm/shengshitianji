/**
 * 嫁娶择日 - 父母日期输入组件
 *
 * 不填=已故，不再使用单独的已故勾选框。
 */
import { BirthDateInput } from '@/shared/components/jiaqu-hehun/BirthDateInput';
import type { BirthDate, CalendarType } from '@/shared/components/jiaqu-hehun/BirthDateInput';
import { yearToZodiac } from './utils';

export function ElderField({
  label, value, onChange, calendarType,
}: {
  label: string;
  value: BirthDate;
  onChange: (v: BirthDate) => void;
  calendarType: CalendarType;
}) {
  const zodiac = value.year ? yearToZodiac(value.year) : '';
  return (
    <div>
      <label className="block text-[0.6875rem] text-zw-text-secondary mb-0.5">{label}</label>
      <BirthDateInput
        value={value}
        onChange={(v) => onChange(v)}
        calendarType={calendarType}
        showAge
      />
      {zodiac && (
        <div className=" text-[0.6875rem] text-zw-text-tertiary mt-0.5">
          属相：<span className="text-zw-text-primary">{zodiac}</span>
        </div>
      )}
    </div>
  );
}
