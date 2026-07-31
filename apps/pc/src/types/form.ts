export interface BirthFormState {
  name: string;
  /** 虚岁（用于反推出生年） */
  xuAge: string;
  year: string;
  month: string;
  day: string;
  // 日期输入类型：solar 公历 / lunar 农历
  calendarType: 'solar' | 'lunar';
  // 钟表小时 0-23，用于真太阳时与晚子时判断
  clockHour: string;
  // 钟表分钟 0-59
  clockMinute: string;
  // 时辰不详时按子时排盘
  unknownTime: boolean;
  // 是否使用真太阳时校正
  useTrueSolarTime: boolean;
  province: string;
  city: string;
  // 出生地经度（用于真太阳时校正，前端使用）
  longitude: number;
  gender: 'male' | 'female';
}

export const HOUR_BRANCHES = [
  { index: 0, label: '子', range: '23:00-01:00' },
  { index: 1, label: '丑', range: '01:00-03:00' },
  { index: 2, label: '寅', range: '03:00-05:00' },
  { index: 3, label: '卯', range: '05:00-07:00' },
  { index: 4, label: '辰', range: '07:00-09:00' },
  { index: 5, label: '巳', range: '09:00-11:00' },
  { index: 6, label: '午', range: '11:00-13:00' },
  { index: 7, label: '未', range: '13:00-15:00' },
  { index: 8, label: '申', range: '15:00-17:00' },
  { index: 9, label: '酉', range: '17:00-19:00' },
  { index: 10, label: '戌', range: '19:00-21:00' },
  { index: 11, label: '亥', range: '21:00-23:00' },
] as const;

/** 由钟表时间推算时辰支索引 (0-11) */
export function clockToHourBranch(clockHour: number, clockMinute: number): number {
  const mins = clockHour * 60 + clockMinute;
  if (mins >= 1380 || mins < 60) return 0; // 子
  return Math.floor((mins - 60) / 120) + 1;
}

/** 由时辰支索引反推展示用的钟表小时（取区间中点） */
export function hourBranchToClockHour(branch: number): number {
  const b = ((branch % 12) + 12) % 12;
  if (b === 0) return 0;
  return (b - 1) * 2 + 2;
}
