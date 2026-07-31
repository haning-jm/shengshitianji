/**
 * 《增删卜易》论断结构化数据
 *
 * 原著：野鹤老人（清代），公版典籍。
 * 内容：六爻纳甲占法之论断总纲，涵盖用神选取、旺衰生克、动变、月日建、空亡等核心理论。
 */

import type { HexagramClassicText } from './types';

export const LUN_DATA: HexagramClassicText[] = [
  {
    id: 'lun-yong-shen-zong-lun',
    title: '用神选取总论',
    type: 'lun',
    original: '凡占必先看用神。用神者，占事之主也。占官鬼、功名、官非、疾病，以官鬼爻为用神。占妻财、奴仆、财帛，以妻财爻为用神。占父母、文书、屋宅、车马，以父母爻为用神。占子孙、医药、六畜，以子孙爻为用神。占兄弟、朋友、同侪，以兄弟爻为用神。用神既定，然后观其旺衰动静、生克合冲，以断吉凶。',
    sentences: [
      {
        text: '占官鬼、功名、官非、疾病，以官鬼爻为用神。',
        triggers: [{ sixMember: ['官鬼'], topic: ['功名', '官非', '疾病'] }],
      },
      {
        text: '占妻财、奴仆、财帛，以妻财爻为用神。',
        triggers: [{ sixMember: ['妻财'], topic: ['财运', '妻子', '奴仆'] }],
      },
      {
        text: '占父母、文书、屋宅、车马，以父母爻为用神。',
        triggers: [{ sixMember: ['父母'], topic: ['父母', '文书', '屋宅', '考试'] }],
      },
      {
        text: '占子孙、医药、六畜，以子孙爻为用神。',
        triggers: [{ sixMember: ['子孙'], topic: ['子女', '医药', '六畜'] }],
      },
      {
        text: '占兄弟、朋友、同侪，以兄弟爻为用神。',
        triggers: [{ sixMember: ['兄弟'], topic: ['兄弟', '朋友', '同侪'] }],
      },
      {
        text: '用神既定，然后观其旺衰动静、生克合冲，以断吉凶。',
        fallbackKeywords: ['用神', '旺衰', '吉凶'],
      },
    ],
    tags: ['用神', '总论'],
  },
  {
    id: 'lun-wang-shuai-sheng-ke',
    title: '旺衰生克论',
    type: 'lun',
    original: '用神旺相则吉，休囚死则凶。月建司当令之权，日建为六爻之主宰。用神遇月建生扶则旺，遇月建克伤则衰。日建能冲克用神，亦能合助用神。用神旺相而逢生扶，吉上加吉；用神休囚而逢克伤，凶上加凶。用神旺而逢空，空而不空；用神衰而逢空，则真空也。',
    sentences: [
      {
        text: '用神旺相则吉，休囚死则凶。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
      },
      {
        text: '月建司当令之权，日建为六爻之主宰。用神遇月建生扶则旺，遇月建克伤则衰。',
        fallbackKeywords: ['月建', '日建', '旺', '衰'],
      },
      {
        text: '日建能冲克用神，亦能合助用神。',
        fallbackKeywords: ['日建', '冲', '克', '合', '助'],
      },
      {
        text: '用神旺相而逢生扶，吉上加吉；用神休囚而逢克伤，凶上加凶。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
      },
      {
        text: '用神旺而逢空，空而不空；用神衰而逢空，则真空也。',
        triggers: [
          { kongWang: true, wangShuai: ['旺', '相'] },
          { kongWang: true, wangShuai: ['休', '囚', '死'] },
        ],
        risk: true,
      },
    ],
    tags: ['旺衰', '生克', '月建', '日建'],
  },
  {
    id: 'lun-dong-yao-bian-yao',
    title: '动爻变爻论',
    type: 'lun',
    original: '动爻为事之始，变爻为事之终。用神逢动爻生扶则吉，逢动爻克伤则凶。动而化进化生，事之吉也；动而化退化克，事之凶也。用神动而化空化破，已得复失。忌神动而化空化破，先凶后吉。动爻合住用神，事有阻隔；动爻冲散用神，事多散乱。六冲卦主散，六合卦主聚。',
    sentences: [
      {
        text: '动爻为事之始，变爻为事之终。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['动爻', '变爻'],
      },
      {
        text: '用神逢动爻生扶则吉，逢动爻克伤则凶。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
      },
      {
        text: '动而化进化生，事之吉也；动而化退化克，事之凶也。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6] }],
        fallbackKeywords: ['化进', '化生', '化退', '化克'],
      },
      {
        text: '用神动而化空化破，已得复失。',
        triggers: [{ movingYao: [1, 2, 3, 4, 5, 6], kongWang: true }],
        risk: true,
      },
      {
        text: '六冲卦主散，六合卦主聚。',
        fallbackKeywords: ['六冲', '六合'],
      },
    ],
    tags: ['动爻', '变爻', '化进', '化退'],
  },
  {
    id: 'lun-kong-wang-lun',
    title: '空亡论',
    type: 'lun',
    original: '空亡之法，以日辰甲子旬中空戌亥，甲戌旬中空申酉，甲申旬中空午未，甲午旬中空辰巳，甲辰旬中空寅卯，甲寅旬中空子丑。用神逢空，力量减半。旺相之爻逢空，出空则有用；休囚之爻逢空，到底空亡。忌神逢空，无害；用神逢空，则事无成。动而逢空，空而不空；静而逢空，到底空也。',
    sentences: [
      {
        text: '用神逢空，力量减半。',
        triggers: [{ kongWang: true }],
      },
      {
        text: '旺相之爻逢空，出空则有用；休囚之爻逢空，到底空亡。',
        triggers: [
          { kongWang: true, wangShuai: ['旺', '相'] },
          { kongWang: true, wangShuai: ['休', '囚', '死'] },
        ],
        risk: true,
      },
      {
        text: '忌神逢空，无害；用神逢空，则事无成。',
        triggers: [{ kongWang: true }],
        risk: true,
      },
      {
        text: '动而逢空，空而不空；静而逢空，到底空也。',
        triggers: [{ kongWang: true, movingYao: [1, 2, 3, 4, 5, 6] }],
      },
    ],
    tags: ['空亡'],
  },
  {
    id: 'lun-yue-jian-ri-jian',
    title: '月建日建论',
    type: 'lun',
    original: '月建司权，管一月之吉凶。日建为六爻之主宰，能生克冲合一切爻象。月建冲爻为月破，日建冲爻为日破。用神逢月破，本月不利，出月则不破。日建冲用神，当日有变。月建生扶用神，一月皆吉；日建生扶用神，当日得力。月建克用神，一月不利；日建克用神，当日有灾。但日建之权大，虽月建亦不能制日建。',
    sentences: [
      {
        text: '月建司权，管一月之吉凶。日建为六爻之主宰，能生克冲合一切爻象。',
        fallbackKeywords: ['月建', '日建', '主宰'],
      },
      {
        text: '月建冲爻为月破，日建冲爻为日破。用神逢月破，本月不利，出月则不破。',
        fallbackKeywords: ['月破', '日破', '冲'],
        risk: true,
      },
      {
        text: '月建生扶用神，一月皆吉；日建生扶用神，当日得力。',
        triggers: [{ wangShuai: ['旺', '相'] }],
        fallbackKeywords: ['生扶', '月建', '日建'],
      },
      {
        text: '月建克用神，一月不利；日建克用神，当日有灾。',
        triggers: [{ wangShuai: ['休', '囚', '死'] }],
        fallbackKeywords: ['克', '月建', '日建'],
        risk: true,
      },
      {
        text: '但日建之权大，虽月建亦不能制日建。',
        fallbackKeywords: ['日建', '权大'],
      },
    ],
    tags: ['月建', '日建', '月破', '日破'],
  },
];
