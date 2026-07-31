declare module 'lunar-javascript' {
  class Lunar {
    static fromYmd(year: number, month: number, day: number): Lunar;
    static fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): Lunar;
    static fromDate(date: Date): Lunar;
    getYear(): number;
    getMonth(): number;  // negative = leap month
    getDay(): number;
    getYearGan(): string;
    getYearZhi(): string;
    getMonthGan(): string;
    getMonthZhi(): string;
    getDayGan(): string;
    getDayZhi(): string;
    getBaZi(): string[];
    getSolar(): Solar;
    getEightChar(): EightChar;
    getTimeInGanZhi(): string;
    getMonthInGanZhiExact(): string;
    getYearInGanZhiExact(): string;
    getDayInGanZhi(): string;
    getDayGanIndexExact(): number;
    getJieQiTable(): Record<string, Solar>;
    getJieQi(): string;                      // 当日节气名（非节气日返回空串）
    getMonthInChinese(): string;            // 农历月中文（正/二/三...）
    getDayInChinese(): string;              // 农历日中文（初一/初二...）

    // ===== 择日黄历 API =====
    getMonthZhiIndex(): number;
    getZhiXing(): string;                   // 建除十二神（建/除/满/平/定/执/破/危/成/收/开/闭）
    getDayYi(sect?: number): string[];      // 当日宜
    getDayJi(sect?: number): string[];      // 当日忌
    getDayJiShen(): string[];               // 当日吉神（天德/月德/三合/天恩…）
    getDayXiongSha(): string[];             // 当日凶煞（月破/劫煞/四离四绝…）
    getTimeYi(): string[];                  // 当时时辰宜
    getTimeJi(): string[];                  // 当时时辰忌
    getTimeJiShen(): string[];              // 时辰吉神
    getTimeXiongSha(): string[];            // 时辰凶煞
    getDayTianShen(): string;               // 当日天神
    getDayTianShenType(): string;           // 天神类型（黄道/黑道/天牢…）
    getDayTianShenLuck(): string;           // 天神吉凶（吉/凶）
    getTimeTianShen(): string;              // 时辰天神（青龙/明堂/…）
    getTimeTianShenType(): string;          // 时辰天神类型（黄道/黑道）
    getTimeTianShenLuck(): string;          // 时辰天神吉凶（吉/凶）
    getDayPositionTai(): string;            // 胎神占方
    getDayPositionXi(): string;             // 喜神方位
    getDayPositionXiDesc(): string;
    getDayPositionFu(): string;             // 福神方位
    getDayPositionFuDesc(): string;
    getDayPositionCai(): string;            // 财神方位
    getDayPositionCaiDesc(): string;
    getDayNineStar(): NineStar;             // 当日九星
    getMonthInGanZhi(): string;             // 月柱干支（按节）
    getMonthInGanZhiExact(): string;
    getDayInGanZhiExact(): string;
    getYueXiang(): string;                  // 月相
  }

  class NineStar {
    getNumber(): string;                    // 一白/二黑/三碧…
    getColor(): string;
    getWuXing(): string;
    getOrientation(): string;               // 方位
    getType(): string;                      // 吉凶类型
  }

  class Solar {
    static fromYmd(year: number, month: number, day: number): Solar;
    static fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): Solar;
    static fromDate(date: Date): Solar;
    static fromBaZi(yearGanZhi: string, monthGanZhi: string, dayGanZhi: string, timeGanZhi: string, sect?: number, baseYear?: number): Solar[];
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    getSecond(): number;
    getLunar(): Lunar;
    toYmd(): string;
    toYmdHms(): string;
    next(days: number): Solar;
    nextYear(years: number): Solar;
    nextMonth(months: number): Solar;
    nextHour(hours: number): Solar;
  }

  class LunarYear {
    static fromYear(year: number): LunarYear;
    getYear(): number;
    getLeapMonth(): number;  // 0 if no leap month, otherwise month number (1-12)
  }

  // ===== 八字扩展类型（用于 src/core/bazi 模块）=====
  class EightChar {
    // 四柱（干支字符串，如 "乙酉"）
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
    setSect(sect: number): void;  // 1=子时按当日（一日千首），2=按三日一年
    toString(): string;
    // 地支藏干
    getYearHideGan(): string[];
    getMonthHideGan(): string[];
    getDayHideGan(): string[];
    getTimeHideGan(): string[];
    // 天干十神（日主对比）
    getYearShiShenGan(): string;
    getMonthShiShenGan(): string;
    getDayShiShenGan(): string;   // "日主"
    getTimeShiShenGan(): string;
    // 地支藏干十神（每个藏干对应一个十神，逗号分隔原始输出已拆为数组）
    getYearShiShenZhi(): string[];
    getMonthShiShenZhi(): string[];
    getDayShiShenZhi(): string[];
    getTimeShiShenZhi(): string[];
    // 十二长生地势（"长生" "临官" "帝旺" "衰" "病" "死" "墓" "绝" 等）
    getYearDiShi(): string;
    getMonthDiShi(): string;
    getDayDiShi(): string;
    getTimeDiShi(): string;
    // 纳音（"泉中水" "霹雳火" 等）
    getYearNaYin(): string;
    getMonthNaYin(): string;
    getDayNaYin(): string;
    getTimeNaYin(): string;
    // 胎元 / 命宫 / 身宫
    getTaiYuan(): string;
    getMingGong(): string;
    getShenGong(): string;
    // 大运（gender: 1=男 0=女；sect: 1=按起运日 2=按三日一年）
    // 注意：与 iztro/BirthInfo 的 'male'|'female' 不同，这里按 lunar.js 源码 var man = 1 === gender
    getYun(gender: number, sect?: number): Yun;
  }

  class Yun {
    getGender(): number;
    getStartYear(): number;
    getStartMonth(): number;
    getStartDay(): number;
    getStartHour(): number;
    isForward(): boolean;          // 大运是否顺行
    getLunar(): Lunar;
    getStartSolar(): Solar;
    getDaYun(n?: number): DaYun[];  // 默认返回 10 个
  }

  class DaYun {
    getStartYear(): number;
    getEndYear(): number;
    getStartAge(): number;
    getEndAge(): number;
    getIndex(): number;             // 0=起运前小运段，1=第一步大运
    getLunar(): Lunar;
    getGanZhi(): string;            // index 0 返回空字符串
    getLiuNian(n?: number): LiuNian[];
    getXiaoYun(n?: number): XiaoYun[];
  }

  class LiuNian {
    getYear(): number;
    getAge(): number;
    getIndex(): number;
    getLunar(): Lunar;
    getGanZhi(): string;
    getLiuYue(): LiuYue[];
  }

  class LiuYue {
    getIndex(): number;
    getMonthInChinese(): string;
    getGanZhi(): string;
  }

  class XiaoYun {
    getYear(): number;
    getAge(): number;
    getGanZhi(): string;
  }
}
