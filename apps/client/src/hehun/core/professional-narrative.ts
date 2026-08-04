/**
 * 专业合婚 - 分模块（三）：白话叙述（优势/隐患/整体判定/化解建议）
 *
 * 由 professional.ts 拆分而来（原 L1028-L1524 区域），
 * 仅对外导出 buildVernacularInterpretation（供 professional-synthesis.ts 使用）。
 */
import type { BaziChart } from '@/shared/bazi/types';
import { calcShiShen } from '@/shared/bazi/ten-gods';
import {
  GAN_WUXING, ZHI_HIDE_GAN, WUXING_SHENG, WUXING_KE,
  NAYIN_TABLE, nayinToWuxing,
} from '@/shared/bazi/constants';
import type { HehunSynthesisInput } from './types';
import { zhiRel } from './utils';
import { findSpouseStarGan } from './four-pillars';
import {
  getSpouseStarType, hasShiShenTypes, countShiShenGan,
  extractBadShenShaByTarget, buildTargetShenShaRisk,
} from './professional-shensha';
import { countShiShen } from './professional-synthesis';

/** 取两个天干之间的五行生克关系 */
function getWuxingRel(fromGan: string, toGan: string): '同我' | '我生' | '生我' | '我克' | '克我' {
  const fromWx = GAN_WUXING[fromGan];
  const toWx = GAN_WUXING[toGan];
  if (!fromWx || !toWx) return '同我';
  if (fromWx === toWx) return '同我';
  if (WUXING_SHENG[fromWx] === toWx) return '我生';
  if (WUXING_KE[fromWx] === toWx) return '我克';
  if (WUXING_SHENG[toWx] === fromWx) return '生我';
  return '克我';
}

/** 查找配偶星的详细信息（干支、十神、位置、通根） */
function findSpouseStarDetail(chart: BaziChart, gender: 'male' | 'female'): { gan: string; type: string; pos: string; hasRoot: boolean } | null {
  const target = gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀'];
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  for (const pos of positions) {
    const ss = calcShiShen(chart.dayMaster, chart.pillars[pos].gan);
    if (target.includes(ss)) {
      const zhi = chart.pillars[pos].zhi;
      const hide = ZHI_HIDE_GAN[zhi] ?? [];
      const hasRoot = hide.some((hg) => GAN_WUXING[hg] === GAN_WUXING[chart.pillars[pos].gan]);
      return { gan: chart.pillars[pos].gan, type: ss, pos, hasRoot };
    }
  }
  for (const hg of chart.pillars.day.hideGan) {
    const ss = calcShiShen(chart.dayMaster, hg);
    if (target.includes(ss)) {
      const zhi = chart.pillars.day.zhi;
      const hide = ZHI_HIDE_GAN[zhi] ?? [];
      const hasRoot = hide.some((h) => GAN_WUXING[h] === GAN_WUXING[hg]);
      return { gan: hg, type: ss, pos: '日支藏', hasRoot };
    }
  }
  return null;
}

/** 查找指定十神的天干（四柱天干中第一个） */
function findShiShenGan(chart: BaziChart, type: string): string {
  const positions: Array<'year' | 'month' | 'day' | 'time'> = ['year', 'month', 'day', 'time'];
  for (const pos of positions) {
    if (calcShiShen(chart.dayMaster, chart.pillars[pos].gan) === type) {
      return chart.pillars[pos].gan;
    }
  }
  for (const hg of chart.pillars.day.hideGan) {
    if (calcShiShen(chart.dayMaster, hg) === type) return hg;
  }
  return '';
}

/** 构建“夫妻星互损”详细白话 */
function buildSpouseMutualHarmDetail(ctx: HehunSynthesisInput): string {
  if (!ctx.charts) return '';
  const maleDm = ctx.charts.male.dayMaster;
  const femaleDm = ctx.charts.female.dayMaster;
  const femaleGuan = findSpouseStarGan(ctx.charts.female, 'female');
  const maleCai = findSpouseStarGan(ctx.charts.male, 'male');

  const sub: string[] = [];
  if (femaleGuan) {
    const rel = getWuxingRel(maleDm, femaleGuan);
    if (rel === '克我') {
      sub.push(`男方${maleDm}日主，被女方夫星${femaleGuan}克制：女方性格强势、管束欲重，容易压制男方，男方长期觉得压抑、不被尊重`);
    } else if (rel === '我克') {
      sub.push(`男方${maleDm}日主，克女方夫星${femaleGuan}：男方容易不自觉消耗女方精力、情感，女方付出多、获得感低`);
    }
  }
  if (maleCai) {
    const rel = getWuxingRel(femaleDm, maleCai);
    if (rel === '克我') {
      sub.push(`女方${femaleDm}日主，被男方妻星${maleCai}克制：男方性格强势、容易压制女方，女方长期委屈、不被尊重`);
    } else if (rel === '我克') {
      sub.push(`女方${femaleDm}日主，克男方妻星${maleCai}：女方容易不自觉消耗男方精力、财力，男方付出多、获得感低`);
    }
  }

  if (sub.length === 0) return '';
  return `夫妻星互损，互相消耗缘分（最大硬伤）。\n${sub.join('；\n')}；\n命理叫星气相战、缘分互耗，相爱但互相拖累，付出很难对等，容易累积怨气。`;
}

/** 构建“男方财星瑕疵”详细白话 */
function buildMaleCaiFlaw(ctx: HehunSynthesisInput): string {
  if (!ctx.charts) return '';
  const chart = ctx.charts.male;
  const hasZheng = hasShiShenTypes(chart, ['正财']);
  const hasPian = hasShiShenTypes(chart, ['偏财']);
  const zhengCount = countShiShenGan(chart, '正财');
  const pianCount = countShiShenGan(chart, '偏财');
  const detail = findSpouseStarDetail(chart, 'male');

  const parts: string[] = [];
  let title = '财星有瑕';

  const zhengGan = findShiShenGan(chart, '正财');
  const pianGan = findShiShenGan(chart, '偏财');

  if (!detail) {
    parts.push('男命财星不显，妻缘薄弱');
  } else if (zhengCount >= 1 && pianCount >= 1) {
    title = '正偏财混杂，财星有瑕';
    parts.push(`男命正财${zhengGan}与偏财${pianGan}同透，异性缘旺盛，内心容易摇摆，面对外界诱惑定力不足，容易暧昧、分心，感情难专一`);
    parts.push(detail.hasRoot ? '虽财有根、妻子能力不差，但男方感情思绪繁杂，容易让伴侣缺乏安全感' : '财星虚浮，感情根基不牢，易因外界诱惑动摇');
  } else if (hasPian && !hasZheng) {
    title = '以偏财为妻，财星有瑕';
    parts.push(`男命以偏财${pianGan}为妻，偏星主不正之缘，感情中易有杂念，稳定性不足`);
  } else if (!detail.hasRoot) {
    parts.push(`男命正财${zhengGan}虚浮无根，妻星力量弱，感情中缺乏持久定力`);
  }

  const biJieCount = countShiShen(chart, ['比肩', '劫财']);
  if (biJieCount >= 3) {
    parts.push(`比劫重重（${biJieCount}个），夺财克妻，婚姻易受兄弟朋友或竞争关系拖累`);
  }

  if (parts.length === 0) return '';
  return `男方问题：${title}\n${parts.join('；')}。`;
}

/** 构建“女命官星瑕疵”详细白话 */
function buildFemaleGuanFlaw(ctx: HehunSynthesisInput): string {
  if (!ctx.charts) return '';
  const chart = ctx.charts.female;
  const hasZheng = hasShiShenTypes(chart, ['正官']);
  const hasSha = hasShiShenTypes(chart, ['七杀']);
  const zhengCount = countShiShenGan(chart, '正官');
  const shaCount = countShiShenGan(chart, '七杀');
  const shangGuanCount = countShiShenGan(chart, '伤官');
  const detail = findSpouseStarDetail(chart, 'female');

  const parts: string[] = [];
  let title = '官星有瑕';

  const zhengGan = findShiShenGan(chart, '正官');
  const shaGan = findShiShenGan(chart, '七杀');

  if (!detail) {
    parts.push('女命官星不显，夫缘薄弱');
  } else if (zhengCount >= 1 && shaCount >= 1) {
    title = '官杀混杂，夫星不清';
    parts.push(`女命正官${zhengGan}与七杀${shaGan}同透，官杀混杂，夫星不清，感情中容易出现多段缘分或三角关系`);
  } else if (hasSha && !hasZheng) {
    title = '以七杀为夫，官星有瑕';
    parts.push(`女命以七杀${shaGan}为夫，偏星主不正之缘，伴侣脾气急躁或关系多波折`);
  } else if (!detail.hasRoot) {
    title = '官星虚浮，夫星无力';
    parts.push(`正官${zhengGan}根气不足，丈夫在她命局里力量弱，女方很难发自内心崇拜、包容伴侣，总觉得对方不够优秀`);
  }

  if (shangGuanCount >= 1) {
    title = title === '官星有瑕' ? '伤官透干，天生克夫星' : `${title}、伤官透干`;
    parts.push('伤官透干是女命婚姻大忌，伤官专门克制官星（丈夫），日常爱挑剔、抬杠、言语伤人，习惯性否定另一半，嘴上不留情，极易引发争吵');
  }

  const shensha = ctx.shensha.observations;
  if (shensha.some((o) => o.includes('女方桃花') || o.includes('女方红艳'))) {
    parts.push('自带桃花/红艳，自带吸引力，异性来往多，需刻意避嫌，防婚外纠葛');
  }

  if (parts.length === 0) return '';
  return `女方问题：${title}\n${parts.join('；')}。`;
}

/** 构建“喜用神同病相枯”详细白话 */
function buildXiyongOverlapDetail(ctx: HehunSynthesisInput): string {
  const { xiyong } = ctx;
  const maleXiSet = new Set([...(xiyong.maleXi ?? []), ...(xiyong.maleYong ?? [])]);
  const maleJiSet = new Set(xiyong.maleJi ?? []);
  const femaleXiSet = new Set([...(xiyong.femaleXi ?? []), ...(xiyong.femaleYong ?? [])]);
  const femaleJiSet = new Set(xiyong.femaleJi ?? []);
  // 喜用与忌神重合时，以忌神为准，避免同一五行同时出现在喜用与忌神中
  for (const j of maleJiSet) maleXiSet.delete(j);
  for (const j of femaleJiSet) femaleXiSet.delete(j);

  const maleXi = [...maleXiSet].join('、');
  const femaleXi = [...femaleXiSet].join('、');
  const jiMatch = (xiyong.jiMatch ?? []).join('、');
  const maleJi = (xiyong.maleJi ?? []).join('、');
  const femaleJi = (xiyong.femaleJi ?? []).join('、');
  const jiStr = jiMatch || (maleJi && femaleJi ? `${maleJi}、${femaleJi}` : maleJi || femaleJi || '无');

  return `喜忌完全重合，同病相枯，无互补之力。\n男女二人喜用神完全一致：${maleXi || femaleXi || '无'}；忌神完全相同：${jiStr}，属于“同气相求但互不补益”的格局。\n利好：喜好、追求一致，赚钱、生活目标同步；\n致命短板：双方缺的五行一样，谁都补不了对方短板；遇到低谷（忌神流年${jiStr}），两人会同步走衰，同时缺钱、情绪低落、事业受挫，没人能拉对方一把，容易一起陷入焦虑、互相指责。\n理想婚配是你喜的五行恰好是对方旺气，彼此兜底；此组合只能同享福，难共患难。`;
}

/** 构建按男女拆分的神煞隐患白话 */
function buildDetailedShenShaRisk(ctx: HehunSynthesisInput): string {
  const byTarget = extractBadShenShaByTarget(ctx.shensha.observations);
  const maleRisk = buildTargetShenShaRisk(byTarget.male, '男方');
  const femaleRisk = buildTargetShenShaRisk(byTarget.female, '女方');

  const hasMaleTaiji = ctx.shensha.observations.some((o) => o.includes('男方太极贵人'));
  const hasFemaleTaiji = ctx.shensha.observations.some((o) => o.includes('女方太极贵人'));
  const taijiPart = (() => {
    if (hasMaleTaiji && hasFemaleTaiji) {
      return '双方均带太极贵人，都爱较真、讲道理，吵架不肯退让，不懂示弱求和';
    } else if (hasMaleTaiji) {
      return '男方带太极贵人，遇事爱较真、讲道理，吵架不易退让';
    } else if (hasFemaleTaiji) {
      return '女方带太极贵人，遇事爱较真、讲道理，吵架不易退让';
    }
    return '';
  })();

  const parts: string[] = [];
  if (maleRisk) parts.push(maleRisk);
  if (femaleRisk) parts.push(femaleRisk);
  if (taijiPart) parts.push(taijiPart + '。');

  if (parts.length === 0) return '';
  return `神煞带来的感情波折隐患。\n${parts.join('\n')}`;
}

/** 从神煞观察句中提取吉/凶神煞名称 */
function extractShenSha(observations: string[], good: boolean): string[] {
  const goodSet = new Set([
    '天乙贵人', '天德贵人', '月德贵人', '文昌贵人', '学堂', '太极贵人',
    '金舆', '天医', '天赦', '红鸾', '天喜',
  ]);
  const badSet = new Set([
    '桃花', '红艳', '孤鸾煞', '流霞煞', '八专日', '九丑日', '阴差阳错',
    '魁罡', '羊刃', '孤辰', '寡宿', '大耗', '血刃', '灾煞',
  ]);
  const result: string[] = [];
  for (const obs of observations) {
    const names = obs.replace(/^男方|^女方/, '').split('、').map((s) => s.trim()).filter(Boolean);
    for (const n of names) {
      if (good && goodSet.has(n) && !result.includes(n)) result.push(n);
      if (!good && badSet.has(n) && !result.includes(n)) result.push(n);
    }
  }
  return result;
}

/** 构建“婚姻根基优势” */
function buildAdvantages(ctx: HehunSynthesisInput): string[] {
  const adv: string[] = [];
  const { male, female } = ctx.individual;
  const charts = ctx.charts;
  const maleDayGan = charts?.male.pillars.day.gan ?? '';
  const femaleDayGan = charts?.female.pillars.day.gan ?? '';
  const maleDayZhi = charts?.male.pillars.day.zhi ?? '';
  const femaleDayZhi = charts?.female.pillars.day.zhi ?? '';

  // 1. 夫妻宫
  if (male.gongQuality === '稳固' && female.gongQuality === '稳固') {
    adv.push(`夫妻宫双双稳固，婚姻底盘扎实。\n男命日支${maleDayZhi}妻宫无冲刑、女命日支${femaleDayZhi}夫宫无冲刑，夫妻宫是婚姻的“家宅”，宫不动则婚姻不会轻易破裂、分居、离异。哪怕二人争吵不断，内心都不会真的想分开，不会一闹就提离婚。`);
  } else if (male.gongQuality === '稳固' || female.gongQuality === '稳固') {
    const ok = male.gongQuality === '稳固'
      ? `男命日支${maleDayZhi}妻宫安稳`
      : `女命日支${femaleDayZhi}夫宫安稳`;
    adv.push(`一方夫妻宫稳固，婚姻有一定底盘。\n${ok}，但另一方夫妻宫有动，需多用心经营。`);
  }

  // 2. 日干
  if (ctx.dayPillar.ganRelation.includes('五合')) {
    adv.push(`日干${maleDayGan}${femaleDayGan}五合，精神高度同频。\n天干${maleDayGan}${femaleDayGan}相合，为夫妻之合，二人懂彼此想法，遇事能同心，属于精神伴侣。`);
  } else if (maleDayGan === femaleDayGan) {
    const wx = GAN_WUXING[maleDayGan] ?? '';
    adv.push(`日干同气${maleDayGan}${femaleDayGan}比肩，精神高度同频。\n双方日主都是${maleDayGan}（${wx}），性情、三观、共情力高度契合，日常有共同话题，很少出现完全无法沟通的僵局。`);
  }

  // 3. 日支
  const dayZhiRel = ctx.dayPillar.zhiRelation;
  if (dayZhiRel.includes('六合') || dayZhiRel.includes('三合')) {
    adv.push(`日支${maleDayZhi}${femaleDayZhi}${dayZhiRel}，家庭内部无内耗。\n夫妻宫地支${dayZhiRel}，二人不会因为家庭琐事、长辈、财产长期对立，家里少有持续冷战、互相算计的情况。`);
  } else if (!dayZhiRel.includes('冲') && !dayZhiRel.includes('刑') && !dayZhiRel.includes('害')) {
    adv.push(`日支${maleDayZhi}${femaleDayZhi}无冲无合，家庭内部无内耗。\n夫妻宫地支不冲不刑不害，二人不会因为家庭琐事、长辈、财产长期对立，家里少有持续冷战、互相算计的情况。`);
  }

  // 4. 年命/月令/时支
  if (charts) {
    const yearRel = zhiRel(charts.male.pillars.year.zhi, charts.female.pillars.year.zhi);
    const monthRel = zhiRel(charts.male.pillars.month.zhi, charts.female.pillars.month.zhi);
    const hourRel = zhiRel(charts.male.pillars.time.zhi, charts.female.pillars.time.zhi);
    const heParts: string[] = [];
    if (yearRel === '六合' || yearRel === '三合') {
      const z = charts.male.pillars.year.zhi === charts.female.pillars.year.zhi
        ? `双${charts.male.pillars.year.zhi}`
        : `${charts.male.pillars.year.zhi}${charts.female.pillars.year.zhi}`;
      heParts.push(`年支${z}${yearRel}`);
    }
    if (monthRel === '六合' || monthRel === '三合') {
      const z = charts.male.pillars.month.zhi === charts.female.pillars.month.zhi
        ? `双${charts.male.pillars.month.zhi}`
        : `${charts.male.pillars.month.zhi}${charts.female.pillars.month.zhi}`;
      heParts.push(`月支${z}${monthRel}`);
    }
    if (hourRel === '六合' || hourRel === '三合') {
      const z = charts.male.pillars.time.zhi === charts.female.pillars.time.zhi
        ? `双${charts.male.pillars.time.zhi}`
        : `${charts.male.pillars.time.zhi}${charts.female.pillars.time.zhi}`;
      heParts.push(`时支${z}${hourRel}`);
    }
    const maleNayin = NAYIN_TABLE[charts.male.pillars.year.ganZhi] ?? '';
    const femaleNayin = NAYIN_TABLE[charts.female.pillars.year.ganZhi] ?? '';
    const mwx = nayinToWuxing(maleNayin);
    const fwx = nayinToWuxing(femaleNayin);
    const nayinGood = mwx === fwx || WUXING_SHENG[mwx] === fwx || WUXING_SHENG[fwx] === mwx;
    const monthClash = monthRel === '六冲';
    if (nayinGood && !monthClash && heParts.length > 0) {
      adv.push(`年命纳音相生、月令无冲、年月时地支多合，家庭氛围和顺。\n年柱纳音${maleNayin}与${femaleNayin}相生/比和，两家长辈缘分尚可，婆媳/翁婿矛盾较轻；${heParts.join('、')}，家族、子女缘分深厚，婚后容易攒下家业，子嗣缘分足，子女根基安稳。`);
    } else if (nayinGood && !monthClash) {
      adv.push(`年命相生、月令无冲，家庭氛围和顺。\n年柱纳音${maleNayin}与${femaleNayin}相生/比和，两家长辈缘分尚可，婆媳/翁婿矛盾较轻。`);
    }
  }

  // 5. 大运
  if (ctx.dayun.level === '同步向吉' && ctx.dayun.maleCurrentDaYun && ctx.dayun.femaleCurrentDaYun) {
    adv.push(`当下大运同步吉利，现阶段婚运向好。\n男行${ctx.dayun.maleCurrentDaYun}、女行${ctx.dayun.femaleCurrentDaYun}大运，两步运均为喜用大运，当下感情、事业同步走高，适合成婚、稳固家庭，短期无婚变危机。`);
  }

  // 6. 配偶星
  if (male.caiQuality === '稳固' && female.guanQuality === '稳固' && charts) {
    const maleCaiGan = findSpouseStarGan(charts.male, 'male');
    const femaleGuanGan = findSpouseStarGan(charts.female, 'female');
    const maleCaiType = getSpouseStarType(charts.male, 'male');
    const femaleGuanType = getSpouseStarType(charts.female, 'female');
    adv.push(`配偶星各得正位。\n男${maleCaiType}${maleCaiGan}透干为妻、女${femaleGuanType}${femaleGuanGan}透干为夫，二人心中都认定对方是正缘，不会把彼此当成短暂过客，有长久相守的本心。`);
  }

  return adv;
}

/** 构建“核心隐患” */
function buildRisks(ctx: HehunSynthesisInput, badPoints: string[]): string[] {
  const risks: string[] = [];
  const { male, female } = ctx.individual;

  // 1. 夫妻星互损（最大硬伤）
  if (ctx.spouseMutual.level === '慎配') {
    const mutualHarm = buildSpouseMutualHarmDetail(ctx);
    if (mutualHarm) risks.push(mutualHarm);
  } else if (ctx.spouseMutual.level === '有瑕') {
    risks.push('夫妻星互益有瑕，助力有限。');
  }

  // 2. 配偶星皆有瑕疵
  const maleFlaw = buildMaleCaiFlaw(ctx);
  const femaleFlaw = buildFemaleGuanFlaw(ctx);
  if (maleFlaw || femaleFlaw) {
    const parts = ['配偶星皆有瑕疵，双方感情自带杂念。'];
    if (maleFlaw) parts.push(maleFlaw);
    if (femaleFlaw) parts.push(femaleFlaw);
    risks.push(parts.join('\n'));
  }

  // 3. 夫妻宫
  if (male.gongQuality === '破损' || female.gongQuality === '破损') {
    risks.push('夫妻宫破损，婚姻根基动摇。');
  } else if (male.gongQuality === '有瑕' || female.gongQuality === '有瑕') {
    risks.push('夫妻宫有瑕，婚姻稳定性不足。');
  }

  // 4. 日支交互
  const dayZhiRel = ctx.dayPillar.zhiRelation;
  if (dayZhiRel.includes('六冲')) risks.push('日支六冲，夫妻宫逢冲，主婚姻不稳。');
  if (dayZhiRel.includes('相刑')) risks.push('日支相刑，口角是非多。');
  if (dayZhiRel.includes('相害')) risks.push('日支相害，感情易生隔膜。');

  // 5. 喜用神同病相枯
  if (ctx.xiyong.level === '同病相枯' || badPoints.some((b) => b.includes('忌神重合'))) {
    const xiyongDetail = buildXiyongOverlapDetail(ctx);
    if (xiyongDetail) risks.push(xiyongDetail);
  }

  // 6. 大运走势
  if (ctx.dayun.level === '同步向凶') {
    risks.push('当前大运同步向凶，婚姻压力叠加。');
  } else if (ctx.dayun.level === '互补可扛') {
    risks.push('当前大运一吉一凶，不同步，一方易拖累另一方。');
  }

  // 7. 年/月/时柱冲克
  const badOther = ctx.yearMonthHour.observations.filter((o) =>
    o.includes('天克地冲') || o.includes('提纲逢冲') || o.includes('相克') ||
    o.includes('六冲') || o.includes('相刑') || o.includes('相害'),
  );
  for (const o of badOther) {
    risks.push(o.replace(/。；/g, '；').replace(/。+$/, '').trim() + '。');
  }

  // 8. 神煞
  const shenshaRisk = buildDetailedShenShaRisk(ctx);
  if (shenshaRisk) risks.push(shenshaRisk);

  return risks;
}

/** 构建“综合整体判定” */
function buildOverall(ctx: HehunSynthesisInput): string {
  const severe =
    ctx.spouseMutual.level === '慎配' ||
    ctx.xiyong.level === '同病相枯' ||
    ctx.individual.male.caiQuality === '破损' ||
    ctx.individual.female.guanQuality === '破损' ||
    ctx.dayPillar.zhiRelation.includes('六冲') ||
    ctx.yearMonthHour.observations.some((o) => o.includes('天克地冲')) ||
    ctx.dayun.level === '同步向凶';

  const stable =
    ctx.individual.male.gongQuality === '稳固' &&
    ctx.individual.female.gongQuality === '稳固';

  if (!severe && stable) {
    return '婚姻根基扎实，隐患较少，属于良缘宜成之象；后天保持尊重与沟通，即可长久安稳。';
  }
  if (severe && stable) {
    return '婚姻底盘尚稳，但存在明显隐患，属于有瑕可配、须趋避的搭配；若放任不管，矛盾会逐步累积。';
  }
  if (severe && !stable) {
    return '婚姻根基与结构均有明显破损，先天压力较大，属于多凶少吉、慎配的搭配；除非后天大力修补，否则难以安稳。';
  }
  return '婚姻根基一般，无明显大起大落的因素，幸福与否主要取决于后天经营。';
}

/** 构建“化解建议” */
function buildRemedies(ctx: HehunSynthesisInput, badPoints: string[]): string[] {
  const remedies: string[] = [];

  if (ctx.spouseMutual.level === '慎配') {
    remedies.push('化解夫妻星互耗：男方多主动担责、减少与异性单独往来；女方克制管控欲、少指责多肯定，避免过度克制对方。');
  }

  if (ctx.xiyong.level === '同病相枯' || badPoints.some((b) => b.includes('忌神重合'))) {
    remedies.push('弥补用神短板：避免共同投资高风险行业，财运低谷期分开规划资产，减少同步衰败带来的矛盾。');
  }

  const dayZhiRel = ctx.dayPillar.zhiRelation;
  if (dayZhiRel.includes('冲') || dayZhiRel.includes('刑') || dayZhiRel.includes('害')) {
    remedies.push('稳固夫妻宫：多做共同活动增进感情，避免长期冷战或一闹就提离婚。');
  }

  const badShenSha = extractShenSha(ctx.shensha.observations, false);
  if (badShenSha.some((n) => n === '桃花' || n === '红艳' || n === '九丑日' || n === '八专日')) {
    remedies.push('化解桃花/九丑/八专情煞：减少异性单独往来，卧室避免大面积红、绿植，多用土金色调稳定气场。');
  }
  if (badShenSha.some((n) => n === '魁罡' || n === '羊刃')) {
    remedies.push('规避性格硬碰硬：约定不翻旧账、不言语攻击，遇事分开冷静再沟通，不要当场硬碰硬。');
  }

  if (ctx.dayun.level === '同步向凶') {
    remedies.push('大运同步向凶：现阶段低调守成，重大决定延后，夫妻同心共度低谷。');
  }

  if (ctx.individual.male.caiQuality === '破损' || ctx.individual.female.guanQuality === '破损') {
    remedies.push('配偶星破损：婚后尤须注意专一与沟通，以实际行动补足缘分，避免冷战或分居。');
  }

  const badOther = ctx.yearMonthHour.observations.some((o) =>
    o.includes('天克地冲') || o.includes('提纲逢冲'),
  );
  if (badOther) {
    remedies.push('根基冲克：婚后尽量保持独立小家庭空间，避免卷入双方家族纷争。');
  }

  if (remedies.length === 0) {
    remedies.push('无特殊化解需要，日常互相尊重、坦诚沟通即可。');
  }

  return remedies;
}

/** 把结构化判定标准转换为四分白话解读 */
export function buildVernacularInterpretation(
  ctx: HehunSynthesisInput,
  badPoints: string[],
): string {
  const adv = buildAdvantages(ctx);
  const risks = buildRisks(ctx, badPoints);
  const overall = buildOverall(ctx);
  const remedies = buildRemedies(ctx, badPoints);

  const lines: string[] = [];
  lines.push('一、婚姻根基优势（稳得住、能长久的核心利好）');
  if (adv.length === 0) {
    lines.push('无明显根基优势。');
  } else {
    adv.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  }

  lines.push('二、核心隐患（感情矛盾、相处压力的根源）');
  if (risks.length === 0) {
    lines.push('无明显结构性隐患。');
  } else {
    risks.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  }

  lines.push('三、综合整体判定');
  lines.push(overall);

  lines.push('四、针对性化解改善方案');
  if (remedies.length === 0) {
    lines.push('无特殊化解需要，日常互相尊重即可。');
  } else {
    remedies.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  }

  return lines.join('\n');
}
