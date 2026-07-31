/**
 * lunar-javascript 类型声明补充
 *
 * lunar-javascript 为纯 JS 库，无官方 .d.ts。本文件声明项目中使用的
 * 但 TS 无法推断的 Lunar/LunarTime 方法，替代代码中的 `as unknown as` 断言。
 */
declare module 'lunar-javascript' {
  interface LunarTime {
    getGanZhi(): string;
    getTianShen(): string;
    getTianShenType(): string;
    getTianShenLuck(): string;
    getYi(): string[];
    getJi(): string[];
    getJiShen(): string[];
    getXiongSha(): string[];
  }

  interface Lunar {
    /** 二十八宿名（角/亢/氐/...） */
    getXiu(): string;
    /** 二十八宿吉凶（吉/凶） */
    getXiuLuck(): string;
    /** 二十八宿歌诀 */
    getXiuSong(): string;
    /** 二十八宿禽（木蛟/金龙/...） */
    getZheng(): string;
    /** 二十八宿动物（蛟/龙/...） */
    getAnimal(): string;
    /** 二十八宿宫（东/南/西/北） */
    getGong(): string;
    /** 时辰对象（0-11 对应 子-亥） */
    getTime(idx: number): LunarTime;
    /** 精确月柱干支（按节气换月） */
    getMonthInGanZhiExact(): string;
  }
}