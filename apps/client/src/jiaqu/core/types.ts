/**
 * 嫁娶择日模块 - 类型定义
 *
 * 正统八字嫁娶升级：输入从「女方年支」升级为「男女完整 BirthInfo」，
 * 单日结果新增八字规则判定（bazi 字段），汇总结果携带男女八字盘供 UI 四柱比对。
 */
import type { XingJiaMonthType } from './constants';
import type { BirthInfo } from '@/ziwei/core/types';
import type { BaziChart } from '@/shared/bazi/types';
import type { RuleVerdict, BaziDerivation, HourLuck } from './bazi-rules';

/** 公历日期 */
export interface SolarDate {
  year: number;
  month: number;
  day: number;
  /** 星期 0=周日 ... 6=周六 */
  weekday: number;
}

/** 嫁娶择日输入 */
export interface JiaquInput {
  /** 女方完整出生信息（含时辰/出生地/经度，正统八字嫁娶需完整四柱） */
  bride: BirthInfo;
  /** 男方完整出生信息 */
  groom: BirthInfo;
  /** 是否启用真太阳时校正（默认 true，正统标配） */
  useTrueSolarTime: boolean;

  /** 翁（公公=新郎父）年支：用于周堂翁位与翁属相冲判定；不提供视为无翁（已故） */
  fatherInLawYearZhi?: string;
  /** 姑（婆婆=新郎母）年支：用于周堂姑位与姑属相冲判定；不提供视为无姑（已故） */
  motherInLawYearZhi?: string;
  /** 岳父（新娘父）年支：用于冲岳父属相判定；不提供视为已故。传统"父母月"即妨女方父母 */
  brideFatherYearZhi?: string;
  /** 岳母（新娘母）年支：用于冲岳母属相判定；不提供视为已故 */
  brideMotherYearZhi?: string;
  /** 男方兄弟姊妹年支（可选，每人一个年支；空=无兄弟姊妹）；婚日冲任一兄弟姊妹属相 → 否决 */
  groomSiblingZhis?: string[];
  /** 女方兄弟姊妹年支（可选） */
  brideSiblingZhis?: string[];

  /** 搜索起始公历日期 */
  startDate: { year: number; month: number; day: number };
  /** 搜索天数（建议 30-90） */
  days: number;

  /** 妨月过滤策略：哪些妨害类型硬过滤（默认 ['妨夫主','妨女身','妨翁姑','妨父母']） */
  blockMonthTypes?: XingJiaMonthType[];

  /** 是否过滤杨公十三忌（默认 true） */
  blockYangGong?: boolean;
  /** 是否过滤三娘煞（默认 true） */
  blockSanNiang?: boolean;
  /** 是否过滤四离四绝（默认 true） */
  blockSiLiJue?: boolean;
  /** 是否过滤四立二分二至节气当天（默认 true） */
  blockJieQiDay?: boolean;
  /** 是否过滤嫁娶周堂夫妇位（默认 true） */
  blockZhouTangFatal?: boolean;
  /** 是否过滤嫁娶周堂翁姑位（仅当对应翁/姑在世；默认 true） */
  blockZhouTangElder?: boolean;
  /** 是否过滤月破（日支冲月建，默认 true） */
  blockMonthPo?: boolean;
  /** 是否过滤冲翁姑属相日（默认 true，需提供翁姑年支方生效） */
  blockChongElder?: boolean;
  /** 嫁娶煞忌长辈属相：日支冲+害生肖含长辈属相即否决（独立于六冲过滤，默认 true） */
  blockJiaQuShaJi?: boolean;
  /** 是否过滤冲兄弟姊妹属相日（默认 true，需提供年支方生效） */
  blockChongSibling?: boolean;

  /** 八字硬性规则开关（默认全开，不将日仅展示不过滤） */
  blockYinTaiChong?: boolean;       // 阴胎冲婚日（fatal）
  blockYangQiChong?: boolean;       // 阳气冲婚日（fatal）
  blockFuXingChong?: boolean;       // 夫星受克（serious）
  blockTianSiChong?: boolean;       // 天嗣受克（serious）
  blockTaiYuanChong?: boolean;      // 胎元冲婚日（serious）
  blockDayPillarChong?: boolean;    // 婚日冲新人日柱（serious）
  blockDayPillarXing?: boolean;     // 婚日刑新娘日柱（serious）
  blockDayPillarHai?: boolean;      // 婚日害新娘日柱（minor）
  blockGroomDayMasterKe?: boolean;  // 婚日克新郎日主（serious）
  blockBrideDayMasterKe?: boolean;  // 婚日克新娘日主（serious，含日干+日支）
}

/** 单日嫁娶评估结果 */
export interface JiaquDayResult {
  /** 公历日期 */
  solar: SolarDate;
  /** 农历日期文本，如 "甲辰年腊月廿三" */
  lunarText: string;
  /** 农历月（闰月为负） */
  lunarMonth: number;
  /** 农历日（1-30） */
  lunarDay: number;
  /** 日干支 */
  dayGanZhi: string;
  /** 日支 */
  dayZhi: string;
  /** 月柱干支 */
  monthGanZhi: string;
  /** 月建支 */
  monthZhi: string;
  /** 行嫁月份妨害类型 */
  xingJiaType: XingJiaMonthType;
  /** 黄黑道天神名（青龙/明堂/...） */
  tianShen: string;
  /** 黄道 / 黑道 */
  tianShenType: string;
  /** 建除十二神（建/除/满/...） */
  zhiXing: string;
  /** 嫁娶周堂方位（夫/姑/堂/翁/第/灶/妇/厨） */
  zhouTang: string;
  /** 宜（lunar-javascript getDayYi） */
  yi: string[];
  /** 忌（lunar-javascript getDayJi） */
  ji: string[];
  /** 吉神（lunar-javascript getDayJiShen） */
  jiShen: string[];
  /** 凶煞（lunar-javascript getDayXiongSha） */
  xiongSha: string[];
  /** 是否通过硬过滤 */
  passed: boolean;
  /** 硬过滤否决原因（未通过时填写） */
  blockReasons: string[];
  /** 是否命中红鸾 */
  hongLuan: boolean;
  /** 是否命中天喜 */
  tianXi: boolean;
  /** 八字规则判定结果（传入完整四柱时填充，供 UI 过程展示） */
  bazi?: {
    /** 派生数据：阴胎/阳气/夫星/天嗣/胎元/各柱地支 */
    derivation: BaziDerivation;
    /** 所有规则判定（逐条 pass/fail/info + 严重度） */
    verdicts: RuleVerdict[];
    /** 不将日标记（仅展示，不过滤） */
    buJiang: boolean;
    /** 天德到日 */
    tianDe: boolean;
    /** 月德到日 */
    yueDe: boolean;
    /** 天德合到日 */
    tianDeHe: boolean;
    /** 月德合到日 */
    yueDeHe: boolean;
    /** 12 时辰吉凶（结合新人四柱） */
    hours: HourLuck[];
    /** 娶亲/送亲宜忌属相（传统同源，以婚日地支推算）不参与过滤，仅结果展示 */
    qinSongShen?: { yi: string[]; ji: string[] };
    /** 二十八宿（当日值日星宿，仅展示不参与过滤） */
    xiu?: {
      name: string;     // 星宿名（角/亢/氐/...）
      luck: string;     // 吉凶（吉/凶）
      song: string;     // 歌诀
      zheng: string;    // 禽（木蛟/金龙/...）
      animal: string;   // 动物（蛟/龙/...）
      gong: string;     // 宫（东/南/西/北）
    };
  };
}

/** 嫁娶择日汇总结果 */
export interface JiaquResult {
  /** 输入回显 */
  input: JiaquInput;
  /** 全部候选日（含未通过硬过滤的，按日期升序） */
  days: JiaquDayResult[];
  /** 通过硬过滤的可用日（按古法维度排序：不将日>天德月德>带夫星天嗣>三合六合>大利月>小利月>妨翁姑>妨父母>黄道>红鸾天喜>吉神多寡>日期升序） */
  recommended: JiaquDayResult[];
  /** 女命行嫁月份速查（该年支组的 6 类月份） */
  monthGuide: Record<XingJiaMonthType, number[]>;
  /** 女方八字盘（供 UI 四柱比对展示，daYunCount=0 不含大运） */
  brideChart: BaziChart;
  /** 男方八字盘 */
  groomChart: BaziChart;
}
