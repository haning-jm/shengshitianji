/**
 * 《卜筮正宗》口诀结构化数据
 *
 * 原著：王洪绪（清代），公版典籍。
 * 内容：六爻纳甲占法之口诀铁断，涵盖六亲取用、吉凶断法、应期推算等。
 */

import type { HexagramClassicText } from './types';

export const JUE_DATA: HexagramClassicText[] = [
  {
    id: 'jue-liu-qin-qu-yong-jue',
    title: '六亲取用诀',
    type: 'jue',
    original: '六亲取用各有端，官鬼功名公事看。妻财占财奴仆事，父母文书屋宅安。子孙六畜医药事，兄弟朋友同侪看。取用分明方断卦，吉凶全在用神间。',
    sentences: [
      {
        text: '官鬼功名公事看。',
        triggers: [{ sixMember: ['官鬼'], topic: ['功名', '公事', '官非'] }],
      },
      {
        text: '妻财占财奴仆事。',
        triggers: [{ sixMember: ['妻财'], topic: ['财运', '奴仆'] }],
      },
      {
        text: '父母文书屋宅安。',
        triggers: [{ sixMember: ['父母'], topic: ['文书', '屋宅', '考试'] }],
      },
      {
        text: '子孙六畜医药事。',
        triggers: [{ sixMember: ['子孙'], topic: ['子女', '六畜', '医药'] }],
      },
      {
        text: '兄弟朋友同侪看。',
        triggers: [{ sixMember: ['兄弟'], topic: ['兄弟', '朋友', '同侪'] }],
      },
      {
        text: '取用分明方断卦，吉凶全在用神间。',
        fallbackKeywords: ['取用', '用神', '吉凶'],
      },
    ],
    tags: ['六亲', '取用', '用神'],
  },
  {
    id: 'jue-yong-shen-ji-xiong-jue',
    title: '用神吉凶诀',
    type: 'jue',
    original: '用神旺相不加伤，所求如意事皆昌。用神休囚逢克制，谋为费力总难当。用神空亡事无成，用神动摇主变更。忌神安静福将至，忌神发动祸来临。原神发动生用神，谋为顺遂事如心。仇神发动克原神，间接伤身事不伸。',
    sentences: [
      {
        text: '用神旺相不加伤，所求如意事皆昌。',
        triggers: [{ wangShuai: ['旺', '相'] }],
      },
      {
        text: '用神休囚逢克制，谋为费力总难当。',
        triggers: [{ wangShuai: ['休', '囚', '死'] }],
        risk: true,
      },
      {
        text: '用神空亡事无成。',
        triggers: [{ kongWang: true }],
        risk: true,
      },
      {
        text: '用神动摇主变更。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
      },
      {
        text: '忌神安静福将至，忌神发动祸来临。',
        fallbackKeywords: ['忌神', '安静', '发动'],
        risk: true,
      },
      {
        text: '原神发动生用神，谋为顺遂事如心。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['原神', '生用神'],
      },
      {
        text: '仇神发动克原神，间接伤身事不伸。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['仇神', '克原神'],
        risk: true,
      },
    ],
    tags: ['用神', '吉凶', '旺衰', '空亡', '动爻'],
  },
  {
    id: 'jue-dong-bian-ji-xiong-jue',
    title: '动变吉凶诀',
    type: 'jue',
    original: '动变之爻细推详，化进化退定吉昌。用神化进增力量，用神化退减光芒。化生化旺皆为吉，化克化空终见伤。动而化退回头克，先成后败事参商。动而化进回头生，先难后易福绵长。变爻亦要看旺衰，旺则有力衰则亡。',
    sentences: [
      {
        text: '用神化进增力量，用神化退减光芒。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['化进', '化退'],
      },
      {
        text: '化生化旺皆为吉，化克化空终见伤。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['化生', '化旺', '化克', '化空'],
        risk: true,
      },
      {
        text: '动而化退回头克，先成后败事参商。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['化退', '回头克'],
        risk: true,
      },
      {
        text: '动而化进回头生，先难后易福绵长。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['化进', '回头生'],
      },
      {
        text: '变爻亦要看旺衰，旺则有力衰则亡。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['变爻', '旺衰'],
      },
    ],
    tags: ['动爻', '变爻', '化进', '化退', '回头生', '回头克'],
  },
  {
    id: 'jue-ying-qi-jue',
    title: '应期诀',
    type: 'jue',
    original: '应期之法有多端，静者逢值逢冲看。动者逢合逢值应，空者出空之日期。冲者逢合合者冲，衰者逢旺旺者衰。太旺者入墓之期，太衰者生旺之候。用神安静逢冲日，用神发动逢合日。空亡用神出空日，合住用神冲开日。此是应期真秘诀，学者用心仔细推。',
    sentences: [
      {
        text: '静者逢值逢冲看。',
        fallbackKeywords: ['应期', '静', '逢值', '逢冲'],
      },
      {
        text: '动者逢合逢值应。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['应期', '动', '逢合', '逢值'],
      },
      {
        text: '空者出空之日期。',
        triggers: [{ kongWang: true }],
        fallbackKeywords: ['应期', '空', '出空'],
      },
      {
        text: '冲者逢合合者冲，衰者逢旺旺者衰。',
        triggers: [{ wangShuai: ['休', '囚', '死'] }],
        fallbackKeywords: ['应期', '冲', '合', '衰', '旺'],
      },
      {
        text: '太旺者入墓之期，太衰者生旺之候。',
        triggers: [
          { wangShuai: ['旺'] },
          { wangShuai: ['死'] },
        ],
        fallbackKeywords: ['应期', '太旺', '入墓', '太衰', '生旺'],
      },
      {
        text: '用神安静逢冲日，用神发动逢合日。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['应期', '安静', '逢冲', '发动', '逢合'],
      },
      {
        text: '空亡用神出空日，合住用神冲开日。',
        triggers: [{ kongWang: true }],
        fallbackKeywords: ['应期', '空亡', '出空', '合住', '冲开'],
      },
    ],
    tags: ['应期', '静', '动', '空亡', '冲', '合'],
  },
  {
    id: 'jue-shi-ying-jue',
    title: '世应诀',
    type: 'jue',
    original: '世爻为自己之身，应爻为他人之事。世应相生则和顺，世应相克则争忿。世空己不诚，应空他无意。世应俱空，两皆无成。世应相合，事必可成。世临旺地，己身有力；应临旺地，他人有力。世应相生而旺，谋事必成；世应相克而衰，谋事难就。',
    sentences: [
      {
        text: '世爻为自己之身，应爻为他人之事。',
        fallbackKeywords: ['世爻', '应爻', '自己', '他人'],
      },
      {
        text: '世应相生则和顺，世应相克则争忿。',
        fallbackKeywords: ['世应', '相生', '相克'],
        risk: true,
      },
      {
        text: '世空己不诚，应空他无意。世应俱空，两皆无成。',
        triggers: [{ kongWang: true }],
        fallbackKeywords: ['世空', '应空', '俱空'],
        risk: true,
      },
      {
        text: '世应相合，事必可成。',
        fallbackKeywords: ['世应', '相合', '可成'],
      },
      {
        text: '世临旺地，己身有力；应临旺地，他人有力。',
        triggers: [{ wangShuai: ['旺', '相'] }],
        fallbackKeywords: ['世', '旺', '应', '旺', '有力'],
      },
      {
        text: '世应相生而旺，谋事必成；世应相克而衰，谋事难就。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['世应', '相生', '相克', '旺', '衰'],
        risk: true,
      },
    ],
    tags: ['世应', '世爻', '应爻', '空亡', '旺衰'],
  },
  {
    id: 'jue-liu-shen-jue',
    title: '六神配断诀',
    type: 'jue',
    original: '青龙临用主喜庆，文章婚姻财喜生。朱雀临用主口舌，文书音信是非生。勾陈临用主牵连，田土工程迟滞成。螣蛇临用主虚惊，怪异梦寐不安宁。白虎临用主血光，刑伤凶丧孝服生。玄武临用主盗贼，暗昧欺骗阴谋成。六神吉凶看所临，临用则看用神旺。',
    sentences: [
      {
        text: '青龙临用主喜庆，文章婚姻财喜生。',
        fallbackKeywords: ['青龙', '喜庆', '婚姻', '财喜'],
      },
      {
        text: '朱雀临用主口舌，文书音信是非生。',
        fallbackKeywords: ['朱雀', '口舌', '文书', '是非'],
        risk: true,
      },
      {
        text: '勾陈临用主牵连，田土工程迟滞成。',
        fallbackKeywords: ['勾陈', '牵连', '田土', '迟滞'],
      },
      {
        text: '螣蛇临用主虚惊，怪异梦寐不安宁。',
        fallbackKeywords: ['螣蛇', '虚惊', '怪异', '不安'],
        risk: true,
      },
      {
        text: '白虎临用主血光，刑伤凶丧孝服生。',
        fallbackKeywords: ['白虎', '血光', '刑伤', '凶丧'],
        risk: true,
      },
      {
        text: '玄武临用主盗贼，暗昧欺骗阴谋成。',
        fallbackKeywords: ['玄武', '盗贼', '暗昧', '欺骗'],
        risk: true,
      },
      {
        text: '六神吉凶看所临，临用则看用神旺。',
        fallbackKeywords: ['六神', '吉凶', '临用', '用神'],
      },
    ],
    tags: ['六神', '青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'],
  },
];
