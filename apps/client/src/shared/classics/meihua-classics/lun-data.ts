/**
 * 《梅花易数》典籍结构化数据
 *
 * 原著：邵雍（北宋），公版典籍。
 * 内容：体用论、三要十应、万物类象、占卜论、应期论等核心理论。
 * 古法体用派典籍库，按体用关系与旺衰匹配对应段落。
 */

import type { MeihuaClassicText } from './types';

export const LUN_DATA: MeihuaClassicText[] = [
  {
    id: 'lun-ti-yong-zong-lun',
    title: '体用总论',
    category: '体用论',
    original: '大凡占卜，以体为主，以用为客。体卦为己，用卦为人。体用之中，看其生克。用生体，吉；体生用，泄气；体克用，费力；用克体，凶；体用比和，则吉。体卦旺相则有力，休囚则无力。又看互卦，以察中间之变化；看变卦，以察事之结局。体用之理，乃梅花易数之根本也。',
    sentences: [
      {
        text: '大凡占卜，以体为主，以用为客。体卦为己，用卦为人。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['体用', '体卦', '用卦'],
      },
      {
        text: '用生体，吉。',
        triggers: [{ relation: ['用生体'] }],
      },
      {
        text: '体生用，泄气。',
        triggers: [{ relation: ['体生用'] }],
      },
      {
        text: '体克用，费力。',
        triggers: [{ relation: ['体克用'] }],
      },
      {
        text: '用克体，凶。',
        triggers: [{ relation: ['用克体'] }],
        risk: true,
      },
      {
        text: '体用比和，则吉。',
        triggers: [{ relation: ['体用比和'] }],
      },
      {
        text: '体卦旺相则有力，休囚则无力。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['体卦', '旺相', '休囚'],
      },
      {
        text: '又看互卦，以察中间之变化；看变卦，以察事之结局。',
        fallbackKeywords: ['互卦', '变卦', '变化', '结局'],
      },
      {
        text: '体用之理，乃梅花易数之根本也。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['体用', '根本'],
      },
    ],
    tags: ['体用', '总论', '根本'],
  },
  {
    id: 'lun-ti-yong-sheng-ke',
    title: '体用生克论',
    category: '体用论',
    original: '体用生克之理，以五行生克为本。用生体者，他人助我，事易成而吉。体生用者，我助他人，费力方成而泄气。体克用者，我能制之，费力而可得。用克体者，外力压制，事难成而凶。体用比和者，顺遂如意而吉。又须看体卦之旺衰，旺则有力，衰则无力。体旺而用克，尚可支撑；体衰而用克，大凶之兆。体旺而用生，大吉之征。',
    sentences: [
      {
        text: '用生体者，他人助我，事易成而吉。',
        triggers: [{ relation: ['用生体'] }],
      },
      {
        text: '体生用者，我助他人，费力方成而泄气。',
        triggers: [{ relation: ['体生用'] }],
      },
      {
        text: '体克用者，我能制之，费力而可得。',
        triggers: [{ relation: ['体克用'] }],
      },
      {
        text: '用克体者，外力压制，事难成而凶。',
        triggers: [{ relation: ['用克体'] }],
        risk: true,
      },
      {
        text: '体用比和者，顺遂如意而吉。',
        triggers: [{ relation: ['体用比和'] }],
      },
      {
        text: '体旺而用克，尚可支撑；体衰而用克，大凶之兆。',
        triggers: [
          { relation: ['用克体'], wangShuai: ['旺'] },
          { relation: ['用克体'], wangShuai: ['休', '囚', '死'] },
        ],
        risk: true,
      },
      {
        text: '体旺而用生，大吉之征。',
        triggers: [{ relation: ['用生体'], wangShuai: ['旺', '相'] }],
      },
    ],
    tags: ['体用', '生克', '五行', '旺衰'],
  },
  {
    id: 'lun-wan-wu-lei-xiang',
    title: '万物类象',
    category: '万物类象',
    original: '乾三连，兑上缺，离中虚，震仰盂，巽下断，坎中满，艮覆碗，坤六断。乾为天，为君，为父，为金，为健，为圆，为君王，为玉，为金。兑为泽，为少女，为口，为羊，为悦，为言说。离为火，为中女，为目，为文明，为电，为甲胄。震为雷，为长男，为龙，为足，为动，为玄黄。巽为风，为长女，为木，为入，为绳直，为工。坎为水，为中男，为耳，为险，为隐伏，为弓轮。艮为山，为少男，为手，为止，为门阙，为果蓏。坤为地，为母，为布，为柔，为众，为釜，为吝啬。',
    sentences: [
      {
        text: '乾为天，为君，为父，为金，为健。',
        triggers: [{ trigram: ['乾'], school: ['guti'] }],
        fallbackKeywords: ['乾', '天', '君', '父', '金'],
      },
      {
        text: '兑为泽，为少女，为口，为羊，为悦。',
        triggers: [{ trigram: ['兑'], school: ['guti'] }],
        fallbackKeywords: ['兑', '泽', '少女', '口', '羊'],
      },
      {
        text: '离为火，为中女，为目，为文明。',
        triggers: [{ trigram: ['离'], school: ['guti'] }],
        fallbackKeywords: ['离', '火', '中女', '目', '文明'],
      },
      {
        text: '震为雷，为长男，为龙，为足，为动。',
        triggers: [{ trigram: ['震'], school: ['guti'] }],
        fallbackKeywords: ['震', '雷', '长男', '龙', '足', '动'],
      },
      {
        text: '巽为风，为长女，为木，为入。',
        triggers: [{ trigram: ['巽'], school: ['guti'] }],
        fallbackKeywords: ['巽', '风', '长女', '木', '入'],
      },
      {
        text: '坎为水，为中男，为耳，为险。',
        triggers: [{ trigram: ['坎'], school: ['guti'] }],
        fallbackKeywords: ['坎', '水', '中男', '耳', '险'],
      },
      {
        text: '艮为山，为少男，为手，为止。',
        triggers: [{ trigram: ['艮'], school: ['guti'] }],
        fallbackKeywords: ['艮', '山', '少男', '手', '止'],
      },
      {
        text: '坤为地，为母，为布，为柔，为众。',
        triggers: [{ trigram: ['坤'], school: ['guti'] }],
        fallbackKeywords: ['坤', '地', '母', '布', '柔', '众'],
      },
    ],
    tags: ['万物类象', '先天八卦', '乾', '兑', '离', '震', '巽', '坎', '艮', '坤'],
  },
  {
    id: 'lun-san-yao-shi-ying',
    title: '三要十应论',
    category: '三要十应',
    original: '三要者，耳、目、心也。耳听声，目见形，心思虑。十应者，天应、地应、人应、物应、事应、时应、方应、声应、色应、字应也。占卜之际，外应不可忽。见吉应则吉，见凶应则凶。如占事时，闻吉语则事吉，闻凶语则事凶。见吉物则事吉，见凶物则事凶。此乃三要十应之妙用也。然外应者，参断之助，非体用之主。体用为本，外应为末，本末兼察，方为全占。',
    sentences: [
      {
        text: '三要者，耳、目、心也。耳听声，目见形，心思虑。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['三要', '耳', '目', '心'],
      },
      {
        text: '十应者，天应、地应、人应、物应、事应、时应、方应、声应、色应、字应也。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['十应', '天应', '地应', '人应'],
      },
      {
        text: '占卜之际，外应不可忽。见吉应则吉，见凶应则凶。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['外应', '吉应', '凶应'],
        risk: true,
      },
      {
        text: '然外应者，参断之助，非体用之主。体用为本，外应为末，本末兼察，方为全占。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['外应', '参断', '体用', '本末'],
      },
    ],
    tags: ['三要', '十应', '外应'],
  },
  {
    id: 'lun-si-ji-wang-shuai',
    title: '四季旺衰论',
    category: '体用论',
    original: '五行旺衰，以时令为本。春木旺，火相，水休，金囚，土死。夏火旺，土相，木休，水囚，金死。秋金旺，水相，土休，火囚，木死。冬水旺，木相，金休，土囚，火死。四季月土旺，金相，火休，木囚，水死。体卦旺相则有力，休囚死则无力。体卦当令而旺，用卦不当令而衰，则体克用易，用克体难。反之，体衰用旺，则用克体有力，体克用无力。',
    sentences: [
      {
        text: '春木旺，火相，水休，金囚，土死。',
        triggers: [{ wangShuai: ['旺', '相', '休', '囚', '死'] }],
        fallbackKeywords: ['春', '木旺', '火相'],
      },
      {
        text: '夏火旺，土相，木休，水囚，金死。',
        triggers: [{ wangShuai: ['旺', '相', '休', '囚', '死'] }],
        fallbackKeywords: ['夏', '火旺', '土相'],
      },
      {
        text: '秋金旺，水相，土休，火囚，木死。',
        triggers: [{ wangShuai: ['旺', '相', '休', '囚', '死'] }],
        fallbackKeywords: ['秋', '金旺', '水相'],
      },
      {
        text: '冬水旺，木相，金休，土囚，火死。',
        triggers: [{ wangShuai: ['旺', '相', '休', '囚', '死'] }],
        fallbackKeywords: ['冬', '水旺', '木相'],
      },
      {
        text: '体卦旺相则有力，休囚死则无力。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['体卦', '旺相', '休囚', '有力', '无力'],
      },
      {
        text: '体卦当令而旺，用卦不当令而衰，则体克用易，用克体难。',
        triggers: [
          { relation: ['体克用'], wangShuai: ['旺', '相'] },
          { relation: ['用克体'], wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['体卦', '当令', '旺', '用卦', '衰'],
      },
      {
        text: '反之，体衰用旺，则用克体有力，体克用无力。',
        triggers: [
          { relation: ['用克体'], wangShuai: ['旺', '相'] },
          { relation: ['体克用'], wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['体衰', '用旺', '用克体', '有力'],
        risk: true,
      },
    ],
    tags: ['四季', '旺衰', '当令', '五行'],
  },
  {
    id: 'lun-bian-gua-jie-ju',
    title: '变卦结局论',
    category: '占卜论',
    original: '变卦者，事之结局也。用卦变而生体，结局吉；用卦变而克体，结局凶。体卦变而旺，后力充足；体卦变而衰，后力不足。互卦看中间过程，变卦看最终结果。体用比和而变卦亦比和，始终皆吉。体生用而变卦用生体，先难后易。用克体而变卦用生体，先凶后吉。用生体而变卦用克体，先吉后凶。故占卜须看本卦、互卦、变卦三重，方知事之始、中、终。',
    sentences: [
      {
        text: '变卦者，事之结局也。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['变卦', '结局'],
      },
      {
        text: '用卦变而生体，结局吉；用卦变而克体，结局凶。',
        triggers: [
          { relation: ['用生体'] },
          { relation: ['用克体'] },
        ],
        fallbackKeywords: ['用卦变', '生体', '克体', '结局'],
        risk: true,
      },
      {
        text: '体卦变而旺，后力充足；体卦变而衰，后力不足。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['体卦变', '旺', '衰', '后力'],
      },
      {
        text: '互卦看中间过程，变卦看最终结果。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['互卦', '中间', '变卦', '最终'],
      },
      {
        text: '体用比和而变卦亦比和，始终皆吉。',
        triggers: [{ relation: ['体用比和'] }],
        fallbackKeywords: ['体用比和', '变卦', '始终', '吉'],
      },
      {
        text: '体生用而变卦用生体，先难后易。',
        triggers: [
          { relation: ['体生用'] },
          { relation: ['用生体'] },
        ],
        fallbackKeywords: ['体生用', '变卦', '用生体', '先难后易'],
      },
      {
        text: '用克体而变卦用生体，先凶后吉。',
        triggers: [{ relation: ['用克体'] }],
        fallbackKeywords: ['用克体', '变卦', '用生体', '先凶后吉'],
      },
      {
        text: '用生体而变卦用克体，先吉后凶。',
        triggers: [{ relation: ['用生体'] }],
        fallbackKeywords: ['用生体', '变卦', '用克体', '先吉后凶'],
        risk: true,
      },
      {
        text: '故占卜须看本卦、互卦、变卦三重，方知事之始、中、终。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['本卦', '互卦', '变卦', '始', '中', '终'],
      },
    ],
    tags: ['变卦', '结局', '互卦', '始终'],
  },
  {
    id: 'lun-ying-qi',
    title: '应期论',
    category: '应期论',
    original: '应期者，事之应验之时也。体旺者，以体卦五行长生之月为应期。用旺者，以用卦五行当令之月为应期。体用比和者，以体卦五行帝旺之月为应期。远应年月，近应日时。体卦旺则应近，体卦衰则应远。又看动静，动则应速，静则应迟。远事取年月，近事取日时。又以卦数爻数合之，定其远近。此应期之大略也。',
    sentences: [
      {
        text: '应期者，事之应验之时也。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['应期', '应验', '时'],
      },
      {
        text: '体旺者，以体卦五行长生之月为应期。',
        triggers: [{ wangShuai: ['旺', '相'] }],
        fallbackKeywords: ['应期', '体旺', '长生', '月'],
      },
      {
        text: '用旺者，以用卦五行当令之月为应期。',
        triggers: [{ wangShuai: ['旺', '相'] }],
        fallbackKeywords: ['应期', '用旺', '当令', '月'],
      },
      {
        text: '体用比和者，以体卦五行帝旺之月为应期。',
        triggers: [{ relation: ['体用比和'] }],
        fallbackKeywords: ['应期', '体用比和', '帝旺', '月'],
      },
      {
        text: '远应年月，近应日时。体卦旺则应近，体卦衰则应远。',
        triggers: [
          { wangShuai: ['旺', '相'] },
          { wangShuai: ['休', '囚', '死'] },
        ],
        fallbackKeywords: ['远应', '近应', '年月', '日时', '旺', '衰'],
      },
      {
        text: '又看动静，动则应速，静则应迟。',
        fallbackKeywords: ['动静', '应速', '应迟'],
      },
      {
        text: '远事取年月，近事取日时。又以卦数爻数合之，定其远近。',
        triggers: [{ school: ['guti'] }],
        fallbackKeywords: ['远事', '近事', '年月', '日时', '卦数', '爻数', '远近'],
      },
    ],
    tags: ['应期', '长生', '帝旺', '动静'],
  },
];
