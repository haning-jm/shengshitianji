/**
 * 《渊海子平》合婚篇原文条目（isPrimary=true，判级主干）
 *
 * 依书房派通行版本整理。每条 sentence 为铁口直断式断语。
 * severity 分级：fatal=大凶不宜、serious=多瑕须慎、good=吉、info=中性陈述
 */
import type { HehunClassicText } from './types';

export const YUAN_HAI_LUN_DATA: HehunClassicText[] = [
  // ===== 论婚姻总论 =====
  {
    id: 'lun-yuan-hai-hun-yin-zong-lun',
    title: '论婚姻总论',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论婚姻总论》',
    original: '婚姻之道，年柱为本命根基。年命相生为吉，相克为凶。年支六合三合为上，六冲为下。',
    isPrimary: true,
    tags: ['年柱', '总论'],
    sentences: [
      {
        text: '年柱天克地冲，根基动摇，婚配大忌，不宜成婚。',
        triggers: [{ yearSpecial: ['天克地冲'] }],
        severity: 'info',
        fallbackKeywords: ['年柱', '天克地冲'],
      },
      {
        text: '年支六冲，根基相冲，婚配大忌。',
        triggers: [{ yearZhiRelation: ['六冲'] }],
        severity: 'info',
        fallbackKeywords: ['年支', '六冲'],
      },
      {
        text: '年支六合，根基稳固，夫妻同心。',
        triggers: [{ yearZhiRelation: ['六合'] }],
        severity: 'info',
        fallbackKeywords: ['年支', '六合'],
      },
      {
        text: '年支三合，根基相投，家庭和睦。',
        triggers: [{ yearZhiRelation: ['三合'] }],
        severity: 'info',
        fallbackKeywords: ['年支', '三合'],
      },
    ],
  },
  // ===== 论妻宫（日支夫妻宫） =====
  {
    id: 'lun-yuan-hai-qi-gong',
    title: '论妻宫',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论妻宫》',
    original: '日支为夫妻宫，日支逢冲主离异，逢刑主刑克配偶。男命财星为妻，女命官杀为夫。',
    isPrimary: true,
    tags: ['日柱', '夫妻宫'],
    sentences: [
      {
        text: '日支逢冲，夫妻宫动摇，主离异或丧偶。',
        triggers: [{ dayZhiRelation: ['六冲'] }],
        severity: 'info',
        fallbackKeywords: ['日支', '六冲', '冲'],
      },
      {
        text: '日支逢刑，夫妻宫带刑，主刑克配偶。',
        triggers: [{ dayZhiRelation: ['相刑'] }],
        severity: 'info',
        fallbackKeywords: ['日支', '相刑', '刑'],
      },
      {
        text: '日支相害，夫妻宫暗伤，感情易生隔阂。',
        triggers: [{ dayZhiRelation: ['相害'] }],
        severity: 'info',
        fallbackKeywords: ['日支', '相害', '害'],
      },
      {
        text: '日支六合，夫妻宫相合，婚姻稳固，夫妻恩爱。',
        triggers: [{ dayZhiRelation: ['六合'] }],
        severity: 'info',
        fallbackKeywords: ['日支', '六合'],
      },
      {
        text: '日支三合，夫妻宫相合，婚姻根基较好。',
        triggers: [{ dayZhiRelation: ['三合'] }],
        severity: 'info',
        fallbackKeywords: ['日支', '三合'],
      },
    ],
  },
  // ===== 论合婚（年柱本命纳音） =====
  {
    id: 'lun-yuan-hai-he-hun-na-yin',
    title: '论合婚（年柱本命纳音）',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论合婚》',
    original: '合婚以年柱本命纳音为主。纳音相生为上，比和为吉，相克为下。',
    isPrimary: true,
    tags: ['年柱', '纳音'],
    sentences: [
      {
        text: '年柱纳音比和，年命相配，根基相投，吉。',
        triggers: [{ yearNayinRelation: ['比和'] }],
        severity: 'info',
        fallbackKeywords: ['纳音', '比和'],
      },
      {
        text: '年柱纳音相生，年命相生，吉。',
        triggers: [{ yearNayinRelation: ['相生'] }],
        severity: 'info',
        fallbackKeywords: ['纳音', '相生'],
      },
      {
        text: '年柱纳音相克，年命相克，根基不合，凶。',
        triggers: [{ yearNayinRelation: ['相克'] }],
        severity: 'info',
        fallbackKeywords: ['纳音', '相克'],
      },
    ],
  },
  // ===== 论日干五合（夫妻之合） =====
  {
    id: 'lun-yuan-hai-ri-gan-wu-he',
    title: '论日干五合',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论夫妻》',
    original: '日干五合为夫妻正合，二人心意相通，上等婚配之兆。',
    isPrimary: true,
    tags: ['日柱', '天干'],
    sentences: [
      {
        text: '日干五合，为夫妻之合，心意相通，上等婚配之兆。',
        triggers: [{ dayGanRelation: ['五合'] }],
        severity: 'info',
        fallbackKeywords: ['日干', '五合', '合'],
      },
    ],
  },
  // ===== 论阴差阳错 =====
  {
    id: 'lun-yuan-hai-yin-cha-yang-cuo',
    title: '论阴差阳错',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论阴差阳错》',
    original: '阴差阳错日，婚姻不顺，主离异再嫁。十二日：丙子、丁丑、戊寅、辛卯、壬辰、癸巳、丙午、丁未、戊申、辛酉、壬戌、癸亥。',
    isPrimary: true,
    tags: ['日柱', '特殊日'],
    sentences: [
      {
        text: '男方日柱为阴差阳错日，婚姻不顺之兆。',
        triggers: [{ maleSpecialDay: ['阴差阳错'] }],
        severity: 'info',
        fallbackKeywords: ['男方', '阴差阳错'],
      },
      {
        text: '女方日柱为阴差阳错日，婚姻不顺之兆。',
        triggers: [{ femaleSpecialDay: ['阴差阳错'] }],
        severity: 'info',
        fallbackKeywords: ['女方', '阴差阳错'],
      },
    ],
  },
  // ===== 论十恶大败 =====
  {
    id: 'lun-yuan-hai-shi-e-dai-bai',
    title: '论十恶大败',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论十恶大败》',
    original: '十恶大败日，不利家业，婚姻逢之主破耗。',
    isPrimary: true,
    tags: ['日柱', '特殊日'],
    sentences: [
      {
        text: '男方日柱为十恶大败日，不利家运。',
        triggers: [{ maleSpecialDay: ['十恶大败'] }],
        severity: 'info',
        fallbackKeywords: ['男方', '十恶大败'],
      },
      {
        text: '女方日柱为十恶大败日，不利家运。',
        triggers: [{ femaleSpecialDay: ['十恶大败'] }],
        severity: 'info',
        fallbackKeywords: ['女方', '十恶大败'],
      },
    ],
  },
  // ===== 论月柱提纲逢冲 =====
  {
    id: 'lun-yuan-hai-ti-gang-chong',
    title: '论提纲逢冲',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论提纲》',
    original: '月令提纲逢冲，家宅不宁，大凶。',
    isPrimary: true,
    tags: ['月柱'],
    sentences: [
      {
        text: '月柱提纲逢冲，家宅不宁，大凶。',
        triggers: [{ monthZhiRelation: ['六冲'] }],
        severity: 'info',
        fallbackKeywords: ['月支', '六冲', '提纲'],
      },
      {
        text: '月支相刑，家庭易生是非。',
        triggers: [{ monthZhiRelation: ['相刑'] }],
        severity: 'info',
        fallbackKeywords: ['月支', '相刑'],
      },
      {
        text: '月支相害，家庭有隔阂。',
        triggers: [{ monthZhiRelation: ['相害'] }],
        severity: 'info',
        fallbackKeywords: ['月支', '相害'],
      },
    ],
  },
  // ===== 论四柱天克地冲 =====
  {
    id: 'lun-yuan-hai-tian-ke-di-chong',
    title: '论天克地冲',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论四柱》',
    original: '四柱天克地冲，凶上加凶，婚配大忌。',
    isPrimary: true,
    tags: ['四柱', '天克地冲'],
    sentences: [
      {
        text: '四柱存在天克地冲，凶上加凶，婚配大忌。',
        triggers: [{ hasTianKeDiChong: true }],
        severity: 'info',
        fallbackKeywords: ['天克地冲'],
      },
      {
        text: '四柱存在天地鸳鸯合，吉上加吉，婚配大吉。',
        triggers: [{ hasTianHeDiHe: true }],
        severity: 'info',
        fallbackKeywords: ['天地鸳鸯合'],
      },
    ],
  },
  // ===== 论配偶星得位 =====
  {
    id: 'lun-yuan-hai-pei-ou-xing',
    title: '论配偶星',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论妻星夫星》',
    original: '男命财星为妻，财星得位主妻贤；女命官杀为夫，官星得位主夫荣。配偶星不显主缘薄。',
    isPrimary: true,
    tags: ['配偶星'],
    sentences: [
      {
        text: '男命妻星得位（正财在日支），主妻贤财旺。',
        triggers: [{ maleSpouseStarType: ['正财'], maleSpouseStarPos: ['day'] }],
        severity: 'info',
        fallbackKeywords: ['男命', '妻星', '得位'],
      },
      {
        text: '女命夫星得位（正官在日支），主夫荣。',
        triggers: [{ femaleSpouseStarType: ['正官'], femaleSpouseStarPos: ['day'] }],
        severity: 'info',
        fallbackKeywords: ['女命', '夫星', '得位'],
      },
      {
        text: '男方妻星不显，妻缘薄弱。',
        triggers: [{ maleSpouseStarType: [] }],
        severity: 'info',
        fallbackKeywords: ['男方', '妻星', '不显'],
      },
      {
        text: '女方夫星不显，夫缘薄弱。',
        triggers: [{ femaleSpouseStarType: [] }],
        severity: 'info',
        fallbackKeywords: ['女方', '夫星', '不显'],
      },
    ],
  },
  // ===== 论女命赋 =====
  {
    id: 'lun-yuan-hai-nv-ming-fu',
    title: '论女命赋',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论女命赋》',
    original: '女命八格：正官、七杀、食神、伤官、财星、印星。官杀为夫，食神为子。命局清纯者主夫荣子贵，驳杂者主刑伤破耗。',
    isPrimary: true,
    tags: ['女命', '八格'],
    sentences: [
      {
        text: '女命八格以官杀为夫、食神为子。命局清纯者主夫荣子贵，驳杂者主刑伤破耗。',
        triggers: [{ femaleSpouseStarType: ['正官', '七杀'] }],
        severity: 'info',
        fallbackKeywords: ['女命', '夫星'],
      },
    ],
  },
  // ===== 论女命八败 =====
  {
    id: 'lun-yuan-hai-nv-ming-ba-bai',
    title: '论女命八败',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论女命八败》',
    original: '八败日：乙巳、丁巳、辛亥、戊申、甲寅、戊戌、壬子、甲午。女命逢之主败家破耗，不利婚姻。',
    isPrimary: true,
    tags: ['女命', '八败日'],
    sentences: [
      {
        text: '女方日柱为八败日，主败家破耗，不利婚姻。',
        triggers: [{ femaleSpecialDay: ['八败'] }],
        severity: 'info',
        fallbackKeywords: ['女方', '八败'],
      },
    ],
  },
  // ===== 论孤辰寡宿 =====
  {
    id: 'lun-yuan-hai-gu-chen-gua-su',
    title: '论孤辰寡宿',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论孤辰寡宿》',
    original: '孤辰寡宿以年支起。男孤辰主孤独，女寡宿主寡居。婚配逢之，主夫妻分离。',
    isPrimary: true,
    tags: ['孤辰寡宿', '神煞'],
    sentences: [
      {
        text: '男方带孤辰，主孤独，夫妻分离之兆。',
        triggers: [{ maleGucheng: true }],
        severity: 'info',
        fallbackKeywords: ['男方', '孤辰'],
      },
      {
        text: '女方带寡宿，主寡居，夫妻分离之兆。',
        triggers: [{ femaleGuasu: true }],
        severity: 'info',
        fallbackKeywords: ['女方', '寡宿'],
      },
    ],
  },
  // ===== 论桃花 =====
  {
    id: 'lun-yuan-hai-tao-hua',
    title: '论桃花',
    type: 'lun',
    source: '《渊海子平》',
    sourceDetail: '《渊海子平·论桃花》',
    original: '桃花咸池，以日支起。带桃花主风流多情，婚配逢之须防色灾。',
    isPrimary: true,
    tags: ['桃花', '神煞'],
    sentences: [
      {
        text: '男方带桃花，主风流多情，须防色灾。',
        triggers: [{ maleTaoHua: true }],
        severity: 'info',
        fallbackKeywords: ['男方', '桃花'],
      },
      {
        text: '女方带桃花，主风流多情，须防色灾。',
        triggers: [{ femaleTaoHua: true }],
        severity: 'info',
        fallbackKeywords: ['女方', '桃花'],
      },
    ],
  },
];

/**
 * 《三命通会》卷七《论婚姻》补充条目（isPrimary=false，补充引用）
 *
 * 万民英（明），子平百科全书。卷七论婚姻篇为补充引用，不参与判级主干。
 */
export const SAN_MING_LUN_DATA: HehunClassicText[] = [
  // ===== 男命看财 =====
  {
    id: 'lun-san-ming-nan-ming-kan-cai',
    title: '男命看财',
    type: 'lun',
    source: '《三命通会》',
    sourceDetail: '《三命通会·卷七·论婚姻》',
    original: '男命正财为妻，偏财为妾。财星为用主妻旺，财星为忌主妻败。',
    isPrimary: false,
    tags: ['配偶星', '男命'],
    sentences: [
      {
        text: '男命正财为妻，偏财为妾继室。',
        triggers: [{ maleSpouseStarType: ['正财'] }],
        severity: 'info',
        fallbackKeywords: ['男命', '正财'],
      },
      {
        text: '男命偏财为妻（正财不显），主继室或偏房。',
        triggers: [{ maleSpouseStarType: ['偏财'] }],
        severity: 'info',
        fallbackKeywords: ['男命', '偏财'],
      },
    ],
  },
  // ===== 女命看官 =====
  {
    id: 'lun-san-ming-nv-ming-kan-guan',
    title: '女命看官',
    type: 'lun',
    source: '《三命通会》',
    sourceDetail: '《三命通会·卷七·论婚姻》',
    original: '女命正官为夫，七杀为偏夫。官星为用主夫荣，官星为忌主夫厄。',
    isPrimary: false,
    tags: ['配偶星', '女命'],
    sentences: [
      {
        text: '女命正官为夫，主夫荣。',
        triggers: [{ femaleSpouseStarType: ['正官'] }],
        severity: 'info',
        fallbackKeywords: ['女命', '正官'],
      },
      {
        text: '女命七杀为偏夫（正官不显），主继室或偏缘。',
        triggers: [{ femaleSpouseStarType: ['七杀'] }],
        severity: 'info',
        fallbackKeywords: ['女命', '七杀'],
      },
    ],
  },
  // ===== 男比劫重重主克妻 =====
  {
    id: 'lun-san-ming-nan-bi-jie-ke-qi',
    title: '男命比劫重重',
    type: 'lun',
    source: '《三命通会》',
    sourceDetail: '《三命通会·卷七·论婚姻》',
    original: '男命比劫重重，主克妻。比劫多则财星受制，妻宫不稳。',
    isPrimary: false,
    tags: ['男命', '比劫'],
    sentences: [
      {
        text: '男命比劫重重（≥3），主克妻，妻宫不稳。',
        triggers: [{ maleBiJieHeavy: true }],
        severity: 'info',
        fallbackKeywords: ['男命', '比劫', '克妻'],
      },
    ],
  },
  // ===== 女伤官重重主克夫 =====
  {
    id: 'lun-san-ming-nv-shang-guan-ke-fu',
    title: '女命伤官重重',
    type: 'lun',
    source: '《三命通会》',
    sourceDetail: '《三命通会·卷七·论婚姻》',
    original: '女命伤官重重，主克夫。伤官多则官星受制，夫宫不稳。',
    isPrimary: false,
    tags: ['女命', '伤官'],
    sentences: [
      {
        text: '女命伤官重重（≥3），主克夫，夫宫不稳。',
        triggers: [{ femaleShangGuanHeavy: true }],
        severity: 'info',
        fallbackKeywords: ['女命', '伤官', '克夫'],
      },
    ],
  },
  // ===== 八专日 =====
  {
    id: 'lun-san-ming-ba-zhuan',
    title: '八专日',
    type: 'lun',
    source: '《三命通会》',
    sourceDetail: '《三命通会·卷七·论婚姻》',
    original: '八专日：甲寅、乙卯、丁未、己未、庚申、辛酉、癸亥。主夫妻不和，因色招灾。',
    isPrimary: false,
    tags: ['日柱', '特殊日'],
    sentences: [
      {
        text: '男方日柱为八专日，主夫妻不和，因色招灾。',
        triggers: [{ maleSpecialDay: ['八专'] }],
        severity: 'info',
        fallbackKeywords: ['男方', '八专'],
      },
      {
        text: '女方日柱为八专日，主夫妻不和，因色招灾。',
        triggers: [{ femaleSpecialDay: ['八专'] }],
        severity: 'info',
        fallbackKeywords: ['女方', '八专'],
      },
    ],
  },
  // ===== 九丑日 =====
  {
    id: 'lun-san-ming-jiu-chou',
    title: '九丑日',
    type: 'lun',
    source: '《三命通会》',
    sourceDetail: '《三命通会·卷七·论婚姻》',
    original: '九丑日：壬子、壬午、戊子、戊午、乙酉、辛卯、己卯、癸卯、己酉。主色欲招灾。',
    isPrimary: false,
    tags: ['日柱', '特殊日'],
    sentences: [
      {
        text: '男方日柱为九丑日，主色欲招灾，婚姻多波折。',
        triggers: [{ maleSpecialDay: ['九丑'] }],
        severity: 'info',
        fallbackKeywords: ['男方', '九丑'],
      },
      {
        text: '女方日柱为九丑日，主色欲招灾，婚姻多波折。',
        triggers: [{ femaleSpecialDay: ['九丑'] }],
        severity: 'info',
        fallbackKeywords: ['女方', '九丑'],
      },
    ],
  },
];
