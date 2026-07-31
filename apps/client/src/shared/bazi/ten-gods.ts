/**
 * 子平八字模块 - 十神计算
 *
 * 十神 = 以日主为我，对比其他天干/地支藏干的五行+阴阳得出。
 * 五行关系：同我/我生/我克/克我/生我 五类
 * 阴阳再分：同类阴阳为"偏"，异类阴阳为"正"（同我例外：同=比肩，异=劫财）
 *
 * 共十种：比肩/劫财（同我） 食神/伤官（我生） 偏财/正财（我克）
 *        七杀/正官（克我） 偏印/正印（生我）
 *
 * 与 lunar-javascript EightChar.getXXXShiShenGan/Zhi 输出一致，可对照校验。
 */
import type { ShiShen, WuXing } from './types';
import { GAN_WUXING, GAN_YINYANG, ZHI_HIDE_GAN, getWuxingRelation } from './constants';

/**
 * 计算单个天干相对日主的十神
 *
 * 规则：
 * - 同我（同五行）：同阴阳→比肩，异阴阳→劫财
 * - 我生（日主生他）：同阴阳→食神，异阴阳→伤官
 * - 我克（日主克他）：同阴阳→偏财，异阴阳→正财
 * - 克我（他克日主）：同阴阳→七杀，异阴阳→正官
 * - 生我（他生日主）：同阴阳→偏印，异阴阳→正印
 *
 * 注意：本函数只算 10 种真实十神。"日主" 标识仅用于日柱天干位
 * （即天干与日主完全相同时，由调用方在日柱位手动赋值 '日主'）。
 * 藏干即使与日主同字也按"比肩"算（与 lunar-javascript getXXXShiShenZhi 一致）。
 *
 * @param dayMaster 日主天干，如 "辛"
 * @param otherGan  待查天干，如 "乙"
 */
export function calcShiShen(dayMaster: string, otherGan: string): ShiShen {
  const meWx: WuXing = GAN_WUXING[dayMaster];
  const otherWx: WuXing = GAN_WUXING[otherGan];
  const sameYinYang: boolean = GAN_YINYANG[dayMaster] === GAN_YINYANG[otherGan];

  const rel = getWuxingRelation(meWx, otherWx);

  switch (rel) {
    case '同我': return sameYinYang ? '比肩' : '劫财';
    case '我生': return sameYinYang ? '食神' : '伤官';
    case '我克': return sameYinYang ? '偏财' : '正财';
    case '克我': return sameYinYang ? '七杀' : '正官';
    case '生我': return sameYinYang ? '偏印' : '正印';
  }
}

/**
 * 计算地支藏干相对日主的十神列表
 *
 * 地支藏干按本气→中气→余气顺序，每个藏干单独算十神。
 * 返回数组与 ZHI_HIDE_GAN[zhi] 顺序一一对应。
 *
 * 例：日主辛，地支巳（藏丙庚戊）→ [正官, 劫财, 正印]
 *
 * @param dayMaster 日主天干
 * @param zhi       地支，如 "巳"
 */
export function calcZhiShiShen(dayMaster: string, zhi: string): ShiShen[] {
  const hideGan = ZHI_HIDE_GAN[zhi] ?? [];
  return hideGan.map((g) => calcShiShen(dayMaster, g));
}

/**
 * 取地支本气十神（最常用，神煞/格局判断多用本气）
 *
 * @param dayMaster 日主天干
 * @param zhi       地支
 */
export function calcZhiBenQiShiShen(dayMaster: string, zhi: string): ShiShen {
  const list = calcZhiShiShen(dayMaster, zhi);
  return list[0] ?? '比肩';
}
