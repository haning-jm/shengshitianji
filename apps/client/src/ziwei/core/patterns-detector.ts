/**
 * 紫微斗数格局识别器 — 60+ 格局检测函数与主入口
 *
 * 依赖 patterns-query.ts 提供的类型、常量、辅助函数与会照查询。
 * 设计原则与古籍出处见 patterns-query.ts 文件头。
 *
 * P2-12 注：本文件 1400+ 行，理想拆分方案为按格局类别拆分为
 *   patterns-zhengge.ts（正格）/ patterns-eg.ts（恶格）/ patterns-jichu.ts（基础格）/ patterns-buchong.ts（补充格局）
 * 4 个子模块。但所有 detect* 函数共享同一 Pattern[] 输出 + 同一 imports，
 * 拆分后会引入 4 个 import + 4 个 export + 在 detectPatterns 中拼接，
 * 收益有限。故本评估周期保持单文件，仅在 patterns-query.ts 中抽出
 * 通用夹命检测函数 detectJiaMingPattern（见 P2-13）以减少样板。
 */

import type { ZiweiChart, Palace } from './types';
import type { Pattern } from './patterns-query';
import {
  SHA_HARD,
  SHA_KONG,
  BRANCH_NAMES,
  BRANCH_INDEX,
  getMajorStarNames,
  hasStar,
  findStarPalace,
  shaCountInPalace,
  hasShaInPalace,
  getSanFangPalaces,
  isInSanFang,
  getDuiGong,
  getJiaPalaces,
  sanFangAllStars,
  sanFangShaCount,
  isBright,
  isDim,
  getStarSiHua,
  hasSiHuaInSanFang,
  detectJiaMingPattern,
} from './patterns-query';

// ────────────────── 正格识别器 ──────────────────

/** 君臣庆会：紫微入命，左辅右弼同会（同宫或三方） */
function detectJunChenQingHui(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  if (!hasStar(ming, '紫微')) return;
  const sanFangSet = sanFangAllStars(chart);
  const hasZuo = sanFangSet.has('左辅');
  const hasYou = sanFangSet.has('右弼');
  if (!hasZuo || !hasYou) return;

  const required = ['紫微入命', '左辅右弼同会三方四正'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (sanFangSet.has('文昌') || sanFangSet.has('文曲')) bonus.push('再会文昌或文曲');
  if (sanFangSet.has('天魁') || sanFangSet.has('天钺')) bonus.push('魁钺贵人加照');
  if (getStarSiHua(ming, '紫微') === '权') bonus.push('紫微化权');
  if (sanFangShaCount(chart, SHA_KONG) >= 2) breaking.push('地空地劫双夹会照（紫微忌空劫）');

  patterns.push({
    name: '君臣庆会',
    level: breaking.length ? 'good' : 'excellent',
    description: '紫微入命，左辅右弼同会，帝王得贤臣辅佐，主大富大贵、统御之命。一生贵人不绝，宜走政商高位、跨界领袖之途。',
    palaces: ['命宫'],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·君臣庆会格》',
  });
}

/** 紫府同宫：紫微+天府于命宫（限寅、申宫） */
function detectZiFu(chart: ZiweiChart, _ming: Palace, patterns: Pattern[]) {
  const ziwei = findStarPalace(chart, '紫微');
  const tianfu = findStarPalace(chart, '天府');
  if (!ziwei || !tianfu || ziwei.branch !== tianfu.branch) return;

  const inMing = ziwei.branch === chart.mingGongBranch;
  const required = inMing
    ? ['紫微天府同入命宫']
    : ['紫微天府同宫（不在命宫，会照减力）'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  const sanFangSet = sanFangAllStars(chart);
  if (sanFangSet.has('左辅') && sanFangSet.has('右弼')) bonus.push('左辅右弼同会');
  if (sanFangSet.has('文昌') || sanFangSet.has('文曲')) bonus.push('再会昌曲');
  if (hasShaInPalace(ziwei, SHA_KONG)) breaking.push('紫府宫坐空劫（破紫府之贵气）');
  if (shaCountInPalace(ziwei, SHA_HARD) >= 2) breaking.push('紫府宫见双煞同坐');

  patterns.push({
    name: '紫府同宫',
    level: inMing && !breaking.length ? 'excellent' : 'good',
    description: inMing
      ? '紫微天府同入命宫，帝相并临，尊贵之命。主品行端正、衣食无忧、有领导才能，宜担任要职。需要左右辅弼来配合方为完整大格。'
      : '紫微天府同宫但未坐命，主一生有贵人贵气依托，但本身不一定大富贵，需看会照吉煞而定。',
    palaces: [ziwei.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·紫府同宫格》',
  });
}

/** 府相朝垣：天府、天相分别坐守命宫的三方四正 */
function detectFuXiangChaoYuan(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const tianfu = findStarPalace(chart, '天府');
  const tianxiang = findStarPalace(chart, '天相');
  if (!tianfu || !tianxiang) return;
  if (!isInSanFang(chart, tianfu.branch) || !isInSanFang(chart, tianxiang.branch)) return;
  if (tianfu.branch === chart.mingGongBranch && tianxiang.branch === chart.mingGongBranch) return;
  if (tianfu.branch === tianxiang.branch) return;

  const required = ['天府坐命三方', '天相坐命三方', '两星不同宫'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (hasStar(ming, '禄存') || hasSiHuaInSanFang(chart, '禄')) bonus.push('命宫见禄');
  if (sanFangAllStars(chart).has('左辅')) bonus.push('再会左辅');
  if (hasShaInPalace(ming, SHA_HARD)) breaking.push('命宫坐煞星');
  if (sanFangShaCount(chart, SHA_HARD) >= 3) breaking.push('三方四正煞星过多');

  patterns.push({
    name: '府相朝垣',
    level: breaking.length ? 'good' : 'excellent',
    description: '天府天相分守命宫三方四正，文武并济、权印双辉，主一生衣食丰足、地位崇高。古书云"府相朝垣千钟食禄"，常见于政界、企业管理者。',
    palaces: [tianfu.name, tianxiang.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·府相朝垣格》',
  });
}

/** 阳梁昌禄：太阳+天梁+文昌+禄存四星会命宫，大贵格 */
function detectYangLiangChangLu(chart: ZiweiChart, _ming: Palace, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  if (!sanFangSet.has('太阳') || !sanFangSet.has('天梁') ||
      !sanFangSet.has('文昌') || !sanFangSet.has('禄存')) return;

  const sun = findStarPalace(chart, '太阳');
  const liang = findStarPalace(chart, '天梁');
  if (!sun || !liang) return;
  const required = [
    '太阳会命宫三方',
    '天梁会命宫三方',
    '文昌会命宫三方',
    '禄存会命宫三方',
  ];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (isBright(sun, '太阳')) bonus.push('太阳庙旺');
  if (isBright(liang, '天梁')) bonus.push('天梁庙旺');
  if (hasSiHuaInSanFang(chart, '科')) bonus.push('再会化科');
  if (isDim(sun, '太阳')) breaking.push('太阳落陷（阳梁失辉）');
  if (sanFangShaCount(chart, SHA_HARD) >= 2) breaking.push('三方煞重');

  patterns.push({
    name: '阳梁昌禄',
    level: breaking.length ? 'good' : 'excellent',
    description: '太阳、天梁、文昌、禄存四星齐会命宫三方，号称"科举之星"，主清贵显达、考运极佳，宜走学术、文教、研究、专业认证之路，一生功名易就。',
    palaces: [sun.name, liang.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·阳梁昌禄格》',
  });
}

/** 火贪格 / 铃贪格：贪狼+火星 或 贪狼+铃星 同宫或会照 */
function detectHuoTanLingTan(chart: ZiweiChart, _ming: Palace, patterns: Pattern[]) {
  const tan = findStarPalace(chart, '贪狼');
  if (!tan) return;
  const huo = findStarPalace(chart, '火星');
  const ling = findStarPalace(chart, '铃星');

  for (const [shaName, shaPalace] of [['火星', huo], ['铃星', ling]] as const) {
    if (!shaPalace) continue;
    const sameOrTrine =
      tan.branch === shaPalace.branch ||
      (tan.branch + 4) % 12 === shaPalace.branch ||
      (tan.branch + 8) % 12 === shaPalace.branch ||
      (tan.branch + 6) % 12 === shaPalace.branch;
    if (!sameOrTrine) continue;
    if (!isInSanFang(chart, tan.branch)) continue;

    const required = [`贪狼${tan.branch === shaPalace.branch ? '同宫' : '会照'}${shaName}`, '贪狼会照命宫三方'];
    const bonus: string[] = [];
    const breaking: string[] = [];
    if (isBright(tan, '贪狼')) bonus.push('贪狼庙旺');
    if (getStarSiHua(tan, '贪狼') === '禄' || getStarSiHua(tan, '贪狼') === '权') bonus.push('贪狼化禄/化权');
    if (hasShaInPalace(tan, ['擎羊', '陀罗'])) breaking.push('贪狼宫又见羊陀（破横发之力）');
    if (hasShaInPalace(tan, SHA_KONG)) breaking.push('贪狼遇空劫（财来财去）');

    patterns.push({
      name: shaName === '火星' ? '火贪格' : '铃贪格',
      level: breaking.length ? 'good' : 'excellent',
      description: `贪狼遇${shaName}${tan.branch === shaPalace.branch ? '同宫' : '三方会照'}，主突发横财、突如其来的机遇。古书云“贪狼遇火铃，必发横财”，但来得快去得也快，宜见好就收。${breaking.length ? '本盘破格条件已触发，发力打折。' : ''}`,
      palaces: [tan.name, shaPalace.name],
      conditions: { required, bonus, breaking },
      source: '《紫微斗数骨髓赋》',
    });
  }
}

/** 武贪格：武曲+贪狼 同宫（丑、未） 或 对照 */
function detectWuTan(chart: ZiweiChart, _ming: Palace, patterns: Pattern[]) {
  const wu = findStarPalace(chart, '武曲');
  const tan = findStarPalace(chart, '贪狼');
  if (!wu || !tan) return;
  const sameOrOppose = wu.branch === tan.branch || (wu.branch + 6) % 12 === tan.branch;
  if (!sameOrOppose) return;
  if (!isInSanFang(chart, wu.branch) && !isInSanFang(chart, tan.branch)) return;

  const required = [
    wu.branch === tan.branch ? '武曲贪狼同宫（丑/未）' : '武曲贪狼对宫拱照',
    '会照命宫三方',
  ];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (sanFangAllStars(chart).has('火星') || sanFangAllStars(chart).has('铃星'))
    bonus.push('再遇火星/铃星（火贪/铃贪叠加）');
  if (getStarSiHua(wu, '武曲') === '禄') bonus.push('武曲化禄');
  if (hasShaInPalace(wu, ['擎羊', '陀罗'])) breaking.push('武贪宫见羊陀');
  if (hasShaInPalace(wu, SHA_KONG)) breaking.push('武贪宫遇空劫');

  patterns.push({
    name: '武贪格',
    level: breaking.length ? 'good' : 'excellent',
    description: '武曲贪狼会命，财星与桃花欲望星交辉，古书云"武贪不发少年人"——三十岁后方能厚积薄发。主中年以后大富大贵，财源由人脉、应酬、欲望管理而来，适合金融、投机、销售、娱乐业。',
    palaces: [wu.name, tan.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数骨髓赋》',
  });
}

/** 杀破狼：七杀、破军、贪狼三方齐聚 */
function detectShaPoLang(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  const has = ['七杀', '破军', '贪狼'].filter(s => sanFangSet.has(s));
  if (has.length < 3) return;

  const required = ['七杀、破军、贪狼三星齐入命宫三方四正'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (hasSiHuaInSanFang(chart, '禄') || hasSiHuaInSanFang(chart, '权')) bonus.push('三方有化禄或化权（动得有力）');
  if (sanFangAllStars(chart).has('左辅') && sanFangAllStars(chart).has('右弼')) bonus.push('辅弼同会（变动中得贵人）');
  if (sanFangShaCount(chart, SHA_HARD) >= 3) breaking.push('煞星过重（动而无成）');
  if (hasShaInPalace(ming, SHA_KONG)) breaking.push('命坐空劫（动得辛苦）');

  patterns.push({
    name: '杀破狼',
    level: breaking.length ? 'caution' : 'good',
    description: '七杀、破军、贪狼三星会命，开创闯荡之命格。一生变动多、不甘平凡，宜创业、军警、业务、销售。中年后才能稳定守成，年轻时易因冲动失利。',
    palaces: getSanFangPalaces(chart).filter(p => has.includes(getMajorStarNames(p)[0])).map(p => p.name),
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·杀破狼》',
  });
}

/** 机月同梁：天机、太阴、天同、天梁四星齐入命迁财官 */
function detectJiYueTongLiang(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  const has = ['天机', '太阴', '天同', '天梁'].filter(s => sanFangSet.has(s));
  if (has.length < 4) return;

  const required = ['天机、太阴、天同、天梁四星齐入命宫三方四正'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (sanFangAllStars(chart).has('文昌') || sanFangAllStars(chart).has('文曲')) bonus.push('再会昌曲');
  if (hasSiHuaInSanFang(chart, '科')) bonus.push('再会化科');
  if (sanFangShaCount(chart, SHA_HARD) >= 3) breaking.push('煞星过多（机月同梁忌煞）');
  if (hasShaInPalace(ming, SHA_HARD)) breaking.push('命宫坐煞');

  patterns.push({
    name: '机月同梁',
    level: breaking.length ? 'good' : 'excellent',
    description: '天机太阴天同天梁四星齐入命迁财官，文质彬彬、聪慧善谋。最适合公职、学术、文艺、医疗、服务等需稳定累积的行业，不宜大冒险大投机。',
    palaces: getSanFangPalaces(chart).filter(p => has.some(s => getMajorStarNames(p).includes(s))).map(p => p.name),
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·机月同梁格》',
  });
}

/** 廉贞天相：同宫 */
function detectLianXiang(chart: ZiweiChart, patterns: Pattern[]) {
  const lian = findStarPalace(chart, '廉贞');
  const xiang = findStarPalace(chart, '天相');
  if (!lian || !xiang || lian.branch !== xiang.branch) return;

  const inMing = lian.branch === chart.mingGongBranch;
  const required = ['廉贞天相同宫'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (hasStar(lian, '禄存') || getStarSiHua(lian, '廉贞') === '禄') bonus.push('见禄存或廉贞化禄');
  if (sanFangAllStars(chart).has('左辅')) bonus.push('左辅会照');
  if (hasShaInPalace(lian, ['擎羊'])) breaking.push('廉相宫坐擎羊（廉杀羊倾向）');
  if (getStarSiHua(lian, '廉贞') === '忌') breaking.push('廉贞化忌');

  patterns.push({
    name: '廉贞天相格',
    level: breaking.length ? 'caution' : (inMing ? 'good' : 'neutral'),
    description: '廉贞天相同宫，印绶格局，主秉公处事、清廉之名，宜任公职、行政管理、法务、企划。怕见擎羊化忌，则反主官非。',
    palaces: [lian.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书》',
  });
}

/** 武曲七杀：同宫，将星配财星 */
function detectWuQiSha(chart: ZiweiChart, patterns: Pattern[]) {
  const wu = findStarPalace(chart, '武曲');
  const qi = findStarPalace(chart, '七杀');
  if (!wu || !qi || wu.branch !== qi.branch) return;

  const inMing = wu.branch === chart.mingGongBranch;
  const required = ['武曲七杀同宫'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (getStarSiHua(wu, '武曲') === '权') bonus.push('武曲化权');
  if (getStarSiHua(wu, '武曲') === '禄') bonus.push('武曲化禄');
  if (getStarSiHua(wu, '武曲') === '忌') breaking.push('武曲化忌（武曲化忌为财劫之兆）');
  if (hasShaInPalace(wu, ['擎羊', '陀罗', '火星', '铃星'])) breaking.push('武杀宫煞星过多');

  patterns.push({
    name: '武曲七杀',
    level: breaking.length ? 'caution' : (inMing ? 'excellent' : 'good'),
    description: '武曲七杀同宫，将星配财星，主果决刚毅、理财能力强，适合金融、军警、创业。但忌见化忌煞星，否则凶险。一生奋斗、积财但操心。',
    palaces: [wu.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书》',
  });
}

/** 天同天梁：同宫 */
function detectTongLiang(chart: ZiweiChart, patterns: Pattern[]) {
  const tong = findStarPalace(chart, '天同');
  const liang = findStarPalace(chart, '天梁');
  if (!tong || !liang || tong.branch !== liang.branch) return;

  const required = ['天同天梁同宫'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (sanFangAllStars(chart).has('文昌')) bonus.push('文昌会照');
  if (getStarSiHua(tong, '天同') === '禄') bonus.push('天同化禄');
  if (hasShaInPalace(tong, SHA_HARD)) breaking.push('煞星同坐');

  patterns.push({
    name: '天同天梁格',
    level: breaking.length ? 'neutral' : 'good',
    description: '天同天梁同宫，福星与荫星共会，主宽厚和善、乐于助人，宜医疗、教育、宗教、社会公益。但偏温和保守，难成大富大贵之局。',
    palaces: [tong.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书》',
  });
}

/** 日月同宫：太阳太阴丑或未宫同宫 */
function detectRiYueTongGong(chart: ZiweiChart, patterns: Pattern[]) {
  const sun = findStarPalace(chart, '太阳');
  const moon = findStarPalace(chart, '太阴');
  if (!sun || !moon || sun.branch !== moon.branch) return;
  if (sun.branch !== 1 && sun.branch !== 7) return;  // 必须丑(1) 或 未(7)

  const inMing = sun.branch === chart.mingGongBranch;
  const required = [`太阳太阴同入${BRANCH_NAMES[sun.branch]}宫`];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (sun.branch === 7) bonus.push('未宫日月同辉（古书云未宫日月双美）');
  if (sanFangAllStars(chart).has('文昌') && sanFangAllStars(chart).has('文曲')) bonus.push('昌曲会照');
  if (hasShaInPalace(sun, SHA_HARD)) breaking.push('日月宫煞星同坐');

  patterns.push({
    name: '日月同宫',
    level: breaking.length ? 'good' : (inMing ? 'excellent' : 'good'),
    description: `太阳太阴于${BRANCH_NAMES[sun.branch]}宫同宫，阴阳平衡，文武兼备。主异性缘佳、事业顺遂、名声远播。${sun.branch === 7 ? '未宫日月双美尤佳。' : '丑宫日月同宫力量较平。'}`,
    palaces: [sun.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书》',
  });
}

/** 日月夹命：太阳太阴在命宫前后两宫 */
function detectRiYueJiaMing(chart: ZiweiChart, patterns: Pattern[]) {
  const { prev, next } = getJiaPalaces(chart, chart.mingGongBranch);
  if (!prev || !next) return;
  const prevHasSun = hasStar(prev, '太阳');
  const prevHasMoon = hasStar(prev, '太阴');
  const nextHasSun = hasStar(next, '太阳');
  const nextHasMoon = hasStar(next, '太阴');
  const ok = (prevHasSun && nextHasMoon) || (prevHasMoon && nextHasSun);
  if (!ok) return;

  const sunPalace = prevHasSun ? prev : next;
  const moonPalace = prevHasMoon ? prev : next;
  const required = ['太阳太阴分居命宫前后两宫'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (isBright(sunPalace, '太阳')) bonus.push('太阳庙旺');
  if (isBright(moonPalace, '太阴')) bonus.push('太阴庙旺');
  if (isDim(sunPalace, '太阳') || isDim(moonPalace, '太阴')) breaking.push('日月落陷（夹命无光）');

  patterns.push({
    name: '日月夹命',
    level: breaking.length ? 'good' : 'excellent',
    description: '太阳太阴分居命宫两侧夹照，光明磊落，一生贵人相助，事业蓬勃。男主官贵，女主旺夫兴家。日月须不落陷方为真夹。',
    palaces: [sunPalace.name, moonPalace.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·日月夹命》',
  });
}

/** 巨日同宫：巨门太阳同入寅或申 */
function detectJuRiTongGong(chart: ZiweiChart, patterns: Pattern[]) {
  const ju = findStarPalace(chart, '巨门');
  const sun = findStarPalace(chart, '太阳');
  if (!ju || !sun || ju.branch !== sun.branch) return;
  if (ju.branch !== 2 && ju.branch !== 8) return;  // 必须寅(2) 或 申(8)

  const inMing = ju.branch === chart.mingGongBranch;
  const required = [`巨门太阳同入${BRANCH_NAMES[ju.branch]}宫`];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (ju.branch === 2) bonus.push('寅宫太阳庙旺，巨门得日光化解是非');
  if (getStarSiHua(ju, '巨门') === '禄' || getStarSiHua(ju, '巨门') === '权') bonus.push('巨门化禄/化权（口才生财）');
  if (getStarSiHua(ju, '巨门') === '忌') breaking.push('巨门化忌（口舌官非）');
  if (ju.branch === 8) breaking.push('申宫太阳偏西，巨门暗曜更显');

  patterns.push({
    name: '巨日同宫',
    level: breaking.length ? 'caution' : (inMing && ju.branch === 2 ? 'excellent' : 'good'),
    description: `巨门太阳同${BRANCH_NAMES[ju.branch]}宫，太阳化解巨门暗曜，主以口才、传媒、外语、专业立业。寅宫为佳，申宫力减。怕巨门化忌则官非。`,
    palaces: [ju.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·巨日同宫》',
  });
}

/** 石中隐玉：巨门入命于子午宫 */
function detectShiZhongYinYu(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  if (!hasStar(ming, '巨门')) return;
  if (ming.branch !== 0 && ming.branch !== 6) return;  // 子(0) 或 午(6)

  const required = [`巨门入命于${BRANCH_NAMES[ming.branch]}宫`];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (getStarSiHua(ming, '巨门') === '禄' || getStarSiHua(ming, '巨门') === '权') bonus.push('巨门化禄/化权');
  if (sanFangAllStars(chart).has('文昌')) bonus.push('文昌会照（石中隐玉得明）');
  if (getStarSiHua(ming, '巨门') === '忌') breaking.push('巨门化忌（玉藏深泥）');
  if (hasShaInPalace(ming, SHA_HARD)) breaking.push('命坐煞星');

  patterns.push({
    name: '石中隐玉',
    level: breaking.length ? 'caution' : 'excellent',
    description: '巨门坐命子午，外表平凡而内蕴才学。早年默默无闻、中年方显贵气，宜走专业、研究、口才、传媒。需有禄权或文昌相助方能"凿石见玉"。',
    palaces: ['命宫'],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数骨髓赋·石中隐玉》',
  });
}

/** 明珠出海：命宫在未空宫，对宫丑宫为太阳太阴 */
function detectMingZhuChuHai(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  if (ming.branch !== 7) return;   // 命在未
  if (getMajorStarNames(ming).length > 0) return;   // 命宫为空宫
  const dui = getDuiGong(chart, ming.branch);
  if (!dui) return;
  if (!hasStar(dui, '太阳') || !hasStar(dui, '太阴')) return;

  const required = ['命宫在未为空宫', '对宫丑宫为太阳太阴同度'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (sanFangAllStars(chart).has('文昌') || sanFangAllStars(chart).has('文曲')) bonus.push('再会昌曲');
  if (sanFangAllStars(chart).has('左辅') || sanFangAllStars(chart).has('右弼')) bonus.push('辅弼相助');
  if (sanFangShaCount(chart, SHA_HARD) >= 2) breaking.push('煞星会照（珠光黯淡）');

  patterns.push({
    name: '明珠出海',
    level: breaking.length ? 'good' : 'excellent',
    description: '命未空宫，对宫丑宫日月同辉拱照，号"明珠出海"。主出生平凡、后天努力出头，宜远赴他乡、学术研究或大公司高位，主大富大贵。',
    palaces: ['命宫', dui.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全集·明珠出海》',
  });
}

/** 紫微独坐入命 */
function detectZiWeiInMing(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  if (!hasStar(ming, '紫微') || hasStar(ming, '天府')) return;

  const required = ['紫微独坐命宫（无天府同坐）'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  const sanFangSet = sanFangAllStars(chart);
  if (sanFangSet.has('左辅') && sanFangSet.has('右弼')) bonus.push('左辅右弼同会');
  if (sanFangSet.has('文昌') && sanFangSet.has('文曲')) bonus.push('文昌文曲同会');
  if (!sanFangSet.has('左辅') && !sanFangSet.has('右弼')) breaking.push('无辅弼（孤君无臣）');
  if (hasShaInPalace(ming, SHA_KONG)) breaking.push('紫微遇空劫（古书最忌）');

  patterns.push({
    name: '紫微入命',
    level: breaking.length ? 'caution' : (bonus.length ? 'excellent' : 'good'),
    description: '紫微独坐命宫，帝王之星，自尊心强、有领导魅力。但紫微最忌"在野孤君"——若无左右辅弼相会，反成孤高自傲、易招毁谤。',
    palaces: ['命宫'],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书》',
  });
}

/** 辅弼夹命 */
function detectFuBiJiaMing(chart: ZiweiChart, patterns: Pattern[]) {
  const { prev, next } = getJiaPalaces(chart, chart.mingGongBranch);
  if (!prev || !next) return;
  const prevHasZuo = hasStar(prev, '左辅');
  const prevHasYou = hasStar(prev, '右弼');
  const nextHasZuo = hasStar(next, '左辅');
  const nextHasYou = hasStar(next, '右弼');
  if (!((prevHasZuo && nextHasYou) || (prevHasYou && nextHasZuo))) return;

  const required = ['左辅右弼分居命宫前后两宫'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (sanFangAllStars(chart).has('天魁') || sanFangAllStars(chart).has('天钺')) bonus.push('再会魁钺');

  patterns.push({
    name: '辅弼夹命',
    level: 'excellent',
    description: '左辅右弼夹命，一生贵人不断、逢凶化吉。适合走仕途、大企业管理，有贵人提携之命。古书云"左辅右弼，终身福厚"。',
    palaces: ['命宫', prev.name, next.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·辅弼夹命》',
  });
}

/** 昌曲夹命 */
function detectChangQuJiaMing(chart: ZiweiChart, patterns: Pattern[]) {
  const { prev, next } = getJiaPalaces(chart, chart.mingGongBranch);
  if (!prev || !next) return;
  const prevHasChang = hasStar(prev, '文昌');
  const prevHasQu = hasStar(prev, '文曲');
  const nextHasChang = hasStar(next, '文昌');
  const nextHasQu = hasStar(next, '文曲');
  if (!((prevHasChang && nextHasQu) || (prevHasQu && nextHasChang))) return;

  patterns.push({
    name: '昌曲夹命',
    level: 'excellent',
    description: '文昌文曲夹命宫，主聪明俊秀、文采斐然，宜走文教、学术、艺术、写作。古书云"昌曲夹命主科甲"，最利考运。',
    palaces: ['命宫', prev.name, next.name],
    conditions: { required: ['文昌文曲分居命宫前后两宫'] },
    source: '《紫微斗数全书》',
  });
}

/** 魁钺夹命 */
function detectKuiYueJiaMing(chart: ZiweiChart, patterns: Pattern[]) {
  // P2-13 修复：改用通用夹命检测函数，消除样板代码
  const hit = detectJiaMingPattern(chart, chart.mingGongBranch, '天魁', '天钺');
  if (!hit) return;
  const { prev, next } = hit;

  patterns.push({
    name: '魁钺夹命',
    level: 'good',
    description: '天魁天钺夹命，男称天乙、女称玉堂，一生贵人提携。考试、求职、关键时刻常有意外贵人相助。',
    palaces: ['命宫', prev.name, next.name],
    conditions: { required: ['天魁天钺分居命宫前后两宫'] },
    source: '《紫微斗数全书》',
  });
}

/** 双禄朝垣：化禄 + 禄存 同会三方 */
function detectShuangLuChaoYuan(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const sanFang = getSanFangPalaces(chart);
  let huaLuFound = false;
  let luCunFound = false;
  for (const p of sanFang) {
    if (p.stars.some(s => s.siHua === '禄')) huaLuFound = true;
    if (hasStar(p, '禄存')) luCunFound = true;
  }
  if (!huaLuFound || !luCunFound) return;

  patterns.push({
    name: '双禄朝垣',
    level: 'excellent',
    description: '化禄、禄存同会命宫三方四正，财源涌动、衣食丰足。古书云"双禄朝垣，富比陶朱"，主一生不愁财，多有正财横财兼得。',
    palaces: sanFang.map(p => p.name),
    conditions: {
      required: ['化禄会照三方四正', '禄存会照三方四正'],
      breaking: hasShaInPalace(ming, SHA_KONG) ? ['命坐空劫（双禄遇空，财来财去）'] : undefined,
    },
    source: '《紫微斗数全书·双禄朝垣》',
  });
}

/** 三奇加会：化禄 化权 化科 同会三方 */
function detectSanQiJiaHui(chart: ZiweiChart, patterns: Pattern[]) {
  const sanFangPalaces = getSanFangPalaces(chart);
  let lu = false, quan = false, ke = false;
  for (const p of sanFangPalaces) {
    for (const s of p.stars) {
      if (s.siHua === '禄') lu = true;
      if (s.siHua === '权') quan = true;
      if (s.siHua === '科') ke = true;
    }
  }
  if (!(lu && quan && ke)) return;

  patterns.push({
    name: '三奇加会',
    level: 'excellent',
    description: '化禄、化权、化科三吉化齐会命宫三方四正，号称"三奇加会"。主一生功名、财富、贵人三全，是紫微斗数最高吉格之一。',
    palaces: sanFangPalaces.map(p => p.name),
    conditions: { required: ['化禄、化权、化科三吉化齐会命宫三方四正'] },
    source: '《紫微斗数全书·三奇加会》',
  });
}

/** 化禄入命/官/财 */
function detectHuaLuRuMing(_chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const huaLuStar = ming.stars.find(s => s.siHua === '禄' && s.type === 'major');
  if (!huaLuStar) return;

  patterns.push({
    name: `${huaLuStar.name}化禄入命`,
    level: 'good',
    description: `${huaLuStar.name}化禄坐命，主生财顺利、人缘佳、机缘多。${huaLuStar.name === '武曲' ? '武曲化禄属正财，宜实业、金融。' : huaLuStar.name === '太阴' ? '太阴化禄属阴财、不动产。' : huaLuStar.name === '贪狼' ? '贪狼化禄属人脉财、桃花财。' : ''}`,
    palaces: ['命宫'],
    conditions: { required: [`${huaLuStar.name}化禄坐命宫`] },
    source: '《紫微斗数全书》',
  });
}

// ────────────────── 恶格识别器 ──────────────────

/** 化忌入命/迁 */
function detectHuaJiRuMingQian(chart: ZiweiChart, patterns: Pattern[]) {
  const qianBranch = (chart.mingGongBranch + 6) % 12;
  for (const palace of chart.palaces) {
    if (palace.branch !== chart.mingGongBranch && palace.branch !== qianBranch) continue;
    const jiStar = palace.stars.find(s => s.siHua === '忌' && (s.type === 'major' || s.type === 'lucky'));
    if (!jiStar) continue;

    const inMing = palace.branch === chart.mingGongBranch;
    patterns.push({
      name: `${jiStar.name}化忌入${inMing ? '命' : '迁'}`,
      level: 'caution',
      description: inMing
        ? `${jiStar.name}化忌坐命宫，需留意自身固执、心理障碍或健康隐患，凡事退一步思考。化忌不一定坏，代表此星能量需要特别关注。`
        : `${jiStar.name}化忌坐迁移宫，外出、远行、人际关系易有波折，宜守不宜动。`,
      palaces: [palace.name],
      conditions: { required: [`${jiStar.name}化忌坐${inMing ? '命' : '迁'}宫`] },
      source: '《紫微斗数全书》',
    });
  }
}

/** 羊陀夹忌：化忌坐宫，左右被擎羊陀罗夹 */
function detectYangTuoJiaJi(chart: ZiweiChart, patterns: Pattern[]) {
  for (const palace of chart.palaces) {
    const jiStar = palace.stars.find(s => s.siHua === '忌');
    if (!jiStar) continue;
    if (palace.branch !== chart.mingGongBranch) continue;   // 只看命宫被夹

    const { prev, next } = getJiaPalaces(chart, palace.branch);
    if (!prev || !next) continue;
    const aPrev = hasStar(prev, '擎羊') && hasStar(next, '陀罗');
    const aNext = hasStar(prev, '陀罗') && hasStar(next, '擎羊');
    if (!aPrev && !aNext) continue;

    patterns.push({
      name: '羊陀夹忌',
      level: 'caution',
      description: '化忌坐命，左右擎羊陀罗夹命，古书云"羊陀夹忌为败局"，主一生劳碌奔波、坎坷不顺、身心俱疲。需以德行修养与积极做事化解，凡事谨慎为上。',
      palaces: ['命宫', prev.name, next.name],
      conditions: { required: ['化忌坐命', '擎羊陀罗分居命宫前后两宫'] },
      source: '《紫微斗数骨髓赋·羊陀夹忌》',
    });
    return;
  }
}

/** 火铃夹命：火星铃星分居命宫前后 */
function detectHuoLingJiaMing(chart: ZiweiChart, patterns: Pattern[]) {
  // P2-13 修复：改用通用夹命检测函数
  const hit = detectJiaMingPattern(chart, chart.mingGongBranch, '火星', '铃星');
  if (!hit) return;
  const { prev, next } = hit;

  patterns.push({
    name: '火铃夹命',
    level: 'caution',
    description: '火星铃星分居命宫前后两宫夹命，主性急、易冲动、突发意外或纠纷。需培养耐性、避免冲动决策。',
    palaces: ['命宫', prev.name, next.name],
    conditions: { required: ['火星铃星分居命宫前后两宫'] },
    source: '《紫微斗数全书》',
  });
}

/** 空劫夹命：地空地劫分居命宫前后 */
function detectKongJieJiaMing(chart: ZiweiChart, patterns: Pattern[]) {
  // P2-13 修复：改用通用夹命检测函数
  const hit = detectJiaMingPattern(chart, chart.mingGongBranch, '地空', '地劫');
  if (!hit) return;
  const { prev, next } = hit;

  patterns.push({
    name: '空劫夹命',
    level: 'caution',
    description: '地空地劫夹命，主财来财去、思想脱俗、易遁入宗教哲学。古书云"空劫夹命，财不聚"。宜技艺、宗教、研究等不重物质之业。',
    palaces: ['命宫', prev.name, next.name],
    conditions: { required: ['地空地劫分居命宫前后两宫'] },
    source: '《紫微斗数全书》',
  });
}

/** 廉杀羊：廉贞、七杀、擎羊三星会照（流年大限最凶） */
function detectLianShaYang(chart: ZiweiChart, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  if (!(sanFangSet.has('廉贞') && sanFangSet.has('七杀') && sanFangSet.has('擎羊'))) return;

  patterns.push({
    name: '廉杀羊',
    level: 'caution',
    description: '廉贞、七杀、擎羊三星会照命宫三方，古书警示之凶格。主血光、官非、意外。本命有此格不必惊慌，但流年大限再触发时需特别谨慎驾驶、避免冲突、注意手术风险。',
    palaces: ['命宫'],
    conditions: { required: ['廉贞、七杀、擎羊三星会照三方四正'] },
    source: '《紫微斗数全书·廉杀羊》',
  });
}

/** 巨火羊：巨门、火星、擎羊会照 */
function detectJuHuoYang(chart: ZiweiChart, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  if (!(sanFangSet.has('巨门') && sanFangSet.has('火星') && sanFangSet.has('擎羊'))) return;

  patterns.push({
    name: '巨火羊',
    level: 'caution',
    description: '巨门、火星、擎羊三星会照，古书云"巨火羊，终身缢死"——古时凶格。现代理解为：易因口舌、激烈冲突而招大祸。需修身养性、慎言慎行，避免极端情绪。',
    palaces: ['命宫'],
    conditions: { required: ['巨门、火星、擎羊三星会照三方四正'] },
    source: '《紫微斗数骨髓赋·巨火羊》',
  });
}

/** 铃昌陀武：铃星、文昌、陀罗、武曲会照（限至投河） */
function detectLingChangTuoWu(chart: ZiweiChart, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  if (!(sanFangSet.has('铃星') && sanFangSet.has('文昌') && sanFangSet.has('陀罗') && sanFangSet.has('武曲'))) return;

  patterns.push({
    name: '铃昌陀武',
    level: 'caution',
    description: '铃星、文昌、陀罗、武曲四星齐会，古书云"铃昌陀武，限至投河"——古时大凶格。本命有此组合本身不必恐慌，但流年大限触发时需高度警觉重大决策、情绪起伏、水边活动。',
    palaces: ['命宫'],
    conditions: { required: ['铃星、文昌、陀罗、武曲四星会照三方四正'] },
    source: '《紫微斗数骨髓赋·铃昌陀武》',
  });
}

/** 马头带箭：擎羊在午宫坐命 */
function detectMaTouDaiJian(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  // P2-14 修复：用具名常量 BRANCH_INDEX.WU 替代裸数字 6
  if (ming.branch !== BRANCH_INDEX.WU) return;   // 必须午宫
  if (!hasStar(ming, '擎羊')) return;

  const required = ['擎羊于午宫坐命'];
  const bonus: string[] = [];
  if (sanFangAllStars(chart).has('七杀') || sanFangAllStars(chart).has('破军')) bonus.push('再会七杀或破军（武职大贵）');
  if (sanFangAllStars(chart).has('天魁') || sanFangAllStars(chart).has('天钺')) bonus.push('魁钺加照');

  patterns.push({
    name: '马头带箭',
    level: bonus.length ? 'good' : 'caution',
    description: '擎羊于午宫坐命，号"马头带箭"。古书云"威镇边疆"——主刚毅果决、有冲杀之力，宜军警武职、运动员、外科医师。但同时主危险与意外，需配合杀破狼或贵人方为大格，否则反主血光。',
    palaces: ['命宫'],
    conditions: { required, bonus },
    source: '《紫微斗数骨髓赋·马头带箭》',
  });
}

// ────────────────── 基础格局（提升识别覆盖率）──────────────────
// 设计：让普通命盘也能识别出 1-3 个常见格局，而不是 30+ 严格古书格局都不匹配。
// 这些都是单一条件触发的轻量识别，level 多为 neutral / good。

/** 禄存守身：禄存入身宫（或命宫与身宫同宫） */
function detectLuCunShouShen(chart: ZiweiChart, patterns: Pattern[]) {
  const luCunPalace = findStarPalace(chart, '禄存');
  if (!luCunPalace) return;
  const inMing = luCunPalace.branch === chart.mingGongBranch;
  const inShen = luCunPalace.branch === chart.shenGongBranch;
  if (!inMing && !inShen) return;
  patterns.push({
    name: inMing ? '禄存守命' : '禄存守身',
    level: 'good',
    description: inMing
      ? '禄存坐命，主一生衣食无忧、财禄稳定。性格保守，善积累，但羊陀夹禄须防小人。最宜配化禄、左辅右弼方为大格。'
      : '禄存入身宫，主中年后财源稳定、得禄自享。倪师说「禄存入身，财气近身」——配偶或事业方向能带来稳定财禄。',
    palaces: [inMing ? '命宫' : '身宫'],
    conditions: { required: [inMing ? '禄存入命宫' : '禄存入身宫'] },
    source: '《紫微斗数全书·禄存星》',
  });
}

/** 天马入命/迁：驿马星动 */
function detectTianMaRuMing(chart: ZiweiChart, patterns: Pattern[]) {
  const tianMaPalace = findStarPalace(chart, '天马');
  if (!tianMaPalace) return;
  const inMing = tianMaPalace.branch === chart.mingGongBranch;
  const inQian = tianMaPalace.branch === ((chart.mingGongBranch + 6) % 12);
  if (!inMing && !inQian) return;
  patterns.push({
    name: inMing ? '天马入命' : '天马在迁',
    level: 'neutral',
    description: inMing
      ? '天马坐命，主一生奔波、动中得财，宜走商旅、外勤、跨界发展。倪师说「天马入命，无禄不发」——若再会禄存或化禄即「禄马交驰」之富格。'
      : '天马在迁移宫，主外出有利、远行得财，宜异乡发展。配化禄主异地生财，配煞星则旅途多波折。',
    palaces: [tianMaPalace.name],
    conditions: { required: [inMing ? '天马入命宫' : '天马入迁移宫'] },
    source: '《紫微斗数全书·天马星》',
  });
}

/** 化禄入财：财帛宫主星化禄 */
function detectHuaLuRuCai(chart: ZiweiChart, patterns: Pattern[]) {
  const cai = chart.palaces.find(p => p.name === '财帛宫');
  if (!cai) return;
  const luStar = cai.stars.find(s => s.type === 'major' && s.siHua === '禄');
  if (!luStar) return;
  patterns.push({
    name: '化禄入财',
    level: 'good',
    description: `${luStar.name}化禄入财帛宫，主财源畅通、收入稳定。倪师讲化禄是「正财」象征——这个化禄星所代表的能力（${luStar.name}的核心特质）是你赚钱的主轴。配禄存或天马则财源更广。`,
    palaces: ['财帛宫'],
    conditions: { required: [`${luStar.name}化禄入财帛宫`] },
    source: '《紫微斗数全书·四化论》',
  });
}

/** 化权入官：官禄宫主星化权 */
function detectHuaQuanRuGuan(chart: ZiweiChart, patterns: Pattern[]) {
  const guan = chart.palaces.find(p => p.name === '官禄宫');
  if (!guan) return;
  const quanStar = guan.stars.find(s => s.type === 'major' && s.siHua === '权');
  if (!quanStar) return;
  patterns.push({
    name: '化权入官',
    level: 'good',
    description: `${quanStar.name}化权入官禄宫，主事业有掌控力、能担当独当一面的职位。化权代表权力与执行力——${quanStar.name}化权说明你在事业上能成为决策者或核心执行者，宜走管理或技术权威路线。`,
    palaces: ['官禄宫'],
    conditions: { required: [`${quanStar.name}化权入官禄宫`] },
    source: '《紫微斗数全书·四化论》',
  });
}

/** 化科入命/身：科名加身 */
function detectHuaKeRuMingShen(chart: ZiweiChart, patterns: Pattern[]) {
  const ming = chart.palaces.find(p => p.branch === chart.mingGongBranch);
  const shen = chart.palaces.find(p => p.branch === chart.shenGongBranch);
  const target = [ming, shen].filter((p): p is Palace => Boolean(p));
  for (const p of target) {
    const keStar = p.stars.find(s => (s.type === 'major' || s.type === 'lucky') && s.siHua === '科');
    if (!keStar) continue;
    const isMing = p.branch === chart.mingGongBranch;
    patterns.push({
      name: isMing ? '化科入命' : '化科入身',
      level: 'good',
      description: `${keStar.name}化科入${isMing ? '命' : '身'}宫，主名声、文书、学术运。倪师讲化科是「贵人星」——${keStar.name}化科带来的是被人看重的特质，宜从事文书、教育、研究、咨询、文创等“以名取利”的方向。`,
      palaces: [isMing ? '命宫' : '身宫'],
      conditions: { required: [`${keStar.name}化科入${isMing ? '命' : '身'}宫`] },
      source: '《紫微斗数全书·四化论》',
    });
    return; // 命和身重复时只识别一次
  }
}

/** 机月同梁三星会（降级版）：天机/太阴/天同/天梁 任 3 星齐入三方四正 */
function detectJiYueTongLiangPartial(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  const has = ['天机', '太阴', '天同', '天梁'].filter(s => sanFangSet.has(s));
  if (has.length !== 3) return; // 4 星齐由 detectJiYueTongLiang 处理
  // 避免和上面 detectJiYueTongLiang 重复（4 星齐的不进这里）
  const missing = ['天机', '太阴', '天同', '天梁'].filter(s => !sanFangSet.has(s));
  patterns.push({
    name: '机月同梁三星会',
    level: 'neutral',
    description: `三方四正会齐${has.join('、')}，差${missing.join('、')}未会。机月同梁不全格，文质带谋，但稳定度不如四星齐。仍宜公职、教研、医疗、服务等需要积累与稳定的行业，关键看缺位星与四化的配合。`,
    palaces: getSanFangPalaces(chart).filter(p => has.some(s => getMajorStarNames(p).includes(s))).map(p => p.name),
    conditions: { required: [`三方四正会${has.join('、')}（机月同梁缺${missing.join('、')}）`] },
    source: '《紫微斗数全书·机月同梁格》（降级版）',
  });
  void ming;
}

/** 昌曲同会：文昌+文曲都在命三方四正 */
function detectChangQuTongHui(chart: ZiweiChart, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  if (!sanFangSet.has('文昌') || !sanFangSet.has('文曲')) return;
  const ming = chart.palaces.find(p => p.branch === chart.mingGongBranch);
  if (!ming) return;
  const inMing = hasStar(ming, '文昌') && hasStar(ming, '文曲');
  patterns.push({
    name: inMing ? '昌曲坐命' : '昌曲同会',
    level: 'good',
    description: inMing
      ? '文昌文曲同入命宫，主聪明俊秀、文采斐然，宜文学、教育、写作、咨询。最忌化忌——昌曲化忌主文书契约暗亏。'
      : '文昌文曲同会三方四正，主才华横溢、口才文笔俱佳。宜走需要表达与文采的行业，化科加持则名声大显。',
    palaces: ['命宫'],
    conditions: { required: ['文昌、文曲同会命宫三方四正'] },
    source: '《紫微斗数全书·文星论》',
  });
}

/** 辅弼同会：左辅+右弼都在命三方四正 */
function detectFuBiTongHui(chart: ZiweiChart, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  if (!sanFangSet.has('左辅') || !sanFangSet.has('右弼')) return;
  patterns.push({
    name: '辅弼同会',
    level: 'good',
    description: '左辅右弼同会命宫三方四正，主一生贵人不绝、人缘极佳。最宜领导岗位与团队合作型工作。倪师说「辅弼夹命，平生贵人多」——你不是单打独斗的命，要善用人际网络。',
    palaces: ['命宫'],
    conditions: { required: ['左辅、右弼同会命宫三方四正'] },
    source: '《紫微斗数全书·辅弼论》',
  });
}

/** 魁钺同会：天魁+天钺都在命三方四正 */
function detectKuiYueTongHui(chart: ZiweiChart, patterns: Pattern[]) {
  const sanFangSet = sanFangAllStars(chart);
  if (!sanFangSet.has('天魁') || !sanFangSet.has('天钺')) return;
  patterns.push({
    name: '魁钺同会',
    level: 'good',
    description: '天魁天钺同会命宫三方四正，主"天乙贵人"加持，关键时刻总有贵人提携。倪师说「魁钺夹命，必为贵人」——遇到困难时身边会出现得力相助者，宜主动维护人脉。',
    palaces: ['命宫'],
    conditions: { required: ['天魁、天钺同会命宫三方四正'] },
    source: '《紫微斗数全书·魁钺论》',
  });
}

/** 科权双会：化科 + 化权 同会三方四正 */
function detectKeQuanShuangHui(chart: ZiweiChart, patterns: Pattern[]) {
  const sfPalaces = getSanFangPalaces(chart);
  let hasKe = false, hasQuan = false;
  for (const p of sfPalaces) {
    for (const s of p.stars) {
      if (s.type === 'major' && s.siHua === '科') hasKe = true;
      if (s.type === 'major' && s.siHua === '权') hasQuan = true;
    }
  }
  if (!hasKe || !hasQuan) return;
  patterns.push({
    name: '科权双会',
    level: 'good',
    description: '化科 + 化权 同会三方四正，主名权双美——既有学识/名声（科），又有掌控力（权），宜走"专业权威"路线（如医生、律师、教授、技术骨干），名利双收且根基扎实。',
    palaces: ['命宫'],
    conditions: { required: ['化科、化权同会命宫三方四正'] },
    source: '《紫微斗数全书·四化会照》',
  });
}

// ────────────────── 主入口 ──────────────────
// ────────────────── 补充传统格局（第二批）──────────────────

/** 日月反背（注意格）：太阳在戌/亥（失地），太阴在卯/辰（失地），日夜颠倒 */
function detectRiYueFanBei(chart: ZiweiChart, patterns: Pattern[]) {
  const sun = findStarPalace(chart, '太阳');
  const moon = findStarPalace(chart, '太阴');
  if (!sun || !moon) return;
  const sunDim = sun.branch === 10 || sun.branch === 11;   // 戌/亥（失地）
  const moonDim = moon.branch === 3 || moon.branch === 4;   // 卯/辰（失地）
  if (sunDim && moonDim) {
    patterns.push({
      name: '日月反背',
      level: 'caution',
      description: `太阳在${BRANCH_NAMES[sun.branch]}宫、太阴在${BRANCH_NAMES[moon.branch]}宫，日月皆落陷失地，日夜颠倒。古书云"日月反背，多为劳碌"——主一生劳碌辛苦、付出多收获少，男女皆逢，需防虚耗、宜稳健积累。`,
      palaces: [sun.name, moon.name],
      conditions: {
        required: [`太阳在${BRANCH_NAMES[sun.branch]}宫（失地）`, `太阴在${BRANCH_NAMES[moon.branch]}宫（失地）`],
        breaking: ['日月俱陷失地，主劳碌'],
      },
      source: '《紫微斗数全书·日月反背》',
    });
  }
}

/** 桃花犯主：贪狼+廉贞同宫在命或身，或贪狼在命遇文昌文曲等桃花星 */
function detectTaoHuaFanZhu(_chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const major = getMajorStarNames(ming);
  if (major.includes('贪狼') && major.includes('廉贞')) {
    patterns.push({
      name: '桃花犯主',
      level: 'caution',
      description: '廉贞贪狼同宫坐命，桃花过旺，主感情纠纷、色欲招灾，需防因色破财败名',
      palaces: [ming.name],
      conditions: {
        required: ['廉贞贪狼同宫坐命'],
        bonus: ['遇文昌文曲加重桃花', '遇红鸾天喜加重感情色彩'],
        breaking: ['桃花过旺易招灾'],
      },
      source: '《紫微斗数全书·骨髓赋》',
    });
  }
}

/** 刑囚夹印（注意格）：命宫被天刑（刑星）与廉贞（囚星）分居前后两宫夹制 */
function detectXingQiuJiaYin(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const { prev, next } = getJiaPalaces(chart, ming.branch);
  if (!prev || !next) return;
  const hasTianXing = (p: Palace) => hasStar(p, '天刑');
  const hasLianZhen = (p: Palace) => hasStar(p, '廉贞');
  const okA = hasTianXing(prev) && hasLianZhen(next);
  const okB = hasTianXing(next) && hasLianZhen(prev);
  if (!okA && !okB) return;

  patterns.push({
    name: '刑囚夹印',
    level: 'caution',
    description: '命宫被天刑（刑星）与廉贞（囚星）分居前后夹制，号"刑囚夹印"。主官非诉讼、刑伤灾祸，需防法律纠纷、冲突意外。宜修身守纪、避免争端。',
    palaces: ['命宫', prev.name, next.name],
    conditions: {
      required: ['命宫居中', '天刑与廉贞分居命宫前后两宫夹制'],
      breaking: ['刑囚夹命，主官非刑伤'],
    },
    source: '《紫微斗数全书·刑囚夹印》',
  });
}

/** 贪狼陀罗：贪狼遇陀罗同宫，主因色招灾、小气计较 */
function detectTanLangTuoLuo(chart: ZiweiChart, patterns: Pattern[]) {
  const tan = findStarPalace(chart, '贪狼');
  if (!tan) return;
  if (hasStar(tan, '陀罗')) {
    patterns.push({
      name: '贪狼陀罗',
      level: 'caution',
      description: '贪狼遇陀罗同宫，主因色招灾、行事迟疑、小气计较，需防感情纠纷引发麻烦',
      palaces: [tan.name],
      conditions: {
        required: ['贪狼与陀罗同宫'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 财禄夹命：命宫被禄存与化禄夹宫 */
function detectCaiLuJiaMing(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const { prev, next } = getJiaPalaces(chart, ming.branch);
  const hasLuCun = (p?: Palace) => p && hasStar(p, '禄存');
  const hasHuaLu = (p?: Palace) => p && p.stars.some(s => s.siHua === '禄');
  if ((hasLuCun(prev) && hasHuaLu(next)) || (hasLuCun(next) && hasHuaLu(prev))) {
    patterns.push({
      name: '财禄夹命',
      level: 'good',
      description: '命宫被禄存与化禄夹宫，主一生财禄不缺，富贵双全',
      palaces: [ming.name],
      conditions: {
        required: ['命宫居中', '禄存与化禄分列前后夹宫'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 日月夹命：太阳太阴在命宫前后两宫（已由 detectRiYueJiaMing 统一处理，V2 已移除避免重复触发） */

/** 紫府朝垣：紫微天府在三方四正会照命宫 */
function detectZiFuChaoYuan(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const sanFang = getSanFangPalaces(chart);
  const allStars = new Set(sanFang.flatMap(p => p.stars.map(s => s.name)));
  if (allStars.has('紫微') && allStars.has('天府') && !hasStar(ming, '紫微') && !hasStar(ming, '天府')) {
    patterns.push({
      name: '紫府朝垣',
      level: 'excellent',
      description: '紫微天府在三方四正会照命宫，主富贵双全，贵人扶持，一生显达',
      palaces: ['命宫'],
      conditions: {
        required: ['紫微在三方四正', '天府在三方四正', '命宫无紫微天府同宫'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 化忌入财帛：化忌星在财帛宫 */
function detectHuaJiRuCai(chart: ZiweiChart, patterns: Pattern[]) {
  const cai = chart.palaces.find(p => p.name === '财帛宫');
  if (!cai) return;
  const huaJi = cai.stars.find(s => s.siHua === '忌');
  if (huaJi) {
    patterns.push({
      name: '化忌入财帛',
      level: 'caution',
      description: `${huaJi.name}化忌入财帛宫，主财运不顺、求财多波折，需防破财、投资失利`,
      palaces: ['财帛宫'],
      conditions: {
        required: [`${huaJi.name}化忌在财帛宫`],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 化忌入官禄：化忌星在官禄宫 */
function detectHuaJiRuGuan(chart: ZiweiChart, patterns: Pattern[]) {
  const guan = chart.palaces.find(p => p.name === '官禄宫');
  if (!guan) return;
  const huaJi = guan.stars.find(s => s.siHua === '忌');
  if (huaJi) {
    patterns.push({
      name: '化忌入官禄',
      level: 'caution',
      description: `${huaJi.name}化忌入官禄宫，主事业多波折、工作不顺，需防职场是非、事业变动`,
      palaces: ['官禄宫'],
      conditions: {
        required: [`${huaJi.name}化忌在官禄宫`],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 化忌入夫妻：化忌星在夫妻宫 */
function detectHuaJiRuFuQi(chart: ZiweiChart, patterns: Pattern[]) {
  const fu = chart.palaces.find(p => p.name === '夫妻宫');
  if (!fu) return;
  const huaJi = fu.stars.find(s => s.siHua === '忌');
  if (huaJi) {
    patterns.push({
      name: '化忌入夫妻',
      level: 'caution',
      description: `${huaJi.name}化忌入夫妻宫，主感情婚姻不顺，需防配偶健康、感情纠纷、婚姻波折`,
      palaces: ['夫妻宫'],
      conditions: {
        required: [`${huaJi.name}化忌在夫妻宫`],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 火贪格/铃贪格在财帛：火贪/铃贪在财帛宫，主爆发财 */
function detectHuoTanInCai(chart: ZiweiChart, patterns: Pattern[]) {
  const cai = chart.palaces.find(p => p.name === '财帛宫');
  if (!cai) return;
  const major = getMajorStarNames(cai);
  if (major.includes('贪狼') && (hasStar(cai, '火星') || hasStar(cai, '铃星'))) {
    const star = hasStar(cai, '火星') ? '火星' : '铃星';
    patterns.push({
      name: star === '火星' ? '火贪格（财帛）' : '铃贪格（财帛）',
      level: 'good',
      description: `贪狼与${star}同在财帛宫，主爆发财、横发运，但需防暴起暴落`,
      palaces: ['财帛宫'],
      conditions: {
        required: [`贪狼与${star}同在财帛宫`],
        bonus: ['贪狼庙旺爆发力更强'],
        breaking: ['若逢地空地劫则横发横破'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 左右同宫：左辅右弼同在命宫或三方四正会照 */
function detectZuoYouTongGong(_chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const hasZuo = hasStar(ming, '左辅');
  const hasYou = hasStar(ming, '右弼');
  if (hasZuo && hasYou) {
    patterns.push({
      name: '左右同宫',
      level: 'good',
      description: '左辅右弼同在命宫，主贵人扶持、人际关系佳，事业多有助力',
      palaces: [ming.name],
      conditions: {
        required: ['左辅右弼同在命宫'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 文桂文华：文昌文曲同在命宫 */
function detectWenGuiWenHua(_chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const hasChang = hasStar(ming, '文昌');
  const hasQu = hasStar(ming, '文曲');
  if (hasChang && hasQu) {
    patterns.push({
      name: '文桂文华',
      level: 'good',
      description: '文昌文曲同在命宫，主文采出众、学业有成，宜从事文教、学术、艺术',
      palaces: [ming.name],
      conditions: {
        required: ['文昌文曲同在命宫'],
        bonus: ['庙旺则文采更佳'],
        breaking: ['若逢化忌则主考运不佳'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 贪武同行：贪狼武曲同宫在命或身 */
function detectTanWuTongXing(_chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const major = getMajorStarNames(ming);
  if (major.includes('贪狼') && major.includes('武曲')) {
    patterns.push({
      name: '贪武同行',
      level: 'neutral',
      description: '贪狼武曲同宫坐命，主刚柔并济、文武双全，但需防少年不利、三十后发运',
      palaces: [ming.name],
      conditions: {
        required: ['贪狼武曲同宫坐命'],
        bonus: ['遇火铃主爆发', '遇文昌文曲主文武兼备'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

/** 空宫借星：命宫无主星，借对宫主星 */
function detectKongGongJieXing(_chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const major = getMajorStarNames(ming);
  if (major.length === 0 && ming.borrowedStars && ming.borrowedStars.length > 0) {
    patterns.push({
      name: '空宫借星',
      level: 'neutral',
      description: `命宫无主星，借对宫${ming.borrowedStars.join('、')}，主性格多变、环境适应力强，但需防主见不足`,
      palaces: [ming.name],
      conditions: {
        required: ['命宫无主星', `借对宫${ming.borrowedStars.join('、')}`],
        breaking: ['借星无力，主见不足'],
      },
      source: '《紫微斗数全书》',
    });
  }
}

// ────────────────── 补充传统格局（第三批）──────────────────

/** 月朗天门（上格）：太阴在亥宫（亥为天门，太阴庙地），夜生人（亥子丑时）更显。
 *  勿用太阳：太阳在亥为落陷（constants 表 sun@亥=xian），"月朗"指太阴，古籍此格以太阴亥宫庙为主。 */
function detectYueLangTianMen(chart: ZiweiChart, patterns: Pattern[]) {
  const moon = findStarPalace(chart, '太阴');
  if (!moon || moon.branch !== 11) return;   // 亥宫为天门
  const hour = chart.birthInfo.hour;
  const isNight = hour >= 21 || hour <= 2;  // 亥子丑时（21-23点、0-2点）
  if (!isNight) return;

  const required = ['太阴在亥宫（亥为天门，太阴庙地）', '夜生人（亥子丑时）'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  const sun = findStarPalace(chart, '太阳');
  if (sun && sun.branch === moon.branch) breaking.push('日月同宫（破月朗天门）');
  if (sanFangShaCount(chart, ['擎羊', '陀罗']) >= 1) breaking.push('羊陀会照（破格）');
  if (isBright(moon, '太阴')) bonus.push('太阴庙旺入辉');

  patterns.push({
    name: '月朗天门',
    level: breaking.length ? 'good' : 'excellent',
    description: '太阴在亥宫（亥为天门，太阴庙地），且为夜生人，主大贵、文章显达。太阴亥宫得夜生人辅，反成大贵之格，主名利双收、文名远播。',
    palaces: [moon.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·月朗天门》',
  });
}

/** 禄马交驰（吉格）：禄存与天马在三方四正相会（同宫/对宫/三合） */
function detectLuMaJiaoChi(chart: ZiweiChart, patterns: Pattern[]) {
  const luCun = findStarPalace(chart, '禄存');
  const tianMa = findStarPalace(chart, '天马');
  if (!luCun || !tianMa) return;
  const diff = (luCun.branch - tianMa.branch + 12) % 12;
  const meets = diff === 0 || diff === 6 || diff === 4 || diff === 8;  // 同宫/对宫/三合
  if (!meets) return;

  const required = ['禄存与天马在三方四正相会（同宫/对宫/三合）'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  const sanFangPalaces = getSanFangPalaces(chart);
  const hasHuaLu = sanFangPalaces.some(p => p.stars.some(s => s.siHua === '禄'));
  if (hasHuaLu) bonus.push('化禄同会（禄马交驰得禄，远方求财大吉）');
  if (hasShaInPalace(luCun, SHA_KONG) || hasShaInPalace(tianMa, SHA_KONG)) {
    breaking.push('空亡同宫（禄马遇空，财来财去）');
  }

  patterns.push({
    name: '禄马交驰',
    level: breaking.length ? 'neutral' : 'good',
    description: '禄存与天马交驰于三方四正，主奔波得财、远方求财有利。古书云"禄马交驰，发财远方"——宜在外地、奔波中得财，适合贸易、出差、物流、跨国业务。',
    palaces: [luCun.name, tianMa.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·禄马交驰》',
  });
}

/** 坐贵向贵（吉格）：命宫坐天魁，对宫坐天钺；或命宫坐天钺，对宫坐天魁 */
function detectZuoGuiXiangGui(chart: ZiweiChart, ming: Palace, patterns: Pattern[]) {
  const qian = getDuiGong(chart, ming.branch);   // 迁移宫（对宫）
  if (!qian) return;
  const caseA = hasStar(ming, '天魁') && hasStar(qian, '天钺');
  const caseB = hasStar(ming, '天钺') && hasStar(qian, '天魁');
  if (!caseA && !caseB) return;

  const breakList = ['擎羊', '陀罗', '地空', '地劫'];   // 羊陀空劫
  const required = ['命宫与迁移宫分坐天魁天钺'];
  const breaking: string[] = [];
  if (hasShaInPalace(ming, breakList) || hasShaInPalace(qian, breakList)) {
    breaking.push('羊陀空劫会照（破贵人格）');
  }

  patterns.push({
    name: '坐贵向贵',
    level: breaking.length ? 'neutral' : 'good',
    description: '命坐一贵（天魁或天钺），对宫另一贵拱照，号"坐贵向贵"。主一生贵人扶持、逢凶化吉、遇难呈祥。宜走仕途、公关、需要人际网络之业。',
    palaces: ['命宫', qian.name],
    conditions: { required, breaking },
    source: '《紫微斗数全书·坐贵向贵》',
  });
}

/** 日月并明（吉格）：太阳在巳/辰，太阴在酉/戌，二星皆庙旺且三方四正相会 */
function detectRiYueBingMing(chart: ZiweiChart, patterns: Pattern[]) {
  const sun = findStarPalace(chart, '太阳');
  const moon = findStarPalace(chart, '太阴');
  if (!sun || !moon) return;
  const sunOk = sun.branch === 5 || sun.branch === 4;    // 巳/辰
  const moonOk = moon.branch === 9 || moon.branch === 10;  // 酉/戌
  if (!sunOk || !moonOk) return;
  const diff = (sun.branch - moon.branch + 12) % 12;
  const meets = diff === 0 || diff === 6 || diff === 4 || diff === 8;  // 三方四正相会
  if (!meets) return;

  const required = [
    `太阳在${BRANCH_NAMES[sun.branch]}宫`,
    `太阴在${BRANCH_NAMES[moon.branch]}宫`,
    '日月三方四正相会',
  ];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (isBright(sun, '太阳') && isBright(moon, '太阴')) bonus.push('日月皆庙旺');
  // 破格：日月反背（太阳在戌亥，太阴在卯辰）——与并明互斥，记录为破格警示
  const fanBei = (sun.branch === 10 || sun.branch === 11) && (moon.branch === 3 || moon.branch === 4);
  if (fanBei) breaking.push('日月反背（破日月并明）');

  patterns.push({
    name: '日月并明',
    level: breaking.length ? 'neutral' : 'good',
    description: `太阳在${BRANCH_NAMES[sun.branch]}、太阴在${BRANCH_NAMES[moon.branch]}，二星皆庙旺且三方四正相会，号"日月并明"。主名利双收、事业顺遂，男主官贵、女主旺夫。`,
    palaces: [sun.name, moon.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·日月并明》',
  });
}

/** 日照雷门（上格）：太阳在卯宫（卯为雷门/震卦），且为白天生人（卯辰巳午未申时） */
function detectRiZhaoLeiMen(chart: ZiweiChart, patterns: Pattern[]) {
  const sun = findStarPalace(chart, '太阳');
  if (!sun || sun.branch !== 3) return;   // 卯宫为雷门（震卦）
  const hour = chart.birthInfo.hour;
  const isDaytime = hour >= 3 && hour <= 8;  // 卯辰巳午未申时
  if (!isDaytime) return;

  const required = ['太阳在卯宫（卯为雷门）', '白天生人（卯辰巳午未申时）'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (isBright(sun, '太阳')) bonus.push('太阳庙旺入辉');
  if (sanFangShaCount(chart, ['擎羊', '陀罗']) >= 1) breaking.push('羊陀会照（破格）');

  patterns.push({
    name: '日照雷门',
    level: breaking.length ? 'good' : 'excellent',
    description: '太阳在卯宫（卯为雷门/震卦），且为白天生人，主大贵、早发。卯宫为日出扶桑之地，太阳居此得正位，主少年得志、文名远播、仕途顺遂。',
    palaces: [sun.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·日照雷门》',
  });
}

/** 丹墀桂墀（吉格）：太阳在辰宫（丹墀），太阴在戌宫（桂墀），日月各居其所 */
function detectDanChiGuiChi(chart: ZiweiChart, patterns: Pattern[]) {
  const sun = findStarPalace(chart, '太阳');
  const moon = findStarPalace(chart, '太阴');
  if (!sun || !moon) return;
  // 丹墀：太阳在辰宫(4)；桂墀：太阴在戌宫(10)
  const sunOk = sun.branch === 4;    // 辰
  const moonOk = moon.branch === 10;  // 戌
  if (!sunOk || !moonOk) return;

  const required = ['太阳在辰宫（丹墀）', '太阴在戌宫（桂墀）'];
  const bonus: string[] = [];
  const breaking: string[] = [];
  if (isBright(sun, '太阳') && isBright(moon, '太阴')) bonus.push('日月皆庙旺');
  if (sanFangShaCount(chart, ['擎羊', '陀罗', '地空', '地劫']) >= 2) {
    breaking.push('煞星会照过多（破格）');
  }

  patterns.push({
    name: '丹墀桂墀',
    level: breaking.length ? 'neutral' : 'good',
    description: '太阳在辰宫（丹墀）、太阴在戌宫（桂墀），日月各居其所，号"丹墀桂墀"。主名利双收、日月并耀，男主官贵、女主旺夫益子。',
    palaces: [sun.name, moon.name],
    conditions: { required, bonus, breaking },
    source: '《紫微斗数全书·丹墀桂墀》',
  });
}

export function detectPatterns(chart: ZiweiChart): Pattern[] {
  const patterns: Pattern[] = [];
  const ming = chart.palaces.find(p => p.branch === chart.mingGongBranch);
  if (!ming) return patterns;

  // 上格
  detectJunChenQingHui(chart, ming, patterns);
  detectZiFu(chart, ming, patterns);
  detectFuXiangChaoYuan(chart, ming, patterns);
  detectYangLiangChangLu(chart, ming, patterns);
  detectHuoTanLingTan(chart, ming, patterns);
  detectWuTan(chart, ming, patterns);
  detectShaPoLang(chart, ming, patterns);
  detectJiYueTongLiang(chart, ming, patterns);

  // 中格
  detectLianXiang(chart, patterns);
  detectWuQiSha(chart, patterns);
  detectTongLiang(chart, patterns);
  detectRiYueTongGong(chart, patterns);
  detectRiYueJiaMing(chart, patterns);
  detectJuRiTongGong(chart, patterns);
  detectShiZhongYinYu(chart, ming, patterns);
  detectMingZhuChuHai(chart, ming, patterns);
  detectZiWeiInMing(chart, ming, patterns);

  // 助力格
  detectFuBiJiaMing(chart, patterns);
  detectChangQuJiaMing(chart, patterns);
  detectKuiYueJiaMing(chart, patterns);
  detectShuangLuChaoYuan(chart, ming, patterns);
  detectSanQiJiaHui(chart, patterns);
  detectHuaLuRuMing(chart, ming, patterns);

  // 恶格
  detectHuaJiRuMingQian(chart, patterns);
  detectYangTuoJiaJi(chart, patterns);
  detectHuoLingJiaMing(chart, patterns);
  detectKongJieJiaMing(chart, patterns);
  detectLianShaYang(chart, patterns);
  detectJuHuoYang(chart, patterns);
  detectLingChangTuoWu(chart, patterns);
  detectMaTouDaiJian(chart, ming, patterns);

  // 基础格局（提升识别覆盖率，让普通命盘也能识别 1-3 个）
  detectLuCunShouShen(chart, patterns);
  detectTianMaRuMing(chart, patterns);
  detectHuaLuRuCai(chart, patterns);
  detectHuaQuanRuGuan(chart, patterns);
  detectHuaKeRuMingShen(chart, patterns);
  detectJiYueTongLiangPartial(chart, ming, patterns);
  detectChangQuTongHui(chart, patterns);
  detectFuBiTongHui(chart, patterns);
  detectKuiYueTongHui(chart, patterns);
  detectKeQuanShuangHui(chart, patterns);

  // 补充传统格局（第二批）
  detectRiYueFanBei(chart, patterns);
  detectTaoHuaFanZhu(chart, ming, patterns);
  detectXingQiuJiaYin(chart, ming, patterns);
  detectTanLangTuoLuo(chart, patterns);
  detectCaiLuJiaMing(chart, ming, patterns);
  detectZiFuChaoYuan(chart, ming, patterns);
  detectHuaJiRuCai(chart, patterns);
  detectHuaJiRuGuan(chart, patterns);
  detectHuaJiRuFuQi(chart, patterns);
  detectHuoTanInCai(chart, patterns);
  detectZuoYouTongGong(chart, ming, patterns);
  detectWenGuiWenHua(chart, ming, patterns);
  detectTanWuTongXing(chart, ming, patterns);
  detectKongGongJieXing(chart, ming, patterns);

  // 补充传统格局（第三批）
  detectYueLangTianMen(chart, patterns);
  detectLuMaJiaoChi(chart, patterns);
  detectZuoGuiXiangGui(chart, ming, patterns);
  detectRiYueBingMing(chart, patterns);
  detectRiZhaoLeiMen(chart, patterns);
  detectDanChiGuiChi(chart, patterns);

  return patterns;
}
