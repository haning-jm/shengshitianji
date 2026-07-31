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

export interface LunarInfo {
  lunarYear: number;
  lunarMonth: number;    // always positive (1-12), use isLeapMonth to check leap month
  lunarDay: number;
  yearStem: number;      // 0-9 (甲乙丙丁戊己庚辛壬癸)
  yearBranch: number;    // 0-11 (子丑寅卯辰巳午未申酉戌亥)
  isLeapMonth: boolean;
}

export type SiHua = '禄' | '权' | '科' | '忌';

export interface Star {
  name: string;
  type: 'major' | 'minor' | 'lucky' | 'sha' | 'misc';
  siHua?: SiHua;            // 本命四化（年干四化）
  runtimeSiHua?: SiHua;    // 运限四化（大限/流年/流月/流日/流时四化）
  brightness?: 'miao' | 'wang' | 'li' | 'ping' | 'buli' | 'xian';  // 6级亮度：庙/旺/利/平/不利/陷，用于 UI 颜色/强弱分类
  brightnessLabel?: string;                  // 原始亮度全称：庙/旺/利/平/不/陷
}

export interface Palace {
  branch: number;      // 0-11 (地支索引)
  stem: number;        // 0-9 (天干索引)
  name: string;        // 宫名
  stars: Star[];
  daXianAge?: [number, number];   // 大限年龄段
  isCurrentDaXian?: boolean;
  isMingGong?: boolean;
  isShenGong?: boolean;
  /** 对宫地支索引（永远 = (branch + 6) % 12） */
  oppositeBranch?: number;
  /** 是否空宫（无主星） */
  isEmpty?: boolean;
  /** 若为空宫，借自哪个宫的地支索引 = oppositeBranch */
  borrowedFromBranch?: number;
  /** 若为空宫，借自哪个宫名 */
  borrowedFromName?: string;
  /** 若为空宫，借到的对宫主星名列表（结构化数据，文案层不再需要从文本反查） */
  borrowedStars?: string[];
  /** 若为空宫，借到的对宫全部星曜（主星+辅曜+吉星+煞星） */
  borrowedAllStars?: Star[];
  /** 宫干自化列表（该宫宫干引发的四化，被化星恰在本宫） */
  selfSihua?: { siHua: SiHua; starName: string }[];
}

export interface DaXian {
  startAge: number;
  endAge: number;
  palaceBranch: number;
  palaceName: string;
  /** 大限宫干索引（0-9） */
  stemIndex?: number;
  /** 大限宫干名称（甲乙丙...） */
  stemName?: string;
  /** 大限四化：{禄,权,科,忌} 对应的星名 */
  siHua?: Record<SiHua, string>;
}

export type TimeScope = 'mingpan' | 'daxian' | 'liunian' | 'liuyue' | 'liuri' | 'liushi';

/** 时间维度视图类型（TimeScope 的语义别名，供 chartStore 与组件共用） */
export type TimeView = TimeScope;

export interface ScopeInfo {
  view: TimeScope;
  name: string;
  stemIndex: number;
  stemName: string;
  label: string;
}

export interface ZiweiChart {
  birthInfo: BirthInfo;
  lunarInfo: LunarInfo;
  /** 按农历正月初一计算的显示用农历信息（排盘仍用立春换年的 lunarInfo） */
  displayLunarInfo: LunarInfo;
  mingGongBranch: number;    // 命宫地支
  shenGongBranch: number;    // 身宫地支
  wuxingJu: number;          // 五行局 (2,3,4,5,6)
  wuxingJuName: string;      // e.g. '水二局'
  ziweiPos: number;          // 紫微星位置
  palaces: Palace[];         // 12宫，按地支0-11排序
  daXians: DaXian[];
  currentAge: number;
  currentDaXianIndex: number;
  scopeInfo?: ScopeInfo;     // 当本盘为某个运限盘时携带的运限信息
  /**
   * P2-18 修复：命盘 schema 版本号。
   * 用于将来字段升级时的迁移/兼容判定（不存在的旧命盘视为 version=undefined）。
   * 当前生成器写入 '1.0'。
   */
  version?: string;
}
