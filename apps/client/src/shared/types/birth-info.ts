export interface BirthInfo {
  year: number;      // Gregorian year（排盘使用的公历，农历输入时同步填入对应公历）
  month: number;     // Gregorian month (1-12)
  day: number;       // Gregorian day
  hour: number;      // 时辰 branch index (0=子, 1=丑, ... 11=亥, 12=晚子时)
  gender: 'male' | 'female';
  name?: string;
  province?: string;   // 出生省份
  city?: string;       // 出生城市
  county?: string;     // 出生区县（可选，用于更精确记录出生地）
  longitude?: number;  // 出生地经度（用于真太阳时校正）
  calendarType?: 'solar' | 'lunar'; // 用户原始输入的历法
  lunarDate?: { year: number; month: number; day: number }; // 当原始输入为农历时保存（闰月 month 为负）
  isLateZiShi?: boolean; // 晚子时（23:00-23:59），iztro timeIndex=12
}