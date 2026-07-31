/**
 * 《渊海子平》《滴天髓》《子平真诠》《穷通宝典》《三命通会》论说类引文
 *
 * 五部子平经典，按书房派通行版本整理。每条 sentence 为铁口直断式断语。
 *
 * 出处说明：
 *   - 《渊海子平》徐子平（唐末宋初），子平八字开山之作
 *   - 《滴天髓》京图（明）/任铁樵注（清），专论日主旺衰用神
 *   - 《子平真诠》沈孝瞻（清），专论格局成败救应
 *   - 《穷通宝典》余春台（清），专论四时调候用神
 *   - 《三命通会》万民英（明），子平百科全书
 */
import type { BaziClassicText } from './types';

export const LUN_DATA: BaziClassicText[] = [
  // ===== 《渊海子平》四篇 =====
  {
    id: 'lun-yuan-hai-zi-ping-ri-zhu-liu-qin',
    title: '论日主六亲',
    type: 'lun',
    source: '《渊海子平·论日主六亲》',
    original: '年柱为祖上父母宫，月柱为父母兄弟宫，日柱为夫妻宫（日支为配偶），时柱为子女宫。年柱受伤主父母有损，月柱受伤主兄弟有亏，日支逢冲主婚姻动荡，时柱受克主子女有灾。四柱各有主管，不可越位论断。',
    sentences: [
      {
        text: '年柱为祖上父母宫，年柱受伤主父母有损。',
        triggers: [{ theme: ['六亲'], pillars: ['year'], clashes: ['年柱受伤', '年支被冲', '年柱逢刑'] }],
        fallbackKeywords: ['年柱', '父母'],
      },
      {
        text: '月柱为父母兄弟宫，月柱受伤主兄弟有亏。',
        triggers: [{ theme: ['六亲'], pillars: ['month'], clashes: ['月柱受伤', '月支被冲', '月柱逢刑'] }],
        fallbackKeywords: ['月柱', '兄弟'],
      },
      {
        text: '日支为配偶宫，日支逢冲主婚姻动荡，主离异或丧偶。',
        triggers: [{ theme: ['婚姻'], clashes: ['日支被冲', '日支逢刑'] }],
        risk: true,
        fallbackKeywords: ['日支', '冲', '婚姻'],
      },
      {
        text: '时柱为子女宫，时柱受克主子女有灾或子女缘薄。',
        triggers: [{ theme: ['六亲'], pillars: ['time'], clashes: ['时柱受克', '时支被冲', '时柱逢刑'] }],
        risk: true,
        fallbackKeywords: ['时柱', '子女'],
      },
      {
        text: '四柱各有主管，不可越位论断；年论祖上，月论父母兄弟，日论配偶，时论子女。',
        fallbackKeywords: ['四柱', '六亲', '宫位'],
      },
    ],
    tags: ['六亲', '宫位', '四柱'],
  },
  {
    id: 'lun-yuan-hai-zi-ping-qi-gong',
    title: '论妻宫',
    type: 'lun',
    source: '《渊海子平·论妻宫》',
    original: '日支为夫妻宫，日支为喜用主妻贤，为忌神主刑克。日支被冲主离异，日支逢刑主刑克配偶。男命财星为妻，财星为用主妻旺，财星为忌主妻败。女命官杀为夫，官杀为用主夫荣，官杀为忌主夫厄。桃花带煞主因色招灾，孤辰寡宿主孤独。',
    sentences: [
      {
        text: '日支为忌神，主婚姻刑克，配偶多病灾或主离异。',
        triggers: [{ theme: ['婚姻'], clashes: ['日支为忌', '日支逢忌神'] }],
        risk: true,
      },
      {
        text: '日支被冲，婚姻动荡不安，主离异或丧偶。',
        triggers: [{ theme: ['婚姻'], clashes: ['日支被冲', '日支逢冲'] }],
        risk: true,
      },
      {
        text: '日支逢三刑，主刑克配偶，轻则口角冷战，重则离异丧偶。',
        triggers: [{ theme: ['婚姻'], clashes: ['日支逢刑', '日支三刑', '寅巳申', '丑戌未', '子卯刑'] }],
        risk: true,
      },
      {
        text: '男命财星为用且透干，主妻贤财旺，婚姻美满。',
        triggers: [{ theme: ['婚姻'], geju: ['正财格', '偏财格'] }],
        fallbackKeywords: ['男命', '财星', '用神'],
      },
      {
        text: '男命财星多透，主多妻之命，易外遇或重婚。',
        triggers: [{ theme: ['婚姻'], geju: ['偏财格'] }],
        fallbackKeywords: ['财星', '多透', '多妻'],
        risk: true,
      },
      {
        text: '女命官杀为夫，官杀为用主夫荣，官杀为忌主夫厄。',
        triggers: [{ theme: ['婚姻'], geju: ['正官格', '七杀格'] }],
        fallbackKeywords: ['女命', '官杀', '夫'],
      },
      {
        text: '桃花带煞，主因色招灾；孤辰寡宿，主孤独终老。',
        triggers: [{ theme: ['婚姻'], shenshas: ['桃花', '咸池', '孤辰', '寡宿'] }],
        risk: true,
      },
    ],
    tags: ['婚姻', '日支', '财官', '桃花', '孤寡'],
  },
  {
    id: 'lun-yuan-hai-zi-ping-cai-xing',
    title: '论财星',
    type: 'lun',
    source: '《渊海子平·论财星》',
    original: '财为养命之源，正财为正业之财，偏财为横财之财。身强财弱，财来财去；身弱财多，富屋贫人。食伤生财，财源广进；比劫夺财，破财耗散。财星为用主富，财星为忌主因财招灾。财库逢冲主发，财库逢合主守。',
    sentences: [
      {
        text: '身强财弱，财来财去，求财费力。',
        triggers: [{ theme: ['财运'], riZhuStrength: ['身强', '偏强'] }],
        fallbackKeywords: ['身强', '财弱'],
      },
      {
        text: '身弱财多，富屋贫人，求妻不得，求财难聚。',
        triggers: [{ theme: ['财运'], riZhuStrength: ['身弱', '偏弱'], geju: ['正财格', '偏财格'] }],
        risk: true,
      },
      {
        text: '食伤生财，财源广进，主富命。',
        triggers: [{ theme: ['财运'], geju: ['食神格', '伤官格'] }],
        fallbackKeywords: ['食伤', '生财'],
      },
      {
        text: '比劫夺财，破财耗散，主因兄弟朋友破财。',
        triggers: [{ theme: ['财运'], geju: ['建禄格', '月刃格'] }],
        risk: true,
        fallbackKeywords: ['比劫', '夺财', '破财'],
      },
      {
        text: '财星为用主富，财星为忌主因财招灾。',
        triggers: [{ theme: ['财运'], geju: ['正财格', '偏财格'] }],
        fallbackKeywords: ['财星', '用神', '忌神'],
      },
      {
        text: '财库逢冲主发，财库逢合主守而不发。',
        triggers: [{ theme: ['财运'], clashes: ['财库逢冲', '辰戌冲', '丑未冲'] }],
        fallbackKeywords: ['财库', '冲', '发'],
      },
    ],
    tags: ['财运', '财星', '食伤', '比劫', '财库'],
  },
  {
    id: 'lun-yuan-hai-zi-ping-guan-xing',
    title: '论官星',
    type: 'lun',
    source: '《渊海子平·论官星》',
    original: '官为禄命之权，正官为正途功名，七杀为偏门权柄。身强官弱，仕途难达；身弱官旺，反惹官非。食伤制杀，威权显赫；印护官星，仕途安稳。官杀混杂，主事业反复。官星逢冲，主仕途有失。官星带羊刃，主刑伤。',
    sentences: [
      {
        text: '身强官弱，仕途难达，功名不成。',
        triggers: [{ theme: ['事业'], riZhuStrength: ['身强', '偏强'], geju: ['正官格'] }],
        fallbackKeywords: ['身强', '官弱'],
      },
      {
        text: '身弱官旺，反惹官非，主因权招祸。',
        triggers: [{ theme: ['事业'], riZhuStrength: ['身弱', '偏弱'], geju: ['正官格', '七杀格'] }],
        risk: true,
      },
      {
        text: '食伤制杀，威权显赫，主掌权柄。',
        triggers: [{ theme: ['事业'], geju: ['七杀格'] }],
        fallbackKeywords: ['食伤', '制杀', '威权'],
      },
      {
        text: '印护官星，仕途安稳，主有贵人提携。',
        triggers: [{ theme: ['事业'], geju: ['正官格', '正印格', '偏印格'] }],
        fallbackKeywords: ['印', '护官', '仕途'],
      },
      {
        text: '官杀混杂，主事业反复，难专一途。',
        triggers: [{ theme: ['事业'], geju: ['七杀格'] }],
        fallbackKeywords: ['官杀', '混杂', '反复'],
        risk: true,
      },
      {
        text: '官星逢冲，主仕途有失，职位变动。',
        triggers: [{ theme: ['事业'], clashes: ['官星逢冲', '官星被冲'] }],
        risk: true,
      },
      {
        text: '官星带羊刃，主刑伤，因权招祸。',
        triggers: [{ theme: ['事业'], shenshas: ['羊刃'] }],
        risk: true,
      },
    ],
    tags: ['事业', '官杀', '食伤制杀', '印护官', '羊刃'],
  },

  // ===== 《滴天髓》三篇 =====
  {
    id: 'lun-di-tian-sui-tian-gan-yi-ji',
    title: '论天干宜忌',
    type: 'lun',
    source: '《滴天髓·论天干》',
    original: '甲木参天，脱胎要火；乙木虽柔，羊解牛食。丙火炎炎，遏之则灭；丁火柔中，内性昭融。戊土固重，须取厚载；己土卑湿，中正蓄藏。庚金顽钝，得火乃利；辛金软弱，温润而清。壬水通河，能泄金气；癸水至弱，达于天津。五阳干刚，五阴干柔，各有宜忌。',
    sentences: [
      {
        text: '甲木参天，脱胎要火，无火则木不茂。',
        triggers: [{ dayMasterWx: ['木'] }],
        fallbackKeywords: ['甲木', '火'],
      },
      {
        text: '丙火炎炎，遏之则灭，须有木生。',
        triggers: [{ dayMasterWx: ['火'] }],
        fallbackKeywords: ['丙火', '木'],
      },
      {
        text: '庚金顽钝，得火乃利，无火则金不炼。',
        triggers: [{ dayMasterWx: ['金'] }],
        fallbackKeywords: ['庚金', '火'],
      },
      {
        text: '壬水通河，能泄金气，须有土制。',
        triggers: [{ dayMasterWx: ['水'] }],
        fallbackKeywords: ['壬水', '土'],
      },
      {
        text: '戊土固重，须取厚载，无火则土不生。',
        triggers: [{ dayMasterWx: ['土'] }],
        fallbackKeywords: ['戊土', '火'],
      },
      {
        text: '五阳干刚，五阴干柔，各有宜忌，不可一概而论。',
        fallbackKeywords: ['阳干', '阴干', '宜忌'],
      },
    ],
    tags: ['天干', '日主', '调候'],
  },
  {
    id: 'lun-di-tian-sui-yong-shen-cheng-bai',
    title: '论用神成败',
    type: 'lun',
    source: '《滴天髓·论用神》',
    original: '用神之成败，关乎命局之高下。用神既定，须看其成与败、旺与衰、有救与无救。用神成而旺，命主大贵；用神败而衰，命主蹇滞。用神逢生扶则成，逢克泄则败。用神有救则转败为成，无救则一败到底。',
    sentences: [
      {
        text: '用神成而旺，命主大贵，事业有成。',
        triggers: [{ riZhuStrength: ['中和', '身强', '偏强'] }],
        fallbackKeywords: ['用神', '成', '旺'],
      },
      {
        text: '用神败而衰，命主蹇滞，事业难成。',
        triggers: [{ riZhuStrength: ['身弱', '偏弱'] }],
        risk: true,
        fallbackKeywords: ['用神', '败', '衰'],
      },
      {
        text: '用神逢生扶则成，逢克泄则败。',
        fallbackKeywords: ['用神', '生扶', '克泄'],
      },
      {
        text: '用神有救则转败为成，无救则一败到底，难有翻身之日。',
        risk: true,
        fallbackKeywords: ['用神', '救', '无救'],
      },
      {
        text: '用神受伤，命局大亏；用神得地，命局大补。',
        fallbackKeywords: ['用神', '受伤', '得地'],
      },
    ],
    tags: ['用神', '成败', '旺衰', '救应'],
  },
  {
    id: 'lun-di-tian-sui-di-zhi-sheng-ke',
    title: '论地支生克',
    type: 'lun',
    source: '《滴天髓·论地支》',
    original: '地支所藏，用神不透，则隐而难显；所藏透出，方为有用。地支有刑冲克害，最忌刑冲。三刑主血光官非，六冲主变动散离，六害主暗伤，自刑主自残。会局成方，其力最大；半会方局，其力次之；六合三合，又次之。',
    sentences: [
      {
        text: '地支所藏，用神不透则隐而难显，透出方为有用。',
        fallbackKeywords: ['地支', '藏干', '透出'],
      },
      {
        text: '三刑主血光官非，寅巳申主血光，丑戌未主孤克，子卯刑主淫乱。',
        triggers: [{ clashes: ['三刑', '寅巳申', '丑戌未', '子卯刑'] }],
        risk: true,
      },
      {
        text: '六冲主变动散离，冲日柱则婚姻散，冲年柱则父母离。',
        triggers: [{ clashes: ['六冲', '日支被冲', '年支被冲'] }],
        risk: true,
      },
      {
        text: '六害主暗伤，相害则人际关系暗损。',
        triggers: [{ clashes: ['六害', '相害'] }],
        risk: true,
      },
      {
        text: '自刑主自残自苦，主内伤精神。',
        triggers: [{ clashes: ['自刑', '辰辰自刑', '午午自刑', '酉酉自刑', '亥亥自刑'] }],
        risk: true,
      },
      {
        text: '会局成方其力最大，半会方局次之，六合三合又次之。',
        fallbackKeywords: ['会局', '方', '三合'],
      },
    ],
    tags: ['地支', '刑冲克害', '三合', '六冲'],
  },

  // ===== 《子平真诠》两篇 =====
  {
    id: 'lun-zi-ping-zhen-quan-yong-shen',
    title: '论用神选取',
    type: 'lun',
    source: '《子平真诠·论用神》',
    original: '用神者，命局之枢纽。取用神之法，先看月令，月令所藏之神，透出天干者，即以此为用。月令为日主之临官帝旺，定为建禄月刃格。月令为辰戌丑未杂气，看藏干透出定格局。用神选取得法则命局清楚，选取失法则论断全错。',
    sentences: [
      {
        text: '取用神先看月令，月令所藏之神透出天干者，即以此为用。',
        fallbackKeywords: ['月令', '藏干', '透干', '用神'],
      },
      {
        text: '月令为日主临官帝旺，定为建禄月刃格，不论其他藏干。',
        triggers: [{ geju: ['建禄格', '月刃格'] }],
      },
      {
        text: '月令为辰戌丑未杂气，看藏干透出定杂气财官印食伤格。',
        triggers: [{ geju: ['杂气财官格', '杂气印格', '杂气食伤格'] }],
      },
      {
        text: '用神选取得法则命局清楚，选取失法则论断全错。',
        fallbackKeywords: ['用神', '选取', '命局'],
      },
      {
        text: '喜神生用，忌神克用，仇神生忌；用神既定，喜忌仇神随之而定。',
        fallbackKeywords: ['喜神', '忌神', '仇神'],
      },
    ],
    tags: ['用神', '月令', '建禄', '月刃', '杂气'],
  },
  {
    id: 'lun-zi-ping-zhen-quan-ge-ju-cheng-bai',
    title: '论格局成败救应',
    type: 'lun',
    source: '《子平真诠·论格局成败》',
    original: '格局之成败，在乎用神之成败。成格者，用神得地得令，无破无害；败格者，用神受伤被克。败中有救，则转败为成；成中有破，则转成为败。格局纯一则命主贵，格局驳杂则命主贱。',
    sentences: [
      {
        text: '成格者用神得地得令，无破无害，命主贵。',
        triggers: [{ riZhuStrength: ['中和', '身强'] }],
        fallbackKeywords: ['成格', '用神', '得地'],
      },
      {
        text: '败格者用神受伤被克，命主蹇滞。',
        triggers: [{ riZhuStrength: ['身弱'] }],
        risk: true,
        fallbackKeywords: ['败格', '用神', '受伤'],
      },
      {
        text: '败中有救则转败为成，命局先难后易。',
        fallbackKeywords: ['败', '救', '转败为成'],
      },
      {
        text: '成中有破则转成为败，命局先吉后凶。',
        risk: true,
        fallbackKeywords: ['成', '破', '转成为败'],
      },
      {
        text: '格局纯一则命主贵，格局驳杂则命主贱。',
        fallbackKeywords: ['纯一', '驳杂', '贵贱'],
      },
    ],
    tags: ['格局', '成败', '救应', '纯杂'],
  },

  // ===== 《穷通宝典》两篇 =====
  {
    id: 'lun-qiong-tong-bao-dian-si-shi-tiao-hou',
    title: '论四时调候',
    type: 'lun',
    source: '《穷通宝典·论四时调候》',
    original: '冬月水旺，须用火暖之，否则水冷金寒，万物不生。夏月火旺，须用水凉之，否则火炎土燥，万物焦枯。春月木旺，须用火泄之，否则木旺火塞。秋月金旺，须用水泄之，否则金坚水干。调候为先，扶抑为后，此书房派之通法。',
    sentences: [
      {
        text: '冬月水旺，须用火暖之，否则水冷金寒，万物不生。',
        triggers: [{ yongShen: ['火'] }],
        fallbackKeywords: ['冬月', '火', '调候'],
      },
      {
        text: '夏月火旺，须用水凉之，否则火炎土燥，万物焦枯。',
        triggers: [{ yongShen: ['水'] }],
        fallbackKeywords: ['夏月', '水', '调候'],
      },
      {
        text: '春月木旺，须用火泄之，否则木旺火塞。',
        triggers: [{ yongShen: ['火'], dayMasterWx: ['木'] }],
        fallbackKeywords: ['春月', '木', '火泄'],
      },
      {
        text: '秋月金旺，须用水泄之，否则金坚水干。',
        triggers: [{ yongShen: ['水'], dayMasterWx: ['金'] }],
        fallbackKeywords: ['秋月', '金', '水泄'],
      },
      {
        text: '调候为先，扶抑为后，此书房派之通法。',
        fallbackKeywords: ['调候', '扶抑', '书房派'],
      },
      {
        text: '调候得宜，命主一生顺遂；调候失宜，命主一生蹇滞。',
        fallbackKeywords: ['调候', '顺遂', '蹇滞'],
      },
    ],
    tags: ['调候', '四时', '冬火', '夏水'],
  },
  {
    id: 'lun-qiong-tong-bao-dian-wu-xing-yong-shi',
    title: '论五行用事',
    type: 'lun',
    source: '《穷通宝典·论五行用事》',
    original: '五行各有所旺之时，亦各有所休之时。木旺于春，火旺于夏，金旺于秋，水旺于冬，土旺于四季末。日主得令则旺，失令则衰。然得令不一定身强，失令不一定身弱，须看四柱整体配合。',
    sentences: [
      {
        text: '木旺于春，火旺于夏，金旺于秋，水旺于冬，土旺于四季末。',
        fallbackKeywords: ['五行', '旺', '四时'],
      },
      {
        text: '日主得令则旺，失令则衰。',
        fallbackKeywords: ['日主', '得令', '失令'],
      },
      {
        text: '得令不一定身强，失令不一定身弱，须看四柱整体配合。',
        fallbackKeywords: ['得令', '身强', '四柱'],
      },
      {
        text: '五行偏枯，主一生有偏；五行流通，主一生顺遂。',
        fallbackKeywords: ['五行', '偏枯', '流通'],
      },
      {
        text: '日主太旺无制，主孤克；日主太弱无扶，主夭折。',
        triggers: [{ riZhuStrength: ['身强', '身弱'] }],
        risk: true,
      },
    ],
    tags: ['五行', '得令', '偏枯', '流通'],
  },

  // ===== 《三命通会》三篇 =====
  {
    id: 'lun-san-ming-tong-hui-shen-sha',
    title: '论神煞',
    type: 'lun',
    source: '《三命通会·论神煞》',
    original: '神煞为辅曜，不能单独定吉凶，必须结合十神用神论断。天乙贵人主逢凶化吉，文昌主聪明好学，禄神主食禄，驿马主奔波迁移，桃花主人缘，华盖主孤高。羊刃逢冲主血光，亡神劫煞主官非，孤辰寡宿主孤独，旬空主落空无成。',
    sentences: [
      {
        text: '天乙贵人主逢凶化吉，遇难呈祥。',
        triggers: [{ shenshas: ['天乙贵人'] }],
        fallbackKeywords: ['天乙', '贵人'],
      },
      {
        text: '文昌主聪明好学，主有文采。',
        triggers: [{ shenshas: ['文昌'] }],
        fallbackKeywords: ['文昌', '聪明'],
      },
      {
        text: '禄神主食禄，主有官职俸禄。',
        triggers: [{ shenshas: ['禄神'] }],
        fallbackKeywords: ['禄神', '食禄'],
      },
      {
        text: '驿马主奔波迁移，主离乡背井。',
        triggers: [{ shenshas: ['驿马'] }],
        fallbackKeywords: ['驿马', '奔波'],
      },
      {
        text: '羊刃逢冲主血光，主刑伤之灾。',
        triggers: [{ shenshas: ['羊刃'], clashes: ['羊刃逢冲', '羊刃被冲'] }],
        risk: true,
      },
      {
        text: '亡神劫煞主官非口舌，主因事招祸。',
        triggers: [{ shenshas: ['亡神', '劫煞'] }],
        risk: true,
      },
      {
        text: '孤辰寡宿主孤独，主婚姻难成或丧偶独居。',
        triggers: [{ shenshas: ['孤辰', '寡宿'] }],
        risk: true,
      },
      {
        text: '旬空主落空无成，主求而不得。',
        triggers: [{ shenshas: ['旬空'] }],
        risk: true,
      },
    ],
    tags: ['神煞', '天乙', '文昌', '羊刃', '孤寡', '旬空'],
  },
  {
    id: 'lun-san-ming-tong-hui-da-yun-liu-nian',
    title: '论大运流年',
    type: 'lun',
    source: '《三命通会·论大运流年》',
    original: '大运看十年运势，流年看年度运势。大运走用神喜神则十年大吉，走忌神仇神则十年大凶。流年走用神喜神则一年吉庆，走忌神仇神则一年凶险。大运冲日柱则婚姻动荡，冲年柱则父母有灾，冲时柱则子女有灾。岁运并临主大变，太岁逢冲主凶险。',
    sentences: [
      {
        text: '大运走用神喜神则十年大吉，事业财运亨通。',
        triggers: [{ theme: ['大运流年'] }],
        fallbackKeywords: ['大运', '用神', '喜神'],
      },
      {
        text: '大运走忌神仇神则十年大凶，事业财运蹇滞。',
        triggers: [{ theme: ['大运流年'] }],
        risk: true,
        fallbackKeywords: ['大运', '忌神', '仇神'],
      },
      {
        text: '流年走用神喜神则一年吉庆，流年走忌神仇神则一年凶险。',
        triggers: [{ theme: ['大运流年'] }],
        fallbackKeywords: ['流年', '用神', '忌神'],
      },
      {
        text: '大运冲日柱主婚姻动荡，冲年柱主父母有灾，冲时柱主子女有灾。',
        triggers: [{ theme: ['大运流年'], clashes: ['大运冲日柱', '大运冲年柱', '大运冲时柱'] }],
        risk: true,
      },
      {
        text: '岁运并临主大变，太岁逢冲主凶险，主有大灾。',
        triggers: [{ theme: ['大运流年'], clashes: ['岁运并临', '太岁逢冲'] }],
        risk: true,
      },
      {
        text: '大运交接之年主变动，旧运已退新运初进，宜守不宜动。',
        triggers: [{ theme: ['大运流年'] }],
        fallbackKeywords: ['大运', '交接', '变动'],
      },
    ],
    tags: ['大运', '流年', '岁运', '太岁'],
  },
  {
    id: 'lun-san-ming-tong-hui-jian-kang-ji-e',
    title: '论健康疾厄',
    type: 'lun',
    source: '《三命通会·论疾厄》',
    original: '五行偏枯，主身体有偏。木主肝胆，火主心血，土主脾胃，金主肺大肠，水主肾膀胱。五行所缺之脏，先天薄弱；五行所旺之脏，过旺则病。羊刃逢冲主血光，三刑主刑伤，天罗地网主牢狱。日主太弱无扶，主先天体弱。',
    sentences: [
      {
        text: '五行偏枯，主身体有偏，五行所缺之脏先天薄弱。',
        triggers: [{ theme: ['健康'] }],
        fallbackKeywords: ['五行', '偏枯', '身体'],
      },
      {
        text: '木主肝胆，木旺则肝胆病，木衰则肝胆虚。',
        triggers: [{ theme: ['健康'], dayMasterWx: ['木'] }],
        fallbackKeywords: ['木', '肝胆'],
      },
      {
        text: '火主心血，火旺则心血病，火衰则心血虚。',
        triggers: [{ theme: ['健康'], dayMasterWx: ['火'] }],
        fallbackKeywords: ['火', '心血'],
      },
      {
        text: '土主脾胃，土旺则脾胃病，土衰则脾胃虚。',
        triggers: [{ theme: ['健康'], dayMasterWx: ['土'] }],
        fallbackKeywords: ['土', '脾胃'],
      },
      {
        text: '金主肺大肠，金旺则肺病，金衰则肺虚。',
        triggers: [{ theme: ['健康'], dayMasterWx: ['金'] }],
        fallbackKeywords: ['金', '肺'],
      },
      {
        text: '水主肾膀胱，水旺则肾病，水衰则肾虚。',
        triggers: [{ theme: ['健康'], dayMasterWx: ['水'] }],
        fallbackKeywords: ['水', '肾'],
      },
      {
        text: '羊刃逢冲主血光之灾，三刑主刑伤手术，天罗地网主牢狱之灾。',
        triggers: [{ theme: ['健康'], shenshas: ['羊刃'], clashes: ['三刑', '羊刃逢冲'] }],
        risk: true,
      },
      {
        text: '日主太弱无扶，主先天体弱，多病多灾。',
        triggers: [{ theme: ['健康'], riZhuStrength: ['身弱'] }],
        risk: true,
      },
    ],
    tags: ['健康', '五行', '脏腑', '羊刃', '三刑'],
  },
];
