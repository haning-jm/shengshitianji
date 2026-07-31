import type { CSSProperties } from 'react';
import type { BirthFormState } from '@/shared/types/form';
import { lunarToSolar } from '@/shared/utils/ziwei-share';

/** BirthForm 初始表单状态 */
export const INITIAL_FORM_STATE: BirthFormState = {
  name: '',
  xuAge: '',
  year: '2020',
  month: '1',
  day: '1',
  calendarType: 'lunar',
  clockHour: '8',
  clockMinute: '0',
  unknownTime: false,
  useTrueSolarTime: true,
  province: '',
  city: '',
  longitude: 120,
  gender: 'male',
};

/** 输入框公共 className */
export const INPUT_CLASS =
  'w-full px-3 py-2 rounded-lg border border-zw-border bg-zw-bg-elevated text-zw-text-primary text-sm focus:outline-none focus:border-zw-border-focus transition-colors';

/** 输入框公共 style */
export const INPUT_STYLE: CSSProperties = {
  borderRadius: '14px',
  padding: '10px 14px', fontSize: '0.6875rem',
  width: '100%',
  outline: 'none',
  transition: 'border-color 0.2s',
};

/** 性别选项 */
export const GENDER_OPTIONS: ReadonlyArray<{ value: 'male' | 'female'; label: string }> = [
  { value: 'male', label: '♂ 男' },
  { value: 'female', label: '♀ 女' },
];

/** 历法类型选项 */
export const CALENDAR_TYPE_OPTIONS: ReadonlyArray<{ value: 'solar' | 'lunar'; label: string }> = [
  { value: 'solar', label: '公历' },
  { value: 'lunar', label: '农历' },
];

/** 当前年份（模块加载时计算一次） */
export const CURRENT_YEAR = new Date().getFullYear();

/** 校验公历日期是否合法 */
export function isValidDate(year: number, month: number, day: number): boolean {
  if (!year || !month || !day) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** 校验农历日期是否合法 */
export function isValidLunarDate(year: number, month: number, day: number): boolean {
  return lunarToSolar(year, month, day) !== null;
}
