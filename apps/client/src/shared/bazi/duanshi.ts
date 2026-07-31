/**
 * 子平八字模块 - 断事规则库
 *
 * 依据《渊海子平》《滴天髓》《三命通会》《穷通宝典》《子平真诠》通法，
 * 按主题分类整理铁口直断式断语模板。
 *
 * 设计原则：
 *   - 每条断语模板包含：触发条件（自然语言描述）+ 断语文本（带占位符）+ 出处
 *   - 占位符：{日主} / {日支} / {用神} / {忌神} / {格局} / {夫妻宫} 等
 *   - AI 应用流程：拿到命局数据 → 按主题筛选规则 → 对照触发条件 → 套用断语
 *
 * 主题分类：
 *   1. 婚姻（marriage）：夫妻宫/财官星/桃花/孤辰寡宿/羊刃
 *   2. 财运（wealth）：财星/食伤/比劫/财库
 *   3. 事业（career）：官杀/印星/食伤制杀/格局
 *   4. 健康（health）：五行偏枯/刑冲/羊刃/天罗地网
 *   5. 六亲（liuqin）：年柱父母/月柱兄弟/时柱子女/六亲星
 *   6. 大运流年（dayun）：用神喜忌/岁运冲合/太岁/羊刃逢冲

*/
import type { BaziChart, WuXing, ShiShen, PillarPosition, ClashEvent } from './types';
import { GAN_WUXING } from './constants';

export type DuanYuTheme = '婚姻' | '财运' | '事业' | '健康' | '六亲' | '大运流年';

export interface DuanYuRule {
  /** 规则 ID（主题前缀 + 序号） */
  id: string;
  /** 主题 */
  theme: DuanYuTheme;
  /** 触发条件（自然语言描述，AI 据此判断是否应用） */
  condition: string;
  /** 铁口直断断语（可带 {占位符}，AI 替换为实际数据） */
  verdict: string;
  /** 出处（经典命书名） */
  source: string;
  /** 适用性别（婚姻主题常用，缺省=通用） */
  applicable?: '男' | '女';
}

// ===== 1. 婚姻断语 =====

const MARRIAGE_RULES: DuanYuRule[] = [
  {
    id: 'marriage-01',
    theme: '婚姻',
    condition: '日支（夫妻宫）为忌神（与用神五行相克或冲克日主）',
    verdict: '夫妻宫坐忌神，主婚姻刑克，配偶多病灾或主离异。轻重看忌神旺衰：忌神得令则重克，失令则轻克。',
    source: '《渊海子平·论妻宫》',
  },
  {
    id: 'marriage-02',
    theme: '婚姻',
    condition: '日支被年/月/时支冲（如日支午被子冲）',
    verdict: '夫妻宫逢冲，婚姻动荡不安，主离异或丧偶。冲在年支则早婚不稳，冲在时支则晚婚亦破。',
    source: '《滴天髓·论夫妻》',
  },
  {
    id: 'marriage-03',
    theme: '婚姻',
    condition: '日支参与三刑（寅巳申/丑戌未/子卯）',
    verdict: '夫妻宫犯三刑，主刑克配偶，轻则口角冷战，重则离异丧偶。子卯刑主淫乱，寅巳申主血光，丑戌未主孤克。',
    source: '《三命通会·论三刑》',
  },
  {
    id: 'marriage-04',
    theme: '婚姻',
    applicable: '男',
    condition: '财星（正财/偏财）为用神且透干现于命局',
    verdict: '男命财星为用且透干，主妻贤财旺，婚姻美满。财星得令则妻家富裕，财星生旺则配偶多助。',
    source: '《渊海子平·论财星》',
  },
  {
    id: 'marriage-05',
    theme: '婚姻',
    applicable: '男',
    condition: '财星多透天干（≥2个）',
    verdict: '男命财星多透，主多妻之命，易外遇或重婚。若身弱财多，反主富屋贫人，求妻不得。',
    source: '《渊海子平·论财星》',
  },
  {
    id: 'marriage-06',
    theme: '婚姻',
    applicable: '男',
    condition: '命局无财星（天干地支藏干均无）',
    verdict: '男命无财星，主克妻或迟婚，姻缘薄如水。若大运走财星运则可补，否则一世孤独。',
    source: '《滴天髓·论夫妻》',
  },
  {
    id: 'marriage-07',
    theme: '婚姻',
    applicable: '女',
    condition: '官星（正官/七杀）为用神且透干现于命局',
    verdict: '女命官星为用且透干，主夫荣子贵，婚姻顺遂。官星得令则夫家显贵，官星生旺则夫主有成就。',
    source: '《渊海子平·论官星》',
  },
  {
    id: 'marriage-08',
    theme: '婚姻',
    applicable: '女',
    condition: '官星多透天干（正官+七杀同现或多见）',
    verdict: '女命官杀混杂，主多夫之命，易改嫁或外遇。若身弱官杀重，反主夫克妻，遭家庭暴力。',
    source: '《三命通会·论女命》',
  },
  {
    id: 'marriage-09',
    theme: '婚姻',
    applicable: '女',
    condition: '命局无官星（天干地支藏干均无）',
    verdict: '女命无官星，主克夫或迟婚，姻缘难成。若大运走官杀运则可补，否则一世守空房。',
    source: '《滴天髓·论夫妻》',
  },
  {
    id: 'marriage-10',
    theme: '婚姻',
    condition: '桃花（咸池）落日支或时支且带煞星',
    verdict: '日时带桃花煞，主因色招灾，男女皆主外遇风波。男命多贪恋风流，女命多招蜂引蝶。',
    source: '《三命通会·论桃花》',
  },
  {
    id: 'marriage-11',
    theme: '婚姻',
    condition: '孤辰寡宿并现于命局（年支起算）',
    verdict: '孤辰寡宿同现，主一生婚姻孤独。男命孤辰重则克妻，女命寡宿重则克夫。即使成婚亦形同陌路。',
    source: '《三命通会·论孤寡》',
  },
  {
    id: 'marriage-12',
    theme: '婚姻',
    condition: '八字纯阳（四柱天干地支均阳）或纯阴',
    verdict: '八字纯阳或纯阴，主婚姻不顺。纯阳则孤克配偶，纯阴则姻缘淡薄，须以中和大运补救方可成婚。',
    source: '《滴天髓·论阴阳》',
  },
  {
    id: 'marriage-13',
    theme: '婚姻',
    condition: '日支带羊刃（日干查帝旺地支，落在日支）',
    verdict: '夫妻宫坐羊刃，主配偶多病或血光，男女皆主刑克。羊刃逢冲则主大灾，须以官杀制之方可减凶。',
    source: '《渊海子平·论羊刃》',
  },
  {
    id: 'marriage-14',
    theme: '婚姻',
    condition: '日柱落旬空（日柱干支落入日柱所在旬的空亡）',
    verdict: '夫妻宫落空亡，主配偶缘薄，轻则聚少离多，重则无妻无夫。须以三合六合补救方可缓。',
    source: '《三命通会·论空亡》',
  },
  {
    id: 'marriage-15',
    theme: '婚姻',
    applicable: '男',
    condition: '比劫多见（≥2个）且财星衰弱',
    verdict: '男命比劫夺财，主妻被夺或外遇破家。比劫在月柱则兄弟夺妻，比劫在时柱则朋友夺妻。',
    source: '《渊海子平·论比劫》',
  },
];

// ===== 2. 财运断语 =====

const WEALTH_RULES: DuanYuRule[] = [
  {
    id: 'wealth-01',
    theme: '财运',
    condition: '财星为用神且透干现于月干或时干',
    verdict: '财星为用透干，主富裕之命。财在月干则青年发财，财在时干则晚景丰隆。一生财源不断，求财有道。',
    source: '《渊海子平·论财星》',
  },
  {
    id: 'wealth-02',
    theme: '财运',
    condition: '财星为忌神且旺相',
    verdict: '财星为忌且旺，主因财生灾，求财辛苦反招是非。财多身弱者富屋贫人，看似有钱实则负债累累。',
    source: '《滴天髓·论财》',
  },
  {
    id: 'wealth-03',
    theme: '财运',
    condition: '身弱财多（日主弱极，财星≥3处且旺）',
    verdict: '身弱财多，富屋贫人之命。一生经手钱财无数，但实际所得无几，求财反招病灾或口舌。',
    source: '《滴天髓·论财》',
  },
  {
    id: 'wealth-04',
    theme: '财运',
    condition: '身强财弱（日主强，财星≤1处且衰）',
    verdict: '身强财弱，求财有道但财源不广。须待食伤大运生财方可大发，否则一生小康而已。',
    source: '《渊海子平·论财星》',
  },
  {
    id: 'wealth-05',
    theme: '财运',
    condition: '命局无财星（天干地支藏干均无）',
    verdict: '命无财星，一生财来财去，难有大富。须待大运走财星运方可暂富，运过则财散。',
    source: '《滴天髓·论财》',
  },
  {
    id: 'wealth-06',
    theme: '财运',
    condition: '比劫多见（≥2个）且财星弱',
    verdict: '比劫夺财，主破财连连。一生财来则被夺，财聚则被分，须走官杀运制比劫方可守财。',
    source: '《渊海子平·论比劫》',
  },
  {
    id: 'wealth-07',
    theme: '财运',
    condition: '食伤生财（食神/伤官透干且生财星）',
    verdict: '食伤生财，求财有道，主以技艺或口才致富。食神生财则稳，伤官生财则险中求财。',
    source: '《子平真诠·论食伤》',
  },
  {
    id: 'wealth-08',
    theme: '财运',
    condition: '财库（辰戌丑未）逢冲（命局或大运冲财库）',
    verdict: '财库逢冲则发财，主发大财之机。库冲在命局则少年发财，库冲在大运则中年发财。但冲库过旺反主破库散财。',
    source: '《三命通会·论财库》',
  },
  {
    id: 'wealth-09',
    theme: '财运',
    condition: '财星合日主（正财/偏财与日主相合）',
    verdict: '财来就我，主财源主动上门，求财不费力。一生财源顺遂，无须苦求。',
    source: '《渊海子平·论财星》',
  },
  {
    id: 'wealth-10',
    theme: '财运',
    condition: '七杀配财（七杀格 + 财星生杀）',
    verdict: '财生杀旺，因权致富之命。主以权谋财，或因事业功名而致富，但须身强方可担，否则反因财杀致灾。',
    source: '《子平真诠·论七杀》',
  },
];

// ===== 3. 事业断语 =====

const CAREER_RULES: DuanYuRule[] = [
  {
    id: 'career-01',
    theme: '事业',
    condition: '官杀为用神且透干（正官/七杀在月干或时干）',
    verdict: '官杀为用透干，主事业有成，掌权之命。官在月干则青年得志，官在时干则晚景显达。',
    source: '《渊海子平·论官星》',
  },
  {
    id: 'career-02',
    theme: '事业',
    condition: '官杀为忌神且旺相',
    verdict: '官杀为忌且旺，主事业多阻，处处受制。官杀重则招官非口舌，七杀重则招小人暗害。',
    source: '《滴天髓·论官》',
  },
  {
    id: 'career-03',
    theme: '事业',
    condition: '命局无官杀（天干地支藏干均无）',
    verdict: '命无官杀，一生无权无职，宜商不宜官。若走官杀大运则可暂掌权，运过则失。',
    source: '《滴天髓·论官》',
  },
  {
    id: 'career-04',
    theme: '事业',
    condition: '食伤制杀（食神/伤官制七杀，七杀格专用）',
    verdict: '食伤制杀，威权之命。主以才略制小人，掌权有成。食神制杀则稳，伤官制杀则险中得权。',
    source: '《子平真诠·论七杀》',
  },
  {
    id: 'career-05',
    theme: '事业',
    condition: '印星护官（正印/偏印护正官，正官格专用）',
    verdict: '印护正官，权位稳固之命。主以学识资望护职权，仕途顺遂，不易被夺权。',
    source: '《子平真诠·论正官》',
  },
  {
    id: 'career-06',
    theme: '事业',
    condition: '七杀无制（七杀旺而无食伤制、无印化）',
    verdict: '七杀无制，主灾祸频生。轻则小人口舌，重则血光官非。须大运走食伤或印星方可减凶。',
    source: '《渊海子平·论七杀》',
  },
  {
    id: 'career-07',
    theme: '事业',
    condition: '正官格成立（月令本气透正官、无伤官破）',
    verdict: '正官格成，仕途顺遂之命。主一生仕途坦荡，重信誉守法纪，可至中等富贵。',
    source: '《子平真诠·论正官》',
  },
  {
    id: 'career-08',
    theme: '事业',
    condition: '七杀格成立（月令本气透七杀、有食伤制）',
    verdict: '七杀格成，武职发迹之命。主以军警武职起家，险中求贵，可至大富贵但多波折。',
    source: '《子平真诠·论七杀》',
  },
  {
    id: 'career-09',
    theme: '事业',
    condition: '财官相生（财生官、官星为用）',
    verdict: '财官相生，富贵双全之命。主以财助权，因富得贵，富贵两全，一生显达。',
    source: '《渊海子平·论财官》',
  },
  {
    id: 'career-10',
    theme: '事业',
    condition: '伤官见官（伤官与正官同现且无印化）',
    verdict: '伤官见官，官非口舌之灾。主因言辞得罪上司或官府，易遭贬谪或牢狱。须以印星化解方可。',
    source: '《渊海子平·论伤官》',
  },
];

// ===== 4. 健康断语 =====

const HEALTH_RULES: DuanYuRule[] = [
  {
    id: 'health-01',
    theme: '健康',
    condition: '命局五行偏枯（某五行极旺或极衰，超过3处同五行）',
    verdict: '五行偏枯主病。旺五行所主脏腑过盛致病，衰五行所主脏腑过虚致病，须以调候用神补偏救弊。',
    source: '《三命通会·论五行病》',
  },
  {
    id: 'health-02',
    theme: '健康',
    condition: '火旺无制（火≥3处且无水制）',
    verdict: '火旺无制，主心血眼目之疾。心火盛则心悸失眠，眼火盛则目赤眼病。须以水调候方可减病。',
    source: '《三命通会·论五行病》',
  },
  {
    id: 'health-03',
    theme: '健康',
    condition: '水旺无制（水≥3处且无土制）',
    verdict: '水旺无制，主肾泌尿之疾。肾水泛则腰膝酸软，下焦寒则生殖泌尿病。须以土制水方可减病。',
    source: '《三命通会·论五行病》',
  },
  {
    id: 'health-04',
    theme: '健康',
    condition: '木旺无制（木≥3处且无金制）',
    verdict: '木旺无制，主肝胆头颈之疾。肝木盛则头眩目赤，胆木盛则口苦胁痛。须以金克木方可减病。',
    source: '《三命通会·论五行病》',
  },
  {
    id: 'health-05',
    theme: '健康',
    condition: '金旺无制（金≥3处且无火制）',
    verdict: '金旺无制，主肺呼吸之疾。肺金盛则咳嗽气喘，皮金盛则皮肤干裂。须以火克金方可减病。',
    source: '《三命通会·论五行病》',
  },
  {
    id: 'health-06',
    theme: '健康',
    condition: '土旺无制（土≥3处且无木制）',
    verdict: '土旺无制，主脾胃之疾。脾土盛则腹胀积食，胃土盛则口臭胃病。须以木克土方可减病。',
    source: '《三命通会·论五行病》',
  },
  {
    id: 'health-07',
    theme: '健康',
    condition: '日主弱极（身弱评分<30）',
    verdict: '日主弱极，体弱多病之命。一生元气不足，易感外邪，须以印比大运扶身方可减病。',
    source: '《滴天髓·论日主》',
  },
  {
    id: 'health-08',
    theme: '健康',
    condition: '羊刃逢冲（命局羊刃地支被冲）',
    verdict: '羊刃逢冲，主血光之灾。轻则跌打损伤，重则刀伤车祸。男命多应自身，女命多应配偶。',
    source: '《渊海子平·论羊刃》',
  },
  {
    id: 'health-09',
    theme: '健康',
    condition: '三刑并临命局（寅巳申三刑或丑戌未三刑全）',
    verdict: '三刑全现，主伤残之灾。寅巳申主血光刀伤，丑戌未主孤克病厄。一生多病多伤，须以三合六合化解。',
    source: '《三命通会·论三刑》',
  },
  {
    id: 'health-10',
    theme: '健康',
    condition: '男命天罗（戌亥同现）或女命地网（辰戌同现）',
    verdict: '天罗地网主病灾官非。男命天罗则男病，女命地网则女病，须以三合或贵人化解方可减。',
    source: '《三命通会·论天罗地网》',
  },
];

// ===== 5. 六亲断语 =====

const LIUQIN_RULES: DuanYuRule[] = [
  {
    id: 'liuqin-01',
    theme: '六亲',
    condition: '年柱为用神（年柱干支生扶日主或为用神）',
    verdict: '年柱为用，主父母得力，祖上富裕。幼年得父母荫庇，根基稳固，一生起点高于常人。',
    source: '《渊海子平·论父母》',
  },
  {
    id: 'liuqin-02',
    theme: '六亲',
    condition: '年柱为忌神（年柱干支克泄日主或为忌神）',
    verdict: '年柱为忌，主父母缘薄，祖业无靠。幼年离父母或父母多病，须自立自强方可成家。',
    source: '《渊海子平·论父母》',
  },
  {
    id: 'liuqin-03',
    theme: '六亲',
    condition: '年柱被冲（月支冲年支或大运冲年柱）',
    verdict: '年柱逢冲，主早离父母或父母有灾。冲在月支则幼年离乡，冲在大运则中年父母亡故。',
    source: '《滴天髓·论六亲》',
  },
  {
    id: 'liuqin-04',
    theme: '六亲',
    condition: '月柱为用神（月柱干支生扶日主）',
    verdict: '月柱为用，主兄弟得力，同辈相助。一生多得兄弟朋友之助，事业有人扶持。',
    source: '《渊海子平·论兄弟》',
  },
  {
    id: 'liuqin-05',
    theme: '六亲',
    condition: '月柱为忌神（月柱干支克泄日主）',
    verdict: '月柱为忌，主兄弟不睦，同辈相害。一生多被兄弟朋友所累，事业多遭竞争阻挠。',
    source: '《渊海子平·论兄弟》',
  },
  {
    id: 'liuqin-06',
    theme: '六亲',
    condition: '印星（正印/偏印）为用神且现于命局',
    verdict: '印星为用，主母贤得力，学业有成。一生多得母亲荫庇，读书有成，学识过人。',
    source: '《子平真诠·论印》',
  },
  {
    id: 'liuqin-07',
    theme: '六亲',
    condition: '印星为忌神且旺相',
    verdict: '印星为忌且旺，主母克或母多病。印重则母严苛，子受压抑，学业虽成但性情孤僻。',
    source: '《滴天髓·论印》',
  },
  {
    id: 'liuqin-08',
    theme: '六亲',
    applicable: '男',
    condition: '财星为用神且现于命局（男命财星主父）',
    verdict: '男命财为用且现，主父得力，家业富裕。一生多得父亲荫庇，事业有父亲资助。',
    source: '《渊海子平·论财星》',
  },
  {
    id: 'liuqin-09',
    theme: '六亲',
    applicable: '男',
    condition: '财星为忌神且旺相（男命财星主父）',
    verdict: '男命财为忌且旺，主父克或父多病。一生与父缘薄，父亲早亡或多灾。',
    source: '《渊海子平·论财星》',
  },
  {
    id: 'liuqin-10',
    theme: '六亲',
    condition: '时柱为用神（时柱干支生扶日主）',
    verdict: '时柱为用，主子女孝顺且有为。晚景得子女奉养，儿孙满堂，晚年享福。',
    source: '《渊海子平·论子女》',
  },
  {
    id: 'liuqin-11',
    theme: '六亲',
    condition: '时柱为忌神（时柱干支克泄日主）',
    verdict: '时柱为忌，主子女不孝或无成。晚景不得子女力，子女多病或惹祸，须自立养老。',
    source: '《渊海子平·论子女》',
  },
  {
    id: 'liuqin-12',
    theme: '六亲',
    applicable: '男',
    condition: '食伤（食神/伤官）为用神且现于命局（男命食伤主子女）',
    verdict: '男命食伤为用且现，主子女有成，子贵子孝。子女有学识或技艺，可光耀门楣。',
    source: '《子平真诠·论食伤》',
  },
  {
    id: 'liuqin-13',
    theme: '六亲',
    applicable: '男',
    condition: '食伤为忌神且旺相（男命食伤主子女）',
    verdict: '男命食伤为忌且旺，主子女不肖或败家。子女多言懒做，或败光家产，须严加管教。',
    source: '《滴天髓·论食伤》',
  },
];

// ===== 6. 大运流年断语 =====

const DAYUN_RULES: DuanYuRule[] = [
  {
    id: 'dayun-01',
    theme: '大运流年',
    condition: '大运五行与用神相同（或相生用神）',
    verdict: '此运走用神，主十年大吉。事业有成、财源广进、婚姻顺遂、身体康健，可逢凶化吉。',
    source: '《滴天髓·论大运》',
  },
  {
    id: 'dayun-02',
    theme: '大运流年',
    condition: '大运五行与忌神相同（或生扶忌神）',
    verdict: '此运走忌神，主十年大凶。事业受阻、破财连连、婚姻刑克、病灾频生，须守不宜进。',
    source: '《滴天髓·论大运》',
  },
  {
    id: 'dayun-03',
    theme: '大运流年',
    condition: '大运冲日柱（大运地支冲日支或天克地冲日柱）',
    verdict: '大运冲日柱，主婚姻动荡之十年。轻则夫妻不和，重则离异丧偶。须以三合六合化解方可缓。',
    source: '《渊海子平·论大运》',
  },
  {
    id: 'dayun-04',
    theme: '大运流年',
    condition: '大运合日柱（大运与日柱天地合或地支六合）',
    verdict: '大运合日柱，主婚动之十年。单身者此运成婚，已婚者此运外遇，须看用神喜忌定吉凶。',
    source: '《渊海子平·论大运》',
  },
  {
    id: 'dayun-05',
    theme: '大运流年',
    condition: '大运冲年柱（大运地支冲年支或天克地冲年柱）',
    verdict: '大运冲年柱，主父母有灾之十年。轻则父母多病，重则父母亡故。须以三合或贵人化解。',
    source: '《渊海子平·论大运》',
  },
  {
    id: 'dayun-06',
    theme: '大运流年',
    condition: '大运冲时柱（大运地支冲时支或天克地冲时柱）',
    verdict: '大运冲时柱，主子女有灾之十年。轻则子女多病，重则子女亡故或离散。须以三合化解。',
    source: '《渊海子平·论大运》',
  },
  {
    id: 'dayun-07',
    theme: '大运流年',
    condition: '流年五行与用神相同（或相生用神）',
    verdict: '此年走用神，主一年吉庆。事业有进、财源顺遂、婚姻和美、身体安康，可谋事有成。',
    source: '《滴天髓·论流年》',
  },
  {
    id: 'dayun-08',
    theme: '大运流年',
    condition: '流年五行与忌神相同（或生扶忌神）',
    verdict: '此年走忌神，主一年凶险。事业有阻、破财招灾、婚姻生变、病灾临身，宜守不宜进。',
    source: '《滴天髓·论流年》',
  },
  {
    id: 'dayun-09',
    theme: '大运流年',
    condition: '岁运并临（流年干支与日柱干支相同）',
    verdict: '岁运并临，主大凶之灾。轻则口舌官非，重则病灾血光。须以三合六合或贵人化解方可减。',
    source: '《三命通会·论岁运》',
  },
  {
    id: 'dayun-10',
    theme: '大运流年',
    condition: '太岁冲年支（流年地支冲年柱地支）',
    verdict: '太岁冲年支，主犯太岁之年。父母有灾或自身病厄，宜守不宜动，忌远行嫁娶。',
    source: '《三命通会·论太岁》',
  },
  {
    id: 'dayun-11',
    theme: '大运流年',
    condition: '大运与命局天克地冲（大运干克日干、运支冲日支）',
    verdict: '大运天克地冲日柱，主大灾之十年。轻则家破人亡，重则自身亡故。须以三合或贵人化解方可缓。',
    source: '《滴天髓·论大运》',
  },
  {
    id: 'dayun-12',
    theme: '大运流年',
    condition: '大运羊刃逢冲（大运冲命局羊刃地支）',
    verdict: '大运冲羊刃，主血光之十年。轻则刀伤跌打，重则车祸大灾。男命多应自身，女命多应配偶。',
    source: '《渊海子平·论羊刃》',
  },
];

// ===== 全部断语索引 =====

export const ALL_RULES: DuanYuRule[] = [
  ...MARRIAGE_RULES,
  ...WEALTH_RULES,
  ...CAREER_RULES,
  ...HEALTH_RULES,
  ...LIUQIN_RULES,
  ...DAYUN_RULES,
];

/**
 * 按主题筛选断语规则
 * @param theme 主题名（婚姻/财运/事业/健康/六亲/大运流年）
 * @returns 该主题下所有断语规则
 */
export function getRulesByTheme(theme: DuanYuTheme): DuanYuRule[] {
  return ALL_RULES.filter((r) => r.theme === theme);
}

/**
 * 按性别筛选断语规则
 * @param gender 性别（'male' | 'female'）
 * @returns 适用该性别的所有断语规则（含通用规则）
 */
export function getRulesByGender(gender: 'male' | 'female'): DuanYuRule[] {
  const genderLabel = gender === 'male' ? '男' : '女';
  return ALL_RULES.filter((r) => !r.applicable || r.applicable === genderLabel);
}

/**
 * 按主题+性别双筛选断语规则
 */
export function getRules(
  theme: DuanYuTheme,
  gender?: 'male' | 'female',
): DuanYuRule[] {
  const genderLabel = gender === 'male' ? '男' : gender === 'female' ? '女' : undefined;
  return ALL_RULES.filter(
    (r) => r.theme === theme && (!genderLabel || !r.applicable || r.applicable === genderLabel),
  );
}

/** 所有主题列表（按顺序） */
export const ALL_THEMES: DuanYuTheme[] = ['婚姻', '财运', '事业', '健康', '六亲', '大运流年'];

// ===== 结构化断语匹配引擎 =====

/** 匹配结果 */
export interface MatchedDuanYu {
  rule: DuanYuRule;
  verdict: string;       // 填充占位符后的断语
  matchDetail: string;   // 匹配依据（如"日支午被子冲：年柱子→日支午"）
}

/** 十神在四柱天干中的位置 */
function getGanShiShen(chart: BaziChart): Record<PillarPosition, ShiShen> {
  return {
    year: chart.pillars.year.ganShiShen,
    month: chart.pillars.month.ganShiShen,
    day: '日主' as ShiShen,
    time: chart.pillars.time.ganShiShen,
  };
}

/** 所有天干列表（含日主） */
function allGans(chart: BaziChart): { gan: string; pillar: PillarPosition; shiShen: ShiShen }[] {
  const ps = chart.pillars;
  return [
    { gan: ps.year.gan, pillar: 'year', shiShen: ps.year.ganShiShen },
    { gan: ps.month.gan, pillar: 'month', shiShen: ps.month.ganShiShen },
    { gan: ps.day.gan, pillar: 'day', shiShen: '日主' },
    { gan: ps.time.gan, pillar: 'time', shiShen: ps.time.ganShiShen },
  ];
}

/** 所有地支列表 */
function allZhis(chart: BaziChart): { zhi: string; pillar: PillarPosition }[] {
  const ps = chart.pillars;
  return [
    { zhi: ps.year.zhi, pillar: 'year' },
    { zhi: ps.month.zhi, pillar: 'month' },
    { zhi: ps.day.zhi, pillar: 'day' },
    { zhi: ps.time.zhi, pillar: 'time' },
  ];
}

/** 所有藏干列表（含对应的十神和柱位） */
function allHideGans(chart: BaziChart): { gan: string; shiShen: ShiShen; pillar: PillarPosition }[] {
  const result: { gan: string; shiShen: ShiShen; pillar: PillarPosition }[] = [];
  const ps = chart.pillars;
  for (const pos of ['year', 'month', 'day', 'time'] as PillarPosition[]) {
    const p = ps[pos];
    for (let i = 0; i < p.hideGan.length; i++) {
      result.push({ gan: p.hideGan[i], shiShen: p.hideGanShiShen[i], pillar: pos });
    }
  }
  return result;
}

/** 统计某种十神在天干中出现的次数（含日主） */
function countShiShenInGan(chart: BaziChart, roles: ShiShen[]): number {
  return allGans(chart).filter(g => roles.includes(g.shiShen)).length;
}

/** 统计某种十神在所有位置（天干+藏干）出现的次数 */
function countShiShenAnywhere(chart: BaziChart, roles: ShiShen[]): number {
  const ganCount = allGans(chart).filter(g => roles.includes(g.shiShen)).length;
  const hideCount = allHideGans(chart).filter(h => roles.includes(h.shiShen)).length;
  return ganCount + hideCount;
}

/** 判断某个五行是否为用神或喜神 */
function isYongOrXi(chart: BaziChart, wx: WuXing): boolean {
  const ys = chart.yongShen;
  if (!ys) return false;
  return ys.yongShen === wx || ys.xiShen === wx;
}

/** 判断某个五行是否为忌神或仇神 */
function isJiOrChou(chart: BaziChart, wx: WuXing): boolean {
  const ys = chart.yongShen;
  if (!ys) return false;
  return ys.jiShen === wx || ys.chouShen === wx;
}

/** 判断日支是否为忌神（地支五行是忌神） */
function isDayZhiJiShen(chart: BaziChart): boolean {
  return isJiOrChou(chart, chart.pillars.day.zhiWuXing);
}

/** 获取日柱参与的所有冲突事件 */
function getDayClashes(chart: BaziChart): ClashEvent[] {
  return (chart.clashes?.events ?? []).filter(e => e.involvesDayPillar);
}

/** 日支是否被冲（六冲涉及日支） */
function isDayZhiChonged(chart: BaziChart): boolean {
  return getDayClashes(chart).some(e => e.type === 'liuChong');
}

/** 日支是否参与三刑 */
function isDayZhiSanXing(chart: BaziChart): boolean {
  return getDayClashes(chart).some(e => e.type === 'sanXing');
}

/** 日支是否参与子卯刑 */
function isDayZhiZiMaoXing(chart: BaziChart): boolean {
  return getDayClashes(chart).some(e => e.type === 'ziMaoXing');
}

/** 检查是否有神煞匹配 */
function hasShenSha(chart: BaziChart, name: string, pillar?: PillarPosition): boolean {
  return chart.shenShas.some(s => s.name === name && (!pillar || s.pillar === pillar));
}

/** 统计五行（四柱天干+地支共8位，隐藏干不计） */
function countWuXing8(chart: BaziChart): Record<WuXing, number> {
  const result: Record<WuXing, number> = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 };
  for (const g of allGans(chart)) {
    const wx = GAN_WUXING[g.gan] as WuXing;
    if (wx) result[wx]++;
  }
  for (const z of allZhis(chart)) {
    const wx = chart.pillars[z.pillar].zhiWuXing;
    result[wx]++;
  }
  return result;
}

/** 八字纯阳检查 */
function isAllYang(chart: BaziChart): boolean {
  return allGans(chart).every(g => g.gan === '甲' || g.gan === '丙' || g.gan === '戊' || g.gan === '庚' || g.gan === '壬')
    && allZhis(chart).every(z => ['子', '寅', '辰', '午', '申', '戌'].includes(z.zhi));
}

/** 八字纯阴检查 */
function isAllYin(chart: BaziChart): boolean {
  return allGans(chart).every(g => g.gan === '乙' || g.gan === '丁' || g.gan === '己' || g.gan === '辛' || g.gan === '癸')
    && allZhis(chart).every(z => ['丑', '卯', '巳', '未', '酉', '亥'].includes(z.zhi));
}

/** 日支带羊刃（日干查帝旺地支落在日支） */
function isDayZhiYangRen(chart: BaziChart): boolean {
  const diWangMap: Record<string, string> = {
    甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午',
    己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥',
  };
  return diWangMap[chart.dayMaster] === chart.pillars.day.zhi;
}

/** 日柱落旬空（日柱干支在日柱所在旬的旬空） */
function isDayZhuXunKong(chart: BaziChart): boolean {
  return chart.shenShas.some(s => s.name === '旬空' && s.pillar === 'day');
}

/** 当前大运用神检查 */
function isCurrentDaYunYongShen(chart: BaziChart): boolean {
  const dy = chart.daYuns[chart.currentDaYunIndex];
  if (!dy || !dy.ganWuXing || !chart.yongShen) return false;
  return isYongOrXi(chart, dy.ganWuXing) || isYongOrXi(chart, dy.zhiWuXing!);
}

/** 当前大运忌神检查 */
function isCurrentDaYunJiShen(chart: BaziChart): boolean {
  const dy = chart.daYuns[chart.currentDaYunIndex];
  if (!dy || !dy.ganWuXing || !chart.yongShen) return false;
  return isJiOrChou(chart, dy.ganWuXing) || isJiOrChou(chart, dy.zhiWuXing!);
}

/** 当前流年用神/忌神检查 */
function isCurrentLiuNianYongShen(chart: BaziChart): boolean {
  const ln = chart.currentLiuNian;
  if (!ln || !chart.yongShen) return false;
  return isYongOrXi(chart, ln.ganWuXing) || isYongOrXi(chart, ln.zhiWuXing);
}

function isCurrentLiuNianJiShen(chart: BaziChart): boolean {
  const ln = chart.currentLiuNian;
  if (!ln || !chart.yongShen) return false;
  return isJiOrChou(chart, ln.ganWuXing) || isJiOrChou(chart, ln.zhiWuXing);
}

/** 大运冲日柱 */
function isDaYunChongDay(chart: BaziChart): boolean {
  return (chart.clashes?.events ?? []).some(e => e.type === 'daYunChong' && e.involvesDayPillar);
}

/** 大运合日柱 */
function isDaYunHeDay(chart: BaziChart): boolean {
  const dy = chart.daYuns[chart.currentDaYunIndex];
  if (!dy || !dy.zhi) return false;
  const dayZhi = chart.pillars.day.zhi;
  const liuHeMap: Record<string, string> = {
    子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯',
    辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
  };
  return liuHeMap[dy.zhi] === dayZhi;
}

/** 大运冲年柱 */
function isDaYunChongYear(chart: BaziChart): boolean {
  return (chart.clashes?.events ?? []).some(e => e.type === 'daYunChong' && e.pillars.includes('year'));
}

/** 大运冲时柱 */
function isDaYunChongTime(chart: BaziChart): boolean {
  return (chart.clashes?.events ?? []).some(e => e.type === 'daYunChong' && e.pillars.includes('time'));
}

/** 岁运并临 */
function isSuiYunBingLin(chart: BaziChart): boolean {
  return (chart.clashes?.events ?? []).some(e => e.type === 'suiYunBingLin');
}

/** 太岁冲年支 */
function isTaiSuiChongNian(chart: BaziChart): boolean {
  return (chart.clashes?.events ?? []).some(e => e.type === 'taiSuiChong');
}

/** 大运羊刃逢冲 */
function isDaYunYangRenChong(chart: BaziChart): boolean {
  return (chart.clashes?.events ?? []).some(e => e.type === 'yangRenChong');
}

/** 大运天克地冲日柱 */
function isDaYunTianKeDiChong(chart: BaziChart): boolean {
  return (chart.clashes?.events ?? []).some(
    e => e.type === 'daYunChong' && e.involvesDayPillar && e.severity === 'serious',
  );
}

/** 获取日主强弱 */
function getStrength(chart: BaziChart): string {
  return chart.yongShen?.riZhuStrength ?? '中和';
}

/**
 * 结构化断语匹配引擎
 *
 * 根据 BaziChart 的实际数据，对每条断语模板的触发条件进行确定性检测，
 * 返回匹配的断语列表（占位符已填充）。替代 AI 手动解读，确保一致性。
 */
export function matchRules(
  chart: BaziChart,
  theme: DuanYuTheme,
  gender?: 'male' | 'female',
): MatchedDuanYu[] {
  const rules = getRules(theme, gender);
  const results: MatchedDuanYu[] = [];

  // 预计算共用数据
  const ganShiShen = getGanShiShen(chart);
  const wxCounts = countWuXing8(chart);
  const strength = getStrength(chart);

  for (const rule of rules) {
    const match = checkRule(rule, chart, { ganShiShen, wxCounts, strength, gender });
    if (match) {
      results.push({
        rule,
        verdict: match.verdict,
        matchDetail: match.detail,
      });
    }
  }
  return results;
}

interface RuleCheckContext {
  ganShiShen: Record<PillarPosition, ShiShen>;
  wxCounts: Record<WuXing, number>;
  strength: string;
  gender?: 'male' | 'female';
}

function checkRule(
  rule: DuanYuRule,
  chart: BaziChart,
  ctx: RuleCheckContext,
): { verdict: string; detail: string } | null {
  const id = rule.id;
  const gender = ctx.gender;

  // ===== 婚姻 (marriage-01 ~ marriage-15) =====
  if (id === 'marriage-01') {
    if (isDayZhiJiShen(chart)) {
      return {
        verdict: rule.verdict.replace('{日支}', chart.pillars.day.zhi),
        detail: `日支${chart.pillars.day.zhi}五行${chart.pillars.day.zhiWuXing}为忌神`,
      };
    }
  }
  if (id === 'marriage-02') {
    if (isDayZhiChonged(chart)) {
      const clash = getDayClashes(chart).find(e => e.type === 'liuChong');
      return {
        verdict: rule.verdict,
        detail: `日支${chart.pillars.day.zhi}被冲：${clash?.label ?? '六冲'}`,
      };
    }
  }
  if (id === 'marriage-03') {
    if (isDayZhiSanXing(chart) || isDayZhiZiMaoXing(chart)) {
      const clash = getDayClashes(chart).find(e => e.type === 'sanXing' || e.type === 'ziMaoXing');
      return {
        verdict: rule.verdict,
        detail: `日支${chart.pillars.day.zhi}犯三刑：${clash?.label ?? ''}`,
      };
    }
  }
  if (id === 'marriage-04') {
    // 男命财星为用且透干
    if (rule.applicable === '男' && gender !== 'female') {
      const cai = allGans(chart).find(g => (g.shiShen === '正财' || g.shiShen === '偏财') && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing));
      if (cai) {
        return {
          verdict: rule.verdict.replace('{财星}', cai.shiShen),
          detail: `${cai.shiShen}透于${cai.pillar}柱天干${cai.gan}，五行${GAN_WUXING[cai.gan]}为用神`,
        };
      }
    }
  }
  if (id === 'marriage-05') {
    // 男命财星多透天干≥2
    if (rule.applicable === '男' && gender !== 'female') {
      const caiCount = countShiShenInGan(chart, ['正财', '偏财']);
      if (caiCount >= 2) {
        return {
          verdict: rule.verdict,
          detail: `天干财星${caiCount}个`,
        };
      }
    }
  }
  if (id === 'marriage-06') {
    // 男命无财星
    if (rule.applicable === '男' && gender !== 'female') {
      if (countShiShenAnywhere(chart, ['正财', '偏财']) === 0) {
        return { verdict: rule.verdict, detail: '天干地支藏干均无财星' };
      }
    }
  }
  if (id === 'marriage-07') {
    // 女命官星为用且透干
    if (rule.applicable === '女' && gender !== 'male') {
      const guan = allGans(chart).find(g => (g.shiShen === '正官' || g.shiShen === '七杀') && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing));
      if (guan) {
        return {
          verdict: rule.verdict.replace('{官星}', guan.shiShen),
          detail: `${guan.shiShen}透于${guan.pillar}柱天干${guan.gan}，五行${GAN_WUXING[guan.gan]}为用神`,
        };
      }
    }
  }
  if (id === 'marriage-08') {
    // 女命官杀混杂
    if (rule.applicable === '女' && gender !== 'male') {
      const hasZhengGuan = allGans(chart).some(g => g.shiShen === '正官');
      const hasQiSha = allGans(chart).some(g => g.shiShen === '七杀');
      if (hasZhengGuan && hasQiSha) {
        return { verdict: rule.verdict, detail: '天干正官与七杀同现，官杀混杂' };
      }
    }
  }
  if (id === 'marriage-09') {
    // 女命无官星
    if (rule.applicable === '女' && gender !== 'male') {
      if (countShiShenAnywhere(chart, ['正官', '七杀']) === 0) {
        return { verdict: rule.verdict, detail: '天干地支藏干均无官星' };
      }
    }
  }
  if (id === 'marriage-10') {
    // 桃花落日支或时支且带煞星
    const hasPeach = hasShenSha(chart, '桃花', 'day') || hasShenSha(chart, '桃花', 'time');
    const hasXiongSha = chart.shenShas.some(s => s.category === 'xiongsha' && (s.pillar === 'day' || s.pillar === 'time'));
    if (hasPeach && hasXiongSha) {
      return { verdict: rule.verdict, detail: '桃花在日/时柱且带凶煞' };
    }
  }
  if (id === 'marriage-11') {
    // 孤辰寡宿同现
    if (hasShenSha(chart, '孤辰') && hasShenSha(chart, '寡宿')) {
      return { verdict: rule.verdict, detail: '孤辰与寡宿同现于命局' };
    }
  }
  if (id === 'marriage-12') {
    // 纯阳或纯阴
    if (isAllYang(chart)) {
      return { verdict: rule.verdict, detail: '四柱天干地支全为阳' };
    }
    if (isAllYin(chart)) {
      return { verdict: rule.verdict, detail: '四柱天干地支全为阴' };
    }
  }
  if (id === 'marriage-13') {
    // 日支带羊刃
    if (isDayZhiYangRen(chart)) {
      return {
        verdict: rule.verdict,
        detail: `日干${chart.dayMaster}帝旺在${chart.pillars.day.zhi}，夫妻宫坐羊刃`,
      };
    }
  }
  if (id === 'marriage-14') {
    if (isDayZhuXunKong(chart)) {
      return { verdict: rule.verdict, detail: `日柱${chart.pillars.day.ganZhi}落旬空` };
    }
  }
  if (id === 'marriage-15') {
    // 男命比劫夺财
    if (rule.applicable === '男' && gender !== 'female') {
      const bijianCount = countShiShenInGan(chart, ['比肩', '劫财']);
      const caiCount = countShiShenAnywhere(chart, ['正财', '偏财']);
      if (bijianCount >= 2 && caiCount <= 1) {
        return { verdict: rule.verdict, detail: `天干比劫${bijianCount}个，财星${caiCount}处` };
      }
    }
  }

  // ===== 财运 (wealth-01 ~ wealth-10) =====
  if (id === 'wealth-01') {
    // 财星为用且透于月干或时干
    const cai = allGans(chart).find(
      g => (g.shiShen === '正财' || g.shiShen === '偏财')
        && (g.pillar === 'month' || g.pillar === 'time')
        && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing),
    );
    if (cai) {
      return {
        verdict: rule.verdict.replace('{财星}', cai.shiShen),
        detail: `${cai.shiShen}透于${cai.pillar}柱天干${cai.gan}，为用神`,
      };
    }
  }
  if (id === 'wealth-02') {
    // 财星为忌且旺相
    const caiCount = countShiShenAnywhere(chart, ['正财', '偏财']);
    const caiJi = allGans(chart).some(g => (g.shiShen === '正财' || g.shiShen === '偏财') && isJiOrChou(chart, GAN_WUXING[g.gan] as WuXing));
    if (caiJi && caiCount >= 2) {
      return { verdict: rule.verdict, detail: `财星为忌神，${caiCount}处` };
    }
  }
  if (id === 'wealth-03') {
    // 身弱财多
    const caiCount = countShiShenAnywhere(chart, ['正财', '偏财']);
    if ((ctx.strength === '身弱' || ctx.strength === '偏弱') && caiCount >= 3) {
      return { verdict: rule.verdict, detail: `日主${ctx.strength}，财星${caiCount}处` };
    }
  }
  if (id === 'wealth-04') {
    // 身强财弱
    const caiCount = countShiShenAnywhere(chart, ['正财', '偏财']);
    if ((ctx.strength === '身强' || ctx.strength === '偏强') && caiCount <= 1) {
      return { verdict: rule.verdict, detail: `日主${ctx.strength}，财星仅${caiCount}处` };
    }
  }
  if (id === 'wealth-05') {
    if (countShiShenAnywhere(chart, ['正财', '偏财']) === 0) {
      return { verdict: rule.verdict, detail: '天干地支藏干均无财星' };
    }
  }
  if (id === 'wealth-06') {
    const bijianCount = countShiShenInGan(chart, ['比肩', '劫财']);
    const caiCount = countShiShenAnywhere(chart, ['正财', '偏财']);
    if (bijianCount >= 2 && caiCount <= 1) {
      return { verdict: rule.verdict, detail: `天干比劫${bijianCount}个，财星弱` };
    }
  }
  if (id === 'wealth-07') {
    // 食伤生财
    const hasShiShang = allGans(chart).some(g => g.shiShen === '食神' || g.shiShen === '伤官');
    const hasCai = allGans(chart).some(g => g.shiShen === '正财' || g.shiShen === '偏财');
    if (hasShiShang && hasCai) {
      return { verdict: rule.verdict, detail: '天干食伤与财星同现，食伤生财格' };
    }
  }
  if (id === 'wealth-08') {
    // 财库逢冲（辰戌丑未为财库，被冲）
    const caiWx = chart.yongShen ? (isYongOrXi(chart, '金') ? '金' : isYongOrXi(chart, '木') ? '木' : isYongOrXi(chart, '水') ? '水' : isYongOrXi(chart, '火') ? '火' : '土') : null;
    if (caiWx) {
      const kuMap: Record<string, Record<string, string>> = {
        金: { 丑: '金库', 未: '金库' },
        木: { 未: '木库', 辰: '木库' },
        水: { 辰: '水库', 戌: '水库' },
        火: { 戌: '火库', 丑: '火库' },
        土: { 辰: '土库', 戌: '土库', 丑: '土库', 未: '土库' },
      };
      const kuZhis = kuMap[caiWx] ?? {};
      const hasKuClash = (chart.clashes?.events ?? []).some(
        e => e.type === 'liuChong' && e.branches.some(b => b in kuZhis),
      );
      if (hasKuClash) {
        return { verdict: rule.verdict, detail: `财库逢冲，${caiWx}财库` };
      }
    }
  }
  if (id === 'wealth-09') {
    // 财星合日主（天干五合）
    const heMap: Record<string, string> = {
      甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊',
    };
    const dayGan = chart.dayMaster;
    const heGan = heMap[dayGan];
    if (heGan) {
      const caiHe = allGans(chart).find(g => g.gan === heGan && (g.shiShen === '正财' || g.shiShen === '偏财'));
      if (caiHe) {
        return { verdict: rule.verdict, detail: `日主${dayGan}与${caiHe.shiShen}${heGan}相合，财来就我` };
      }
    }
  }
  if (id === 'wealth-10') {
    // 七杀配财
    const hasQiSha = allGans(chart).some(g => g.shiShen === '七杀');
    const hasCai = allGans(chart).some(g => g.shiShen === '正财' || g.shiShen === '偏财');
    const isQiShaGe = chart.geju?.primary === '七杀格';
    if (hasQiSha && hasCai && isQiShaGe) {
      return { verdict: rule.verdict, detail: '七杀格成，财星生杀' };
    }
  }

  // ===== 事业 (career-01 ~ career-10) =====
  if (id === 'career-01') {
    const guan = allGans(chart).find(
      g => (g.shiShen === '正官' || g.shiShen === '七杀')
        && (g.pillar === 'month' || g.pillar === 'time')
        && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing),
    );
    if (guan) {
      return {
        verdict: rule.verdict.replace('{官杀}', guan.shiShen),
        detail: `${guan.shiShen}透于${guan.pillar}柱天干${guan.gan}，为用神`,
      };
    }
  }
  if (id === 'career-02') {
    const guanCount = countShiShenAnywhere(chart, ['正官', '七杀']);
    const guanJi = allGans(chart).some(g => (g.shiShen === '正官' || g.shiShen === '七杀') && isJiOrChou(chart, GAN_WUXING[g.gan] as WuXing));
    if (guanJi && guanCount >= 2) {
      return { verdict: rule.verdict, detail: `官杀为忌神，${guanCount}处` };
    }
  }
  if (id === 'career-03') {
    if (countShiShenAnywhere(chart, ['正官', '七杀']) === 0) {
      return { verdict: rule.verdict, detail: '天干地支藏干均无官杀' };
    }
  }
  if (id === 'career-04') {
    const hasSha = allGans(chart).some(g => g.shiShen === '七杀');
    const hasShiShang = allGans(chart).some(g => g.shiShen === '食神' || g.shiShen === '伤官');
    if (hasSha && hasShiShang) {
      return { verdict: rule.verdict, detail: '七杀格，食伤制杀' };
    }
  }
  if (id === 'career-05') {
    const hasGuan = allGans(chart).some(g => g.shiShen === '正官');
    const hasYin = allGans(chart).some(g => g.shiShen === '正印' || g.shiShen === '偏印');
    if (hasGuan && hasYin) {
      return { verdict: rule.verdict, detail: '正官格，印星护官' };
    }
  }
  if (id === 'career-06') {
    const hasQiSha = allGans(chart).some(g => g.shiShen === '七杀');
    const hasShiShang = allGans(chart).some(g => g.shiShen === '食神' || g.shiShen === '伤官');
    const hasYin = allGans(chart).some(g => g.shiShen === '正印' || g.shiShen === '偏印');
    if (hasQiSha && !hasShiShang && !hasYin) {
      return { verdict: rule.verdict, detail: '七杀旺而无食伤制、无印化' };
    }
  }
  if (id === 'career-07') {
    if (chart.geju?.primary === '正官格') {
      return { verdict: rule.verdict, detail: chart.geju.reason };
    }
  }
  if (id === 'career-08') {
    if (chart.geju?.primary === '七杀格') {
      return { verdict: rule.verdict, detail: chart.geju.reason };
    }
  }
  if (id === 'career-09') {
    const hasCai = allGans(chart).some(g => g.shiShen === '正财' || g.shiShen === '偏财');
    const hasGuan = allGans(chart).some(g => (g.shiShen === '正官' || g.shiShen === '七杀') && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing));
    if (hasCai && hasGuan) {
      return { verdict: rule.verdict, detail: '天干财官相生，官星为用' };
    }
  }
  if (id === 'career-10') {
    const hasShangguan = allGans(chart).some(g => g.shiShen === '伤官');
    const hasZhengGuan = allGans(chart).some(g => g.shiShen === '正官');
    const hasYin = allGans(chart).some(g => g.shiShen === '正印' || g.shiShen === '偏印');
    if (hasShangguan && hasZhengGuan && !hasYin) {
      return { verdict: rule.verdict, detail: '伤官与正官同现，无印星化解' };
    }
  }

  // ===== 健康 (health-01 ~ health-10) =====
  if (id === 'health-01') {
    const maxWx = Math.max(...Object.values(ctx.wxCounts));
    if (maxWx >= 3) {
      const extremeWx = (Object.entries(ctx.wxCounts) as [WuXing, number][]).find(([, c]) => c >= 3);
      return { verdict: rule.verdict, detail: `${extremeWx![0]}${extremeWx![1]}处，旺极` };
    }
  }
  if (id.startsWith('health-0') && id !== 'health-01' && id !== 'health-07') {
    // health-02: 火旺≥3且无水
    if (id === 'health-02' && ctx.wxCounts['火'] >= 3 && ctx.wxCounts['水'] === 0) {
      return { verdict: rule.verdict, detail: `火${ctx.wxCounts['火']}处，水${ctx.wxCounts['水']}处` };
    }
    if (id === 'health-03' && ctx.wxCounts['水'] >= 3 && ctx.wxCounts['土'] === 0) {
      return { verdict: rule.verdict, detail: `水${ctx.wxCounts['水']}处，土${ctx.wxCounts['土']}处` };
    }
    if (id === 'health-04' && ctx.wxCounts['木'] >= 3 && ctx.wxCounts['金'] === 0) {
      return { verdict: rule.verdict, detail: `木${ctx.wxCounts['木']}处，金${ctx.wxCounts['金']}处` };
    }
    if (id === 'health-05' && ctx.wxCounts['金'] >= 3 && ctx.wxCounts['火'] === 0) {
      return { verdict: rule.verdict, detail: `金${ctx.wxCounts['金']}处，火${ctx.wxCounts['火']}处` };
    }
    if (id === 'health-06' && ctx.wxCounts['土'] >= 3 && ctx.wxCounts['木'] === 0) {
      return { verdict: rule.verdict, detail: `土${ctx.wxCounts['土']}处，木${ctx.wxCounts['木']}处` };
    }
  }
  if (id === 'health-07') {
    if (ctx.strength === '身弱') {
      return { verdict: rule.verdict, detail: `日主${ctx.strength}` };
    }
  }
  if (id === 'health-08') {
    if (isDaYunYangRenChong(chart)) {
      return { verdict: rule.verdict, detail: '大运冲羊刃' };
    }
  }
  if (id === 'health-09') {
    const hasSanXing = (chart.clashes?.events ?? []).some(e => e.type === 'sanXing');
    if (hasSanXing) {
      return { verdict: rule.verdict, detail: '三刑全现于命局' };
    }
  }
  if (id === 'health-10') {
    // 男命戌亥同现或女命辰戌同现
    if (gender === 'male') {
      const hasXuHai = allZhis(chart).some(z => z.zhi === '戌') && allZhis(chart).some(z => z.zhi === '亥');
      if (hasXuHai) {
        return { verdict: rule.verdict, detail: '男命戌亥同现，犯天罗' };
      }
    }
    if (gender === 'female') {
      const hasChenXu = allZhis(chart).some(z => z.zhi === '辰') && allZhis(chart).some(z => z.zhi === '戌');
      if (hasChenXu) {
        return { verdict: rule.verdict, detail: '女命辰戌同现，犯地网' };
      }
    }
  }

  // ===== 六亲 (liuqin-01 ~ liuqin-13) =====
  if (id === 'liuqin-01') {
    if (isYongOrXi(chart, chart.pillars.year.ganWuXing)) {
      return { verdict: rule.verdict, detail: `年柱${chart.pillars.year.ganZhi}为用神` };
    }
  }
  if (id === 'liuqin-02') {
    if (isJiOrChou(chart, chart.pillars.year.ganWuXing)) {
      return { verdict: rule.verdict, detail: `年柱${chart.pillars.year.ganZhi}为忌神` };
    }
  }
  if (id === 'liuqin-03') {
    if (isDaYunChongYear(chart)) {
      return { verdict: rule.verdict, detail: '年柱逢冲' };
    }
  }
  if (id === 'liuqin-04') {
    if (isYongOrXi(chart, chart.pillars.month.ganWuXing)) {
      return { verdict: rule.verdict, detail: `月柱${chart.pillars.month.ganZhi}为用神` };
    }
  }
  if (id === 'liuqin-05') {
    if (isJiOrChou(chart, chart.pillars.month.ganWuXing)) {
      return { verdict: rule.verdict, detail: `月柱${chart.pillars.month.ganZhi}为忌神` };
    }
  }
  if (id === 'liuqin-06') {
    const yin = allGans(chart).find(g => (g.shiShen === '正印' || g.shiShen === '偏印') && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing));
    if (yin) {
      return { verdict: rule.verdict, detail: `${yin.shiShen}透于${yin.pillar}柱，为用神` };
    }
  }
  if (id === 'liuqin-07') {
    const yinCount = countShiShenAnywhere(chart, ['正印', '偏印']);
    const yinJi = allGans(chart).some(g => (g.shiShen === '正印' || g.shiShen === '偏印') && isJiOrChou(chart, GAN_WUXING[g.gan] as WuXing));
    if (yinJi && yinCount >= 2) {
      return { verdict: rule.verdict, detail: `印星为忌，${yinCount}处` };
    }
  }
  if (id === 'liuqin-08') {
    if (rule.applicable === '男' && gender !== 'female') {
      const cai = allGans(chart).find(g => (g.shiShen === '正财' || g.shiShen === '偏财') && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing));
      if (cai) {
        return { verdict: rule.verdict, detail: `男命${cai.shiShen}透于${cai.pillar}柱，为用神` };
      }
    }
  }
  if (id === 'liuqin-09') {
    if (rule.applicable === '男' && gender !== 'female') {
      const caiCount = countShiShenAnywhere(chart, ['正财', '偏财']);
      const caiJi = allGans(chart).some(g => (g.shiShen === '正财' || g.shiShen === '偏财') && isJiOrChou(chart, GAN_WUXING[g.gan] as WuXing));
      if (caiJi && caiCount >= 2) {
        return { verdict: rule.verdict, detail: `男命财星为忌，${caiCount}处` };
      }
    }
  }
  if (id === 'liuqin-10') {
    if (isYongOrXi(chart, chart.pillars.time.ganWuXing)) {
      return { verdict: rule.verdict, detail: `时柱${chart.pillars.time.ganZhi}为用神` };
    }
  }
  if (id === 'liuqin-11') {
    if (isJiOrChou(chart, chart.pillars.time.ganWuXing)) {
      return { verdict: rule.verdict, detail: `时柱${chart.pillars.time.ganZhi}为忌神` };
    }
  }
  if (id === 'liuqin-12') {
    if (rule.applicable === '男' && gender !== 'female') {
      const shiShang = allGans(chart).find(g => (g.shiShen === '食神' || g.shiShen === '伤官') && isYongOrXi(chart, GAN_WUXING[g.gan] as WuXing));
      if (shiShang) {
        return { verdict: rule.verdict, detail: `男命${shiShang.shiShen}透于${shiShang.pillar}柱，为用神` };
      }
    }
  }
  if (id === 'liuqin-13') {
    if (rule.applicable === '男' && gender !== 'female') {
      const ssCount = countShiShenAnywhere(chart, ['食神', '伤官']);
      const ssJi = allGans(chart).some(g => (g.shiShen === '食神' || g.shiShen === '伤官') && isJiOrChou(chart, GAN_WUXING[g.gan] as WuXing));
      if (ssJi && ssCount >= 2) {
        return { verdict: rule.verdict, detail: `男命食伤为忌，${ssCount}处` };
      }
    }
  }

  // ===== 大运流年 (dayun-01 ~ dayun-12) =====
  if (id === 'dayun-01') {
    if (isCurrentDaYunYongShen(chart)) {
      const dy = chart.daYuns[chart.currentDaYunIndex];
      return { verdict: rule.verdict, detail: `大运${dy.ganZhi}为用神` };
    }
  }
  if (id === 'dayun-02') {
    if (isCurrentDaYunJiShen(chart)) {
      const dy = chart.daYuns[chart.currentDaYunIndex];
      return { verdict: rule.verdict, detail: `大运${dy.ganZhi}为忌神` };
    }
  }
  if (id === 'dayun-03') {
    if (isDaYunChongDay(chart)) {
      const dy = chart.daYuns[chart.currentDaYunIndex];
      return { verdict: rule.verdict, detail: `大运${dy.ganZhi}冲日柱` };
    }
  }
  if (id === 'dayun-04') {
    if (isDaYunHeDay(chart)) {
      const dy = chart.daYuns[chart.currentDaYunIndex];
      return { verdict: rule.verdict, detail: `大运${dy.ganZhi}合日柱` };
    }
  }
  if (id === 'dayun-05') {
    if (isDaYunChongYear(chart)) {
      return { verdict: rule.verdict, detail: '大运冲年柱' };
    }
  }
  if (id === 'dayun-06') {
    if (isDaYunChongTime(chart)) {
      return { verdict: rule.verdict, detail: '大运冲时柱' };
    }
  }
  if (id === 'dayun-07') {
    if (chart.currentLiuNian && isCurrentLiuNianYongShen(chart)) {
      return { verdict: rule.verdict, detail: `流年${chart.currentLiuNian.ganZhi}为用神` };
    }
  }
  if (id === 'dayun-08') {
    if (chart.currentLiuNian && isCurrentLiuNianJiShen(chart)) {
      return { verdict: rule.verdict, detail: `流年${chart.currentLiuNian.ganZhi}为忌神` };
    }
  }
  if (id === 'dayun-09') {
    if (isSuiYunBingLin(chart)) {
      return { verdict: rule.verdict, detail: '岁运并临' };
    }
  }
  if (id === 'dayun-10') {
    if (isTaiSuiChongNian(chart)) {
      return { verdict: rule.verdict, detail: '太岁冲年支' };
    }
  }
  if (id === 'dayun-11') {
    if (isDaYunTianKeDiChong(chart)) {
      return { verdict: rule.verdict, detail: '大运天克地冲日柱' };
    }
  }
  if (id === 'dayun-12') {
    if (isDaYunYangRenChong(chart)) {
      return { verdict: rule.verdict, detail: '大运冲羊刃，主血光' };
    }
  }

  return null;
}
