import { Solar, Lunar } from 'lunar-javascript';
import type { BirthInfo } from '@/ziwei/core/types';
import { PROVINCES } from '@/shared/data/cities';
import { isChong, isSanHe, isLiuHe, isHai, isXing } from '@/shared/bazi/relations';
import type { PersonData } from './PersonCard';
import type { BirthDate, CalendarType } from './BirthDateInput';
import { todayStr } from '@/shared/utils/date';

export { todayStr };

export const THEME_RED = 'var(--zw-theme-red)';

export const DEFAULT_PROVINCE = PROVINCES[0].name;
export const DEFAULT_CITY = PROVINCES[0].cities[0].name;

export const JIAQU_RECORDS_KEY = 'ziwei-android-jiaqu-records';
export const HEHUN_RECORDS_KEY = 'ziwei-android-hehun-records';

export interface ElderInfo {
  birth: BirthDate;
}

export interface ArchiveRecord {
  id: string;
  name: string | null;
  input: string;
  result: string;
  note: string | null;
  created_at: string;
}

export function makeDefaultPerson(year: number, month: number, day: number): PersonData {
  return {
    name: '',
    birth: { year, month, day },
    hour: 0,
    province: DEFAULT_PROVINCE,
    city: DEFAULT_CITY,
  };
}

export function makeDefaultElder(year: number, month: number, day: number): ElderInfo {
  return { birth: { year, month, day } };
}

export function computeYearGanZhi(calendarType: CalendarType, d: BirthDate): string {
  if (calendarType === 'solar') {
    return Solar.fromYmdHms(d.year, d.month, d.day, 12, 0, 0).getLunar().getYearInGanZhiExact();
  }
  return Lunar.fromYmdHms(d.year, d.month, d.day, 12, 0, 0).getYearInGanZhiExact();
}

export function ganZhiToZhi(ganZhi: string): string {
  return ganZhi.length === 2 ? ganZhi[1] : '';
}

export function safeYearZhi(calendarType: CalendarType, d: BirthDate | null): string | undefined {
  if (!d) return undefined;
  try { return ganZhiToZhi(computeYearGanZhi(calendarType, d)); }
  catch { return undefined; }
}

export function safeYearGanZhi(calendarType: CalendarType, d: BirthDate): string {
  try { return computeYearGanZhi(calendarType, d); }
  catch { return ''; }
}

export function getLongitude(province: string, city: string): number | undefined {
  const prov = PROVINCES.find((p) => p.name === province);
  const c = prov?.cities.find((cc) => cc.name === city);
  return c?.longitude;
}

export function getChongHai(a: string | undefined, b: string | undefined): { text: string; color: string } {
  if (!a || !b) return { text: '—', color: 'var(--zw-gray-muted)' };
  if (isChong(a, b)) return { text: '六冲（凶）', color: 'var(--zw-red-trad)' };
  if (isHai(a, b)) return { text: '相害（凶）', color: 'var(--zw-red-trad)' };
  if (isXing(a, b)) return { text: '相刑（凶）', color: 'var(--zw-red-trad)' };
  if (isSanHe(a, b)) return { text: '三合（吉）', color: 'var(--zw-green-trad)' };
  if (isLiuHe(a, b)) return { text: '六合（吉）', color: 'var(--zw-green-trad)' };
  return { text: '无冲害', color: 'var(--zw-gray-muted)' };
}

export function isValidBirthDate(calendarType: CalendarType, d: BirthDate): boolean {
  if (d.month < 1 || d.month > 12 || d.day < 1 || d.day > 31) return false;
  try {
    if (calendarType === 'solar') {
      const date = new Date(d.year, d.month - 1, d.day);
      return date.getFullYear() === d.year && date.getMonth() === d.month - 1 && date.getDate() === d.day;
    }
    const l = Lunar.fromYmd(d.year, d.month, d.day);
    return l.getYear() === d.year && l.getMonth() === d.month && l.getDay() === d.day;
  } catch {
    return false;
  }
}

export function personToBirthInfo(
  person: PersonData,
  calendarType: CalendarType,
  useTrueSolar: boolean,
  gender: 'male' | 'female',
): BirthInfo {
  const longitude = useTrueSolar ? getLongitude(person.province, person.city) : undefined;
  const base: BirthInfo = {
    year: person.birth.year,
    month: person.birth.month,
    day: person.birth.day,
    hour: person.hour,
    gender,
    name: person.name,
    province: person.province,
    city: person.city,
    longitude,
    isLateZiShi: person.hour === 12,
  };
  if (calendarType === 'lunar') {
    base.calendarType = 'lunar';
    base.lunarDate = { year: person.birth.year, month: person.birth.month, day: person.birth.day };
  }
  return base;
}

export function loadLocalRecords(key: string): ArchiveRecord[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ArchiveRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalRecords(key: string, records: ArchiveRecord[]) {
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch { /* ignore */ }
}
