/**
 * 子平八字模块 - 类型定义
 *
 * 复用 ziwei 模块的 BirthInfo（通用出生信息，非紫微专属）。
 * 八字盘数据结构：四柱 + 起运 + 大运 + 流年 + 神煞 + 用神。
 *
 * 排盘核心依托 lunar-javascript 的 EightChar 类，本模块只做类型化封装与扩展。
 */
import type { BirthInfo } from '@/ziwei/core/types';

// ===== 基础枚举 =====

export type WuXing = '金' | '木' | '水' | '火' | '土';

export type YinYang = '阳' | '阴';

// 十神（相对日主）
export type ShiShen =
  | '比肩' | '劫财'        // 同我
  | '食神' | '伤官'        // 我生
  | '偏财' | '正财'        // 我克
  | '七杀' | '正官'        // 克我
  | '偏印' | '正印'        // 生我
  | '日主';                // 日干本身（仅天干十神用）

// 十二长生势（十二地支）
export type DiShi =
  | '长生' | '沐浴' | '冠带' | '临官' | '帝旺'
  | '衰' | '病' | '死' | '墓' | '绝' | '胎' | '养';

// 柱位置
export type PillarPosition = 'year' | 'month' | 'day' | 'time';

// 神煞分类
export type ShenShaCategory =
  | 'guiren'      // 贵人（天乙/太极/文昌/天德/月德）
  | 'xiongsha'    // 凶煞（羊刃/亡神/劫煞/灾煞/血刃/孤辰/寡宿/丧门/吊客）
  | 'shengwang'   // 生旺（禄神/将星/华盖/驿马）
  | 'taohua'       // 桃花（咸池/红艳/红鸾）
  | 'kongwang'    // 空亡（旬空）
  | 'other';

// ===== 数据结构 =====

/** 单柱（年/月/日/时） */
export interface Pillar {
  position: PillarPosition;       // 年/月/日/时
  ganZhi: string;                 // 干支字符串，如 "乙酉"
  gan: string;                    // 天干，如 "乙"
  zhi: string;                    // 地支，如 "酉"
  ganWuXing: WuXing;              // 天干五行
  zhiWuXing: WuXing;              // 地支五行
  ganYinYang: YinYang;            // 天干阴阳
  hideGan: string[];              // 地支藏干（本气+中气+余气）
  hideGanShiShen: ShiShen[];     // 藏干对应十神（与 hideGan 一一对应）
  ganShiShen: ShiShen;           // 天干十神（日柱为"日主"）
  naYin: string;                  // 纳音名，如 "泉中水"
  naYinWuXing: WuXing;            // 纳音五行
  diShi: DiShi;                   // 十二长生势
}

/** 大运项 */
export interface DaYunItem {
  index: number;                  // 0=起运前小运段，1=第一步大运
  ganZhi: string;                 // 大运干支（index 0 为空字符串）
  startYear: number;              // 起始公历年
  endYear: number;                // 结束公历年
  startAge: number;               // 起始岁数
  endAge: number;                 // 结束岁数
  gan: string;                    // 天干（index 0 为空）
  zhi: string;                    // 地支（index 0 为空）
  ganShiShen: ShiShen | null;     // 天干十神（index 0 为 null）
  zhiShiShen: ShiShen | null;     // 地支本气十神（index 0 为 null）
  ganWuXing: WuXing | null;
  zhiWuXing: WuXing | null;
  liuNian?: LiuNianItem[];        // 流年（按需注入）
}

/** 流年项 */
export interface LiuNianItem {
  year: number;                   // 公历年
  age: number;                    // 岁数
  ganZhi: string;                 // 流年干支
  gan: string;
  zhi: string;
  ganShiShen: ShiShen;            // 天干十神
  zhiShiShen: ShiShen;            // 地支本气十神
  ganWuXing: WuXing;
  zhiWuXing: WuXing;
}

/** 起运信息 */
export interface YunStartInfo {
  startYear: number;             // 起运年数
  startMonth: number;            // 起运月数
  startDay: number;              // 起运日数
  startHour: number;             // 起运小时数
  forward: boolean;               // 大运顺逆（true=顺行 false=逆行）
  startSolarYmd: string;         // 起运公历日期 "1989-02-18"
}

/** 神煞 */
export interface ShenSha {
  name: string;                   // "天乙贵人"
  category: ShenShaCategory;
  pillar: PillarPosition;         // 所在柱
  branch?: string;                // 所在地支（神煞落点）
  description?: string;           // 简述
}

/** 日主强弱 */
export type RiZhuStrength = '身强' | '身弱' | '中和' | '偏强' | '偏弱';

/** 真太阳时校正信息 */
export interface TrueSolarTimeInfo {
  enabled: boolean;               // 是否启用真太阳时校正
  longitude?: number;             // 出生地经度（东经为正）
  beijingHourIdx: number;         // 按北京时间（东经120°）排出的时辰索引
  trueSolarHourIdx: number;       // 校正后实际用于排盘的时辰索引
  offsetMinutes: number;          // 校正偏移分钟数（真太阳时 − 北京时间）
  beijingTimeText: string;        // 北京时间表示文本
  trueSolarTimeText: string;      // 真太阳时表示文本
  crossedDay?: boolean;           // 是否因校正跨越日期（进入前一天/后一天）
  // 校正后实际用于排盘的公历时间
  useYear: number;
  useMonth: number;
  useDay: number;
  useHour: number;
  useMinute: number;
}

/** 用神判定类型（书房派四法） */
export type YongShenType =
  | '扶抑'    // 扶抑用神（身弱扶之，身强抑之）
  | '调候'    // 调候用神（寒暖燥湿调节）
  | '通关'    // 通关用神（五行交战调和）
  | '病药'    // 病药用神（去病为药）
  | '格局';   // 格局用神（成格所需）

/** 格局分类（《渊海子平》《子平真诠》通法八大正格 + 月刃建禄 + 杂气） */
export type GejuCategory =
  | '正官格' | '七杀格'      // 官杀格
  | '正财格' | '偏财格'      // 财格
  | '正印格' | '偏印格'      // 印格
  | '食神格' | '伤官格'      // 食伤格
  | '月刃格' | '建禄格'      // 月刃建禄（月令为日主帝旺/临官）
  | '杂气财官格' | '杂气印格' | '杂气食伤格'  // 辰戌丑未月透干定格局
  | '无格无局';              // 无格可取（月令透干无可取，本气非用神）

/** 格局判定结果（基于月令藏干透出情况） */
export interface GejuResult {
  primary: GejuCategory;        // 主格局
  secondary?: GejuCategory;     // 兼格（如官印相生：正官格 + 正印格）
  monthBranch: string;          // 月令地支
  monthHideGan: string[];       // 月令藏干（本气→中气→余气）
  transparentGan: string[];     // 已透出的月令藏干（出现在四柱天干中）
  transparentShiShen: ShiShen[];// 透干对应的十神
  isRiZhuLinGuan: boolean;      // 月令是否为日主临官（建禄）
  isRiZhuDiWang: boolean;       // 月令是否为日主帝旺（月刃）
  isMixedQi: boolean;           // 是否辰戌丑未杂气月令
  reason: string;               // 判定理由（铁口直断式简述）
}

/** 用神判定结果（阶段2 实现，先定义结构） */
export interface YongShenResult {
  type: YongShenType;             // 用神类型
  yongShen: WuXing;               // 用神五行
  xiShen: WuXing;                 // 喜神五行（生用之神）
  jiShen: WuXing;                 // 忌神五行（克用之神）
  chouShen: WuXing;               // 仇神五行（生忌之神）
  reason: string;                 // 判定理由（铁口直断式简述）
  riZhuStrength: RiZhuStrength;   // 日主强弱
}

// ===== 刑冲克害（clashes.ts 计算） =====

export type ClashType =
  | 'liuChong'        // 六冲
  | 'sanXing'         // 三刑（寅巳申/丑戌未）
  | 'ziMaoXing'       // 子卯无礼之刑
  | 'ziXing'          // 自刑
  | 'liuHai'          // 六害
  | 'daYunChong'      // 大运冲柱
  | 'taiSuiChong'     // 太岁逢冲（流年冲年柱）
  | 'suiYunBingLin'   // 岁运并临
  | 'yangRenChong'    // 羊刃逢冲
  | 'riZhiWeiJi';     // 日支为忌神

export type ClashSeverity = 'serious' | 'moderate' | 'mild';

/** 单个冲合刑害事件 */
export interface ClashEvent {
  type: ClashType;
  label: string;                  // 显示名 "六冲·辰戌冲"
  branches: string[];             // 参与地支
  pillars: PillarPosition[];      // 参与柱位
  description: string;            // 铁口直断式简述
  severity: ClashSeverity;        // 严重程度
  involvesDayPillar: boolean;     // 是否涉及日柱（婚姻相关）
}

/** 冲合刑害汇总（注入 BaziChart.clashes） */
export interface ClashSummary {
  events: ClashEvent[];           // 所有事件
  keywords: string[];             // 典籍匹配关键词（与 bazi-classics 对齐）
  hasClash: boolean;              // 是否有原局冲合刑害
  dayPillarClashed: boolean;      // 日支是否被冲/刑（婚姻凶象）
  dayPillarHarmed: boolean;       // 日支是否被六害
}

/** 八字盘主结构 */
export interface BaziChart {
  birthInfo: BirthInfo;

  // 公历/农历
  solarYear: number;
  solarMonth: number;
  solarDay: number;
  solarHour: number;              // 0-23
  lunarYearGanZhi: string;       // 农历年干支（立春换年）

  // 四柱
  pillars: {
    year: Pillar;
    month: Pillar;
    day: Pillar;                 // 日柱（日主所在）
    time: Pillar;
  };

  // 日主
  dayMaster: string;             // 日主天干，如 "辛"
  dayMasterWuXing: WuXing;
  dayMasterYinYang: YinYang;

  // 特殊柱
  taiYuan: string;               // 胎元
  mingGong: string;              // 命宫
  shenGong: string;              // 身宫

  // 起运
  yunStart: YunStartInfo;
  daYuns: DaYunItem[];           // 含 index 0 起运前段
  currentDaYunIndex: number;     // 当前大运在 daYuns 中的位置
  currentLiuNian?: LiuNianItem;  // 当前流年（如已设置）

  // 神煞（阶段1 只起基础神煞）
  shenShas: ShenSha[];

  // 格局（阶段2 填充）
  geju?: GejuResult;

  // 用神（阶段2 填充）
  yongShen?: YongShenResult;

  // 真太阳时校正信息
  trueSolarTime: TrueSolarTimeInfo;

  // 刑冲克害（结构化，由 clashes.ts 计算）
  clashes?: ClashSummary;
}
