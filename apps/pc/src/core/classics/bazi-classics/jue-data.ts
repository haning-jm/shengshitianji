/**
 * 《五言独步》《四言独步》《珞琭子三命消息赋》《渊海子平·宝法/寸珠尺璧/群兴论》等口诀类引文
 *
 * 口诀类（jue）：以四言/五言/七言韵文形式记录的铁断口诀，便于记诵应用。
 * 每条 sentence 抽取口诀中最有判别力的一句，附 triggers 触发条件。
 */
import type { BaziClassicText } from './types';

export const JUE_DATA: BaziClassicText[] = [
  {
    id: 'jue-wu-yan-du-bu',
    title: '五言独步',
    type: 'jue',
    source: '《五言独步》',
    original: '有病方为贵，无伤不是奇。格中如去病，财禄喜相随。喜神还喜禄，忌神忌破冲。喜神逢生旺，忌神逢死绝。身强财官旺，富贵定雍容。身弱财官旺，财官反成殃。食神逢枭印，子息有伤残。七杀逢冲刃，威名满边疆。',
    sentences: [
      {
        text: '有病方为贵，无伤不是奇；格中如去病，财禄喜相随。',
        fallbackKeywords: ['病', '贵', '去病', '财禄'],
      },
      {
        text: '喜神逢生旺则吉，忌神逢死绝则凶。',
        fallbackKeywords: ['喜神', '生旺', '忌神', '死绝'],
      },
      {
        text: '身强财官旺，富贵定雍容。',
        triggers: [{ riZhuStrength: ['身强', '偏强'], geju: ['正财格', '偏财格', '正官格'] }],
      },
      {
        text: '身弱财官旺，财官反成殃，因财招祸因权招灾。',
        triggers: [{ riZhuStrength: ['身弱', '偏弱'], geju: ['正财格', '偏财格', '正官格', '七杀格'] }],
        risk: true,
      },
      {
        text: '食神逢枭印，子息有伤残，主子女有灾。',
        triggers: [{ theme: ['六亲'], geju: ['食神格', '偏印格'] }],
        risk: true,
      },
      {
        text: '七杀逢冲刃，威名满边疆，主武贵之命。',
        triggers: [{ geju: ['七杀格'], shenshas: ['羊刃'], clashes: ['七杀逢冲', '羊刃逢冲'] }],
      },
    ],
    tags: ['总诀', '病药', '身强弱', '食神枭印', '七杀羊刃'],
  },
  {
    id: 'jue-si-yan-du-bu',
    title: '四言独步',
    type: 'jue',
    source: '《四言独步》',
    original: '先天何在，四柱推详。五行生克，四时交替。官印相生，名利双收。财官印全，富贵双全。身旺财旺，天下富翁。身弱财弱，到老不聚。男逢羊刃，必克妻房。女逢羊刃，必克夫郎。孤辰寡宿，孤独终老。亡神劫煞，官非口舌。',
    sentences: [
      {
        text: '官印相生，名利双收，主有官职有声誉。',
        triggers: [{ geju: ['正官格', '正印格', '偏印格'] }],
        fallbackKeywords: ['官印', '相生'],
      },
      {
        text: '财官印全，富贵双全，命主大贵。',
        triggers: [{ geju: ['正财格', '正官格', '正印格'] }],
        fallbackKeywords: ['财官印', '全', '富贵'],
      },
      {
        text: '身旺财旺，天下富翁。',
        triggers: [{ riZhuStrength: ['身强', '偏强'], geju: ['正财格', '偏财格'] }],
      },
      {
        text: '身弱财弱，到老不聚，求财难守。',
        triggers: [{ riZhuStrength: ['身弱', '偏弱'] }],
        risk: true,
      },
      {
        text: '男逢羊刃，必克妻房；女逢羊刃，必克夫郎。',
        triggers: [{ theme: ['婚姻'], shenshas: ['羊刃'] }],
        risk: true,
      },
      {
        text: '孤辰寡宿，孤独终老，主姻缘难成。',
        triggers: [{ theme: ['婚姻', '六亲'], shenshas: ['孤辰', '寡宿'] }],
        risk: true,
      },
      {
        text: '亡神劫煞，官非口舌，主因事招祸。',
        triggers: [{ shenshas: ['亡神', '劫煞'] }],
        risk: true,
      },
    ],
    tags: ['总诀', '官印相生', '身财', '羊刃', '孤寡', '亡神劫煞'],
  },
  {
    id: 'jue-luo-lu-zi-san-ming-xiao-xi-fu',
    title: '珞琭子三命消息赋',
    type: 'jue',
    source: '《珞琭子三命消息赋》',
    original: '一命二运三风水，四积阴德五读书。命由天定，运由己造。五行顺逆，四时通变。理承气行，岂有常道。用神得地，命主贵显；用神失地，命主蹇滞。五行流通，命主富贵；五行偏枯，命主贫贱。',
    sentences: [
      {
        text: '命由天定，运由己造；命局为体，大运为用。',
        fallbackKeywords: ['命', '运', '体用'],
      },
      {
        text: '五行顺逆，四时通变；理承气行，岂有常道。',
        fallbackKeywords: ['五行', '四时', '通变'],
      },
      {
        text: '用神得地，命主贵显；用神失地，命主蹇滞。',
        triggers: [{ riZhuStrength: ['中和', '身强'] }],
        fallbackKeywords: ['用神', '得地', '失地'],
      },
      {
        text: '五行流通，命主富贵；五行偏枯，命主贫贱。',
        fallbackKeywords: ['五行', '流通', '偏枯'],
      },
      {
        text: '命局为根基，大运为时节，流年为应期；三者配合，方断吉凶。',
        triggers: [{ theme: ['大运流年'] }],
        fallbackKeywords: ['命局', '大运', '流年', '应期'],
      },
    ],
    tags: ['总诀', '体用', '五行', '用神'],
  },
  {
    id: 'jue-yuan-hai-zi-ping-bao-fa',
    title: '宝法',
    type: 'jue',
    source: '《渊海子平·宝法》',
    original: '子平之法，以月令为重。月令所藏之神，透出天干者，即为用神。若月令为日主临官帝旺，定为建禄月刃。若月令为辰戌丑未杂气，看藏干透出定格局。用神不可伤，伤则有灾。用神不可破，破则有祸。喜神生用，忌神克用，仇神生忌。',
    sentences: [
      {
        text: '月令所藏之神，透出天干者，即为用神。',
        fallbackKeywords: ['月令', '透干', '用神'],
      },
      {
        text: '月令为日主临官帝旺，定为建禄月刃格。',
        triggers: [{ geju: ['建禄格', '月刃格'] }],
      },
      {
        text: '月令为辰戌丑未杂气，看藏干透出定杂气财官印食伤格。',
        triggers: [{ geju: ['杂气财官格', '杂气印格', '杂气食伤格'] }],
      },
      {
        text: '用神不可伤，伤则有灾；用神不可破，破则有祸。',
        risk: true,
        fallbackKeywords: ['用神', '伤', '破'],
      },
      {
        text: '喜神生用，忌神克用，仇神生忌；用神既定，喜忌仇神随之而定。',
        fallbackKeywords: ['喜神', '忌神', '仇神'],
      },
    ],
    tags: ['子平', '月令', '建禄', '月刃', '杂气', '用神'],
  },
  {
    id: 'jue-yuan-hai-zi-ping-cun-zhu-chi-bi',
    title: '寸珠尺璧',
    type: 'jue',
    source: '《渊海子平·寸珠尺璧》',
    original: '格局清奇，命主贵显；格局驳杂，命主蹇滞。财官印食伤，正者为吉，偏者为偏。正官正财正印正食，主清贵之命；偏官偏财偏印偏伤，主权贵之命。格局纯粹，富贵双全；格局混杂，贫贱双至。',
    sentences: [
      {
        text: '格局清奇，命主贵显；格局驳杂，命主蹇滞。',
        fallbackKeywords: ['格局', '清奇', '驳杂'],
      },
      {
        text: '正官正财正印正食，主清贵之命。',
        triggers: [{ geju: ['正官格', '正财格', '正印格', '食神格'] }],
        fallbackKeywords: ['正官', '正财', '正印', '食神', '清贵'],
      },
      {
        text: '偏官偏财偏印偏伤，主权贵之命。',
        triggers: [{ geju: ['七杀格', '偏财格', '偏印格', '伤官格'] }],
        fallbackKeywords: ['偏官', '偏财', '偏印', '伤官', '权贵'],
      },
      {
        text: '格局纯粹，富贵双全；格局混杂，贫贱双至。',
        risk: true,
        fallbackKeywords: ['格局', '纯粹', '混杂', '富贵', '贫贱'],
      },
    ],
    tags: ['格局', '正偏', '清贵', '权贵', '纯粹'],
  },
  {
    id: 'jue-yuan-hai-zi-ping-qun-xing-lun',
    title: '群兴论',
    type: 'jue',
    source: '《渊海子平·群兴论》',
    original: '命局有兴有衰，兴者何时兴，衰者何时衰。命局原局好，大运不好，亦难发达；命局原局差，大运好，亦可发迹。命局大运皆好，则大富大贵；命局大运皆差，则贫贱双至。命由天定，运由己造，格局定根基，大运定起伏。',
    sentences: [
      {
        text: '命局原局好，大运不好，亦难发达，需待运而起。',
        triggers: [{ riZhuStrength: ['中和', '身强', '偏强'] }],
        fallbackKeywords: ['原局', '大运', '难发达'],
      },
      {
        text: '命局原局差，大运好，亦可发迹，借运而起。',
        triggers: [{ riZhuStrength: ['身弱', '偏弱'] }],
        fallbackKeywords: ['原局', '大运', '发迹'],
      },
      {
        text: '命局大运皆好，则大富大贵，富贵双全。',
        triggers: [{ riZhuStrength: ['中和', '身强'] }],
      },
      {
        text: '命局大运皆差，则贫贱双至，一生蹇滞。',
        triggers: [{ riZhuStrength: ['身弱'] }],
        risk: true,
      },
      {
        text: '命由天定，运由己造；格局定根基，大运定起伏。',
        triggers: [{ theme: ['大运流年'] }],
        fallbackKeywords: ['命', '运', '格局', '大运'],
      },
    ],
    tags: ['兴衰', '原局', '大运', '富贵', '贫贱'],
  },
  {
    id: 'jue-yuan-hai-zi-ping-lun-ming-jue',
    title: '论命诀',
    type: 'jue',
    source: '《渊海子平·论命诀》',
    original: '看命先看日主，次看月令，再看用神。日主旺衰定一身之强弱，月令所藏定格局之根基，用神取舍定命局之高下。三者俱佳，富贵双全；三者俱差，贫贱蹇滞。日主中和为上，太旺太弱为下；月令透干为上，不透为下；用神有力为上，无力为下。',
    sentences: [
      {
        text: '看命先看日主，次看月令，再看用神。',
        fallbackKeywords: ['看命', '日主', '月令', '用神'],
      },
      {
        text: '日主旺衰定一身之强弱，月令所藏定格局之根基，用神取舍定命局之高下。',
        fallbackKeywords: ['日主', '旺衰', '月令', '格局', '用神'],
      },
      {
        text: '三者俱佳，富贵双全；三者俱差，贫贱蹇滞。',
        risk: true,
        fallbackKeywords: ['三者', '富贵', '贫贱'],
      },
      {
        text: '日主中和为上，太旺太弱为下。',
        triggers: [{ riZhuStrength: ['中和'] }],
        fallbackKeywords: ['日主', '中和', '旺', '弱'],
      },
      {
        text: '月令透干为上，不透为下；用神有力为上，无力为下。',
        fallbackKeywords: ['月令', '透干', '用神', '有力'],
      },
    ],
    tags: ['看命', '日主', '月令', '用神', '中和'],
  },
];
